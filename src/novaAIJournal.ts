import {atelierStorageName} from './atelierScope';
import {NOVAAI_REGISTRY_VERSION as registryVersion,novaAIActionCatalogue,type NovaAIActionPlan} from './novaAIActions';
/** Deliberately stores event categories & kinds only, never raw request, values, names,
 * media, tokens, URLs or project IDs. Namespace is an ephemeral document UUID supplied
 * by the editor; new/imported projects do not inherit another draft's history. */
export type JournalEntry={version:1;registryVersion:number;at:number;result:'applied'|'unknown'|'refused';kinds:string[];scopes:string[]};
type JournalStorage=Pick<Storage,'getItem'|'setItem'|'removeItem'>;
const known=new Set(novaAIActionCatalogue.map(a=>a.kind as string));
const key=(document:string)=>/^[a-f0-9-]{36}$/i.test(document)?atelierStorageName('nvstudio-novaai-journal-v1:')+document:null;
const storage=():JournalStorage|undefined=>{try{return typeof sessionStorage==='undefined'?undefined:sessionStorage;}catch{return undefined;}};
function valid(e:unknown):e is JournalEntry{
 if(!e||typeof e!=='object')return false;
 const a=e as JournalEntry;
 return Object.keys(a).length===6&&a.version===1&&a.registryVersion===registryVersion&&Number.isFinite(a.at)&&['applied','unknown','refused'].includes(a.result)&&Array.isArray(a.kinds)&&a.kinds.length<=4&&a.kinds.every(k=>known.has(k))&&Array.isArray(a.scopes)&&a.scopes.length<=4&&a.scopes.every(s=>['projet','espace','panorama','point','context'].includes(s));
}
export function readNovaAIJournal(document:string,store=storage()):JournalEntry[]{
 const k=key(document);if(!k||!store)return [];
 try{const raw=JSON.parse(store.getItem(k)??'[]');if(!Array.isArray(raw))return [];return raw.filter(valid).slice(-50).map(e=>({version:1,registryVersion,at:e.at,result:e.result,kinds:[...e.kinds],scopes:[...e.scopes]}));}catch{return [];}
}
export function writeNovaAIJournal(document:string,result:JournalEntry['result'],plan?:NovaAIActionPlan,store=storage()){
 const k=key(document);if(!k||!store)return;
 try{
   const kinds=[...new Set((plan?.actions??[]).map(a=>a.kind).filter(a=>known.has(a)))].slice(0,4);
   const scopes=[...new Set((plan?.actions??[]).map(a=>a.cible?.portee??novaAIActionCatalogue.find(d=>d.kind===a.kind)?.defaultScope??'context'))].slice(0,4);
   const item:JournalEntry={version:1,registryVersion,at:Date.now(),result,kinds,scopes};
   store.setItem(k,JSON.stringify([...readNovaAIJournal(document,store),item].slice(-50)));
 }catch{/* Best effort: journal never blocks edits. */}
}
export function clearNovaAIJournal(document:string,store=storage()){const k=key(document);if(k)try{store?.removeItem(k);}catch{/* unavailable */}}
export {NOVAAI_DOMAIN_RULES} from './novaAIMemory';
