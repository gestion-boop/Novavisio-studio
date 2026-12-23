/** Giraffe360 API 1.3.0: exact pilot project only, metadata and scoped media GET, no write or storage. */
import {createHash,createHmac,timingSafeEqual} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import {novaAITestOrigin,verifyNovaAITestOwner} from './_novaai-auth.js';
export const PILOT_ID='d9a7291d0cbb4c33aadac0ed29454523';
export const PILOT_NAME='Mandat - 180 - Sainte Valiere - Christophe';
const endpoint='https://api.giraffe360.com/api/v2/projects/'+PILOT_ID+'/';
const MAX_BYTES=2*1024*1024,MAX_ITEMS=600,MAX_MEDIA=40*1024*1024,MAX_RELAY_TOTAL=360*1024*1024;
const hostPattern=/^giraffe360-(?:originals|panoramas|photos|floorplans)\.s3(?:[.-][a-z]{2}-[a-z]+-\d)?\.amazonaws\.com$/i;
const sha=v=>createHash('sha256').update(v).digest();
const validToken=v=>typeof v==='string'&&/^[\x21-\x7e]{16,4096}$/.test(v);
const id=v=>typeof v==='string'?v.replace(/-/g,'').toLowerCase():'';
// Narrowly add the two hosts actually returned by the official authenticated pilot GET.
// AWS S3 presigning syntax (not cryptographic signature verification; S3 performs that).
const exactOriginal='giraffe360-originals.s3.amazonaws.com',exactPathHost='s3.eu-west-2.amazonaws.com';
const mediaExtension=/[.](?:jpe?g|png|webp|svg|pdf|zip|glb|gltf)$/i;
function validSignature(u){
  const q=u.searchParams,once=k=>q.getAll(k).length===1?q.get(k):null;
  const algorithm=once('X-Amz-Algorithm'),credential=once('X-Amz-Credential'),date=once('X-Amz-Date'),expires=once('X-Amz-Expires'),headers=once('X-Amz-SignedHeaders'),signature=once('X-Amz-Signature');
  const scope=credential&&/^[A-Z0-9]{16,128}\/([0-9]{8})\/([a-z0-9-]{3,30})\/s3\/aws4_request$/.exec(credential);
  if(algorithm==='AWS4-HMAC-SHA256'&&scope&&date&&/^[0-9]{8}T[0-9]{6}Z$/.test(date)&&date.slice(0,8)===scope[1]&&expires&&/^\d{1,6}$/.test(expires)&&Number(expires)>=1&&Number(expires)<=604800&&headers==='host'&&signature&&/^[a-f0-9]{64}$/i.test(signature))return u.hostname!==exactPathHost||scope[2]==='eu-west-2';
  if([...q.keys()].some(k=>k.startsWith('X-Amz-')))return false;
  // Legacy SigV2 S3 GET: access-key ID, epoch expiry, base64 SHA1 signature.
  const key=once('AWSAccessKeyId'),expiry=once('Expires'),sig=once('Signature');
  return !!(key&&/^[A-Z0-9]{16,128}$/.test(key)&&expiry&&/^\d{10,12}$/.test(expiry)&&Number(expiry)>0&&sig&&/^[A-Za-z0-9+/]{27}=$/.test(sig));
}
function safeObjectPath(raw,u){
  const m=/^https:\/\/[^/?#]+(\/[^?#]*)?/i.exec(raw);
  if(!m?.[1]||m[1].length>3072||/[\\\u0000-\u0020\u007f]/.test(m[1]))return false;
  try{const p=decodeURIComponent(m[1]);return p.startsWith('/')&&p.length>1&&!/[\\%\u0000-\u001f\u007f]/.test(p)&&p.split('/').slice(1).every(part=>part!==''&&part!=='.'&&part!=='..')&&mediaExtension.test(p)&&mediaExtension.test(u.pathname);}catch{return false;}
}
function safeBucketObject(u){
  const [bucket,...parts]=u.pathname.slice(1).split('/');
  return !!bucket&&/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(bucket)&&!bucket.includes('..')&&!/(?:\.-|-\.)/.test(bucket)&&
    !/^\d{1,3}(?:\.\d{1,3}){3}$/.test(bucket)&&! /^(?:xn--|sthree-|amzn-s3-demo-)/.test(bucket)&&!/(?:-s3alias|--ol-s3|\.mrap|--x-s3|--table-s3)$/.test(bucket)&&parts.length>0&&parts.every(Boolean);
}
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
    const extensionAllowed=mediaExtension.test(u.pathname);
    const knownBucketInPath=/^\/giraffe360-(?:originals|panoramas|photos|floorplans)\//i.test(u.pathname);
    if(u.protocol!=='https:')reasons.push('scheme');
    const pathStyle=u.hostname===exactPathHost,original=u.hostname===exactOriginal,documented=hostPattern.test(u.hostname);
    if(!documented&&!pathStyle)reasons.push('host');
    if(u.port||u.username||u.password||u.hash)reasons.push('url-credentials-or-fragment');
    const prefix=u.pathname.startsWith('/giraffe360/');
    if(!safeObjectPath(value,u))reasons.push('unsafe-object-path');
    if(pathStyle){if(!safeBucketObject(u))reasons.push('invalid-bucket-object');if(!validSignature(u))reasons.push('signature-syntax');}
    else if(original&&!prefix){if(!validSignature(u))reasons.push('signature-syntax');}
    else if(!prefix)reasons.push('path-prefix');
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
// A proof binds an exact media selection to the path returned by this one project.
// URLs and query signatures may refresh, so sign only the origin/path, never expose the key.
function relayProof(token,key,variant,url){
  if(!url)return null;
  const u=new URL(url);if(!validSignature(u))return null;return createHmac('sha256',token).update(JSON.stringify(['giraffe-relay-v1',PILOT_ID,key,variant,u.origin,u.pathname])).digest('hex');
}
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
      media.push({key:fallback,kind,name,filename,url,originalUrl,relayProofs:{processed:relayProof(token,fallback,'processed',url),original:relayProof(token,fallback,'original',originalUrl)},
        ...(kind==='plan'?{building:level(row.building),floor:level(row.floor),format:level(row.file_format),packed:row.is_packed===true}:{}),
        ...(!url&&!originalUrl?{unavailable:true}:{})});
    });
  }
  return {media,diagnostics:[...diagnostics.values()]};
}
/** Static whitelist only; no dynamic names, identifiers, lengths, URIs or values.
 * Official schema lists coordinates on PointCloud but no graph/adjacency in Panorama.
 * Candidate navigation names check presence only; unknown fields are never enumerated. */
