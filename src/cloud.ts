import {atelierRequested} from './atelierScope';
import {isolatedTestBuild} from './testEnvironment';
import {createClient,type SupabaseClient} from '@supabase/supabase-js';
import {validateProject,isValidClientLogoUrl,type StudioProject,type ClientProfile} from './storage';
import {matchPanoramaReplacements,keepSceneSettings,assertReplacementPhoto} from './panoramaReplacement';
import {makePanoramaVariant,panoramaVariantOf,PANORAMA_WEB_WIDTH,PANORAMA_WEB_QUALITY,PANORAMA_STORED_PREVIEW_WIDTH,PANORAMA_STORED_PREVIEW_QUALITY,PANORAMA_THUMB_WIDTH,PANORAMA_THUMB_QUALITY} from './panoVariants';
import {cacheOpeningThumb,clearOpeningThumbs} from './openingThumbCache';
import {openingPlan,openingReporter,openingVariant,type OpeningOptions} from './progressiveOpening';
import type {ProgressHandler} from './progress';

/**
 * Cloud sync — ADDITIVE ONLY.
 * - Never uses upsert / update / delete / truncate. Each save INSERTs a new immutable revision.
 * - A save is refused if the cloud already holds a newer revision than the one this browser knows.
 * - Media are content-addressed objects in a private bucket; existing objects are never replaced.
 */
