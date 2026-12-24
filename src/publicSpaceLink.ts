import {cloudLatestRevision,readLink,supabase,type CloudLink} from './cloud';
import type {StudioProject} from './storage';
import {getPublication,publicationActive,type Publication} from './share';

/** The scope is bound to the master Cloud UUID, not a copied space UUID or display name. */
export type PublicScope={masterId:string;spaceId:string};
const marker=(masterId:string,spaceId:string):PublicScope=>({masterId,spaceId});
const equalScope=(a:unknown,b:PublicScope)=>!!a&&typeof a==='object'&&'masterId' in a&&'spaceId' in a&&a.masterId===b.masterId&&a.spaceId===b.spaceId;
export const scopeCacheKey=(masterId:string,spaceId:string)=>'nvstudio-public-space-v2:'+encodeURIComponent(masterId)+':'+encodeURIComponent(spaceId);
export function scopeSnapshot(project:StudioProject,masterId:string,spaceId:string):StudioProject{
  return {...project,publicScope:marker(masterId,spaceId)};
}
export function localPublicSpaceLink(masterId:string|undefined,spaceId:string):CloudLink|null{
  if(!masterId)return null;
  try{
    const v=JSON.parse(localStorage.getItem(scopeCacheKey(masterId,spaceId))||'null');
    return v&&typeof v.projectId==='string'&&v.projectId!==masterId&&Number.isInteger(v.revision)?v:null;
  }catch{return null;}
}
export function rememberPublicSpaceLink(masterId:string,spaceId:string,link:CloudLink){
  if(!masterId||link.projectId===masterId)throw new Error('Un espace ne peut pas utiliser le lien du projet complet.');
  const key=scopeCacheKey(masterId,spaceId);
  for(let i=0;i<localStorage.length;i++){
    const other=localStorage.key(i);
    if(!other||other===key||!other.startsWith('nvstudio-public-space-v2:'))continue;
    let value:unknown;try{value=JSON.parse(localStorage.getItem(other)||'null');}catch{continue;}
    if(value&&typeof value==='object'&&'projectId' in value&&value.projectId===link.projectId)
      throw Error('Ce lien est déjà associé à un autre espace sur cet appareil.');
  }
  localStorage.setItem(key,JSON.stringify(link));
}
export function hasLegacyPublicSpaceLink(spaceId:string):boolean{
  try{return !!localStorage.getItem('nvstudio-space-cloud-v1:public:'+spaceId);}catch{return false;}
}
const sameSceneSet=(a:unknown,b:StudioProject['scenes'])=>{
  if(!Array.isArray(a))return false;
  const ids=a.map(s=>s?.id);
  return ids.length===b.length&&new Set(ids).size===ids.length&&b.every(s=>ids.includes(s.id));
};
async function latestScope(projectId:string,revision:number):Promise<unknown>{
  const {data,error}=await supabase().from('nvstudio_revisions').select('scope:snapshot->publicScope').eq('project_id',projectId).eq('revision',revision).maybeSingle();
  if(error)throw Error('Impossible de vérifier l’identité du lien de cet espace.');
  return data?.scope??null;
}
/** Find the scoped child using the revision metadata (works on another browser).
 * A legacy local ID alone is never sufficient. Multiple children fail closed. */
