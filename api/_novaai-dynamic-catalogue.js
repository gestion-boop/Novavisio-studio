/* Only static registry metadata; never import the editor or load projects on the server. */
import manifest from './_novaai-catalogue.generated.js';
import {createHash} from 'node:crypto';
import {selectUserMemoryRules} from './_novaai-user-rules.js';
const {revision,...unsigned}=manifest;
const checkRevision=()=>createHash('sha256').update(JSON.stringify(unsigned)).digest('hex')===revision;
const object=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const exact=(v,keys)=>object(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const normalize=v=>v.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim().replace(/[.!?]+$/,'');
const hex=v=>typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v);
const plain=(v,n)=>typeof v==='string'&&v.trim()===v&&v.length>0&&v.length<=n&&!/[\u0000-\u001f<>]/.test(v);
const PRIVATE=/https?:\/\/|\bwww\.|[\w.+-]+@[\w.-]+\.[a-z]{2,}|\b(?:sk-|gh[pousr]_)[a-z0-9_-]{20,}|\b[a-f0-9]{32,}\b|\beyJ[a-z0-9_-]{15,}\.[a-z0-9_-]{10,}\.|\b(?:api[_ -]?key|secret|mot de passe|token)\s*[:=]|(?:\+33|0)[1-9](?:[ .-]?\d){8}\b|\b\d{1,4}\s+(?:rue|avenue|boulevard|impasse|chemin|all[ée]e)\b/i;
export const dynamicCatalogueVersion=revision;
export function selectDynamicCatalogue(message){
 const q=normalize(message);
 return manifest.actions.map(d=>({d,score:d.synonyms.reduce((n,s)=>n+(q.includes(normalize(s))?1:0),0)})).sort((a,b)=>b.score-a.score).slice(0,10).map(x=>x.d);
}
const CORE=['SEC-01','SEC-02','SEC-03','SEC-04','SEC-05'];
const scoreFor=(q,d)=>d.synonyms.reduce((n,s)=>n+(q.includes(normalize(s))?1:0),0);
const formatRule=r=>({id:r.id,scope:r.scope,status:r.status,hint:r.hint});
const renderedRules=rules=>rules.map(r=>r.id+' '+r.scope+' '+r.status+' : '+r.hint).join('\n');
/** Only checked-in static business rules. No project, journal, client/user configuration. */
export function selectRelevantRules(message,chosen,budget,remembered=[]){
 const q=normalize(message),kinds=new Set(chosen.filter(d=>scoreFor(q,d)>0).map(d=>d.kind));
 const core=CORE.map(id=>manifest.memory.rules.find(r=>r.id===id)).filter(Boolean);
 if(core.length!==CORE.length)return null;
 const result=core.map(formatRule);if(renderedRules(result).length>budget)return null;
 const userRules=selectUserMemoryRules(message,remembered);if(!userRules)return null;
 for(const rule of userRules){if(result.length>=8)break;const next=[...result,rule];if(renderedRules(next).length<=budget)result.push(rule);}
 const ranked=manifest.memory.rules.filter(r=>!CORE.includes(r.id)).map(r=>({r,score:r.topics.reduce((n,s)=>n+(q.includes(normalize(s))?2:0),0)+r.actionKinds.reduce((n,k)=>n+(kinds.has(k)?1:0),0)})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score);
 for(const {r} of ranked){if(result.length>=8)break;const next=[...result,formatRule(r)];if(renderedRules(next).length<=budget)result.push(formatRule(r));}
 return result;
}
export function makeDynamicEnvelope(message,requestId,remembered=[]){
 if(!checkRevision()||typeof message!=='string'||!message.trim()||message.length>3000||PRIVATE.test(message)||!plain(message,3000))return null;
 const chosen=selectDynamicCatalogue(message);
 if(!chosen.length||chosen.length>10)return null;
 const catalogue=chosen.map(d=>({kind:d.kind,doc:d.doc,scopes:d.scopes,defaultScope:d.defaultScope}));
 const staticText=catalogue.map(d=>d.kind+' : '+d.doc+' Cibles:'+d.scopes.join('/')+'; défaut:'+d.defaultScope).join('\n');
 const rules=selectRelevantRules(message,chosen,3000-staticText.length-message.length,remembered);if(!rules)return null;
 const schema={type:'object',additionalProperties:false,properties:{version:{type:'integer',enum:[1]},actions:{type:'array',items:{anyOf:manifest.actions.filter(d=>chosen.some(x=>x.kind===d.kind)).map(d=>d.schema)}}},required:['version','actions']};
 const envelope={mode:'actions-v3',message,requestId,registryRevision:revision,catalogue,schema,memoryVersion:manifest.memory.version,rules};
 if(Buffer.byteLength(JSON.stringify(envelope))>24000)return null;
 return {envelope,chosen};
}
function fieldMatches(v,def){
 if(def.enum&&!def.enum.includes(v))return false;
 if(def.type==='boolean'&&typeof v!=='boolean')return false;
 if(def.type==='integer'||def.type==='number'){
  if(typeof v!=='number'||!Number.isFinite(v)||(def.type==='integer'&&!Number.isInteger(v))||v<def.min||v>def.max)return false;
 }else if(def.type==='string'){
  if(typeof v!=='string')return false;
  if(def.format==='hex'&&!hex(v))return false;
  if(def.format==='colorOrBar'&&v!=='bar'&&!hex(v))return false;
  if(def.maxLength!==undefined&&(!plain(v,def.maxLength)||PRIVATE.test(v)))return false;
 }else if(def.type!=='boolean')return false;
 return true;
}
export function validDynamicPlan(text,chosen){
 if(typeof text!=='string'||text.length>3000)return false;
 let p;try{p=JSON.parse(text);}catch{return false;}
 if(!exact(p,['version','actions'])||p.version!==1||!Array.isArray(p.actions)||p.actions.length>4)return false;
 const seen=new Set();
 for(const a of p.actions){
  const d=chosen.find(x=>x.kind===a?.kind);if(!d)return false;
  if(!exact(a,['kind',...Object.keys(d.parameters),'cible']))return false;
  if(a.cible!==null){
   const t=a.cible;if(!exact(t,['portee','ref'])||!d.scopes.includes(t.portee)||(t.portee==='projet'&&t.ref!==null)||(t.ref!==null&&(!plain(t.ref,120)||PRIVATE.test(t.ref))))return false;
  }
  if(Object.entries(d.parameters).some(([k,def])=>!fieldMatches(a[k],def)))return false;
  const key=JSON.stringify([a.kind,a.cible,a.kind==='scene-grade'?a.control:null]);if(seen.has(key))return false;seen.add(key);
 }
 return true;
}