const env=import.meta.env;
const URL_ENV=isolatedTestBuild?undefined:(env.VITE_SUPABASE_URL??env.NEXT_PUBLIC_SUPABASE_URL);
// Clé publique uniquement (anon / publishable). Jamais service_role.
const KEY_ENV=isolatedTestBuild?undefined:(env.VITE_SUPABASE_ANON_KEY??env.VITE_SUPABASE_PUBLISHABLE_KEY??env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY??env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
function isPublicSupabaseKey(key:string):boolean{
  if(/^sb_publishable_/.test(key))return true;
  if(/^sb_secret_/.test(key))return false;
  try{
    const parts=key.split('.');
    if(parts.length!==3)return false;
    const raw=parts[1].replace(/-/g,'+').replace(/_/g,'/');
    const claims=JSON.parse(atob(raw.padEnd(Math.ceil(raw.length/4)*4,'='))) as {role?:string};
    return claims.role==='anon';
  }catch{return false;}
}
if(KEY_ENV&&!isPublicSupabaseKey(KEY_ENV))throw new Error('Clé Supabase non publique : utilise uniquement la clé publishable/anon.');
export const cloudConfigured=!!URL_ENV&&!!KEY_ENV&&/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(URL_ENV);
export const BUCKET='nvstudio-media';
export const MEDIA_PREFIX='nvmedia:';

let client:SupabaseClient|null=null;
/** Adresse et clé publiques du projet Supabase (pour un client temporaire). */
export const cloudEndpoint=()=>({url:URL_ENV as string,key:KEY_ENV as string});
export function supabase():SupabaseClient{
  if(!cloudConfigured)throw new Error('Supabase n’est pas configuré (URL + clé publishable).');
  client??=createClient(URL_ENV!,KEY_ENV!,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
  return client;
}

/** `revision` = dernière révision immuable ; `version` = dernière version de la copie de travail connue de cet appareil. */
export type CloudLink={projectId:string;revision:number;version?:number};
const LINK_KEY='nvstudio-cloud-link';
function restoreLink():CloudLink|null{
  try{
    const v=JSON.parse(localStorage.getItem(LINK_KEY)||'null');
    return v&&typeof v.projectId==='string'&&Number.isInteger(v.revision)?{projectId:v.projectId,revision:v.revision,...(Number.isInteger(v.version)?{version:v.version}:{})}:null;
  }catch{return null;}
}
// Other tabs remember the last opened project for their next launch. They must
// not switch the target of a save in a tab that is already editing a project.
let activeLink=atelierRequested?null:restoreLink();
export function readLink():CloudLink|null{return activeLink;}
export function writeLink(link:CloudLink|null){
  if(atelierRequested){if(link)throw Error('Atelier isolé : lien Cloud interdit.');return;}
  activeLink=link;
  try{if(link)localStorage.setItem(LINK_KEY,JSON.stringify(link));else localStorage.removeItem(LINK_KEY);}catch{/* storage unavailable */}
}

export type MediaKind='panorama'|'icon'|'frame'|'video'|'audio'|'pdf';
export type Slot={kind:MediaKind;get:()=>string|undefined;set:(v:string)=>void};
export function mediaSlots(p:StudioProject):Slot[]{
  const slots:Slot[]=[];
  const add=<T extends object>(o:T,key:keyof T,kind:MediaKind)=>slots.push({
    kind,
    get:()=>{const v=o[key];return typeof v==='string'?v:undefined;},
    set:v=>{(o as Record<keyof T,unknown>)[key]=v;}
  });
  if(p.floorPlan)add(p.floorPlan,'imageDataUrl','frame');
  (p.floorPlans??[]).forEach(plan=>add(plan,'imageDataUrl','frame'));
  p.icons.forEach(i=>add(i,'dataUrl','icon'));
  p.audioTracks.forEach(t=>add(t,'dataUrl','audio'));
  p.bottomBar?.forEach(b=>{if(b.galleryBackgroundImage)add(b,'galleryBackgroundImage','frame');});
  (p.mediaLibrary??[]).forEach(m=>{if(m.data)add(m,'data',m.kind==='photo'?'frame':m.kind);});
  p.bottomBar?.forEach(b=>(b.photos??[]).forEach(m=>{if(m.data)add(m,'data',m.kind==='photo'?'frame':m.kind);}));
  p.scenes.forEach(s=>{
    if(s.stagingViews)for(const key of Object.keys(s.stagingViews))add(s.stagingViews,key as keyof typeof s.stagingViews,'panorama');
    add(s,'dataUrl','panorama');add(s,'nightDataUrl','panorama');add(s,'audioDataUrl','audio');add(s,'video360DataUrl','video');
    s.hotspots.forEach(h=>{add(h,'imageDataUrl','frame');add(h,'altImageDataUrl','frame');add(h,'videoDataUrl','video');if(h.type==='image'&&h.pdf)add(h.pdf,'data','pdf');if(h.galleryBackgroundImage)add(h,'galleryBackgroundImage','frame');});
  });
  return slots;
}
const EXT:Record<string,string>={'application/pdf':'pdf','image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif','video/mp4':'mp4','video/webm':'webm','audio/mpeg':'mp3','audio/mp3':'mp3','audio/ogg':'ogg','audio/wav':'wav','audio/x-wav':'wav','audio/webm':'weba','audio/mp4':'m4a'};
async function sha256(blob:Blob){
  const digest=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer());
  return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
}
function blobToDataUrl(blob:Blob):Promise<string>{
  return new Promise((resolve,reject)=>{
    const r=new FileReader();
    r.onload=()=>resolve(String(r.result));
    r.onerror=()=>reject(r.error);
    r.readAsDataURL(blob);
  });
}
async function currentUserId(){
  const {data,error}=await supabase().auth.getUser();
  if(error||!data.user)throw new Error('Connecte-toi d’abord à Supabase.');
  return data.user.id;
}
async function latestRevision(projectId:string):Promise<number>{
  const {data,error}=await supabase().from('nvstudio_revisions').select('revision').eq('project_id',projectId).order('revision',{ascending:false}).limit(1);
  if(error)throw new Error('Lecture des révisions impossible : '+error.message);
  return data?.[0]?.revision??0;
}

export async function signInWithEmail(email:string){
  const {error}=await supabase().auth.signInWithOtp({email,options:{emailRedirectTo:window.location.origin+window.location.pathname}});
  if(error)throw new Error(error.message);
}
export class EmailNotConfirmedError extends Error{constructor(){super('Cette adresse n’a pas encore été confirmée par e-mail.');this.name='EmailNotConfirmedError';}}
export async function signInWithPassword(email:string,password:string){
  const {error}=await supabase().auth.signInWithPassword({email,password});
  if(error){
    if(/not confirmed|email_not_confirmed/i.test(error.message+' '+((error as {code?:string}).code??'')))throw new EmailNotConfirmedError();
    throw new Error(/invalid login|invalid credentials/i.test(error.message)?'E-mail ou mot de passe incorrect.':error.message);
  }
}
/** Renvoie l'e-mail de confirmation d'inscription (le lien précédent a expiré ou a déjà été utilisé). */
export async function resendConfirmation(email:string){
  const {error}=await supabase().auth.resend({type:'signup',email,options:{emailRedirectTo:window.location.origin+window.location.pathname}});
  if(error)throw new Error(error.message);
}
/** Valide un lien reçu par e-mail (jeton) : appelé seulement au CLIC, pour que les robots des messageries ne consomment pas le lien. */
export async function confirmEmailLink(tokenHash:string,type:string){
  const allowed=['email','signup','magiclink','recovery','invite','email_change'];
  if(!allowed.includes(type)||!/^[A-Za-z0-9_-]{10,200}$/.test(tokenHash))throw new Error('Lien incomplet ou invalide.');
  const {error}=await supabase().auth.verifyOtp({token_hash:tokenHash,type:type as 'email'});
  if(error)throw new Error(/expired|invalid/i.test(error.message)?'Ce lien a expiré ou a déjà été utilisé.':error.message);
}

/**
 * Création d'un compte (e-mail + mot de passe) par la personne elle-même. Le mot de passe part uniquement vers Supabase.
 * 'created' = compte actif et connecté ; 'confirm' = il faut d'abord cliquer le lien de confirmation reçu par e-mail ;
 * 'exists' = un compte existe déjà avec cette adresse ; 'disabled' = les inscriptions sont fermées dans Supabase.
 */
export async function signUpAccount(email:string,password:string):Promise<'created'|'confirm'|'exists'|'disabled'>{
  const {data,error}=await supabase().auth.signUp({email,password,options:{emailRedirectTo:window.location.origin+window.location.pathname}});
  if(error){
    if(/already registered|already been registered/i.test(error.message))return 'exists';
    if(/signups? not allowed|signup.*disabled|not allowed for this instance/i.test(error.message))return 'disabled';
    throw new Error(/password/i.test(error.message)?'Mot de passe refusé : '+error.message:error.message);
  }
  if(data.user&&Array.isArray(data.user.identities)&&data.user.identities.length===0)return 'exists';
  return data.session?'created':'confirm';
}
/** Envoie un e-mail pour (re)définir le mot de passe : sert aussi aux comptes créés par lien magique, qui n'en ont pas encore. */
export async function sendPasswordReset(email:string){
  const {error}=await supabase().auth.resetPasswordForEmail(email,{redirectTo:window.location.origin+window.location.pathname});
  if(error)throw new Error(error.message);
}
/** Définit ou change le mot de passe du compte connecté. */
export async function setMyPassword(password:string){
  const {error}=await supabase().auth.updateUser({password});
  if(error)throw new Error(/same|different/i.test(error.message)?'Choisis un mot de passe différent de l’actuel.':error.message);
}
export const MIN_PASSWORD=8;
export async function signOut(){await supabase().auth.signOut();}

export type CloudProject={id:string;name:string;created_at:string;revision:number;updated_at:string;autosave:boolean;shared:boolean;clientName?:string;/** Logo du client (fiche client), pour la vignette des cartes Cloud. */logoUrl?:string;/** Nombre de panoramas / d'espaces de la visite (absent si le Cloud ne peut pas le lire). */scenes?:number;spaces?:number};
/**
 * Logo affichable dans une carte Cloud : URL https sans identifiants intégrés
 * (les logos détectés sur le site client, y compris les URL transformées type
 * Wix sans extension finale) ou petite image intégrée PNG/JPG/WebP/GIF.
 * Tout le reste (http, javascript:, SVG intégré, chaîne trop longue) est écarté :
 * la carte retombe alors sur les initiales.
 */
export function safeCloudLogoUrl(value:unknown):string|undefined{
  return isValidClientLogoUrl(value)?value.trim():undefined;
}
export type CloudProjectsOptions={
  /** Utilisateur déjà connu (session lue localement par l'appelant) : évite
   * l'aller-retour réseau `auth.getUser()` avant la première requête. */
  user?:{id:string;email?:string|null};
  /** Si fourni, la liste est renvoyée SANS attendre les statistiques
   * (compteurs panoramas/espaces, le poste le plus lent côté Cloud) ; le
   * callback reçoit la même liste complétée quand le RPC a répondu. */
  onStats?:(projects:CloudProject[])=>void;
};
export async function listCloudProjects(opts?:CloudProjectsOptions):Promise<CloudProject[]>{
  const db=supabase();
  let user=opts?.user??null;
  if(!user){
    const {data,error:authError}=await db.auth.getUser();
    if(authError||!data.user)throw new Error('Session Cloud expirée : reconnecte-toi.');
    user=data.user;
  }
  // Les projets auxquels un membre est invité sont lus explicitement depuis
  // nvstudio_members. Cela évite de dépendre exclusivement d'une projection
  // JSON ou de l'historique des révisions (réservé au propriétaire).
  // Invitations et projets personnels sont indépendants : lus en parallèle
  // (avant, chaque requête attendait la précédente et la liste mettait
  // plusieurs allers-retours série avant le premier affichage).
  const fields='id,name,created_at,owner_id,working_version,working_updated_at,client_name:working->clientProfile->>name,logo_url:working->clientProfile->>logoUrl';
  const [membership,ownRes]=await Promise.all([
    db.from('nvstudio_members').select('project_id')
      .eq('email',(user.email??'').trim().toLowerCase()),
    // Nom et logo du client projetés depuis la fiche (working->clientProfile) :
    // deux petites chaînes par projet, sans télécharger les visites.
    db.from('nvstudio_projects').select(fields).eq('owner_id',user.id),
  ]);
  if(membership.error)throw new Error('Lecture des invitations impossible : '+membership.error.message);
  if(ownRes.error)throw new Error('Lecture des projets personnels impossible : '+ownRes.error.message);
  const invitedIds=[...new Set((membership.data??[]).map(m=>m.project_id).filter(Boolean))];
  const knownIds=[...new Set([...(ownRes.data??[]).map(p=>p.id),...invitedIds])];
  // Nombre de panoramas et d'espaces : calculé côté Cloud (fonction
  // nvstudio_project_stats). C'est le poste le plus lent de la liste : la
  // fonction relit le snapshot complet de la dernière révision de chaque
  // projet. Il part en arrière-plan et n'est attendu que si l'appelant n'a
  // pas fourni `onStats` (voir CloudProjectsOptions).
  const statsPromise=(async()=>{try{
    const st=await db.rpc('nvstudio_project_stats');
    const map=new Map<string,{scenes:number|null;spaces:number|null}>();
    if(!st.error)for(const row of (st.data??[]) as {project_id:string;scenes:number|null;spaces:number|null}[])map.set(row.project_id,{scenes:row.scenes,spaces:row.spaces});
    return map;
  }catch{return new Map<string,{scenes:number|null;spaces:number|null}>();}})();
  // Projets partagés et dernières révisions sont indépendants : lus en
  // parallèle. La requête révisions ne lit que des colonnes fines
  // (project_id, revision, created_at) : AVANT, elle projetait le nom et le
  // logo depuis le snapshot JSONB de CHAQUE révision, ce qui obligeait
  // Postgres à décompresser l'historique complet de tous les projets avant
  // le premier affichage (le gros des ~12 s constatées). Paginée par 1000
  // pour ne jamais être tronquée par le plafond de lignes de PostgREST.
  const [sharedRes,revRows]=await Promise.all([
    invitedIds.length
      ?db.from('nvstudio_projects').select(fields).in('id',invitedIds)
      :Promise.resolve({data:[],error:null} as unknown as typeof ownRes),
    (async()=>{
      const rows:{project_id:string;revision:number;created_at:string}[]=[];
      if(!knownIds.length)return rows;
      const PAGE=1000;
      for(let from=0;from<PAGE*10;from+=PAGE){
        const {data,error}=await db.from('nvstudio_revisions')
          .select('project_id,revision,created_at')
          .in('project_id',knownIds)
          .order('revision',{ascending:false})
          .range(from,from+PAGE-1);
        if(error||!data)break;
        rows.push(...data);
        if(data.length<PAGE)break;
      }
      return rows;
    })(),
  ]);
  if(sharedRes.error)throw new Error('Lecture des projets partagés impossible : '+sharedRes.error.message);
  const sharedRows=sharedRes.data??[];
  const all=new Map<string,(NonNullable<typeof ownRes.data>)[number]>();
  for(const row of [...(ownRes.data??[]),...(sharedRows??[])])all.set(row.id,row);
  // Les anciennes révisions ne sont pas indispensables à l'affichage :
  // leur politique RLS peut en interdire la lecture aux collaborateurs.
  const latest=new Map<string,{revision:number;created_at:string}>();
  for(const row of revRows)
    if(!latest.has(row.project_id))latest.set(row.project_id,row);
  // Nom et logo de repli (fiche absente de la copie de travail) : lus sur la
  // SEULE dernière révision des projets concernés, un aller-retour léger par
  // projet (l'index unique (project_id, revision) donne directement la
  // bonne ligne, un seul snapshot décompressé par projet au lieu de tous).
  const needFallback=[...all.values()]
    .filter(p=>(!(p.client_name??'').trim()||!safeCloudLogoUrl(p.logo_url))&&latest.has(p.id))
    .map(p=>p.id);
  const fallback=new Map<string,{client_name?:string|null;logo_url?:string|null}>();
  for(let i=0;i<needFallback.length;i+=10){
    await Promise.all(needFallback.slice(i,i+10).map(async id=>{
      const {data}=await db.from('nvstudio_revisions')
        .select('client_name:snapshot->clientProfile->>name,logo_url:snapshot->clientProfile->>logoUrl')
        .eq('project_id',id).order('revision',{ascending:false}).limit(1);
      if(data?.[0])fallback.set(id,data[0] as {client_name?:string|null;logo_url?:string|null});
    }));
  }
  const base=[...all.values()].map(p=>{
    const last=latest.get(p.id);
    const fb=fallback.get(p.id);
    const workingVersion=Number(p.working_version??0);
    const updated=[workingVersion>0?p.working_updated_at:null,last?.created_at,p.created_at]
      .filter((date):date is string=>typeof date==='string'&&!!date).sort().reverse()[0];
    return {id:p.id,name:p.name||'Visite',created_at:p.created_at,
      revision:last?.revision??0,updated_at:updated,autosave:workingVersion>0,
      shared:p.owner_id!==user.id,
      ...(((p.client_name||fb?.client_name)||'').trim()?{clientName:((p.client_name||fb?.client_name) as string).trim()}:{}),
      ...(safeCloudLogoUrl(p.logo_url)??safeCloudLogoUrl(fb?.logo_url)?{logoUrl:(safeCloudLogoUrl(p.logo_url)??safeCloudLogoUrl(fb?.logo_url)) as string}:{})};
  }).sort((a,b)=>Date.parse(b.updated_at)-Date.parse(a.updated_at)||a.name.localeCompare(b.name,'fr'));
  const applyStats=(list:CloudProject[],stats:Map<string,{scenes:number|null;spaces:number|null}>)=>
    list.map(p=>{const stat=stats.get(p.id);return {...p,
      ...(typeof stat?.scenes==='number'?{scenes:stat.scenes}:{}),
      ...(typeof stat?.spaces==='number'?{spaces:stat.spaces}:{})};});
  if(opts?.onStats){
    const onStats=opts.onStats;
    void statsPromise.then(stats=>{if(stats.size)onStats(applyStats(base,stats));});
    return base;
  }
  return applyStats(base,await statsPromise);
}

/** Membres invités, visibles uniquement sur les visites dont l'utilisateur est propriétaire.
 * Les politiques RLS interdisent aux autres comptes d'énumérer ces destinataires. */
export async function listOwnedProjectRecipients(projectIds:string[]):Promise<Record<string,string[]>>{
  if(!projectIds.length)return {};
  const db=supabase();
  const {data:{user}}=await db.auth.getUser();
  if(!user)throw new Error('Session Cloud expirée.');
  const {data,error}=await db.from('nvstudio_members')
    .select('project_id,email').in('project_id',projectIds);
  if(error)throw new Error('Liste des invitations indisponible : '+error.message);
  const recipients:Record<string,string[]>={};
  for(const member of data??[]){
    if(!recipients[member.project_id])recipients[member.project_id]=[];
    if(member.email)recipients[member.project_id].push(member.email);
  }
  return recipients;
}

export async function listSharedCloudProjects():Promise<CloudProject[]>{
  return (await listCloudProjects()).filter(project=>project.shared);
}

/** Lit seulement la fiche client d'un projet (sans hydrater les médias 360).
 * Les politiques RLS existantes protègent cette lecture. */
export async function readCloudClientProfile(projectId:string):Promise<ClientProfile|null>{
  const db=supabase();
  const working=await db.from('nvstudio_projects')
    .select('client_profile:working->clientProfile,working_version')
    .eq('id',projectId).maybeSingle();
  if(!working.error&&working.data&&Number(working.data.working_version)>0){
    const profile=working.data.client_profile as ClientProfile|null;
    if(profile&&typeof profile.name==='string'&&profile.name.trim())return profile;
  }
  const revision=await db.from('nvstudio_revisions')
    .select('profile:snapshot->clientProfile').eq('project_id',projectId)
    .order('revision',{ascending:false}).limit(1).maybeSingle();
  if(revision.error)throw new Error('Fiche client Cloud indisponible : '+revision.error.message);
  const profile=revision.data?.profile as ClientProfile|null|undefined;
  return profile&&typeof profile.name==='string'&&profile.name.trim()?profile:null;
}

/** Copie la structure du projet SANS dupliquer les (très longues) chaînes base64 : les chaînes sont immuables, on les partage. */
function cloneStructure<T>(value:T):T{
  if(Array.isArray(value))return value.map(cloneStructure) as unknown as T;
  if(value&&typeof value==='object'){
    const out:Record<string,unknown>={};
    for(const [k,v] of Object.entries(value as Record<string,unknown>))out[k]=cloneStructure(v);
    return out as T;
  }
  return value;
}

/** Médias déjà envoyés pendant cette session : on ne les relit, ne les recalcule et ne les renvoie pas à chaque enregistrement. */
const uploadedMedia=new Map<string,Map<string,string>>();
/** Médias déjà présents en mémoire (envoyés ou téléchargés) : on ne les retélécharge pas quand une autre personne modifie la visite. */
const mediaByRef=new Map<string,string>();
/** Médias rechargés depuis le Cloud (contenu `data:` → référence `nvmedia:` d'origine) : ils y sont déjà, l'enregistrement ne doit ni les relire, ni les recalculer, ni les renvoyer. */
const hydratedRef=new Map<string,string>();
/** Coupure réseau passagère (« Failed to fetch », « Load failed »…) : la requête n'a pas abouti, on peut la refaire sans risque pour un envoi de média identique. */
export const isNetworkFailure=(message:string)=>/failed to fetch|networkerror|load failed|network request failed|fetch failed|err_network|connection (?:reset|closed)/i.test(message);
/** Message clair à la place du texte brut du navigateur. */
export const friendlyNetworkMessage=(message:string)=>isNetworkFailure(message)
  ?'Connexion interrompue avec le Cloud ('+message+'). Rien n’a été remplacé : vérifie ta connexion (Wi-Fi, VPN, extension qui bloque les requêtes), puis réessaie avec la disquette.'
  :message;
async function withNetworkRetry<T>(run:()=>Promise<T>,attempts=3):Promise<T>{
  for(let i=1;;i++){
    try{
      const result=await run();
      const message=(result as {error?:{message?:string}|null}|null)?.error?.message;
      if(message&&isNetworkFailure(message)&&i<attempts){await new Promise(r=>setTimeout(r,i*1200));continue;}
      return result;
    }catch(error){
      if(isNetworkFailure(error instanceof Error?error.message:String(error))&&i<attempts){await new Promise(r=>setTimeout(r,i*1200));continue;}
      throw error;
    }
  }
}
/**
 * Variantes allégées d'un panorama (web 4096 + aperçu 2048 + vignette 640), stockées à côté du maître
 * sous des chemins déduits du sien. Le maître n'est jamais touché ; une variante qui
 * échoue (décodage, envoi) est simplement absente : le viewer public retombe sur le maître.
 */
async function uploadPanoramaVariants(db:ReturnType<typeof supabase>,masterPath:string,blob:Blob){
  if(!blob.type.startsWith('image/'))return;
  const targets=[
    {kind:'web' as const,width:PANORAMA_WEB_WIDTH,quality:PANORAMA_WEB_QUALITY},
    {kind:'preview' as const,width:PANORAMA_STORED_PREVIEW_WIDTH,quality:PANORAMA_STORED_PREVIEW_QUALITY},
    {kind:'thumb' as const,width:PANORAMA_THUMB_WIDTH,quality:PANORAMA_THUMB_QUALITY},
  ];
  for(const target of targets){
    const path=panoramaVariantOf(masterPath,target.kind);
    if(!path)continue;
    const variant=await makePanoramaVariant(blob,target.width,target.quality);
    if(!variant)continue;
    const {error}=await withNetworkRetry(()=>db.storage.from(BUCKET).upload(path,variant,{upsert:false,contentType:'image/jpeg'}));
    if(error&&!/already exists|duplicate|409/i.test(error.message+' '+((error as {statusCode?:string}).statusCode??'')))
      console.warn('Variante panorama non envoyée ('+target.kind+') :',error.message);
  }
}
/** Copy private objects into the new project's own storage scope, without
 * linking its future/public access to the source project. */
async function copyStoredMedia(db:ReturnType<typeof supabase>,source:string,destination:string,kind:MediaKind){
  if(source===destination)return true;
  try{
    const bucket=db.storage.from(BUCKET);
    const keep=(error:{message:string;statusCode?:string}|null)=>!error||/already exists|duplicate|409/i.test(error.message+' '+(error.statusCode??''));
    const {error}=await withNetworkRetry(()=>bucket.copy(source,destination));
    if(!keep(error))return false;
    if(kind==='panorama'){
      await Promise.all((['preview','thumb','web'] as const).map(async variant=>{
        const old=panoramaVariantOf(source,variant),to=panoramaVariantOf(destination,variant);
        if(old&&to)try{await bucket.copy(old,to);}catch{/* missing lightweight version: reader uses master */}
      }));
    }
    return true;
  }catch{return false;}
}
async function uploadMedia(snapshot:StudioProject,projectId:string,uid:string,onProgress:ProgressHandler,copyExisting=false){
  const db=supabase();
  const cache=uploadedMedia.get(projectId)??new Map<string,string>();
  uploadedMedia.set(projectId,cache);
  const slots=mediaSlots(snapshot).filter(s=>s.get()?.startsWith('data:'));
  // Multiple points may reference the same PNG/audio. Count files, not slots,
  // so 1 shared icon is shown as one transfer instead of N apparent uploads.
  const distinct=new Set(slots.map(slot=>slot.get()!).filter(value=>!cache.has(value)));
  const todo=distinct.size;
  let n=0;
  for(const slot of slots){
    const dataUrl=slot.get()!;
    let known=cache.get(dataUrl);
    if(!known){
      // Média rechargé tel quel depuis CE projet du Cloud : il y est déjà (variantes comprises), on garde sa référence au lieu de le renvoyer.
      const back=hydratedRef.get(dataUrl);
      if(back&&back.slice(MEDIA_PREFIX.length).split('/')[1]===projectId){known=back;cache.set(dataUrl,back);}
      else if(copyExisting&&back){
        const source=back.slice(MEDIA_PREFIX.length);
        const basename=source.slice(source.lastIndexOf('/')+1);
        // Only accept the existing canonical, content-addressed asset name.
        if(basename&&/^[a-f0-9]{64}\.[a-z0-9]+$/i.test(basename)){
          const destination=uid+'/'+projectId+'/'+basename;
          n++;onProgress('Copie des fichiers utiles '+n+'/'+todo+'…',{done:n,total:todo});
          if(await copyStoredMedia(db,source,destination,slot.kind)){
            known=MEDIA_PREFIX+destination;cache.set(dataUrl,known);mediaByRef.set(known,dataUrl);
          }else n--;
        }
      }
    }
    if(known){slot.set(known);continue;}
    n++;
    onProgress('Envoi des fichiers utiles '+n+'/'+todo+'…',{done:n,total:todo});
    const blob=await (await fetch(dataUrl)).blob();
    const path=uid+'/'+projectId+'/'+await sha256(blob)+'.'+(EXT[blob.type]??'bin');
    const {error}=await withNetworkRetry(()=>db.storage.from(BUCKET).upload(path,blob,{upsert:false,contentType:blob.type}));
    // Un objet identique déjà présent (même hash) est un succès : on ne le réécrit jamais.
    if(error&&!/already exists|duplicate|409/i.test(error.message+' '+((error as {statusCode?:string}).statusCode??'')))
      throw new Error('Envoi d’un média impossible : '+error.message);
    if(slot.kind==='panorama')await uploadPanoramaVariants(db,path,blob);
    cache.set(dataUrl,MEDIA_PREFIX+path);
    mediaByRef.set(MEDIA_PREFIX+path,dataUrl);
    slot.set(MEDIA_PREFIX+path);
  }
}

/** Quelqu'un d'autre a la main sur l'enregistrement de cette visite (contrôle fait côté Cloud, impossible à contourner). */
export class WriteControlError extends Error{
  holderEmail:string|null;
  constructor(holderEmail:string|null){
    super((holderEmail?holderEmail+' a la main':'Une autre personne a la main')+' sur l’enregistrement de cette visite. Demande-lui de te la transmettre. Tes modifications restent sur cet appareil.');
    this.name='WriteControlError';this.holderEmail=holderEmail;
  }
}
type PgErr={message:string;details?:string|null};
/** Si l'erreur vient du contrôle de la main, prévient l'interface (fenêtre d'information) et renvoie l'erreur à lancer. */
function writeDenied(error:PgErr):WriteControlError|null{
  if(!/write_control_denied/.test(error.message))return null;
  let holder:string|null=null;
  try{holder=(JSON.parse(error.details??'null') as {holderEmail?:string}|null)?.holderEmail??null;}catch{/* détail absent */}
  const err=new WriteControlError(holder);
  try{window.dispatchEvent(new CustomEvent('nv-write-denied',{detail:{holderEmail:holder}}));}catch{/* hors navigateur */}
  return err;
}
export class CloudConflictError extends Error{
  cloudVersion:number;
  constructor(cloudVersion:number){super('Cette visite a été modifiée ailleurs dans le cloud.');this.name='CloudConflictError';this.cloudVersion=cloudVersion;}
}
/** Les tables / fonctions de sauvegarde automatique ne sont pas encore installées dans Supabase. */
export class CloudSetupError extends Error{constructor(message:string){super(message);this.name='CloudSetupError';}}
const setupMissing=(m:string)=>/Could not find the function|schema cache|working_version|working_updated_at|nvstudio_save_working|relation .* does not exist|does not exist/i.test(m);
const SETUP_HELP='La sauvegarde automatique n’est pas encore installée dans Supabase : exécute le fichier SQL « 20261110020000_nvstudio_autosave » (et « 20261110000000_nvstudio_init » si ce n’est pas déjà fait).';

/** Inserts a NEW immutable revision. `link` null => brand-new cloud project with a fresh UUID. */
export async function saveToCloud(project:StudioProject,link:CloudLink|null,onProgress:ProgressHandler):Promise<CloudLink>{
  const db=supabase();
  const uid=await currentUserId();
  let projectId=link?.projectId;
  let base=0;
  if(projectId){
    base=await latestRevision(projectId);
    if(base!==link!.revision){
      throw new Error('Le cloud contient la révision '+base+' alors que cette copie est basée sur la '+link!.revision+'. Enregistrement refusé pour ne rien écraser : ouvre la version cloud ou envoie-la comme nouvelle visite.');
    }
  }else{
    const {data,error}=await db.from('nvstudio_projects').insert({name:project.name.slice(0,200)||'Visite'}).select('id').single();
    if(error||!data)throw new Error('Création de la visite cloud impossible : '+(error?.message??'inconnue'));
    projectId=data.id as string;
  }
  const snapshot=cloneStructure(project);
  await uploadMedia(snapshot,projectId!,uid,onProgress);
  onProgress('Enregistrement de la révision…');
  const revision=base+1;
  // La révision est enregistrée au nom du PROJET (fonction Cloud) : le propriétaire, un administrateur, une personne qui a le droit de publier
  // ou le titulaire de la main peuvent la créer. Sans cette fonction (migration pas installée), on retombe sur l'ancien enregistrement direct.
  let {error}=await db.rpc('nvstudio_add_revision',{p_project:projectId,p_revision:revision,p_name:project.name.slice(0,200)||'Visite',p_snapshot:snapshot});
  if(error&&/nvstudio_add_revision|Could not find the function|schema cache/i.test(error.message)){
    ({error}=await db.from('nvstudio_revisions').insert({project_id:projectId,revision,name:project.name.slice(0,200)||'Visite',snapshot}));
  }
  if(error){
    const denied=writeDenied(error);if(denied)throw denied;
    if(/row-level security/i.test(error.message))throw new Error('Enregistrement de la version refusé par le Cloud : clique sur « Actualiser » (en bas à droite) puis réessaie. Si ça recommence, demande au propriétaire de te donner le droit de publication. (rien n’a été écrasé)');
    if(/not_owner/.test(error.message))throw new Error('Tu n’as pas le droit de publier cette visite : demande au propriétaire ou à un administrateur de te donner le droit de publication.');
    throw new Error('Révision refusée (rien n’a été écrasé) : '+error.message);
  }
  return {...(link??{}),projectId:projectId!,revision};   // conserve la version de la copie de travail déjà connue
}
export async function cloudLatestRevision(projectId:string):Promise<number>{return latestRevision(projectId);}

/** Numéro de version de la copie de travail dans le cloud (0 = jamais enregistrée). */
export async function fetchWorkingMeta(projectId:string):Promise<{version:number;updatedAt:string|null;updatedBy:string|null}>{
  const db=supabase();
  let res=await db.from('nvstudio_projects').select('working_version,working_updated_at,working_updated_by').eq('id',projectId).maybeSingle();
  if(res.error&&/working_updated_by/.test(res.error.message)){
    // Migration « collaboration » pas encore installée : on lit sans le nom de la dernière personne.
    res=await db.from('nvstudio_projects').select('working_version,working_updated_at').eq('id',projectId).maybeSingle() as typeof res;
  }
  if(res.error){if(setupMissing(res.error.message))throw new CloudSetupError(SETUP_HELP);throw new Error('Lecture du cloud impossible : '+res.error.message);}
  const data=res.data as {working_version:number;working_updated_at:string|null;working_updated_by?:string|null}|null;
  if(!data)throw new Error('Cette visite n’existe plus dans le cloud.');
  return {version:data.working_version,updatedAt:data.working_updated_at??null,updatedBy:data.working_updated_by??null};
}

/**
 * Sauvegarde INSTANTANÉE : met à jour la copie de travail dans le cloud (en place, une ligne par visite).
 * Refuse (CloudConflictError) si une autre version a été enregistrée ailleurs depuis la dernière synchronisation de cet appareil.
 */
export type SaveResult=CloudLink&{updatedBy?:string};
export async function saveWorking(project:StudioProject,link:CloudLink|null,onProgress:ProgressHandler,takeover=false):Promise<SaveResult>{
  return saveWorkingImpl(project,link,onProgress,takeover);
}
/** Keep the editor associated with its original draft, even if this copy fails. */
export async function saveDetachedWorking(project:StudioProject,link:CloudLink|null,onProgress:ProgressHandler,onCreated:(link:CloudLink)=>void):Promise<SaveResult>{
  if(missingCloudMedia(project).length)throw new Error('Certains fichiers de cet espace sont indisponibles. Rouvre la visite et vérifie ses médias avant de la dupliquer.');
  return saveWorkingImpl(project,link,onProgress,false,onCreated);
}
async function saveWorkingImpl(project:StudioProject,link:CloudLink|null,onProgress:ProgressHandler,takeover=false,onDetachedCreated?:(link:CloudLink)=>void):Promise<SaveResult>{
  const db=supabase();
  const uid=await currentUserId();
  let projectId=link?.projectId;
  let expected:number;
  if(!projectId){
    const {data,error}=await db.from('nvstudio_projects').insert({name:project.name.slice(0,200)||'Visite'}).select('id').single();
    if(error||!data){
      if(error&&setupMissing(error.message))throw new CloudSetupError(SETUP_HELP);
      throw new Error('Création de la visite cloud impossible : '+(error?.message??'inconnue'));
    }
    projectId=data.id as string;expected=0;
    (onDetachedCreated??writeLink)({projectId,revision:0,version:0}); // un échec ultérieur ne crée jamais de doublon
  }else{
    const meta=await fetchWorkingMeta(projectId);
    if(link!.version===undefined){
      if(meta.version!==0)throw new CloudConflictError(meta.version);
      expected=0;
    }else{
      if(meta.version!==link!.version)throw new CloudConflictError(meta.version);
      expected=link!.version;
    }
  }
  const snapshot=cloneStructure(project);
  await uploadMedia(snapshot,projectId,uid,onProgress,!!onDetachedCreated);
  onProgress('Enregistrement…');
  const args={p_project:projectId,p_expected:expected,p_name:project.name.slice(0,200)||'Visite',p_snapshot:snapshot};
  let {data,error}=await db.rpc('nvstudio_save_working',{...args,p_takeover:takeover});
  if(error&&/p_takeover|Could not find the function|schema cache/i.test(error.message)){
    // Migration « collaboration » pas encore installée : on utilise la version simple de la fonction (travail seul).
    ({data,error}=await db.rpc('nvstudio_save_working',args));
  }
  if(error){
    const denied=writeDenied(error);if(denied)throw denied;
    if(/conflict/.test(error.message)){
      const meta=await fetchWorkingMeta(projectId);
      throw new CloudConflictError(meta.version);
    }
    if(setupMissing(error.message))throw new CloudSetupError(SETUP_HELP);
    if(/unknown_project/.test(error.message))throw new Error('Tu n’as plus accès à cette visite (accès retiré, ou visite supprimée). Tes modifications restent sur cet appareil.');
    throw new Error('Enregistrement cloud refusé : '+error.message);
  }
  const out=data as {version:number;updated_by?:string};
  return {projectId,revision:link?.revision??0,version:out.version,updatedBy:out.updated_by};
}

/** Works without opening the WebGL editor. Saves only the matched daytime media references. */
export async function replaceCloudPanoramaImages(
  projectId:string, files:readonly File[], approve:(names:string[])=>Promise<boolean>, onProgress:ProgressHandler
):Promise<number>{
  const db=supabase();
  const uid=await currentUserId();
  if(!files.length)return 0;
  if(files.length>20)throw new Error('Sélectionne 20 panoramas au maximum par envoi.');
  await Promise.all(files.map(assertReplacementPhoto));
  const {data,error}=await db.from('nvstudio_projects').select('name,working,working_version').eq('id',projectId).single();
  if(error||!data?.working||typeof data.working_version!=='number'||data.working_version<1)
    throw new Error('Aucune copie de travail accessible pour cette visite.');
  const snapshot=data.working as StudioProject;
  if(!Array.isArray(snapshot.scenes))throw new Error('La liste des panoramas est introuvable.');
  const matched=matchPanoramaReplacements(snapshot.scenes,files.map(file=>file.name));
  if(matched.some(scene=>scene.kind==='video360'||scene.video360DataUrl||scene.video360Url))
    throw new Error('Un fichier correspond à un panorama vidéo. Aucun panorama n’a été remplacé.');
  if(!await approve(matched.map(scene=>scene.name)))return 0;
  const urls=new Map<string,string>();
  for(let i=0;i<files.length;i++){
    const file=files[i];
    onProgress('Envoi des panoramas '+(i+1)+'/'+files.length+'…',{done:i+1,total:files.length});
    const path=uid+'/'+projectId+'/'+await sha256(file)+'.'+EXT[file.type];
    const {error:uploadError}=await withNetworkRetry(()=>db.storage.from(BUCKET).upload(path,file,{upsert:false,contentType:file.type}));
    if(uploadError&&!/already exists|duplicate|409/i.test(uploadError.message+' '+((uploadError as {statusCode?:string}).statusCode??'')))
      throw new Error('Panorama non envoyé : '+uploadError.message);
    await uploadPanoramaVariants(db,path,file);
    urls.set(matched[i].id,MEDIA_PREFIX+path);
  }
  const updated={...snapshot,scenes:keepSceneSettings(snapshot.scenes,urls)};
  const {error:saveError}=await db.rpc('nvstudio_save_working',{
    p_project:projectId,p_expected:data.working_version,p_name:data.name,p_snapshot:updated,p_takeover:true
  });
  if(saveError){
    const denied=writeDenied(saveError);if(denied)throw denied;
    if(/conflict/.test(saveError.message))throw new Error('La visite a été modifiée ailleurs. Aucun panorama n’a été remplacé.');
    throw new Error('Enregistrement refusé : '+saveError.message);
  }
  return files.length;
}

/** Chemins complets des objets d'un dossier du bucket (paginé, jamais tronqué). */
async function listStorageDirPaths(db:ReturnType<typeof supabase>,dir:string):Promise<Set<string>>{
  const out=new Set<string>();
  const PAGE=1000;
  for(let offset=0;;offset+=PAGE){
    const {data,error}=await db.storage.from(BUCKET).list(dir,{limit:PAGE,offset,sortBy:{column:'name',order:'asc'}});
    if(error)throw new Error(error.message);
    for(const item of data??[])if(item.name)out.add(dir+'/'+item.name);
    if(!data||data.length<PAGE)break;
  }
  return out;
}

export type PanoramaVariantRegenOps={
  /** Chemins complets des objets présents dans un dossier du bucket. */
  listExisting:(dir:string)=>Promise<ReadonlySet<string>>;
  /** Télécharge le maître (il n'est jamais ré-envoyé ni modifié). */
  downloadMaster:(path:string)=>Promise<Blob>;
  /** Envoie une variante à son chemin déduit (« déjà présent » est résolu par l'implémentation réelle). */
  uploadVariant:(path:string,blob:Blob)=>Promise<void>;
};
export type PanoramaVariantRegenFailure={fileName:string;message:string};
export type PanoramaVariantRegenResult={
  /** Maîtres distincts concernés. */
  total:number;
  /** Variantes effectivement créées. */
  created:number;
  /** Panoramas dont toutes les variantes existaient déjà (rien téléchargé, rien envoyé). */
  alreadyComplete:number;
  /** Panoramas sans variante utile : maître déjà léger, non-image, ou chemin non déductible. */
  skipped:number;
  /** Échecs par panorama : l'opération continue avec les autres. */
  failures:PanoramaVariantRegenFailure[];
};

/**
 * Fabrique les variantes légères (web 4096 + aperçu 2048 + vignette 640) de panoramas déjà
 * stockés, à partir de leurs maîtres. Même dérivation de chemins et mêmes
 * réglages que l'envoi (`panoramaVariantOf`, `makePanoramaVariant`) : le
 * viewer public les retrouve sans aucun champ ajouté aux projets.
 *
 * Idempotence : l'inventaire du bucket est lu d'abord ; une variante déjà
 * présente n'est ni retéléchargée ni ré-envoyée (le maître d'un panorama
 * complet n'est même pas téléchargé). Un second passage ne crée donc rien
 * et ne casse rien. Le maître n'est jamais envoyé : seuls les chemins de
 * variantes passent dans `uploadVariant`.
 */
export async function regeneratePanoramaVariantsForRefs(
  refs:readonly string[],
  ops:PanoramaVariantRegenOps,
  onProgress:ProgressHandler,
):Promise<PanoramaVariantRegenResult>{
  const paths=[...new Set(refs.filter(r=>r.startsWith(MEDIA_PREFIX)).map(r=>r.slice(MEDIA_PREFIX.length)))];
  const result:PanoramaVariantRegenResult={total:paths.length,created:0,alreadyComplete:0,skipped:0,failures:[]};
  if(!paths.length){onProgress('Aucun panorama du Cloud à régénérer.',{done:0,total:0});return result;}
  const existing=new Set<string>();
  const dirs=[...new Set(paths.map(p=>p.slice(0,p.lastIndexOf('/'))).filter(Boolean))];
  for(const dir of dirs){
    try{for(const p of await ops.listExisting(dir))existing.add(p);}
    catch{/* listage impossible : l'envoi en upsert:false tranchera (« déjà présent » = succès) */}
  }
  let done=0;
  onProgress('Régénération des versions légères 0/'+paths.length+'…',{done:0,total:paths.length});
  for(const masterPath of paths){
    try{
      const targets=([
        {width:PANORAMA_WEB_WIDTH,quality:PANORAMA_WEB_QUALITY,path:panoramaVariantOf(masterPath,'web')},
        {width:PANORAMA_STORED_PREVIEW_WIDTH,quality:PANORAMA_STORED_PREVIEW_QUALITY,path:panoramaVariantOf(masterPath,'preview')},
        {width:PANORAMA_THUMB_WIDTH,quality:PANORAMA_THUMB_QUALITY,path:panoramaVariantOf(masterPath,'thumb')},
      ]).filter((t):t is {width:number;quality:number;path:string}=>!!t.path);
      if(!targets.length){result.skipped++;continue;}
      const missing=targets.filter(t=>!existing.has(t.path));
      if(!missing.length){result.alreadyComplete++;continue;}
      const blob=await ops.downloadMaster(masterPath);
      if(!blob.type.startsWith('image/')){result.skipped++;continue;}
      let made=0;
      for(const target of missing){
        const variant=await makePanoramaVariant(blob,target.width,target.quality);
        if(!variant)continue;
        await ops.uploadVariant(target.path,variant);
        existing.add(target.path);
        made++;
      }
      if(made)result.created+=made;else result.skipped++;
    }catch(error){
      result.failures.push({fileName:masterPath.split('/').pop()||masterPath,message:error instanceof Error?error.message:String(error)});
    }finally{
      done++;
      onProgress('Régénération des versions légères '+done+'/'+paths.length+'…',{done,total:paths.length});
    }
  }
  return result;
}

/**
 * Régénère les versions légères des panoramas d'une visite DÉJÀ dans le Cloud
 * (envoyée avant le correctif de vitesse : seul le maître 8192 existe), sans
 * ouvrir l'éditeur WebGL. L'instantané n'est lu que pour ses références ; rien
 * n'est ré-enregistré : aucune révision créée, aucune copie de travail touchée,
 * le projet affiché dans l'éditeur n'est ni modifié ni marqué à enregistrer.
 * Seuls des fichiers variantes sont écrits dans le bucket, aux chemins déduits.
 */
export async function regenerateCloudPanoramaVariants(
  projectId:string,
  approve:(count:number)=>Promise<boolean>,
  onProgress:ProgressHandler,
):Promise<PanoramaVariantRegenResult|null>{
  const db=supabase();
  await currentUserId();
  let snapshot:StudioProject|null=null;
  const w=await db.from('nvstudio_projects').select('working,working_version').eq('id',projectId).maybeSingle();
  if(!w.error&&w.data&&(w.data.working_version as number)>0&&w.data.working)snapshot=w.data.working as StudioProject;
  if(!snapshot){
    const {data,error}=await db.from('nvstudio_revisions').select('snapshot').eq('project_id',projectId).order('revision',{ascending:false}).limit(1);
    if(error)throw new Error('Lecture de la visite impossible : '+error.message);
    snapshot=(data?.[0]?.snapshot as StudioProject|undefined)??null;
  }
  if(!snapshot||!Array.isArray(snapshot.scenes))throw new Error('La liste des panoramas est introuvable.');
  const refs=[...new Set(mediaSlots(snapshot).filter(s=>s.kind==='panorama').map(s=>s.get()).filter((v):v is string=>!!v&&v.startsWith(MEDIA_PREFIX)))];
  if(!refs.length)return {total:0,created:0,alreadyComplete:0,skipped:0,failures:[]};
  if(!await approve(refs.length))return null;
  const result=await regeneratePanoramaVariantsForRefs(refs,{
    listExisting:dir=>listStorageDirPaths(db,dir),
    downloadMaster:path=>downloadMediaWithRetry(path,()=>onProgress('Téléchargement d’un panorama… (nouvel essai)')),
    uploadVariant:async(path,blob)=>{
      const {error}=await withNetworkRetry(()=>db.storage.from(BUCKET).upload(path,blob,{upsert:false,contentType:'image/jpeg'}));
      // Un objet identique déjà présent (même chemin déduit) est un succès : on ne le réécrit jamais.
      if(error&&!/already exists|duplicate|409/i.test(error.message+' '+((error as {statusCode?:string}).statusCode??'')))
        throw new Error(error.message);
    },
  },onProgress);
  if(result.failures.length){
    throw new Error('Versions légères : '+result.created+' variante(s) créée(s), mais '+result.failures.length+' panorama(s) en échec — '
      +result.failures.map(f=>f.fileName+' ('+f.message+')').join(' · ')
      +'. Les autres panoramas sont traités ; relance l’action pour ne reprendre que les manquants.');
  }
  return result;
}

/** Télécharge un média du cloud avec délai maximal et nouveaux essais : une requête bloquée ne doit jamais figer toute l'ouverture. */
async function downloadMediaWithRetry(path:string,onRetry:()=>void,attempts=3,timeoutMs=60_000,cancelled?:()=>boolean):Promise<Blob>{
  let last='';
  for(let i=1;i<=attempts;i++){
    if(cancelled?.())throw new Error('Ouverture annulée.');
    let timer:ReturnType<typeof setTimeout>|undefined;
    try{
      const result=await Promise.race([
        supabase().storage.from(BUCKET).download(path),
        new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(new Error('délai dépassé')),timeoutMs);})
      ]);
      if(!result.error&&result.data)return result.data;
      last=result.error?.message??'média vide';
    }catch(err){last=err instanceof Error?err.message:String(err);}
    finally{if(timer)clearTimeout(timer);}
    if(i<attempts&&!cancelled?.())onRetry();
  }
  throw new Error('Impossible de récupérer un média du cloud après '+attempts+' essais : '+last+' ('+path.slice(-24)+'). Vérifie ta connexion puis rouvre la visite.');
}
/** Média du Cloud resté introuvable pendant l'ouverture d'un projet : son emplacement garde la référence d'origine. */
export type MissingCloudMedia={ref:string;fileName:string;kind:MediaKind};
/** Nom du fichier d'une référence `nvmedia:` (dernier segment du chemin de stockage). */
const mediaFileName=(ref:string)=>{const path=ref.slice(MEDIA_PREFIX.length);return path.split('/').pop()||path;};
/**
 * Télécharge les médias référencés d'un instantané, en petit pool borné.
 * Un média qui échoue ne fait plus échouer l'ensemble : il est absent de
 * `downloaded` et listé dans `missing` (dans l'ordre des références), pour que
 * l'ouverture se poursuive avec tous les autres médias.
 */
