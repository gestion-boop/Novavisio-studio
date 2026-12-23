/* Production POC: owner only, declarative actions only; no project writes/data, no service role.
 * Default-off. This route consumes an atomic daily reservation before a single model request. */
import {novaAITestAuthConfig,novaAITestOrigin,verifyNovaAITestOwner} from './_novaai-pilot-auth.js';
import {makeDynamicEnvelope,validDynamicPlan,dynamicCatalogueVersion} from './_novaai-dynamic-catalogue.js';
import {readMemoryRulesForModel} from './_novaai-memory.js';
import {isMemoryUUID} from '../shared/novaaiMemoryContract.js';

export const NOVAAI_PROD_ORIGIN='https://novavisio-studio.vercel.app';
export const NOVAAI_PROD_WEBHOOK='https://novastudio-ai-test.app.n8n.cloud/webhook/novaai-production-v1';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const validN8nSecret=v=>typeof v==='string'&&/^[\x21-\x7e]{32,512}$/.test(v);
const exact=(v,ks)=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===ks.length&&ks.every(k=>Object.hasOwn(v,k));
const hasAny=(value,secrets)=>secrets.some(s=>typeof s==='string'&&s.length>0&&value.includes(s));
function configuration(env){
 const enabled=env.VERCEL_ENV==='production'&&env.VERCEL_GIT_COMMIT_REF==='main'&&env.NOVAAI_PROD_READY==='1';
 const auth=novaAITestAuthConfig(env);
 const url=env.NOVAAI_PROD_N8N_WEBHOOK;
 const n8nSecret=env.NOVAAI_PROD_N8N_SECRET;
 return {enabled,auth,url,n8nSecret,ready:enabled&&!!auth&&url===NOVAAI_PROD_WEBHOOK&&validN8nSecret(n8nSecret)&&n8nSecret!==env.NOVAAI_N8N_SECRET};
}
function parseInput(req){
 if(!/^application\/json(?:\s*;|$)/i.test(String(req.headers?.['content-type']||'')))return null;
 let body=req.body;
 try{
  if(typeof body==='string'){if(Buffer.byteLength(body)>16000)return null;body=JSON.parse(body);}
  if(!(exact(body,['message','requestId','mode'])||exact(body,['message','requestId','mode','memory']))||Buffer.byteLength(JSON.stringify(body))>16000)return null;
 }catch{return null;}
 const message=typeof body.message==='string'?body.message.trim():'';
 if(!message||message.length>3000||body.mode!=='actions-v3'||typeof body.requestId!=='string'||!UUID.test(body.requestId))return null;
 if(body.memory!==undefined&&(!exact(body.memory,['consent','projectId'])||body.memory.consent!==true||!(body.memory.projectId===null||isMemoryUUID(body.memory.projectId))))return null;
 return {message,requestId:body.requestId.toLowerCase(),...(body.memory?{memory:{projectId:body.memory.projectId}}:{})};
}
async function boundedJSON(response,max){
 if(!/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type')||'')||Number(response.headers.get('content-length')||0)>max||!response.body)return null;
 const r=response.body.getReader(),d=new TextDecoder();let size=0,text='';
 try{while(true){const {done,value}=await r.read();if(done)break;size+=value.byteLength;if(size>max){await r.cancel();return null;}text+=d.decode(value,{stream:true});}text+=d.decode();return JSON.parse(text);}catch{return null;}finally{r.releaseLock();}
}
async function reserve({c,bearer,requestId,quotaFetcher}){
 // Only the owner's verified bearer, public API key and request UUID go to Supabase.
 // The authenticated owner could consume its own allowance directly, never increase/reset it.
 const url=c.auth.endpoint.replace(/\/auth\/v1\/user$/,'')+'/rest/v1/rpc/novaai_prod_reserve_v1';
 const response=await quotaFetcher(url,{method:'POST',headers:{Authorization:'Bearer '+bearer,apikey:c.auth.key,'Content-Type':'application/json',Accept:'application/json'},cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(8000),body:JSON.stringify({p_request_id:requestId})});
 if(!response.ok)return null;
 const value=await boundedJSON(response,1024);
 return ['reserved','duplicate','limit'].includes(value)?{status:value}:null;
}
function planFromResponse(raw,chosen,secrets){
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||!Array.isArray(raw.providers)||raw.providers.length<1||raw.providers.length>3||hasAny(JSON.stringify(raw),secrets))return null;
 const seen=new Set();let nova=null;
 for(const p of raw.providers){
  if(!p||typeof p!=='object'||!['openai','claude','muse'].includes(p.id)||seen.has(p.id))return null;
  seen.add(p.id);
  if(p.id==='openai'){
   if(p.status!=='complete'||typeof p.text!=='string'||!validDynamicPlan(p.text,chosen))return null;
   nova={id:'openai',status:'complete',text:p.text};
  }else if(p.status!=='skipped'||(p.text!==undefined&&p.text!==''))return null;
 }
 return nova;
}
const send=(res,status,value)=>res.status(status).json(value);
export function createNovaAIProdHandler({env=process.env,authFetcher=globalThis.fetch,quotaFetcher=globalThis.fetch,memoryFetcher=globalThis.fetch,fetcher=globalThis.fetch}={}){
 return async function handler(req,res){
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
  const c=configuration(env);
  if(!c.enabled)return send(res,404,{error:'Fonction indisponible.'});
  if(!['GET','POST'].includes(req.method)){res.setHeader('Allow','GET, POST');return send(res,405,{error:'Méthode refusée.'});}
  if(req.headers?.host!==new URL(NOVAAI_PROD_ORIGIN).host||!novaAITestOrigin(req))return send(res,403,{error:'Origine refusée.'});
  const auth=await verifyNovaAITestOwner(req,{env,authFetcher});
  if(!auth.ok)return send(res,auth.status,{error:'Accès propriétaire refusé ou indisponible.'});
  if(req.method==='GET')return send(res,200,{configured:c.ready,providers:{openai:c.ready,claude:false,muse:false},actionProtocol:3,registryRevision:dynamicCatalogueVersion,dailyLimit:8});
  if(!c.ready)return send(res,503,{error:'NovaAI production non configurée.'});
  const input=parseInput(req);
  if(!input||hasAny(input.message,[auth.bearer,c.auth.key,c.n8nSecret]))return send(res,400,{error:'Demande invalide. Aucun secret ni donnée client.'});
  let remembered=[];
  if(input.memory){
   if(env.NOVAAI_MEMORY_READY!=='1')return send(res,503,{error:'Mémoire privée non activée. Aucune demande externe envoyée.'});
   try{remembered=await readMemoryRulesForModel({auth,c,projectId:input.memory.projectId,fetcher:memoryFetcher});}catch{return send(res,503,{error:'Mémoire privée indisponible. Aucune demande externe envoyée.'});}
  }
  const dynamic=makeDynamicEnvelope(input.message,input.requestId,remembered);
  if(!dynamic)return send(res,400,{error:'Demande ou sous-catalogue invalide : retire les données privées et raccourcis le texte.'});
  let reservation;
  try{reservation=await reserve({c,bearer:auth.bearer,requestId:input.requestId,quotaFetcher});}catch{return send(res,503,{error:'Quota indisponible. Aucune demande externe envoyée.'});}
  if(!reservation)return send(res,503,{error:'Quota indisponible. Aucune demande externe envoyée.'});
  if(reservation.status==='duplicate')return send(res,409,{error:'Demande déjà reçue. Aucune relance automatique.'});
  if(reservation.status==='limit')return send(res,429,{error:'Limite de 8 demandes par jour UTC atteinte.'});
  // Reservation consumed even if the request times out. Never retry automatically.
  try{
   const secrets=[auth.bearer,c.auth.key,c.n8nSecret];
   if(hasAny(JSON.stringify(dynamic.envelope),secrets))return send(res,400,{error:'Demande invalide. Aucune demande externe envoyée.'});
   const upstream=await fetcher(c.url,{method:'POST',headers:{'Content-Type':'application/json','X-NovaAI-Key':c.n8nSecret,Accept:'application/json'},body:JSON.stringify(dynamic.envelope),cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(25000)});
   if(!upstream.ok)return send(res,502,{error:'Coordination incomplète. Aucune action proposée.'});
   const raw=await boundedJSON(upstream,65536),nova=planFromResponse(raw,dynamic.chosen,secrets);
   if(!nova)return send(res,502,{error:'Plan NovaAI non valide. Aucune action proposée.'});
   return send(res,200,{answer:'Proposition Nova à vérifier localement.',providers:[nova],actionProtocol:3,registryRevision:dynamicCatalogueVersion});
  }catch{return send(res,502,{error:'Délai dépassé ou coordination indisponible. Ne relance pas automatiquement cette demande.'});}
 };
}
export default createNovaAIProdHandler();
