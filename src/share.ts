import {assertNovaAIPublicationAllowed,requiresNovaAIReview} from './novaAIDraftPolicy';
import {supabase,saveToCloud,cloudLatestRevision,writeLink,type CloudLink} from './cloud';
import type {StudioProject} from './storage';
import type {ProgressHandler} from './progress';

/**
 * Liens publics à durée limitée. L'expiration est calculée et vérifiée par la base de données
 * (fonctions nvstudio_create_share / nvstudio_get_share) : le navigateur ne peut pas la contourner.
 */
export const SHARE_DAYS=[3,5,7,10] as const;
export type ShareDays=typeof SHARE_DAYS[number];
export type ShareRow={id:string;token:string;revision:number;days:number;created_at:string;expires_at:string;revoked_at:string|null};
export type ShareStatus='active'|'expired'|'revoked';

export const shareStatus=(row:Pick<ShareRow,'expires_at'|'revoked_at'>,now=Date.now()):ShareStatus=>
  row.revoked_at?'revoked':new Date(row.expires_at).getTime()<=now?'expired':'active';

/** Adresse publique. Sur un déploiement Vercel de test (protégé), on utilise l'adresse de production. */
export function shareUrl(token:string):string{
  const host=window.location.hostname;
  const base=host.endsWith('.vercel.app')?'https://novavisio-studio.vercel.app/':new URL('./',window.location.href).toString();
  return base+'share.html?t='+encodeURIComponent(token);
}

/** Adresse du Studio (celle à donner à une personne invitée). */
export function studioUrl():string{
  const host=window.location.hostname;
  return host.endsWith('.vercel.app')?'https://novavisio-studio.vercel.app/':new URL('./',window.location.href).toString();
}

const friendly=(message:string)=>
  /nvstudio_publish|nvstudio_unpublish|nvstudio_publications/i.test(message)?'La publication n’est pas encore activée sur le serveur : c’est une installation unique à faire dans Supabase (fichier « 20261110040000_nvstudio_publication »).':
  /not_owner/.test(message)?'Tu n’as pas le droit de publier cette visite : demande au propriétaire ou à un administrateur de te donner le droit de publication (écran « Partage », bouton « Inviter une personne »).':
  /not_authenticated/.test(message)?'Connecte-toi d’abord.':
  /unknown_revision/.test(message)?'Cette révision n’existe pas dans le cloud.':
  /invalid_duration/.test(message)?'Durée non autorisée (3, 5, 7 ou 10 jours).':
  /nvstudio_(create|get|revoke)_share|schema cache|Could not find the function/i.test(message)?
    'Les liens temporaires ne sont pas encore activés sur le serveur : c’est une installation unique à faire dans Supabase (fichier « 20261110010000_nvstudio_share_links »).':
  message;

/**
 * Enregistre une nouvelle révision. Si le cloud en contient déjà de plus récentes que la copie locale (autre fenêtre, autre appareil),
 * l'action explicite « Publier » / « Créer un lien » ajoute simplement la révision suivante : les révisions existantes restent
 * dans l'historique, rien n'est écrasé ni supprimé.
 */
async function saveRebased(project:StudioProject,link:CloudLink|null,onProgress:ProgressHandler):Promise<CloudLink>{
  let current=link;
  // Plusieurs enregistrements simultanés (publication + actualisation auto, double clic, autre appareil) peuvent viser le même
  // numéro de révision : on relit le dernier numéro et on ajoute la suivante, sans rien écraser.
  for(let attempt=0;;attempt++){
    if(current){
      if(project.publicScope?.masterId===current.projectId)throw Error('Le lien du projet complet ne peut pas servir à un espace.');
      // Re-check the exact base revision on every retry. A concurrent reassociation
      // must not turn a late publication into an overwrite of another space.
      const {data,error}=await supabase().from('nvstudio_revisions').select('scope:snapshot->publicScope')
        .eq('project_id',current.projectId).eq('revision',current.revision).maybeSingle();
      if(error)throw Error('Impossible de vérifier le périmètre de la publication.');
      const origin=data?.scope;
      if(origin&&(!project.publicScope||typeof origin!=='object'||!('masterId' in origin)||!('spaceId' in origin)||origin.masterId!==project.publicScope.masterId||origin.spaceId!==project.publicScope.spaceId))
        throw Error('Ce lien appartient à un autre espace. Aucune publication.');
    }
    try{return await saveToCloud(project,current,onProgress);}
    catch(err){
      const msg=err instanceof Error?err.message:'';
      const m=/révision (\d+) alors que cette copie/.exec(msg);
      if(m&&current&&attempt<4){current={...current,revision:Number(m[1])};continue;}
      if(current&&attempt<4&&/duplicate key|nvstudio_revisions_project_id_revision_key/i.test(msg)){
        current={...current,revision:await cloudLatestRevision(current.projectId)};continue;
      }
      throw err;
    }
  }
}