export async function downloadSnapshotMedia(
  refs:readonly string[],
  fetchOne:(ref:string,onRetry:()=>void)=>Promise<string>,
  onProgress:ProgressHandler,
  onReady?:(ref:string,data:string)=>void,
  cancelled?:()=>boolean,
):Promise<{downloaded:Map<string,string>;missing:string[]}>{
  const downloaded=new Map<string,string>();
  const failed=new Set<string>();
  let next=0,completed=0;
  onProgress('Préparation de '+refs.length+' médias du cloud…',{done:0,total:refs.length});
  const worker=async()=>{
    while(next<refs.length&&!cancelled?.()){
      const ref=refs[next++];
      try{const data=await fetchOne(ref,()=>onProgress('Chargement des médias '+completed+'/'+refs.length+'… (nouvel essai)',{done:completed,total:refs.length}));downloaded.set(ref,data);try{onReady?.(ref,data);}catch{/* an optional preview can never turn a valid master into a missing file */}}
      catch{failed.add(ref);}
      completed++;
      onProgress('Chargement des médias '+completed+'/'+refs.length+'…',{done:completed,total:refs.length});
    }
  };
  await Promise.all(Array.from({length:Math.min(3,refs.length)},()=>worker()));
  return {downloaded,missing:refs.filter(ref=>failed.has(ref))};
}
/**
 * Remplace les références `nvmedia:` d'un instantané par les vrais médias téléchargés.
 * Tolérance aux fichiers morts : un média irrécupérable après les essais prévus
 * ne bloque plus l'ouverture — son emplacement CONSERVE la référence `nvmedia:`
 * d'origine (l'élément reste présent et réparable dans l'éditeur, et
 * l'enregistrement ne tente pas de le ré-envoyer : seuls les médias `data:` sont
 * envoyés). Les fichiers concernés sont renvoyés dans `missingMedia`.
 */