export function schemaOnly(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||id(value.id)!==PILOT_ID)throw Error('wrong project');
 const structure=v=>v===null?'null':Array.isArray(v)?'array':typeof v==='object'?'object':typeof v;
 const observation=(path,values)=>({path,present:values.length>0,types:[...new Set(values.map(structure))].sort()});
 const own=(v,k)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.prototype.hasOwnProperty.call(v,k);
 const navig=['navigation','links','connections','neighbors','adjacency','hotspots','transitions','poses','position','coordinates','yaw','pitch','rotation','position_x','position_y','position_rotation'];
 const groups={
  panoramas:['name',...navig],floor_plans:['building','floor','panorama_names',...navig],
  point_clouds:['panorama_name','position_x','position_y','position_rotation','position_outside',...navig],
  merged_point_clouds:['panorama_names','floor','building',...navig],virtual_tours:['scenes',...navig]
 };
 const fields=[];
 for(const k of [...Object.keys(groups),...navig]){
   const values=own(value,k)?[value[k]]:[];
   fields.push(observation(k,values));
   if(!groups[k])continue;
   const rows=Array.isArray(value[k])?value[k].slice(0,MAX_ITEMS):[];
   for(const f of new Set(groups[k]))fields.push(observation(k+'[].'+f,rows.filter(r=>own(r,f)).map(r=>r[f])));
 }
 return {version:1,fields};
}
async function boundedJSON(response){
  if(!/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type')||''))throw Error('unexpected content');
  if(Number(response.headers.get('content-length')||0)>MAX_BYTES||!response.body)throw Error('too large');
  const reader=response.body.getReader(),decoder=new TextDecoder();let bytes=0,raw='';
  try{while(true){const {value,done}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>MAX_BYTES){await reader.cancel();throw Error('too large');}raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();return {value:JSON.parse(raw),bytes};}finally{reader.releaseLock();}
}
const rawMime=new Set(['image/jpeg','image/png','image/webp','image/svg+xml','application/pdf','application/zip','application/x-zip-compressed','model/gltf-binary','model/gltf+json','application/octet-stream']);
const imageMime=(url)=>/\.jpe?g$/i.test(new URL(url).pathname)?'image/jpeg':/\.png$/i.test(new URL(url).pathname)?'image/png':/\.webp$/i.test(new URL(url).pathname)?'image/webp':null;
function imageHeaderMatches(prefix,mime){
  if(mime==='image/jpeg')return prefix[0]===255&&prefix[1]===216&&prefix[2]===255;
  if(mime==='image/png')return prefix.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
  return mime==='image/webp'&&prefix.subarray(0,4).toString('ascii')==='RIFF'&&prefix.subarray(8,12).toString('ascii')==='WEBP';
}
function waitDrain(res,signal){
  if(signal.aborted||res.destroyed)return Promise.reject(Error('cancelled'));
  return new Promise((ok,no)=>{
    const cleanup=()=>{res.off('drain',drain);res.off('close',abort);signal.removeEventListener('abort',abort);};
    const drain=()=>{cleanup();ok();};const abort=()=>{cleanup();no(Error('cancelled'));};
    res.once('drain',drain);res.once('close',abort);signal.addEventListener('abort',abort,{once:true});
  });
}
async function streamSelectedMedia({upstream,res,signal,m,url,charge}){
  if(!upstream.ok||upstream.status!==200||!upstream.body)throw Error('CDN unavailable');
  const rawLength=upstream.headers.get('content-length'),mime=(upstream.headers.get('content-type')||'').split(';')[0].toLowerCase(),encoding=upstream.headers.get('content-encoding');
  const expected=rawLength&&/^\d{1,9}$/.test(rawLength)?Number(rawLength):0;
  if(expected<1||expected>MAX_MEDIA||encoding&&encoding!=='identity'||!rawMime.has(mime))throw Error('media not eligible');
  const type=m.kind==='panorama'?imageMime(url):'application/octet-stream';
  if(!type||m.kind==='panorama'&&mime!==type&&mime!=='application/octet-stream')throw Error('media format mismatch');
  // Reserve the entire advertised size even if the transfer is interrupted.
  if(!charge(expected))throw Error('quota bytes');
  const reader=upstream.body.getReader(),head=[];let prefix=Buffer.alloc(0),sent=0,started=false;
  const write=async chunk=>{if(signal.aborted||res.destroyed)throw Error('cancelled');if(!res.write(chunk))await waitDrain(res,signal);};
  try{
    while(true){
      const {done,value}=await reader.read();if(done)break;
      if(signal.aborted)throw Error('cancelled');sent+=value.byteLength;if(sent>expected||sent>MAX_MEDIA)throw Error('length mismatch');
      const chunk=Buffer.from(value.buffer,value.byteOffset,value.byteLength);
      if(!started){
        head.push(chunk);prefix=Buffer.concat([prefix,chunk.subarray(0,Math.max(0,12-prefix.length))]);
        if(prefix.length<Math.min(12,expected))continue;
        if(m.kind==='panorama'&&(prefix.length<12||!imageHeaderMatches(prefix,type)))throw Error('invalid image header');
        res.statusCode=200;res.setHeader('Content-Type',type);res.setHeader('Content-Disposition','attachment; filename="giraffe-media"');
        res.setHeader('X-NovaAI-Media-Bytes',String(expected));res.setHeader('Content-Length',String(expected));res.setHeader('Content-Security-Policy',"default-src 'none'; sandbox");
        started=true;for(const buffered of head)await write(buffered);head.length=0;
      }else await write(chunk);
    }
    if(!started||sent!==expected)throw Error('length mismatch');
    res.end();
  }finally{if(!res.writableEnded)try{await reader.cancel();}catch{}reader.releaseLock();}
}
export function createGiraffeHandler({env=process.env,fetcher=globalThis.fetch,authFetcher=globalThis.fetch,now=Date.now,clock=()=>performance.now()}={}){
  let busy=false,last=[],relayBusy=false,relayReads=[],relayCharges=[];const send=(res,status,value)=>res.status(status).json(value);
  return async(req,res)=>{
    res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');
    if(env.VERCEL_ENV!=='preview'||env.VERCEL_GIT_COMMIT_REF!=='test-chatgpt')return send(res,404,{error:'Fonction indisponible.'});
    if(req.method!=='GET'){res.setHeader('Allow','GET');return send(res,405,{error:'Lecture uniquement.'});}
    const query=req.query??{},relay=query.media!==undefined||query.variant!==undefined,probe=query.schema!==undefined;
    if(relay&&probe||probe&&query.schema!=='1'||Object.keys(query).some(k=>!['giraffe-test',...(relay?['media','variant']:[]),...(probe?['schema']:[])].includes(k))||query['giraffe-test']!=='1')return send(res,400,{error:'Seul le mandat pilote est autorisé.'});
    const token=env.GIRAFFE360_API_TOKEN;
    if(!validToken(token))return send(res,503,{error:'Connecteur Giraffe360 TEST non configuré.'});
    if(!novaAITestOrigin(req))return send(res,403,{error:'Origine refusée.'});
    const auth=await verifyNovaAITestOwner(req,{env,authFetcher});
    if(!auth.ok)return send(res,auth.status,{error:auth.error});
    // Only scrub this caller's verified JWT from an unexpected upstream metadata response.
    // It is never forwarded to Giraffe or S3.
    const owner=auth.bearer;
    if(relay){
      const key=query.media,variant=query.variant,proof=req.headers?.['x-novaai-media-proof'];
      if(typeof key!=='string'||!/^(?:panorama|photo|photo-ai|plan|plan-ai|plan-3d)-[1-9][0-9]{0,2}$/.test(key)||!['processed','original'].includes(variant)||typeof proof!=='string'||!/^[a-f0-9]{64}$/.test(proof)||req.headers?.range!==undefined)return send(res,400,{error:'Sélection média invalide.'});
      const time=now();relayReads=relayReads.filter(at=>time-at<3600000);relayCharges=relayCharges.filter(x=>time-x.at<3600000);
      if(relayBusy||relayReads.length>=15||relayCharges.reduce((n,x)=>n+x.bytes,0)>=MAX_RELAY_TOTAL)return send(res,429,{error:'Limite de téléchargement TEST atteinte. Réessaie plus tard.'});
      relayBusy=true;relayReads.push(time);
      const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),90000);
      const disconnect=()=>{if(!res.writableEnded)controller.abort();};res.once?.('close',disconnect);
      try{
        // Re-read the exact project, do not accept caller-supplied URLs or rely on process-local storage.
        const meta=await fetcher(endpoint,{method:'GET',headers:{Authorization:'Bearer '+token,Accept:'application/json'},redirect:'error',signal:controller.signal});
        if(!meta.ok)return send(res,meta.status===401||meta.status===403?403:502,{error:'Relecture Giraffe360 impossible.'});
        const {value}=await boundedJSON(meta),{media}=normalizeProject(value,token,owner),m=media.find(row=>row.key===key);
        const url=variant==='original'?m?.originalUrl:m?.url,expected=m?.relayProofs?.[variant];
        if(!url||!expected||!validSignature(new URL(url))||!timingSafeEqual(sha(expected),sha(proof)))return send(res,404,{error:'Média modifié, absent ou non autorisé. Actualise l’inventaire.'});
        // No API token, session JWT, arbitrary client headers, cookies, or redirect are forwarded to S3.
        const remote=await fetcher(url,{method:'GET',headers:{Accept:'*/*','Accept-Encoding':'identity'},redirect:'error',credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal});
        try{await streamSelectedMedia({upstream:remote,res,signal:controller.signal,m,url,charge:bytes=>{if(relayCharges.reduce((n,x)=>n+x.bytes,0)+bytes>MAX_RELAY_TOTAL)return false;relayCharges.push({at:time,bytes});return true;}});}
        finally{if(!remote.body?.locked&&!res.writableEnded)try{await remote.body?.cancel();}catch{}}
      }catch{if(res.headersSent||res.destroyed){if(!res.writableEnded)res.destroy();return;}for(const h of ['Content-Length','Content-Type','Content-Disposition','X-NovaAI-Media-Bytes','Content-Security-Policy'])res.removeHeader?.(h);return send(res,502,{error:'Le relais TEST n’a pas reçu un fichier complet et compatible. Aucun fichier partiel n’est accepté.'});}
      finally{clearTimeout(timer);res.off?.('close',disconnect);relayBusy=false;}
      return;
    }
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
      if(probe)return send(res,200,schemaOnly(value));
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
