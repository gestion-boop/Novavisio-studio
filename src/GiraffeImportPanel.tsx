import {useEffect,useRef,useState} from 'react';
import {Database,Download} from 'lucide-react';
import './giraffeImportPanel.css';
import {isRasterAux,planChoices,type GiraffeAuxFile} from './novaAIDraftMedia';
import {NovaAIAccount} from './NovaAIAccount';
import {novaAITestAccessToken,signOutNovaAITest,useNovaAITestAccount} from './novaAITestAuth';
export const GIRAFFE_PILOT_ID='d9a7291d0cbb4c33aadac0ed29454523';
export const GIRAFFE_PILOT_NAME='Mandat - 180 - Sainte Valiere - Christophe';
type Media={key:string;kind:'panorama'|'photo'|'photo-ai'|'plan'|'plan-ai'|'plan-3d';name:string;filename:string;url:string|null;originalUrl:string|null;relayProofs?:{processed:string|null;original:string|null};floor?:string;building?:string;format?:string;packed?:boolean;unavailable?:boolean};
type BlockDiagnostic={kind:string;field:string;host:string|null;extensionAllowed:boolean|null;hasQuery:boolean|null;knownBucketInPath:boolean|null;reasons:string[];count:number};
type Inventory={diagnostics?:BlockDiagnostic[];project:{id:string;name:string};media:Media[];counts:{panoramas:number;photos:number;plans:number;available:number;total:number};metrics:{getMs:number;normalizeMs:number;metadataBytes:number;mediaBytes:null}};
const endpoint='/api/agent/health?giraffe-test=1';
const safeHost=/^giraffe360-(?:originals|panoramas|photos|floorplans)\.s3(?:[.-][a-z]{2}-[a-z]+-\d)?\.amazonaws\.com$/i;
const MAX_FILE=40*1024*1024,MAX_TOTAL=360*1024*1024;
const time=(ms:number)=>ms<1000?Math.round(ms)+' ms':(ms/1000).toFixed(2).replace('.',',')+' s';
const size=(n:number)=>n<1024?n+' octets':n<1048576?(n/1024).toFixed(1)+' Ko':(n/1048576).toFixed(2)+' Mo';
// Narrowly add the two hosts actually returned by the official authenticated pilot GET.
// AWS S3 presigning syntax (not cryptographic signature verification; S3 performs that).
const exactOriginal='giraffe360-originals.s3.amazonaws.com',exactPathHost='s3.eu-west-2.amazonaws.com';
const mediaExtension=/[.](?:jpe?g|png|webp|svg|pdf|zip|glb|gltf)$/i;
function validSignature(u:URL){
  const q=u.searchParams,once=(k:string)=>q.getAll(k).length===1?q.get(k):null;
  const algorithm=once('X-Amz-Algorithm'),credential=once('X-Amz-Credential'),date=once('X-Amz-Date'),expires=once('X-Amz-Expires'),headers=once('X-Amz-SignedHeaders'),signature=once('X-Amz-Signature');
  const scope=credential&&/^[A-Z0-9]{16,128}\/([0-9]{8})\/([a-z0-9-]{3,30})\/s3\/aws4_request$/.exec(credential);
  if(algorithm==='AWS4-HMAC-SHA256'&&scope&&date&&/^[0-9]{8}T[0-9]{6}Z$/.test(date)&&date.slice(0,8)===scope[1]&&expires&&/^\d{1,6}$/.test(expires)&&Number(expires)>=1&&Number(expires)<=604800&&headers==='host'&&signature&&/^[a-f0-9]{64}$/i.test(signature))return u.hostname!==exactPathHost||scope[2]==='eu-west-2';
  if([...q.keys()].some(k=>k.startsWith('X-Amz-')))return false;
  // Legacy SigV2 S3 GET: access-key ID, epoch expiry, base64 SHA1 signature.
  const key=once('AWSAccessKeyId'),expiry=once('Expires'),sig=once('Signature');
  return !!(key&&/^[A-Z0-9]{16,128}$/.test(key)&&expiry&&/^\d{10,12}$/.test(expiry)&&Number(expiry)>0&&sig&&/^[A-Za-z0-9+/]{27}=$/.test(sig));
}
function safeObjectPath(raw:string,u:URL){
  const m=/^https:\/\/[^/?#]+(\/[^?#]*)?/i.exec(raw);
  if(!m?.[1]||m[1].length>3072||/[\\\u0000-\u0020\u007f]/.test(m[1]))return false;
  try{const p=decodeURIComponent(m[1]);return p.startsWith('/')&&p.length>1&&!/[\\%\u0000-\u001f\u007f]/.test(p)&&p.split('/').slice(1).every(part=>part!==''&&part!=='.'&&part!=='..')&&mediaExtension.test(p)&&mediaExtension.test(u.pathname);}catch{return false;}
}
function safeBucketObject(u:URL){
  const [bucket,...parts]=u.pathname.slice(1).split('/');
  return !!bucket&&/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(bucket)&&!bucket.includes('..')&&!/(?:\.-|-\.)/.test(bucket)&&
    !/^\d{1,3}(?:\.\d{1,3}){3}$/.test(bucket)&&! /^(?:xn--|sthree-|amzn-s3-demo-)/.test(bucket)&&!/(?:-s3alias|--ol-s3|\.mrap|--x-s3|--table-s3)$/.test(bucket)&&parts.length>0&&parts.every(Boolean);
}
const validUrl=(raw:unknown):raw is string=>{
  if(typeof raw!=='string'||raw.length>4096)return false;
  try{
    const u=new URL(raw);if(u.protocol!=='https:'||u.port||u.username||u.password||u.hash||!safeObjectPath(raw,u))return false;
    const prefix=u.pathname.startsWith('/giraffe360/');
    if(u.hostname===exactPathHost)return safeBucketObject(u)&&validSignature(u);
    if(u.hostname===exactOriginal&&!prefix)return validSignature(u);
    return safeHost.test(u.hostname)&&prefix;
  }catch{return false;}
};
const linkOf=(m:Media,original=true)=>original&&validUrl(m.originalUrl)?m.originalUrl:validUrl(m.url)?m.url:validUrl(m.originalUrl)?m.originalUrl:null;
function validate(v:unknown):Inventory{
  if(!v||typeof v!=='object')throw Error('Inventaire Giraffe illisible.');
  const x=v as Inventory;
  if(x.project?.id!==GIRAFFE_PILOT_ID||x.project.name!==GIRAFFE_PILOT_NAME||!Array.isArray(x.media)||x.media.length>600||!x.counts||!x.metrics||(x.diagnostics!==undefined&&(!Array.isArray(x.diagnostics)||x.diagnostics.length>1200||x.diagnostics.some(d=>!d||!['panorama','photo','photo-ai','plan','plan-ai','plan-3d'].includes(d.kind)||!['url','original_url'].includes(d.field)||(d.host!==null&&!/^[a-z0-9.-]{1,120}$/i.test(d.host))||!Array.isArray(d.reasons)||d.reasons.some(r=>!['missing','invalid-or-sensitive','scheme','host','url-credentials-or-fragment','path-prefix','extension','invalid-url','unsafe-object-path','invalid-bucket-object','signature-syntax'].includes(r))||!Number.isInteger(d.count)||d.count<1)))||
    x.media.some(m=>!m||typeof m.key!=='string'||typeof m.name!=='string'||m.name.length>120||!['panorama','photo','photo-ai','plan','plan-ai','plan-3d'].includes(m.kind)||(m.url!==null&&!validUrl(m.url))||(m.originalUrl!==null&&!validUrl(m.originalUrl))||(m.relayProofs&&(Object.keys(m.relayProofs).length!==2||![m.relayProofs.processed,m.relayProofs.original].every(proof=>proof===null||typeof proof==='string'&&/^[a-f0-9]{64}$/.test(proof)))))||
    ![x.metrics.getMs,x.metrics.normalizeMs,x.metrics.metadataBytes].every(n=>Number.isFinite(n)&&n>=0))throw Error('Inventaire non conforme au mandat pilote.');
  return x;
}
type RelayAuth={getToken:()=>Promise<string>;onUnauthorized:()=>void};
function selectedVariant(m:Media,original:boolean):'processed'|'original'{
  return original&&validUrl(m.originalUrl)?'original':validUrl(m.url)?'processed':'original';
}
async function requestMedia(m:Media,{original,signal,relay}:{original:boolean;signal:AbortSignal;relay?:RelayAuth}){
  const url=linkOf(m,original);if(!url)throw Error('URL indisponible.');
  if(!relay)return {url,response:await fetch(url,{method:'GET',credentials:'omit',mode:'cors',redirect:'error',referrerPolicy:'no-referrer',signal}),relayed:false};
  const variant=selectedVariant(m,original),proof=m.relayProofs?.[variant];
  if(!proof||!/^[a-f0-9]{64}$/.test(proof))throw Error('Inventaire non autorisé : actualise.');
  const accessToken=await relay.getToken();
  const q=new URLSearchParams({'giraffe-test':'1',media:m.key,variant});
  // No signed URL is sent to the relay. The server re-reads only the authorized project.
  const response=await fetch('/api/agent/health?'+q.toString(),{method:'GET',cache:'no-store',credentials:'same-origin',redirect:'error',referrerPolicy:'no-referrer',signal,headers:{Authorization:'Bearer '+accessToken,'X-NovaAI-Media-Proof':proof,Accept:'*/*'}});
  if(response.status===401){relay.onUnauthorized();throw Error('Session NovaStudio expirée. Reconnecte-toi.');}
  if(!response.ok)throw Error('Relais TEST : '+response.status+'. Réactualise l’inventaire si nécessaire.');
  return {url,response,relayed:true};
}
function verifiedExpected(r:Response,relayed:boolean,cap:number){
  const n=Number(r.headers.get('content-length')||0);
  if(!relayed)return n>0?n:null;
  const raw=r.headers.get('x-novaai-media-bytes'),expected=raw&&/^\d{1,9}$/.test(raw)?Number(raw):0;
  if(expected<1||expected>cap||(n>0&&n!==expected))throw Error('Relais : taille non confirmée ou trop lourde.');
  return expected;
}
export async function fetchGiraffePanorama(m:Media,{original=true,signal,onBytes,remaining=MAX_TOTAL,relay}:{original?:boolean;signal:AbortSignal;onBytes?:(n:number)=>void;remaining?:number;relay?:RelayAuth}):Promise<File>{
  const {response,relayed}=await requestMedia(m,{original,signal,relay});
  if(!response.ok||!response.body)throw Error('Média non accessible.');
  const type=(response.headers.get('content-type')||'').split(';')[0].toLowerCase();
  if(!['image/jpeg','image/png','image/webp'].includes(type))throw Error('Format d’image non pris en charge.');
  const cap=Math.min(MAX_FILE,remaining),expected=verifiedExpected(response,relayed,cap);if(cap<1||expected!==null&&expected>cap)throw Error('Média trop lourd ou limite cumulée atteinte.');
  const reader=response.body.getReader(),chunks:BlobPart[]=[];let total=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>cap||relayed&&expected!==null&&total>expected){await reader.cancel();throw Error('Média trop lourd ou limite cumulée atteinte.');}chunks.push(value.slice().buffer);onBytes?.(total);}}finally{reader.releaseLock();}
  if(!total||relayed&&total!==expected)throw Error('Média vide ou incomplet.');
  const name=m.name.replace(/[^a-zA-Z0-9._-]/g,'_').replace(/\.(jpe?g|png|webp)$/i,'')||m.key;
  return new File(chunks,name+(type==='image/jpeg'?'.jpg':type==='image/png'?'.png':'.webp'),{type});
}
async function fetchGiraffeRaw(m:Media,{signal,remaining,onBytes,relay}:{signal:AbortSignal;remaining:number;onBytes?:(n:number)=>void;relay?:RelayAuth}):Promise<File>{
  const {url,response:r,relayed}=await requestMedia(m,{original:false,signal,relay});
  const ext=/[.](jpe?g|png|webp|svg|pdf|zip|glb|gltf)$/i.exec(new URL(url).pathname)?.[1]?.toLowerCase();if(!ext)throw Error('Format non autorisé.');
  if(!r.ok||!r.body)throw Error('Média non accessible.');
  const mime=(r.headers.get('content-type')||'').split(';')[0].toLowerCase();
  const allowed=['image/jpeg','image/png','image/webp','image/svg+xml','application/pdf','application/zip','application/x-zip-compressed','model/gltf-binary','model/gltf+json','application/octet-stream'];
  if(!allowed.includes(mime))throw Error('Format non autorisé.');
  const cap=Math.min(MAX_FILE,remaining),expected=verifiedExpected(r,relayed,cap);if(cap<1||expected!==null&&expected>cap)throw Error('Limite de poids.');
  const reader=r.body.getReader(),parts:BlobPart[]=[];let bytes=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>cap||relayed&&expected!==null&&bytes>expected){await reader.cancel();throw Error('Limite de poids.');}parts.push(value.slice().buffer);onBytes?.(bytes);}}finally{reader.releaseLock();}
  if(!bytes||relayed&&bytes!==expected)throw Error('Média vide ou incomplet.');
  // Keep the extension from the verified URL and use an opaque local File; never render/execute SVG/PDF/GLB.
  const filename=m.key+'-'+m.name.replace(/[^a-zA-Z0-9._-]/g,'_').replace(/\.[^.]+$/,'')+'.'+ext;
  return new File(parts,filename,{type:'application/octet-stream'});
}
type Aux={kind:'photos'|'plans';files:File[];rows:GiraffeAuxFile[];received:number;bytes:number;ms:number;attempted:number;failed:number;skipped:number};
export function GiraffeImportPanel({disabled,onImport,onImportAux}:{disabled:boolean;onImport:(files:File[])=>Promise<boolean>;onImportAux:(rows:GiraffeAuxFile[])=>Promise<boolean>}){
  const account=useNovaAITestAccount();
  const [inventory,setInventory]=useState<Inventory|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[selected,setSelected]=useState<string[]>([]),[preferOriginal,setPreferOriginal]=useState(false);
  const [clientMs,setClientMs]=useState<number|null>(null),[progress,setProgress]=useState({done:0,total:0,bytes:0,current:0}),[downloaded,setDownloaded]=useState<File[]>([]),[receivedCount,setReceivedCount]=useState(0),[downloadMs,setDownloadMs]=useState<number|null>(null),[importMs,setImportMs]=useState<number|null>(null),[failures,setFailures]=useState<string[]>([]);
  const [aux,setAux]=useState<Aux[]>([]),[auxProgress,setAuxProgress]=useState<{kind:string;done:number;total:number;bytes:number;current:number}|null>(null);
  const [useRelay,setUseRelay]=useState(true);const [plansSelected,setPlansSelected]=useState<Record<string,string>>({}),[photosSelected,setPhotosSelected]=useState<string[]>([]);
  const [schema,setSchema]=useState<{path:string;present:boolean;types:string[]}[]|null>(null);
  const controller=useRef<AbortController|null>(null),active=useRef(true);
  const disconnect=()=>{controller.current?.abort();void signOutNovaAITest();};
  const relayAuth:RelayAuth={getToken:novaAITestAccessToken,onUnauthorized:()=>{controller.current?.abort();void signOutNovaAITest();}};
  useEffect(()=>{active.current=true;return()=>{active.current=false;controller.current?.abort();};},[]);
  useEffect(()=>{if(account.kind==='signed-out'){controller.current?.abort();setInventory(null);setSelected([]);setDownloaded([]);setAux([]);setPlansSelected({});setPhotosSelected([]);setSchema(null);}},[account.kind]);
  const load=async()=>{if(busy||disabled||account.kind!=='signed-in')return;setBusy(true);setError('');setInventory(null);setAux([]);setPlansSelected({});setPhotosSelected([]);setSchema(null);setAuxProgress(null);setDownloaded([]);setReceivedCount(0);setDownloadMs(null);setImportMs(null);setFailures([]);setClientMs(null);const ctl=new AbortController();controller.current=ctl;
    const began=performance.now(),timer=window.setTimeout(()=>ctl.abort(),40000);
    try{const token=await novaAITestAccessToken();if(ctl.signal.aborted)return;const response=await fetch(endpoint,{cache:'no-store',credentials:'same-origin',redirect:'error',headers:{Authorization:'Bearer '+token,Accept:'application/json'},signal:ctl.signal});const value=await response.json().catch(()=>({error:'Réponse illisible.'}));if(response.status===401)void signOutNovaAITest();if(!response.ok)throw Error(typeof value.error==='string'?value.error:'Lecture Giraffe360 impossible.');const result=validate(value);if(active.current){const hasRelay=result.media.some(m=>!!m.relayProofs?.processed||!!m.relayProofs?.original);setUseRelay(hasRelay);setInventory(result);setSelected(result.media.filter(m=>m.kind==='panorama'&&linkOf(m)).slice(0,60).map(m=>m.key));}}
    catch(e){if(active.current)setError(ctl.signal.aborted?'Lecture interrompue.':e instanceof Error?e.message:'Lecture impossible.');}
    finally{window.clearTimeout(timer);if(active.current){setClientMs(performance.now()-began);setBusy(false);}}};
  const getSelected=async()=>{if(busy||disabled||!inventory||account.kind!=='signed-in')return;const rows=inventory.media.filter(m=>m.kind==='panorama'&&selected.includes(m.key)&&linkOf(m,preferOriginal));if(!rows.length||rows.length>60)return;setBusy(true);setError('');setDownloaded([]);setReceivedCount(0);setFailures([]);setImportMs(null);setDownloadMs(null);setProgress({done:0,total:rows.length,bytes:0,current:0});
    const ctl=new AbortController();controller.current=ctl;const began=performance.now(),files:File[]=[],failed:string[]=[];let bytes=0;
    for(const [i,row] of rows.entries()){
      if(ctl.signal.aborted)break;
      const timer=window.setTimeout(()=>ctl.abort(),useRelay?100000:60000);
      try{const f=await fetchGiraffePanorama(row,{original:preferOriginal,signal:ctl.signal,relay:useRelay?relayAuth:undefined,remaining:MAX_TOTAL-bytes-aux.reduce((n,a)=>n+a.files.reduce((sum,f)=>sum+f.size,0),0),onBytes:current=>{if(active.current)setProgress({done:i,total:rows.length,bytes,current});}});files.push(f);bytes+=f.size;}
      catch(e){failed.push(row.name+' · '+(useRelay?(e instanceof Error?e.message:'Relais indisponible.'):'Téléchargement direct indisponible (CORS, accès, format ou poids).'));}
      finally{window.clearTimeout(timer);if(active.current)setProgress({done:i+1,total:rows.length,bytes,current:0});}
    }
    if(active.current){setDownloaded(files);setReceivedCount(files.length);setFailures(failed);setBusy(false);setDownloadMs(performance.now()-began);if(ctl.signal.aborted)setError('Téléchargement interrompu. Les fichiers déjà reçus restent en mémoire.');}
  };
  const downloadCategory=async(kind:'photos'|'plans')=>{
    if(busy||disabled||!inventory||account.kind!=='signed-in')return;
    const all=inventory.media.filter(m=>kind==='photos'?m.kind==='photo'||m.kind==='photo-ai':m.kind.startsWith('plan'));
    const available=all.filter(m=>!!linkOf(m)),rows=available.slice(0,60);if(!rows.length)return;
    setBusy(true);setError('');setAuxProgress({kind,done:0,total:rows.length,bytes:0,current:0});
    const ctl=new AbortController();controller.current=ctl;const began=performance.now(),files:File[]=[],receivedRows:GiraffeAuxFile[]=[];let bytes=0,failed=0;
    for(const [i,row] of rows.entries()){
      if(ctl.signal.aborted)break;const timer=window.setTimeout(()=>ctl.abort(),useRelay?100000:60000);
      try{const f=await fetchGiraffeRaw(row,{signal:ctl.signal,relay:useRelay?relayAuth:undefined,remaining:MAX_TOTAL-bytes-downloaded.reduce((n,f)=>n+f.size,0)-aux.filter(a=>a.kind!==kind).reduce((n,a)=>n+a.files.reduce((sum,f)=>sum+f.size,0),0),onBytes:current=>{if(active.current)setAuxProgress({kind,done:i,total:rows.length,bytes,current});}});files.push(f);if(row.kind!=='panorama')receivedRows.push({file:f,key:row.key,kind:row.kind,name:row.name,building:row.building,floor:row.floor,packed:row.packed});bytes+=f.size;}catch{failed++;}
      finally{window.clearTimeout(timer);if(active.current)setAuxProgress({kind,done:i+1,total:rows.length,bytes,current:0});}
    }
    if(active.current){setAux(old=>[...old.filter(a=>a.kind!==kind),{kind,files,rows:receivedRows,received:files.length,bytes,ms:performance.now()-began,attempted:files.length+failed,failed,skipped:all.length-files.length-failed}]);if(kind==='plans')setPlansSelected(Object.fromEntries(planChoices(receivedRows).filter(g=>g.preferred).map(g=>[g.group,g.preferred!])));else setPhotosSelected(receivedRows.filter(isRasterAux).map(r=>r.key));setAuxProgress(null);setBusy(false);if(ctl.signal.aborted)setError('Téléchargement interrompu. Les fichiers reçus sont conservés en mémoire.');}
  };
  const saveCategory=async(item:Aux)=>{
    if(!item.files.length||busy||disabled)return;setBusy(true);setError('');
    try{const {default:Zip}=await import('jszip');const zip=new Zip();for(const f of item.files)zip.file(f.name,f);const blob=await zip.generateAsync({type:'blob',compression:'STORE'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Mandat-180-'+item.kind+'-'+crypto.randomUUID().slice(0,8)+'.zip';a.click();window.setTimeout(()=>URL.revokeObjectURL(url),2000);}
    catch{if(active.current)setError('Impossible de préparer le ZIP local.');}finally{if(active.current)setBusy(false);}
  };
  const importReady=async()=>{if(busy||disabled||!downloaded.length)return;setBusy(true);setError('');const began=performance.now();try{const ok=await onImport(downloaded);if(active.current){setImportMs(performance.now()-began);if(ok)setDownloaded([]);else setError('Compression ou import local non terminé. Vérifie le message du constructeur.');}}finally{if(active.current)setBusy(false);}};
  const importAuxReady=async(a:Aux)=>{
    if(busy||disabled||account.kind!=='signed-in')return;const rows=a.rows.filter(r=>isRasterAux(r)&&(a.kind==='photos'?photosSelected.includes(r.key):Object.values(plansSelected).includes(r.key)));if(!rows.length)return;
    setBusy(true);setError('');try{const ok=await onImportAux(rows);if(!ok&&active.current)setError('Import local non terminé. Vérifie le constructeur.');}finally{if(active.current)setBusy(false);}
  };
  const probeSchema=async()=>{
    if(busy||disabled||account.kind!=='signed-in')return;setBusy(true);setError('');setSchema(null);
    const ctl=new AbortController();controller.current=ctl;const timer=window.setTimeout(()=>ctl.abort(),40000);
    try{const token=await novaAITestAccessToken();if(ctl.signal.aborted)return;const r=await fetch(endpoint+'&schema=1',{cache:'no-store',credentials:'same-origin',redirect:'error',headers:{Authorization:'Bearer '+token,Accept:'application/json'},signal:ctl.signal});if(r.status===401)void signOutNovaAITest();if(!r.ok)throw Error('Sonde indisponible ('+r.status+').');const v=await r.json();if(v?.version!==1||!Array.isArray(v.fields)||v.fields.length>200||v.fields.some((f:unknown)=>{const a=f as {path?:string;present?:boolean;types?:string[]};return !a||typeof a.path!=='string'||!/^([a-z_]+)(?:\[\]\.[a-z_]+)?$/.test(a.path)||typeof a.present!=='boolean'||!Array.isArray(a.types)||a.types.some(t=>!['array','object','string','number','boolean','null'].includes(t));}))throw Error('Structure non conforme.');if(active.current&&!ctl.signal.aborted)setSchema(v.fields);}
    catch(e){if(active.current)setError(e instanceof Error?e.message:'Sonde impossible.');}finally{window.clearTimeout(timer);if(active.current)setBusy(false);}
  };
  const groups=[['Panoramas 360°',['panorama']],['Photos',['photo','photo-ai']],['Plans (2D, 3D, IA)',['plan','plan-ai','plan-3d']]] as const;
  return <section className="nv-giraffe-import" aria-label="Importer Giraffe360"><h3><Database size={18}/> Importer Giraffe360 · mandat pilote</h3><p><strong>{GIRAFFE_PILOT_NAME}</strong></p><p>Lecture seule. Aucun envoi aux IA, aucune écriture Giraffe, aucun lien public modifié.</p>
    <NovaAIAccount account={account} unauthorized={error.startsWith('Ce compte')} disabled={disabled||busy} onDisconnect={disconnect}/>
    <button type="button" disabled={disabled||busy||account.kind!=='signed-in'} onClick={()=>void load()}>{busy&&!inventory?'Lecture en cours…':'Récupérer l’inventaire Giraffe360'}</button>
    {clientMs!==null&&<p role="status">Temps depuis le clic : {time(clientMs)}.</p>}
    {error&&<p role="alert" className="nv-giraffe-error">{error}</p>}
    {inventory&&<><div className="nv-giraffe-counts"><b>{inventory.counts.panoramas} panoramas</b><b>{inventory.counts.photos} photos</b><b>{inventory.counts.plans} plans</b><span>{inventory.counts.available}/{inventory.counts.total} liens vérifiés (hôte et format d’URL uniquement)</span></div>
      {inventory.diagnostics?.length?<details open className="nv-giraffe-diagnostics"><summary>Diagnostic sécurisé des liens rejetés ({inventory.diagnostics.length} groupes)</summary><p>Hôte uniquement, aucune URL ni signature ni chemin transmis. La règle de sécurité reste inchangée.</p><ul>{inventory.diagnostics.map((d,i)=><li key={i}><span>{d.kind} / {d.field} · {d.count} · hôte : {d.host??'masqué ou absent'} · motifs : {d.reasons.join(', ')} · extension autorisée : {d.extensionAllowed===null?'inconnue':d.extensionAllowed?'oui':'non'} · query présente : {d.hasQuery===null?'inconnue':d.hasQuery?'oui':'non'} · bucket connu dans le chemin : {d.knownBucketInPath===null?'inconnu':d.knownBucketInPath?'oui':'non'}</span></li>)}</ul></details>:null}
      <p>GET métadonnées + lecture : {time(inventory.metrics.getMs)} · Normalisation : {time(inventory.metrics.normalizeMs)} · {size(inventory.metrics.metadataBytes)} de métadonnées. Poids des médias inconnu avant téléchargement.</p>
      {groups.map(([label,kinds])=><details key={label} open={label==='Panoramas 360°'}><summary>{label} ({inventory.media.filter(m=>(kinds as readonly string[]).includes(m.kind)).length})</summary><ul>{inventory.media.filter(m=>(kinds as readonly string[]).includes(m.kind)).map(m=><li key={m.key}>{m.kind==='panorama'&&<input type="checkbox" aria-label={'Sélectionner '+m.name} checked={selected.includes(m.key)} disabled={disabled||busy||!linkOf(m)||(!selected.includes(m.key)&&selected.length>=60)} onChange={e=>setSelected(old=>e.target.checked?[...old,m.key]:old.filter(k=>k!==m.key))}/>}<span>{m.name}{m.floor!==undefined?' · étage '+m.floor:''}{m.format?' · '+m.format:''}</span>{linkOf(m)?<a href={linkOf(m)!} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer" aria-label={'Ouvrir le fichier '+m.name}><Download size={15}/> Fichier</a>:<small>{m.kind==='plan-3d'?'Visite 3D interactive : pas de fichier direct':'URL indisponible ou lien non compatible'}</small>}</li>)}</ul></details>)}
      <button type="button" disabled={busy||disabled||account.kind!=='signed-in'} onClick={()=>void probeSchema()}>Vérifier la structure de navigation (types uniquement)</button>{schema&&<details open><summary>Champs présents · aucune valeur transmise</summary><p>Le schéma officiel décrit des positions de nuage de points et l’association panoramas/étages, pas un graphe de navigation. Présence d’un champ ≠ liaison validée.</p><ul>{schema.filter(f=>f.present).map(f=><li key={f.path}>{f.path} · {f.types.join(', ')}</li>)}</ul><p>{schema.filter(f=>!f.present).length} champs recherchés non observés.</p></details>}      <label className="nv-giraffe-check"><input type="checkbox" checked={useRelay} disabled={busy||disabled||account.kind!=='signed-in'||!inventory.media.some(m=>!!m.relayProofs?.processed||!!m.relayProofs?.original)} onChange={e=>setUseRelay(e.target.checked)}/> Relais sécurisé TEST (évite le téléchargement cross-origin direct sans sauvegarder le média)</label><p>Le compte NovaStudio autorise les lectures. Les fichiers transitent sans stockage sur le serveur.</p>
      <label className="nv-giraffe-check"><input type="checkbox" checked={preferOriginal} onChange={e=>setPreferOriginal(e.target.checked)} disabled={busy||disabled}/> Préférer les panoramas originaux lorsqu’ils sont disponibles</label>
      <button type="button" disabled={busy||disabled||!selected.length} onClick={()=>void getSelected()}>Télécharger {selected.length} panorama{selected.length>1?'s':''} sélectionné{selected.length>1?'s':''}</button>
      {busy&&!auxProgress&&downloadMs===null&&progress.total>0&&<div role="status"><progress max={progress.total} value={progress.done}/><p>{progress.done}/{progress.total} · {size(progress.bytes+progress.current)} reçus</p><button type="button" onClick={()=>controller.current?.abort()}>Interrompre</button></div>}
      {downloadMs!==null&&<p role="status">Téléchargement : {time(downloadMs)} · {size(progress.bytes)} · {receivedCount} fichier(s) reçu(s).</p>}
      {failures.length>0&&<details open><summary>{failures.length} échec(s)</summary><p>Utilise les liens « Fichier » pour télécharger manuellement, puis dépose les JPG dans le constructeur. Aucun accès n’est simulé.</p><ul>{failures.map((f,i)=><li key={i}>{f}</li>)}</ul></details>}
      {downloaded.length>0&&<button type="button" disabled={busy||disabled} onClick={()=>void importReady()}>Importer {downloaded.length} panorama(s) récupérés dans la nouvelle visite</button>}
      {importMs!==null&&<p role="status">Compression et import local : {time(importMs)}.</p>}
      <div className="nv-giraffe-category-buttons"><button type="button" disabled={busy||disabled||!inventory.media.some(m=>(m.kind==='photo'||m.kind==='photo-ai')&&linkOf(m))} onClick={()=>void downloadCategory('photos')}>Télécharger et mesurer les photos</button><button type="button" disabled={busy||disabled||!inventory.media.some(m=>m.kind.startsWith('plan')&&linkOf(m))} onClick={()=>void downloadCategory('plans')}>Télécharger et mesurer les plans</button></div>
      {auxProgress&&<div role="status"><progress max={auxProgress.total} value={auxProgress.done}/><p>{auxProgress.kind} : {auxProgress.done}/{auxProgress.total} · {size(auxProgress.bytes+auxProgress.current)} reçus</p><button type="button" onClick={()=>controller.current?.abort()}>Interrompre</button></div>}
      {aux.map(a=><div key={a.kind} className="nv-giraffe-aux-result"><p role="status">{a.kind==='photos'?'Photos':'Plans'} : {a.received}/{a.attempted} fichiers reçus · {size(a.bytes)} · {time(a.ms)}{a.failed?' · '+a.failed+' échec(s)':''}{a.skipped?' · '+a.skipped+' non traités':''}.</p><button type="button" disabled={busy||disabled||!a.files.length} onClick={()=>void saveCategory(a)}>Télécharger ZIP {a.kind}</button>{a.rows.length>0&&<><details open><summary>{a.kind==='plans'?'Choisir un plan raster par étage':'Choisir les photos à intégrer'}</summary>{a.kind==='plans'?planChoices(a.rows).map(g=><fieldset key={g.group}><legend>{g.group}</legend>{g.items.map(r=><label key={r.key}><input type="radio" name={'plan-'+g.group} checked={plansSelected[g.group]===r.key} disabled={busy||disabled} onChange={()=>setPlansSelected(old=>({...old,[g.group]:r.key}))}/>{r.file.name} · {size(r.file.size)}</label>)}{g.items.length>1&&!plansSelected[g.group]&&<p>Choisis explicitement le format ou le plan voulu.</p>}</fieldset>):a.rows.filter(isRasterAux).map(r=><label key={r.key}><input type="checkbox" checked={photosSelected.includes(r.key)} disabled={busy||disabled} onChange={e=>setPhotosSelected(old=>e.target.checked?[...old,r.key]:old.filter(k=>k!==r.key))}/>{r.name} · {size(r.file.size)}</label>)}{a.rows.filter(r=>!isRasterAux(r)).length>0&&<p>PDF, SVG, ZIP, plans groupés ou 3D : seulement disponibles dans le ZIP, pas intégrés.</p>}</details><button type="button" disabled={busy||disabled||!(a.kind==='photos'?photosSelected.length:Object.keys(plansSelected).length)} onClick={()=>void importAuxReady(a)}>Intégrer {a.kind==='photos'?'les photos':'les plans'} sélectionné(e)s au brouillon</button></>}{a.files.length>0&&<button type="button" disabled={busy||disabled} onClick={()=>setAux(old=>old.map(x=>x.kind===a.kind?{...x,files:[],rows:[]}:x))}>Libérer les fichiers de la mémoire</button>}</div>)}
      <p>Photos et plans raster : télécharge, sélectionne puis intègre au brouillon local. Aucun document non raster n’est exécuté. Si le téléchargement reste bloqué, utilise les liens « Fichier ».</p>
    </>}
  </section>;
}