/** The private bucket's optional light variants use one bounded attempt. A
 * slow/missing variant never delays restoration or replaces a master reference. */
async function openingVariantData(ref:string):Promise<string|undefined>{
  let timer:ReturnType<typeof setTimeout>|undefined;
  try{
    const result=await Promise.race([supabase().storage.from(BUCKET).download(ref.slice(MEDIA_PREFIX.length)),
      new Promise<null>(resolve=>{timer=setTimeout(()=>resolve(null),4500);})]);
    if(!result||result.error||!result.data||!result.data.type.startsWith('image/')||result.data.size>4_000_000)return;
    return await blobToDataUrl(result.data);
  }catch{return undefined;}finally{if(timer)clearTimeout(timer);}
}
async function hydrateSnapshot(snapshot:StudioProject,onProgress:ProgressHandler,opening?:OpeningOptions):Promise<{project:StudioProject;missingMedia:MissingCloudMedia[]}>{
  const slots=mediaSlots(snapshot).filter(s=>s.get()?.startsWith(MEDIA_PREFIX));
  const refs=[...new Set(slots.map(s=>s.get()!))];
  const kindByRef=new Map<string,MediaKind>();
  for(const slot of slots)if(!kindByRef.has(slot.get()!))kindByRef.set(slot.get()!,slot.kind);
  // The chosen entry and visible panoramas take the first three download slots.
  // Preview variants are a separate one-at-a-time lane with a fixed timeout.
  // The complete project is still returned only after all master references settle.
  const plan=openingPlan(snapshot,refs,opening?.spaceId);
  let finished=false;
  const cancelled=()=>finished||!!opening?.cancelled?.();
  const reporter=opening?.onPreview&&plan.initial?openingReporter(plan.initial,opening.onPreview,cancelled):undefined;
  if(reporter){
    reporter.emit();
    void (async()=>{
      if(!plan.entry||cancelled())return;
      const preview=openingVariant(plan.entry.dataUrl,'preview');
      if(preview){const data=await openingVariantData(preview);if(data&&!cancelled())reporter.showEntry(data);}
      for(const scene of plan.selected){
        if(cancelled())return;
        const thumb=openingVariant(scene.dataUrl,'thumb');
        if(thumb){const data=await openingVariantData(thumb);if(data)reporter.showTile(scene.id,data);}
        else if(scene.dataUrl.startsWith('data:image/')){
          // Local image variants are not requests. Limit the source used as an
          // instant tile to small images; all others keep a lightweight placeholder.
          if(scene.dataUrl.length<180_000)reporter.showTile(scene.id,scene.dataUrl);
        }
      }
    })().catch(()=>{/* Optional preview lane must not interrupt the master lane. */});
  }
  const {downloaded,missing}=await downloadSnapshotMedia(plan.prioritized,async(ref,onRetry)=>{
    const cached=mediaByRef.get(ref);
    if(cached)return cached;
    const blob=await downloadMediaWithRetry(ref.slice(MEDIA_PREFIX.length),onRetry,3,60_000,opening?.cancelled);
    const dataUrl=await blobToDataUrl(blob);
    mediaByRef.set(ref,dataUrl);
    return dataUrl;
  },onProgress,(ref,data)=>{if(reporter&&plan.entry?.dataUrl===ref)reporter.showEntry(data);if(reporter&&data.length<180_000)for(const sc of plan.selected)if(sc.dataUrl===ref)reporter.showTile(sc.id,data);},opening?.cancelled);
  finished=true;
  if(opening?.cancelled?.())throw new Error('Ouverture annulée.');
  if(reporter){
    clearOpeningThumbs();
    for(const tile of reporter.current().tiles){const scene=plan.selected.find(sc=>sc.id===tile.id);const master=scene&&(downloaded.get(scene.dataUrl)??scene.dataUrl);if(master&&tile.source)cacheOpeningThumb(master,tile.source);}
  }
  for(const slot of slots){
    const ref=slot.get()!;
    const value=downloaded.get(ref);
    if(value){slot.set(value);hydratedRef.set(value,ref);}
  }
  const missingMedia=missing.map(ref=>({ref,fileName:mediaFileName(ref),kind:kindByRef.get(ref)??'frame'}));
  if(missingMedia.length)
    onProgress('Visite ouverte, mais '+missingMedia.length+' média(s) introuvable(s) dans le Cloud : '+missingMedia.map(m=>m.fileName).join(', '),{done:refs.length,total:refs.length});
  onProgress('Vérification de la visite…');
  return {project:validateProject(snapshot),missingMedia};
}
/**
 * Médias Cloud dont l'emplacement, dans le projet affiché, garde encore la
 * référence `nvmedia:` d'origine : ce sont les fichiers introuvables au
 * chargement. Sert à l'alerte durable de l'éditeur et au marquage des éléments
 * concernés ; dès que l'utilisateur remplace le média, l'entrée disparaît.
 */