export async function createShareLink(project:StudioProject,link:CloudLink|null,days:ShareDays,onProgress:ProgressHandler,storeMasterLink=true):Promise<{link:CloudLink;token:string;expires_at:string}>{
  assertNovaAIPublicationAllowed(project);
  // 1) La visite telle qu'elle est maintenant est enregistrée dans le cloud (nouvelle révision, rien n'est écrasé).
  const saved=await saveRebased(project,link,onProgress);
  // On mémorise tout de suite le lien local ↔ cloud : si la création du lien échoue (ex. fonctions SQL pas encore installées),
  // la prochaine tentative ajoute une révision à la MÊME visite au lieu d'en créer une seconde en double.
  if(storeMasterLink)writeLink(saved);
  // 2) Le lien pointe sur CETTE révision : les modifications ultérieures ne changent pas ce qu'il montre.
  onProgress('Création du lien…');
  const {data,error}=await supabase().rpc('nvstudio_create_share',{p_project:saved.projectId,p_revision:saved.revision,p_days:days});
  if(error)throw new Error(friendly(error.message));
  const res=data as {token:string;expires_at:string};
  return {link:saved,token:res.token,expires_at:res.expires_at};
}
export async function listShares(projectId:string):Promise<ShareRow[]>{
  const {data,error}=await supabase().from('nvstudio_shares')
    .select('id,token,revision,days,created_at,expires_at,revoked_at').eq('project_id',projectId).order('created_at',{ascending:false});
  if(error)throw new Error(friendly(error.message));
  return (data??[]) as ShareRow[];
}
export async function revokeShare(id:string){
  const {error}=await supabase().rpc('nvstudio_revoke_share',{p_share:id});
  if(error)throw new Error(friendly(error.message));
}

/* ---------- Lien permanent (publication) ---------- */
export type Publication={token:string;published_revision:number;published_at:string;revoked_at:string|null};
export const publicationActive=(p:Publication|null)=>!!p&&!p.revoked_at;

export async function getPublication(projectId:string):Promise<Publication|null>{
  const {data,error}=await supabase().from('nvstudio_publications').select('token,published_revision,published_at,revoked_at').eq('project_id',projectId).maybeSingle();
  if(error)throw new Error(friendly(error.message));
  return (data as Publication|null)??null;
}
/** Enregistre la visite telle qu'elle est maintenant (nouvelle révision) puis fait pointer l'adresse permanente dessus. */
export async function publishPermanent(project:StudioProject,link:CloudLink|null,onProgress:ProgressHandler,storeMasterLink=true):Promise<{link:CloudLink;publication:Publication}>{
  assertNovaAIPublicationAllowed(project);
  const saved=await saveRebased(project,link,onProgress);
  if(storeMasterLink)writeLink(saved);
  onProgress('Publication…');
  const {data,error}=await supabase().rpc('nvstudio_publish',{p_project:saved.projectId,p_revision:saved.revision});
  if(error)throw new Error(friendly(error.message));
  const out=data as {token:string;published_at:string;revision:number};
  // Ne jamais annoncer une publication réussie sans lecture de contrôle côté serveur.
  // L'adresse permanente (intégrée une seule fois dans NovaTour) doit rester stable.
  const confirmed=await getPublication(saved.projectId);
  if(!confirmed||confirmed.revoked_at||confirmed.published_revision!==saved.revision||confirmed.token!==out.token){
    throw new Error('La publication n’a pas pu être vérifiée. La version affichée dans NovaTour n’est pas confirmée.');
  }
  return {link:saved,publication:confirmed};
}
/**
 * Publie automatiquement après un enregistrement manuel, uniquement si le lien
 * permanent est actuellement actif. N'active jamais une publication arrêtée,
 * ne crée aucun nouveau lien et ne touche pas aux liens temporaires.
 */
