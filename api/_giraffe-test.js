/** Giraffe360 API 1.3.0: exact pilot project only, metadata GET, no write, no proxy of image bytes. */
import {createHash,timingSafeEqual} from 'node:crypto';
import {performance} from 'node:perf_hooks';
export const PILOT_ID='d9a7291d0cbb4c33aadac0ed29454523';
export const PILOT_NAME='Mandat - 180 - Sainte Valiere - Christophe';
const endpoint='https://api.giraffe360.com/api/v2/projects/'+PILOT_ID+'/';
const MAX_BYTES=2*1024*1024,MAX_ITEMS=600;
const hostPattern=/^giraffe360-(?:originals|panoramas|photos|floorplans)\.s3(?:[.-][a-z]{2}-[a-z]+-\d)?\.amazonaws\.com$/i;
const sha=v=>createHash('sha256').update(v).digest();
const validOwner=v=>typeof v==='string'&&/^[\x21-\x7e]{32,512}$/.test(v);
const validToken=v=>typeof v==='string'&&/^[\x21-\x7e]{16,4096}$/.test(v);
const id=v=>typeof v==='string'?v.replace(/-/g,'').toLowerCase():'';
// Diagnostic contains only safe structural facts. Rejected URLs, credentials, query values, and paths never leave this server.
function inspectMediaUrl(value,token,owner){
  const blank={host:null,extensionAllowed:null,hasQuery:null,knownBucketInPath:null,reasons:[]};
  if(typeof value!=='string'||!value)return {url:null,diagnostic:{...blank,reasons:['missing']}};
  if(value.length>4096||[token,owner].some(secret=>value.includes(secret)))return {url:null,diagnostic:{...blank,reasons:['invalid-or-sensitive']}};
  try{
    const u=new URL(value);const decoded=decodeURIComponent(u.href);
    if([token,owner].some(secret=>decoded.includes(secret)))return {url:null,diagnostic:{...blank,reasons:['invalid-or-sensitive']}};
    const reasons=[];
    const host=/^[a-z0-9.-]{1,120}$/i.test(u.hostname)?u.hostname:null;
    const extensionAllowed=/[.](?:jpe?g|png|webp|svg|pdf|zip|glb|gltf)$/i.test(u.pathname);
    const knownBucketInPath=/^\/giraffe360-(?:originals|panoramas|photos|floorplans)\//i.test(u.pathname);
    if(u.protocol!=='https:')reasons.push('scheme');
    if(!hostPattern.test(u.hostname))reasons.push('host');
    if(u.port||u.username||u.password||u.hash)reasons.push('url-credentials-or-fragment');
    if(!u.pathname.startsWith('/giraffe360/'))reasons.push('path-prefix');
    if(!extensionAllowed)reasons.push('extension');
    return {url:reasons.length?null:u.href,diagnostic:{host,extensionAllowed,hasQuery:!!u.search,knownBucketInPath,reasons}};
  }catch{return {url:null,diagnostic:{...blank,reasons:['invalid-url']}};}
}
function safeLabel(value,fallback){
  return typeof value==='string'&&/^[a-zA-Z0-9._-]{1,120}$/.test(value)?value:fallback;
}
function fileName(url,fallback){
  if(!url)return fallback;
  try{return safeLabel(decodeURIComponent(new URL(url).pathname.split('/').pop()||''),fallback);}catch{return fallback;}
}
function level(value){return typeof value==='string'&&/^[a-zA-Z0-9.-]{1,20}$/.test(value)?value:undefined;}
function readArray(value){return Array.isArray(value)?value:[];}
function normalizeProject(value,token,owner){
  if(!value||typeof value!=='object'||Array.isArray(value)||id(value.id)!==PILOT_ID)throw Error('wrong project');
  const media=[],diagnostics=new Map();let total=0;
  const check=(kind,field,v)=>{const checked=inspectMediaUrl(v,token,owner);if(checked.diagnostic.reasons.length){const item={kind,field,...checked.diagnostic};const key=JSON.stringify(item);const previous=diagnostics.get(key);diagnostics.set(key,{...item,count:(previous?.count??0)+1});}return checked.url;};
  const groups=[['panoramas','panorama'],['still_photos','photo'],['ai_still_photos','photo-ai'],['floor_plans','plan'],['ai_floor_plans','plan-ai'],['floor_plans_3d','plan-3d']];
  for(const [field,kind] of groups){
    const rows=readArray(value[field]);total+=rows.length;if(total>MAX_ITEMS)throw Error('too many media');
    rows.forEach((v,i)=>{
      const row=v&&typeof v==='object'?v:{};
      const url=check(kind,'url',row.url),originalUrl=kind==='panorama'?check(kind,'original_url',row.original_url):null;
      const fallback=kind+'-'+(i+1);
      const filename=fileName(kind==='panorama'?originalUrl??url:url,fallback);
      const name=kind==='panorama'?safeLabel(row.name,filename):filename;
      // Do not return users, raw arbitrary fields, names, private tour links or point-cloud geometry.
      media.push({key:kind+'-'+(i+1),kind,name,filename,url,originalUrl,
        ...(kind==='plan'?{building:level(row.building),floor:level(row.floor),format:level(row.file_format),packed:row.is_packed===true}:{}),
        ...(!url&&!originalUrl?{unavailable:true}:{})});
    });
  }
  return {media,diagnostics:[...diagnostics.values()]};
}
async function boundedJSON(response){
  if(!/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type')||''))throw Error('unexpected content');
  if(Number(response.headers.get('content-length')||0)>MAX_BYTES||!response.body)throw Error('too large');
  const reader=response.body.getReader(),decoder=new TextDecoder();let bytes=0,raw='';
  try{while(true){const {value,done}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>MAX_BYTES){await reader.cancel();throw Error('too large');}raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();return {value:JSON.parse(raw),bytes};}finally{reader.releaseLock();}
}
export function createGiraffeHandler({env=process.env,fetcher=globalThis.fetch,now=Date.now,clock=()=>performance.now()}={}){
  let busy=false,last=[];const send=(res,status,value)=>res.status(status).json(value);
  return async(req,res)=>{
    res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');
    if(env.VERCEL_ENV!=='preview'||env.VERCEL_GIT_COMMIT_REF!=='test-chatgpt')return send(res,404,{error:'Fonction indisponible.'});
    if(req.method!=='GET'){res.setHeader('Allow','GET');return send(res,405,{error:'Lecture uniquement.'});}
    if(Object.keys(req.query??{}).some(k=>k!=='giraffe-test')||req.query?.['giraffe-test']!=='1')return send(res,400,{error:'Seul le mandat pilote est autorisé.'});
    const owner=env.NOVAAI_ACCESS_SECRET,token=env.GIRAFFE360_API_TOKEN;
    if(!validOwner(owner)||!validToken(token)||owner===token)return send(res,503,{error:'Connecteur Giraffe360 TEST non configuré.'});
    const host=String(req.headers?.host||''),origin=req.headers?.origin,site=req.headers?.['sec-fetch-site'];
    if(!/^[a-z0-9.-]+(?::\d+)?$/i.test(host)||site!=='same-origin'||(origin!==undefined&&origin!==`https://${host}`))return send(res,403,{error:'Origine refusée.'});
    const bearer=/^Bearer ([\x21-\x7e]{1,512})$/.exec(String(req.headers?.authorization||''))?.[1];
    if(!bearer||!timingSafeEqual(sha(bearer),sha(owner)))return send(res,401,{error:'Code d’accès NovaAI invalide.'});
    const time=now();last=last.filter(t=>time-t<3600000);
    if(busy||last.length>=5)return send(res,429,{error:'Limite de lecture TEST atteinte. Réessaie plus tard.'});
    busy=true;last.push(time);
    try{
      const started=clock();
      const upstream=await fetcher(endpoint,{method:'GET',headers:{Authorization:`Bearer ${token}`,Accept:'application/json'},redirect:'error',signal:AbortSignal.timeout(30000)});
      if(upstream.status===401||upstream.status===403)return send(res,403,{error:'Giraffe360 refuse cette clé ou son accès au mandat pilote.'});
      if(upstream.status===404)return send(res,404,{error:'Le mandat pilote est introuvable avec cette clé.'});
      if(!upstream.ok)return send(res,502,{error:'Giraffe360 ne répond pas correctement.'});
      const {value,bytes}=await boundedJSON(upstream),afterGet=clock();
      const {media,diagnostics}=normalizeProject(value,token,owner),end=clock();
      const counts={panoramas:media.filter(m=>m.kind==='panorama').length,photos:media.filter(m=>m.kind==='photo'||m.kind==='photo-ai').length,plans:media.filter(m=>m.kind.startsWith('plan')).length,available:media.filter(m=>!m.unavailable).length,total:media.length};
      const result={project:{id:PILOT_ID,name:PILOT_NAME},media,counts,diagnostics,metrics:{getMs:Math.max(0,Math.round(afterGet-started)),normalizeMs:Math.max(0,Math.round(end-afterGet)),metadataBytes:bytes,mediaBytes:null}};
      // Defence in depth even if a provider unexpectedly embeds our API token in a filename.
      if([token,owner].some(secret=>JSON.stringify(result).includes(secret)))return send(res,502,{error:'Réponse du fournisseur non conforme.'});
      return send(res,200,result);
    }catch{return send(res,502,{error:'Lecture Giraffe360 interrompue, non conforme ou trop volumineuse. Aucun téléchargement ni écriture effectué.'});}
    finally{busy=false;}
  };
}
export default createGiraffeHandler();