export function missingCloudMedia(project:StudioProject):MissingCloudMedia[]{
  const seen=new Map<string,MissingCloudMedia>();
  for(const slot of mediaSlots(project)){
    const value=slot.get();
    if(value?.startsWith(MEDIA_PREFIX)&&!seen.has(value))
      seen.set(value,{ref:value,fileName:mediaFileName(value),kind:slot.kind});
  }
  return [...seen.values()];
}
/** Ouvre la version la plus récente d'une visite : la copie de travail si elle existe, sinon la dernière révision. */
export async function openCloudProject(projectId:string,onProgress:ProgressHandler,opening?:OpeningOptions):Promise<{project:StudioProject;link:CloudLink;missingMedia:MissingCloudMedia[]}>{
  const db=supabase();
  let working:{working:unknown;working_version:number}|null=null;
  const w=await db.from('nvstudio_projects').select('working,working_version').eq('id',projectId).maybeSingle();
  if(!w.error&&w.data&&(w.data.working_version as number)>0&&w.data.working)working={working:w.data.working,working_version:w.data.working_version as number};
  if(working){
    // Fetch revision metadata concurrently, but do not abandon the media job on
    // an early metadata error (otherwise an old preview could outlive a retry).
    const revisionResult=latestRevision(projectId).then(revision=>({revision} as const),error=>({error} as const));
    const {project,missingMedia}=await hydrateSnapshot(working.working as StudioProject,onProgress,opening);
    const meta=await revisionResult;if('error' in meta)throw meta.error;
    return {project,missingMedia,link:{projectId,revision:meta.revision,version:working.working_version}};
  }
  const loaded=await loadFromCloud(projectId,onProgress,opening);
  return {project:loaded.project,missingMedia:loaded.missingMedia,link:{...loaded.link,version:0}};
}