export class UnverifiedCachedScopeError extends Error{constructor(){super('Une association locale existe sans périmètre Cloud vérifié. Réassocie explicitement le lien avant de publier.');this.name='UnverifiedCachedScopeError';}}
export class AmbiguousPublicScopeError extends Error{
  constructor(public readonly links:CloudLink[]){super('Plusieurs liens sont associés à cet espace. Choisis explicitement le lien à utiliser ; aucun ne sera modifié automatiquement.');this.name='AmbiguousPublicScopeError';}
}
const choiceKey=(masterId:string,spaceId:string)=>'nvstudio-public-space-choice-v1:'+encodeURIComponent(masterId)+':'+encodeURIComponent(spaceId);
export type ScopedPublicationChoice={link:CloudLink;publication:Publication};
async function scopedChildren(masterId:string,spaceId:string):Promise<CloudLink[]>{
  const {data,error}=await supabase().rpc('nvstudio_find_public_scope',{p_master:masterId,p_space:spaceId});
  if(error||!Array.isArray(data))throw Error('Impossible de vérifier le lien public propre à cet espace. Réessaie avant de publier.');
  const ids=new Set<string>();
  return data.map(row=>{
    if(typeof row.child_project_id!=='string'||row.child_project_id===masterId||ids.has(row.child_project_id)||!Number.isInteger(row.latest_revision)||row.latest_revision<1||row.latest_master_id!==masterId||row.latest_space_id!==spaceId)throw Error('Ce lien appartient à un autre projet ou espace.');
    ids.add(row.child_project_id);return {projectId:row.child_project_id,revision:row.latest_revision};
  });
}
function readExplicitChoice(masterId:string,spaceId:string):{projectId:string;token:string}|null{
  try{const c=JSON.parse(localStorage.getItem(choiceKey(masterId,spaceId))||'null');return c&&typeof c.projectId==='string'&&typeof c.token==='string'&&/^[a-f0-9]{64}$/i.test(c.token)?c:null;}catch{return null;}
}
// A server-verified durable binding identifies the public HTML already delivered.
// It takes precedence over stale browser associations; reading it never republishes.
async function boundPublication(masterId:string,spaceId:string):Promise<ScopedPublicationChoice|null>{
  const {data,error}=await supabase().rpc('nvstudio_find_bound_public_scope',{p_master:masterId,p_space:spaceId});
  if(error){
    // Compatibility with deployments that have not installed the optional binding migration.
    if(error.code==='PGRST202'||error.code==='42883')return null;
    throw Error('Impossible de vérifier l’association permanente. Aucune publication automatique.');
  }
  if(!Array.isArray(data)||data.length>1)throw Error('Association permanente ambiguë.');
  if(!data.length)return null;
  const r=data[0];
  if(typeof r.child_project_id!=='string'||r.child_project_id===masterId||r.latest_master_id!==masterId||r.latest_space_id!==spaceId||!Number.isInteger(r.latest_revision)||r.latest_revision<1||typeof r.verified_token!=='string'||!/^[a-f0-9]{64}$/i.test(r.verified_token))throw Error('Association permanente invalide.');
  const publication=await getPublication(r.child_project_id);
  if(!publication||!publicationActive(publication)||publication.token!==r.verified_token||!Number.isInteger(publication.published_revision)||publication.published_revision<1||publication.published_revision>r.latest_revision)throw Error('L’adresse permanente vérifiée a changé.');
  return {link:{projectId:r.child_project_id,revision:r.latest_revision},publication};
}
export async function resolvePublicSpaceLink(masterId:string,spaceId:string):Promise<CloudLink|null>{
  if(!masterId)return null;
  const bound=await boundPublication(masterId,spaceId);
  if(bound){
    if(readLink()?.projectId!==masterId)throw Error('Le projet actif a changé.');
    // Owner-approved authoritative binding, not a match inferred from a title.
    rememberPublicSpaceLink(masterId,spaceId,bound.link);
    localStorage.setItem(choiceKey(masterId,spaceId),JSON.stringify({projectId:bound.link.projectId,token:bound.publication.token}));
    return bound.link;
  }
  const children=await scopedChildren(masterId,spaceId),cached=localPublicSpaceLink(masterId,spaceId);
  let link:CloudLink|undefined;
  const chosen=readExplicitChoice(masterId,spaceId);
  if(children.length>1){
    link=chosen?children.find(row=>row.projectId===chosen.projectId):undefined;
    if(!link)throw new AmbiguousPublicScopeError(children);
    // A stored explicit choice must still be active and scoped on every read;
    // never reactivate a stopped link, select a different candidate, or fall back.
    const pub=await getPublication(link.projectId);
    if(!publicationActive(pub)||pub?.token!==chosen?.token)throw new AmbiguousPublicScopeError(children);
  }else{
    link=children[0];
    if(chosen&&link?.projectId!==chosen.projectId)throw Error('Le lien choisi a changé ou n’existe plus. Aucune publication automatique.');
    if(chosen&&link){const pub=await getPublication(link.projectId);if(!publicationActive(pub)||pub?.token!==chosen.token)throw new AmbiguousPublicScopeError(children);}
  }
  if(!link){if(cached)throw new UnverifiedCachedScopeError();return null;}
  if(cached&&cached.projectId!==link.projectId)throw Error('Deux associations de lien différentes ont été trouvées. Aucune publication automatique.');
  rememberPublicSpaceLink(masterId,spaceId,link);return link;
}
/** Read active permanent addresses only after the server verified the space identity. */
export async function listScopedPublicationChoices(masterId:string,spaceId:string):Promise<ScopedPublicationChoice[]>{
  const bound=await boundPublication(masterId,spaceId);
  if(bound)return [bound];
  const links=await scopedChildren(masterId,spaceId);
  const items=await Promise.all(links.map(async link=>({link,publication:await getPublication(link.projectId)})));
  return items.filter((x):x is ScopedPublicationChoice=>!!x.publication&&publicationActive(x.publication)&&/^[a-f0-9]{64}$/i.test(x.publication.token)&&Number.isInteger(x.publication.published_revision)&&x.publication.published_revision>0&&x.publication.published_revision<=x.link.revision);
}
/** Only call after a human selects an exact address and accepts that future
 * auto-updates can target it. Persists an editor-device choice, never changes
 * a Cloud row, revokes a token or creates/publishes anything. */