export async function refreshActivePublication(
  project:StudioProject,link:CloudLink|null,onProgress:ProgressHandler
):Promise<{link:CloudLink;publication:Publication}|null>{
  if(requiresNovaAIReview(project)||!link)return null;
  const existing=await getPublication(link.projectId);
  if(!publicationActive(existing))return null;
  return publishPermanent(project,link,onProgress,false);
}
/** Mise à jour automatique du lien permanent à chaque enregistrement (activée par défaut ; ne touche jamais aux liens temporaires). */
export const autoPublishOn=():boolean=>{try{return localStorage.getItem('nvstudio-autopublish')!=='0';}catch{return true;}};
export const setAutoPublish=(on:boolean)=>{try{localStorage.setItem('nvstudio-autopublish',on?'1':'0');}catch{/* stockage indisponible */}};
export async function unpublish(projectId:string){
  const {error}=await supabase().rpc('nvstudio_unpublish',{p_project:projectId});
  if(error)throw new Error(friendly(error.message));
}

/**
 * Petit fichier index.html à envoyer UNE SEULE FOIS dans NovaTour : il affiche la visite publiée depuis le Studio.
 * Ensuite, « Publier » dans le Studio met à jour ce que voient les visiteurs, sans renvoyer de dossier.
 * Un seul fichier, sans dépendance : il fonctionne aussi derrière un lien signé temporaire.
 */
/**
 * A single-file wrapper for Scaleway / NovaVisio. When an intro exists,
 * its iframe is requested at the very first HTML paint, BEFORE the Studio
 * visitor loads or downloads any panorama. The tour is prepared underneath.
 * No private media or credentials are embedded in this wrapper.
 */
export function wrapperHtml(url:string,title:string,introUrl='',duration=6):string{
  const esc=(v:string)=>v.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const validIntro=(()=>{try{const u=new URL(introUrl);return u.protocol==='https:'?u.href:'';}catch{return '';}})();
  const validatedDuration=Math.max(2,Math.min(60,Number.isFinite(duration)?duration:6));
  const viewerUrl=new URL(url);
  if(validIntro)viewerUrl.searchParams.set('external_intro','1');
  const source=viewerUrl.href;
  const introMarkup=validIntro?`
<div id="nv-intro-layer" aria-label="Introduction de la visite">
  <iframe id="nv-intro" src="${esc(validIntro)}" title="Introduction" allow="autoplay; fullscreen" referrerpolicy="strict-origin-when-cross-origin" sandbox="allow-scripts allow-same-origin allow-forms allow-popups"></iframe>
</div>`:'';
  const introScript=validIntro?`<script>
(function(){
  var tour=document.getElementById('nv-visit');
  var layer=document.getElementById('nv-intro-layer');
  // Le lecteur est préchargé derrière la vidéo. Le délai est strict,
  // même si les panoramas volumineux n'ont pas terminé leur chargement.
  var duration=${validatedDuration*1000};
  var fade=Math.min(350,duration/4);
  setTimeout(function(){layer.classList.add('nv-intro-done');},duration-fade);
  setTimeout(function(){layer.remove();},duration);
})();
</script>`:'';
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#07131c">
<title>${esc(title)}</title>
<link rel="preconnect" href="${esc(viewerUrl.origin)}">
${validIntro?'<link rel="preconnect" href="'+esc(new URL(validIntro).origin)+'">':''}
<style>
  html,body{margin:0;height:100%;height:100dvh;background:#07131c;overflow:hidden}
  #nv-visit{position:fixed;inset:0;width:100%;height:100%;border:0}
  #nv-intro-layer{position:fixed;inset:0;z-index:20;background:#07131c;transition:opacity .4s ease}
  #nv-intro{width:100%;height:100%;border:0}
  #nv-intro-layer.nv-intro-done{opacity:0;pointer-events:none}
</style>
</head>
<body>
${introMarkup}
<iframe id="nv-visit" src="${esc(source)}" title="${esc(title)}" allow="fullscreen; autoplay; accelerometer; gyroscope; magnetometer; xr-spatial-tracking" allowfullscreen referrerpolicy="no-referrer"></iframe>
${introScript}
</body>
</html>
`;
}