export type CloudRevision={revision:number;created_at:string;name:string;scenes?:number;spaces?:number};
export async function listCloudRevisions(projectId:string):Promise<CloudRevision[]>{
  const {data,error}=await supabase().from('nvstudio_revisions')
    .select('revision,created_at,name').eq('project_id',projectId)
    .order('revision',{ascending:false}).limit(100);
  if(error)throw new Error('Historique des sauvegardes indisponible : '+error.message);
  const rows=(data??[]) as CloudRevision[];
  try{
    const st=await supabase().rpc('nvstudio_revision_stats',{p_project:projectId});
    if(!st.error){const by=new Map((st.data as {revision:number;scenes:number;spaces:number}[]).map(r=>[r.revision,r]));
      for(const r of rows){const s=by.get(r.revision);if(s){r.scenes=s.scenes;r.spaces=s.spaces;}}}
  }catch{/* fonction non installée : l'historique s'affiche sans les nombres */}
  return rows;
}
/** Restaure en lecture seule une révision immuable, sans modifier le cloud. */
export async function openCloudRevision(projectId:string,revision:number,onProgress:ProgressHandler):Promise<{project:StudioProject;link:CloudLink;missingMedia:MissingCloudMedia[]}>{
  const {data,error}=await supabase().from('nvstudio_revisions')
    .select('snapshot').eq('project_id',projectId).eq('revision',revision).maybeSingle();
  if(error)throw new Error('Lecture de la sauvegarde impossible : '+error.message);
  if(!data)throw new Error('Cette sauvegarde n’existe pas.');
  const {project,missingMedia}=await hydrateSnapshot(data.snapshot as StudioProject,onProgress);
  return {project,missingMedia,link:{projectId,revision,version:0}};
}

