/* TEST ChatGPT uniquement. Ce pont n'a accès à aucun projet / Cloud / outil d'écriture. */
import {createHash,timingSafeEqual} from 'node:crypto';

export const config={maxDuration:120};
const MAX_MESSAGE=3000,MAX_REQUEST_BYTES=16000,MAX_RESPONSE_BYTES=65536;
const PROVIDERS=['openai','claude','muse'];
const SECRET_PATTERN=/(?:sk-[a-zA-Z0-9_-]{20,}|gh[pousr]_[a-zA-Z0-9]{20,}|(?:api[_ -]?key|secret|mot de passe|token)\s*[:=]\s*\S+|https?:\/\/[^\s]+(?:invite=|X-Amz-Signature=|share\.html\?t=))/i;
const validSecret=value=>typeof value==='string'&&/^[\x21-\x7e]{32,512}$/.test(value);
const hash=value=>createHash('sha256').update(value).digest();
const sameSecret=(a,b)=>typeof a==='string'&&typeof b==='string'&&a.length<=512&&b.length>=32&&timingSafeEqual(hash(a),hash(b));
function webhookUrl(value){
  try {const u=new URL(value);return u.protocol==='https:'&&u.hostname==='novastudio-ai-test.app.n8n.cloud'&&!u.port&&!u.username&&!u.password&&!u.search&&!u.hash&&/^\/webhook\/[a-zA-Z0-9_-]+$/.test(u.pathname)?u.href:null;}
  catch{return null;}
}
function configuration(env){
  const enabled=env.VERCEL_ENV==='preview'&&env.VERCEL_GIT_COMMIT_REF==='test-chatgpt';
  const url=webhookUrl(env.NOVAAI_N8N_WEBHOOK);
  const owner=env.NOVAAI_ACCESS_SECRET||'',secret=env.NOVAAI_N8N_SECRET||'';
  return {enabled,ready:enabled&&!!url&&validSecret(owner)&&validSecret(secret)&&owner!==secret,url,owner,secret,muse:env.NOVAAI_MUSE_READY==='1'};
}
function parseInput(req){
  if(!/^application\/json(?:\s*;|$)/i.test(String(req.headers?.['content-type']||'')))return null;
  let body=req.body;
  try {if(typeof body==='string'){if(Buffer.byteLength(body)>MAX_REQUEST_BYTES)return null;body=JSON.parse(body);}
    if(!body||typeof body!=='object'||Array.isArray(body)||Buffer.byteLength(JSON.stringify(body))>MAX_REQUEST_BYTES)return null;
  }catch{return null;}
  if(Object.keys(body).some(k=>k!=='message'&&k!=='requestId'))return null;
  const message=typeof body.message==='string'?body.message.trim():'';
  const requestId=body.requestId;
  if(!message||message.length>MAX_MESSAGE||SECRET_PATTERN.test(message)||typeof requestId!=='string'||!/^[a-f0-9-]{36}$/i.test(requestId))return null;
  return {message,requestId};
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
export function createNovaAIHandler({env=process.env,fetcher=globalThis.fetch,now=Date.now}={}){
  const seen=new Map();let busy=false;
  return async function handler(req,res){
    res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
    const c=configuration(env);
    if(!c.enabled)return send(res,404,{error:'Fonction indisponible.'});
    if(req.method==='GET')return send(res,200,{configured:c.ready,providers:{openai:c.ready,claude:c.ready,muse:c.ready&&c.muse}});
    if(req.method!=='POST'){res.setHeader('Allow','GET, POST');return send(res,405,{error:'Méthode refusée.'});}
    if(!c.ready)return send(res,503,{error:'Le pont NovaAI TEST n’est pas encore configuré.'});
    // Same-origin browser only; no CORS or implicit authentication. Vercel protection may use its own cookie, but the route always checks the explicit code.
    const host=String(req.headers?.host||''),origin=String(req.headers?.origin||'');
    if(!/^[a-z0-9.-]+(?::\d+)?$/i.test(host)||origin!==`https://${host}`)return send(res,403,{error:'Origine refusée.'});
    const bearer=/^Bearer ([\x21-\x7e]{1,512})$/.exec(String(req.headers?.authorization||''))?.[1];
    if(!sameSecret(bearer,c.owner))return send(res,401,{error:'Code d’accès invalide.'});
    const input=parseInput(req);
    if(!input)return send(res,400,{error:'Demande invalide. Maximum 3 000 caractères, aucun secret ni lien privé.'});
    const time=now();for(const [id,at] of seen)if(time-at>=3600000)seen.delete(id);
    if(seen.has(input.requestId))return send(res,409,{error:'Demande déjà reçue. Aucune relance automatique.'});
    if(busy||seen.size>=5)return send(res,429,{error:'Limite de test atteinte. Attends avant une nouvelle demande.'});
    seen.set(input.requestId,time);busy=true;
    try{
      const upstream=await fetcher(c.url,{method:'POST',headers:{'Content-Type':'application/json','X-NovaAI-Key':c.secret,'Accept':'application/json'},body:JSON.stringify(input),redirect:'error',signal:AbortSignal.timeout(95000)});
      if(!upstream.ok)return send(res,502,{error:'Le coordinateur n’a pas pu terminer. Aucun résultat n’est simulé.'});
      const raw=await boundedJSON(upstream),result=responsePayload(raw,c.muse);
      if(!result)return send(res,502,{error:'Réponse du coordinateur incomplète. Aucun résultat n’est simulé.'});
      return send(res,200,result);
    }catch{return send(res,502,{error:'Coordinateur indisponible ou délai dépassé. La demande peut avoir été exécutée ; ne la relance pas automatiquement.'});}
    finally{busy=false;}
  };
}
export default createNovaAIHandler();
