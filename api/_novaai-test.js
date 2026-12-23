/* TEST ChatGPT uniquement. Ce pont n'a accès à aucun projet / Cloud / outil d'écriture. */
import {novaAITestAuthConfig,novaAITestOrigin,verifyNovaAITestOwner} from './_novaai-auth.js';

import {createHash} from 'node:crypto';
import {makeDynamicEnvelope,validDynamicPlan,dynamicCatalogueVersion} from './_novaai-dynamic-catalogue.js';

const MAX_MESSAGE=3000,MAX_REQUEST_BYTES=16000,MAX_RESPONSE_BYTES=65536;
const PROVIDERS=['openai','claude','muse'];
const SECRET_PATTERN=/(?:sk-[a-zA-Z0-9_-]{20,}|gh[pousr]_[a-zA-Z0-9]{20,}|(?:api[_ -]?key|secret|mot de passe|token)\s*[:=]\s*\S+|https?:\/\/[^\s]+(?:invite=|X-Amz-Signature=|share\.html\?t=))/i;
const validSecret=value=>typeof value==='string'&&/^[\x21-\x7e]{32,512}$/.test(value);
function webhookUrl(value){
  try {const u=new URL(value);return u.protocol==='https:'&&u.hostname==='novastudio-ai-test.app.n8n.cloud'&&!u.port&&!u.username&&!u.password&&!u.search&&!u.hash&&/^\/webhook\/[a-zA-Z0-9_-]+$/.test(u.pathname)?u.href:null;}
  catch{return null;}
}
function configuration(env){
  const enabled=env.VERCEL_ENV==='preview'&&env.VERCEL_GIT_COMMIT_REF==='test-chatgpt';
  const url=webhookUrl(env.NOVAAI_N8N_WEBHOOK);
  const secret=env.NOVAAI_N8N_SECRET||'';
  return {enabled,ready:enabled&&!!url&&!!novaAITestAuthConfig(env)&&validSecret(secret),url,secret,muse:env.NOVAAI_MUSE_READY==='1',dynamic:env.NOVAAI_DYNAMIC_CATALOGUE_READY==='1'};
}
function parseInput(req){
  if(!/^application\/json(?:\s*;|$)/i.test(String(req.headers?.['content-type']||'')))return null;
  let body=req.body;
  try {if(typeof body==='string'){if(Buffer.byteLength(body)>MAX_REQUEST_BYTES)return null;body=JSON.parse(body);}
    if(!body||typeof body!=='object'||Array.isArray(body)||Buffer.byteLength(JSON.stringify(body))>MAX_REQUEST_BYTES)return null;
  }catch{return null;}
  if(Object.keys(body).some(k=>k!=='message'&&k!=='requestId'&&k!=='mode'))return null;
  const message=typeof body.message==='string'?body.message.trim():'';
  const requestId=body.requestId;
  if(!message||message.length>MAX_MESSAGE||SECRET_PATTERN.test(message)||typeof requestId!=='string'||!/^[a-f0-9-]{36}$/i.test(requestId))return null;
  if(body.mode!==undefined&&body.mode!=='actions-v3')return null;
  return {message,requestId,...(body.mode==='actions-v3'?{mode:'actions-v3'}:{})};
}
function responsePayload(value,museEnabled){
  if(!value||typeof value!=='object'||Array.isArray(value)||typeof value.answer!=='string'||!value.answer.trim()||value.answer.length>18000||!Array.isArray(value.providers)||value.providers.length>3)return null;
  const seen=new Set(),providers=[];
  for(const p of value.providers){
    if(!p||typeof p!=='object'||!PROVIDERS.includes(p.id)||seen.has(p.id)||!['complete','skipped','error'].includes(p.status))return null;
    if(p.id==='muse'&&!museEnabled&&p.status==='complete')return null;
    if(p.text!==undefined&&(typeof p.text!=='string'||p.text.length>12000))return null;
    seen.add(p.id);providers.push({id:p.id,status:p.status,...(typeof p.text==='string'?{text:p.text}:{})});
  }
  if(!providers.some(p=>p.id==='openai'&&p.status==='complete'))return null;
  return {answer:value.answer,providers};
}
async function boundedJSON(response){
  if(!/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type')||''))return null;
  const length=Number(response.headers.get('content-length')||0);if(length>MAX_RESPONSE_BYTES)return null;
  if(!response.body)return null;
  const reader=response.body.getReader(),decoder=new TextDecoder();let size=0,text='';
  try{while(true){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX_RESPONSE_BYTES){await reader.cancel();return null;}text+=decoder.decode(value,{stream:true});}text+=decoder.decode();return JSON.parse(text);}catch{return null;}finally{reader.releaseLock();}
}
function send(res,status,value){return res.status(status).json(value);}

/** Testable, with only a fixed-host external POST. Local quota protects each warm instance;
 * n8n/provider-side quotas are the durable limit across instances. */