export async function loadFromCloud(projectId:string,onProgress:ProgressHandler,opening?:OpeningOptions):Promise<{project:StudioProject;link:CloudLink;missingMedia:MissingCloudMedia[]}>{
  const db=supabase();
  const {data,error}=await db.from('nvstudio_revisions').select('revision,snapshot').eq('project_id',projectId).order('revision',{ascending:false}).limit(1);
  if(error)throw new Error(error.message);
  const row=data?.[0];
  if(!row)throw new Error('Aucune révision pour cette visite.');
  const snapshot=row.snapshot as StudioProject;
  const {project,missingMedia}=await hydrateSnapshot(snapshot,onProgress,opening);
  return {project,missingMedia,link:{projectId,revision:row.revision}};
}

/* ---------- Travail à plusieurs (« lien privé ») ---------- */
export type Member={email:string;created_at:string;role?:'admin'|'collaborator';can_publish?:boolean};
const collabFriendly=(m:string)=>
  /write_control_not_manager/.test(m)?'Seul le propriétaire, ou la personne qui a la main, peut la transmettre.':
  /write_control_conflict/.test(m)?'La main vient de changer ailleurs. Réessaie.':
  /write_control_not_participant/.test(m)?'Cette personne n’a pas accès à la visite : invite-la d’abord.':
  /not_admin/.test(m)?'Seuls les administrateurs peuvent changer les droits.':
  /not_owner/.test(m)?'Seul un administrateur peut choisir qui enregistre.':
  /invalid_email/.test(m)?'Adresse e-mail non valide.':
  /nvstudio_add_member|nvstudio_remove_member|nvstudio_members|schema cache|Could not find the function|does not exist/i.test(m)?
    'Le travail à plusieurs n’est pas encore installé : exécute le fichier SQL « 20261110030000_nvstudio_collaboration » dans Supabase.':m;
