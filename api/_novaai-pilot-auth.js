/** Auth-only owner verification for NovaAI TEST. No service role, database access,
 * local JWT decoding for identity, Vercel-cookie trust or static code fallback. */
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const JWT=/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
const LIMIT=64*1024;
function publicKey(value){
  if(typeof value!=='string'||value.length>4096)return false;
  if(/^sb_publishable_[A-Za-z0-9_-]+$/.test(value))return true;
  if(!JWT.test(value))return false;
  try{return JSON.parse(Buffer.from(value.split('.')[1],'base64url').toString('utf8')).role==='anon';}catch{return false;}
}
export function novaAITestAuthConfig(env=process.env){
  const url=env.NEXT_PUBLIC_SUPABASE_URL||env.VITE_SUPABASE_URL;
  const key=env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||env.NEXT_PUBLIC_SUPABASE_ANON_KEY||env.VITE_SUPABASE_PUBLISHABLE_KEY||env.VITE_SUPABASE_ANON_KEY;
  const owner=env.NOVAGEN_DIRECTORY_OWNER_ID;
  if(typeof url!=='string'||!/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(url)||!publicKey(key)||typeof owner!=='string'||!UUID.test(owner))return null;
  return {endpoint:url.replace(/\/$/,'')+'/auth/v1/user',key,owner};
}
export function novaAITestOrigin(req){
  const host=String(req.headers?.host||''),origin=req.headers?.origin,site=req.headers?.['sec-fetch-site'];
  return /^[a-z0-9.-]+(?::\d+)?$/i.test(host)&&site==='same-origin'&&
    (req.method==='POST'?origin===`https://${host}`:(origin===undefined||origin===`https://${host}`));
}
async function boundedJSON(response){
  if(!/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type')||'')||Number(response.headers.get('content-length')||0)>LIMIT||!response.body)return null;
  const r=response.body.getReader(),decoder=new TextDecoder();let size=0,text='';
  try{while(true){const {done,value}=await r.read();if(done)break;size+=value.byteLength;if(size>LIMIT){await r.cancel();return null;}text+=decoder.decode(value,{stream:true});}text+=decoder.decode();return JSON.parse(text);}catch{return null;}finally{r.releaseLock();}
}
const fail=(status,error)=>({ok:false,status,error});
export async function verifyNovaAITestOwner(req,{env=process.env,authFetcher=globalThis.fetch}={}){
  const c=novaAITestAuthConfig(env);
  if(!c)return fail(503,'Authentification NovaStudio TEST non configurée.');
  const raw=req.headers?.authorization;
  const bearer=typeof raw==='string'&&raw.length<=8199?/^Bearer (.+)$/.exec(raw)?.[1]:undefined;
  if(!bearer||!JWT.test(bearer))return fail(401,'Connecte-toi avec ton compte NovaStudio.');
  try{
    const response=await authFetcher(c.endpoint,{method:'GET',headers:{Authorization:'Bearer '+bearer,apikey:c.key,Accept:'application/json'},cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(8000)});
    if(response.status===401||response.status===403)return fail(401,'Session NovaStudio expirée ou invalide. Reconnecte-toi.');
    if(!response.ok)return fail(503,'Authentification NovaStudio momentanément indisponible.');
    const user=await boundedJSON(response);
    if(!user||typeof user.id!=='string'||!UUID.test(user.id))return fail(503,'Réponse d’authentification NovaStudio invalide.');
    if(user.id!==c.owner)return fail(403,'Ce compte ne dispose pas de l’accès NovaAI TEST.');
    return {ok:true,bearer};
  }catch{return fail(503,'Authentification NovaStudio momentanément indisponible.');}
}