export function createNovaAIHandler({env=process.env,fetcher=globalThis.fetch,authFetcher=globalThis.fetch,now=Date.now}={}){
  const seen=new Map();let busy=false;
  return async function handler(req,res){
    res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
    const c=configuration(env);
    if(!c.enabled)return send(res,404,{error:'Fonction indisponible.'});
    if(req.method!=='GET'&&req.method!=='POST'){res.setHeader('Allow','GET, POST');return send(res,405,{error:'Méthode refusée.'});}
    if(!novaAITestOrigin(req))return send(res,403,{error:'Origine refusée.'});
    const auth=await verifyNovaAITestOwner(req,{env,authFetcher});
    if(!auth.ok)return send(res,auth.status,{error:auth.error});
    const atelier=req.query?.atelier==='1';
    const atelierModel=env.NOVAAI_ATELIER_READY==='1'&&env.NOVAAI_ATELIER_MODEL_READY==='1'&&c.ready&&c.dynamic;
    if(req.method==='GET'&&atelier&&req.query?.bridge!=='1'){
      if(env.NOVAAI_ATELIER_READY!=='1')return send(res,503,{error:'Atelier non configuré.'});
      const owner=novaAITestAuthConfig(env)?.owner;if(!owner)return send(res,503,{error:'Atelier non configuré.'});
      const ns='owner-'+createHash('sha256').update('novaai-atelier-v1:'+owner).digest('hex').slice(0,32);
      return send(res,200,{atelierNamespace:ns,modelAllowed:atelierModel});
    }
    if(atelier&&(!atelierModel||req.query?.bridge!=='1'))return send(res,503,{error:'Modèle atelier TEST non activé.'});
    if(req.method==='GET')return send(res,200,{configured:c.ready,providers:{openai:c.ready,claude:c.ready,muse:c.ready&&c.muse},...(c.ready&&c.dynamic?{actionProtocol:3,registryRevision:dynamicCatalogueVersion}:{})});
    if(!c.ready)return send(res,503,{error:'Le pont NovaAI TEST n’est pas encore configuré.'});
    const input=parseInput(req);
    if(!input||input.message.includes(auth.bearer))return send(res,400,{error:'Demande invalide. Maximum 3 000 caractères, aucun secret ni lien privé.'});
    if(atelier&&input.mode!=='actions-v3')return send(res,400,{error:'Atelier : proposition Nova V3 uniquement.'});
    let dynamic=null;
    if(input.mode==='actions-v3'){
      if(!c.dynamic)return send(res,409,{error:'Catalogue dynamique indisponible. Recharge la page ; aucune demande envoyée.'});
      if(input.message.includes(c.secret)||!(dynamic=makeDynamicEnvelope(input.message,input.requestId)))return send(res,400,{error:'Demande ou sous-catalogue invalide : retire les données privées et raccourcis le texte.'});
    }
    const time=now();for(const [id,at] of seen)if(time-at>=3600000)seen.delete(id);
    if(seen.has(input.requestId))return send(res,409,{error:'Demande déjà reçue. Aucune relance automatique.'});
    if(busy||seen.size>=5)return send(res,429,{error:'Limite de test atteinte. Attends avant une nouvelle demande.'});
    seen.set(input.requestId,time);busy=true;
    try{
      const upstream=await fetcher(c.url,{method:'POST',headers:{'Content-Type':'application/json','X-NovaAI-Key':c.secret,'Accept':'application/json'},body:JSON.stringify(dynamic?dynamic.envelope:input),redirect:'error',signal:AbortSignal.timeout(95000)});
      if(!upstream.ok)return send(res,502,{error:'Le coordinateur n’a pas pu terminer. Aucun résultat n’est simulé.'});
      const raw=await boundedJSON(upstream),result=responsePayload(raw,c.muse);
      if(!result||[auth.bearer,c.secret].some(value=>JSON.stringify(result).includes(value)))return send(res,502,{error:'Réponse du coordinateur incomplète. Aucun résultat n’est simulé.'});
      if(dynamic){
        const nova=result.providers.find(p=>p.id==='openai'&&p.status==='complete');
        if(!nova||result.providers.some(p=>p.id!=='openai'&&p.status==='complete')||!validDynamicPlan(nova.text,dynamic.chosen))return send(res,502,{error:'Plan dynamique non valide. Aucune action proposée.'});
        return send(res,200,{answer:'Proposition Nova à vérifier localement.',providers:[nova],actionProtocol:3,registryRevision:dynamicCatalogueVersion});
      }
      return send(res,200,result);
    }catch{return send(res,502,{error:'Coordinateur indisponible ou délai dépassé. La demande peut avoir été exécutée ; ne la relance pas automatiquement.'});}
    finally{busy=false;}
  };
}
export default createNovaAIHandler();