export async function listMembers(projectId:string):Promise<Member[]>{
  let res=await supabase().from('nvstudio_members').select('email,created_at,role,can_publish').eq('project_id',projectId).order('created_at',{ascending:true});
  if(res.error&&/can_publish|role/.test(res.error.message)){
    res=await supabase().from('nvstudio_members').select('email,created_at').eq('project_id',projectId).order('created_at',{ascending:true}) as typeof res;
  }
  if(res.error)throw new Error(collabFriendly(res.error.message));
  return (res.data??[]) as Member[];
}
export async function addMember(projectId:string,email:string,includeSpaces=true){
  let {error}=await supabase().rpc('nvstudio_invite_member',{p_project:projectId,p_email:email,p_include_spaces:includeSpaces});
  if(error&&/nvstudio_invite_member|Could not find the function|schema cache/i.test(error.message)){
    ({error}=await supabase().rpc('nvstudio_add_member',{p_project:projectId,p_email:email}));
  }
  if(error)throw new Error(collabFriendly(error.message));
}
/** Qui a la main pour enregistrer ? (contrôle côté Cloud : voir nvstudio_write_control) */
export type WriteState={projectId:string;holderEmail:string|null;revision:number;ownerEmail:string;myEmail:string;isOwner:boolean;isAdmin?:boolean;canWrite:boolean;canManage:boolean;participants:{email:string;owner:boolean;role?:'admin'|'collaborator'}[]};
export async function getWriteState(projectId:string):Promise<WriteState|null>{
  const {data,error}=await supabase().rpc('nvstudio_write_state',{p_project:projectId});
  if(error){
    if(/Could not find the function|schema cache|does not exist/i.test(error.message))return null; // contrôle non installé : tout le monde peut enregistrer
    throw new Error(collabFriendly(error.message));
  }
  return data as WriteState;
}
/** email = nouvelle personne qui a la main ; null = personne en particulier (réservé au propriétaire). */
export async function setWriteHolder(projectId:string,email:string|null,expectedRevision:number):Promise<WriteState>{
  const {data,error}=await supabase().rpc('nvstudio_set_write_holder',{p_project:projectId,p_email:email,p_expected:expectedRevision});
  if(error)throw new Error(collabFriendly(error.message));
  return data as WriteState;
}
/** Droits d'une personne invitée : « admin » (choisit qui enregistre, gère les droits) ou « collaborateur ». */
export async function setMemberRole(projectId:string,email:string,role:'admin'|'collaborator'):Promise<WriteState>{
  const {data,error}=await supabase().rpc('nvstudio_set_member_role',{p_project:projectId,p_email:email,p_role:role});
  if(error)throw new Error(/Could not find the function|schema cache/i.test(error.message)?'Les rôles ne sont pas encore activés : exécute le fichier SQL « 20261113130000_nvstudio_admin_roles » dans Supabase.':collabFriendly(error.message));
  return data as WriteState;
}
/** Droit de publier (mettre à jour les liens publics) pour une personne invitée : réservé au propriétaire et aux administrateurs. */
export async function setMemberPublish(projectId:string,email:string,canPublish:boolean):Promise<void>{
  const {error}=await supabase().rpc('nvstudio_set_member_publish',{p_project:projectId,p_email:email,p_can_publish:canPublish});
  if(error)throw new Error(/Could not find the function|schema cache/i.test(error.message)?'Le droit de publication n’est pas encore activé sur ton Cloud : migration « 20261130100000_nvstudio_publish_rights_project_bound ».':collabFriendly(error.message));
}
export type CloudSpace={project_id:string;space_id:string;name:string;panorama_count:number};
export async function listCloudSpaces():Promise<CloudSpace[]>{
  const {data,error}=await supabase().rpc('nvstudio_project_spaces');
  if(error){
    if(/Could not find the function|schema cache|does not exist/i.test(error.message))return [];
    throw new Error(error.message);
  }
  return (data??[]) as CloudSpace[];
}
/** Supprime définitivement une visite du Cloud (propriétaire uniquement). Nécessite la migration nvstudio_delete_project. */
export async function deleteCloudProject(projectId:string){
  const {error}=await supabase().rpc('nvstudio_delete_project',{p_project:projectId});
  if(!error)return;
  if(/not_owner/i.test(error.message))throw new Error('Seul le propriétaire de la visite peut la supprimer.');
  if(/Could not find the function|schema cache|does not exist/i.test(error.message))
    throw new Error('La suppression n’est pas encore activée sur votre Cloud : exécutez la migration 20261119140000_nvstudio_delete_project.sql dans le SQL Editor Supabase.');
  throw new Error(error.message);
}
export async function removeMember(projectId:string,email:string){
  const {error}=await supabase().rpc('nvstudio_remove_member',{p_project:projectId,p_email:email});
  if(error)throw new Error(collabFriendly(error.message));
}
/**
 * Crée le compte (e-mail + mot de passe) de la personne invitée. Un client TEMPORAIRE est utilisé : la session du propriétaire
 * n'est pas touchée et le mot de passe n'est jamais enregistré par le Studio (il part uniquement vers Supabase).
 * 'created' = compte actif ; 'confirm' = la personne doit d'abord confirmer son adresse (e-mail envoyé par Supabase) ;
 * 'exists' = un compte existe déjà avec cette adresse (son mot de passe actuel reste valable).
 */
export async function createCollaboratorAccount(email:string,password:string):Promise<'created'|'confirm'|'exists'|'disabled'>{
  const {url,key}=cloudEndpoint();
  const temp=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:'nvstudio-invite-temp'}});
  const {data,error}=await temp.auth.signUp({email,password,options:{emailRedirectTo:window.location.origin+window.location.pathname}});
  if(error){
    if(/already registered|already been registered/i.test(error.message))return 'exists';
    // Inscriptions fermées : l'adresse est quand même autorisée sur la visite ; le compte doit être créé dans Supabase.
    if(/signups? not allowed|signup.*disabled|not allowed for this instance/i.test(error.message))return 'disabled';
    throw new Error(error.message);
  }
  if(data.user&&Array.isArray(data.user.identities)&&data.user.identities.length===0)return 'exists';
  return data.session?'created':'confirm';
}

/** Nom actuellement enregistré dans le Cloud pour une visite (sert au garde-fou « ce projet n'est pas celui lié à ce lien »). */
export async function cloudProjectName(projectId:string):Promise<string|null>{
  const {data,error}=await supabase().from('nvstudio_projects').select('name').eq('id',projectId).maybeSingle();
  if(error||!data)return null;
  return typeof data.name==='string'?data.name:null;
}
/** Deux noms de visite désignent-ils le même projet ? Casse, accents et espaces ignorés. */
export const sameProjectName=(a:string,b:string)=>{
  const n=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
  return n(a)===n(b);
};

/** Identifiants des visites qui ont un lien public actif (facultatif : vide si la lecture est refusée). */
export async function listActivePublicationIds():Promise<Set<string>>{
  const {data,error}=await supabase().from('nvstudio_publications').select('project_id').is('revoked_at',null);
  if(error)return new Set();
  return new Set((data??[]).map(r=>r.project_id as string));
}