export async function verifyScopedPublicationChoice(masterId:string,spaceId:string,expected:ScopedPublicationChoice,stillCurrent:()=>boolean=()=>true):Promise<ScopedPublicationChoice>{
  if(readLink()?.projectId!==masterId)throw Error('Le projet actif a changé.');
  const choices=await listScopedPublicationChoices(masterId,spaceId);
  const chosen=choices.find(x=>x.link.projectId===expected.link.projectId&&x.publication.token===expected.publication.token&&x.publication.published_revision===expected.publication.published_revision&&x.link.revision===expected.link.revision);
  if(!chosen||!stillCurrent()||readLink()?.projectId!==masterId)throw Error('Ce lien a changé : aucune opération effectuée. Réessaie.');
  return chosen;
}
export async function chooseScopedPublication(masterId:string,spaceId:string,expected:ScopedPublicationChoice,stillCurrent:()=>boolean=()=>true):Promise<CloudLink>{
  const chosen=await verifyScopedPublicationChoice(masterId,spaceId,expected,stillCurrent);
  rememberPublicSpaceLink(masterId,spaceId,chosen.link);
  localStorage.setItem(choiceKey(masterId,spaceId),JSON.stringify({projectId:chosen.link.projectId,token:chosen.publication.token}));
  return chosen.link;
}

/** Explicitly recover a pre-existing permalink without modifying its content.
 * Reject foreign scope markers, master links, and a different set of panoramas. */
export async function verifyExistingSpaceLink(url:string,masterId:string,spaceId:string,project:StudioProject):Promise<CloudLink>{
  if(readLink()?.projectId!==masterId)throw Error('Le projet actif a changé.');
  let token:string;
  try{const parsed=new URL(url.trim());if(parsed.pathname!=='/share.html'||parsed.protocol!=='https:'||parsed.hostname!=='novavisio-studio.vercel.app')throw Error();token=parsed.searchParams.get('t')??'';if(!/^[a-f0-9]{64}$/i.test(token))throw Error();}catch{throw Error('Colle le lien permanent NovaStudio complet.');}
  const {data,error}=await supabase().from('nvstudio_publications').select('project_id,published_revision,revoked_at').eq('token',token).maybeSingle();
  if(error||!data||data.revoked_at)throw Error('Lien introuvable, arrêté ou non accessible à ce compte.');
  const id=String(data.project_id);
  if(id===masterId)throw Error('Ce lien est celui du projet complet. Pour l’espace, crée son propre lien.');
  const {data:rev,error:revError}=await supabase().from('nvstudio_revisions').select('scenes:snapshot->scenes,scope:snapshot->publicScope').eq('project_id',id).eq('revision',data.published_revision).maybeSingle();
  if(revError||!rev||!sameSceneSet(rev.scenes,project.scenes))throw Error('Ce lien ne contient pas exactement les panoramas de cet espace.');
  if(rev.scope&&!equalScope(rev.scope,marker(masterId,spaceId)))throw Error('Ce lien est déjà lié à un autre espace.');
  const revision=await cloudLatestRevision(id);
  const origin=await latestScope(id,revision);
  if(origin&&!equalScope(origin,marker(masterId,spaceId)))throw Error('Ce lien est déjà lié à un autre espace.');
  const pub=await getPublication(id);
  if(!publicationActive(pub)||pub?.token!==token||pub.published_revision!==data.published_revision)throw Error('Le lien a changé pendant la vérification.');
  return {projectId:id,revision};
}
