import { createClient } from "npm:@supabase/supabase-js@2.49.4";
const headers={"Content-Type":"application/json","Cache-Control":"no-store","Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"content-type,authorization,apikey,x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS"};
const reply=(status:number,body:unknown)=>new Response(JSON.stringify(body),{status,headers:{...headers,...(status===429?{"Retry-After":"60"}:{})}});
const MAX_BYTES=4096;
// Limit only failed authorization attempts; valid visits are not throttled.
// Bounded isolate-local cache, not a distributed rate limiter.
const failures=new Map<string,{count:number;until:number}>();
function limited(key:string){const e=failures.get(key);if(!e)return false;if(e.until<=Date.now()){failures.delete(key);return false;}return e.count>=60;}
function failed(key:string){const now=Date.now(),e=failures.get(key);if(e&&e.until>now){e.count++;return;}if(failures.size>=2048){const first=failures.keys().next().value;if(first!==undefined)failures.delete(first);}failures.set(key,{count:1,until:now+60000});}
async function readBounded(req:Request):Promise<string|null>{
 const length=req.headers.get("content-length");
 if(length!==null&&(!/^\d+$/.test(length)||Number(length)>MAX_BYTES))return null;
 if(!req.body)return "";
 const reader=req.body.getReader();const decoder=new TextDecoder("utf-8",{fatal:true});let size=0,raw="";
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX_BYTES){void reader.cancel().catch(()=>{});return null;}raw+=decoder.decode(value,{stream:true});}return raw+decoder.decode();}
 finally{reader.releaseLock();}
}
Deno.serve(async(req)=>{
 if(req.method==="OPTIONS") return new Response(null,{status:204,headers});
 if(req.method!=="POST") return reply(405,{error:"method_not_allowed"});
 try {
 const raw=await readBounded(req); if(raw===null)return reply(413,{error:"invalid_request"});
 const {token,path}=JSON.parse(raw);
 // Chemin du maître « <uuid>/<uuid>/<hash64>.<ext> », ou d'une de ses variantes
 // stockées (« <hash64>.thumb640.jpg », « .preview2048 », « .web4096 ») : les
 // variantes portent le suffixe avant l'extension (voir panoramaVariantOf côté
 // client). Avant le correctif du 2026-12-16, le motif exigeait exactement
 // « <hash64>.<ext> » : toutes les variantes étaient rejetées en 400 et le
 // lecteur public retombait systématiquement sur le panorama maître entier.
 // L'autorisation fine (le maître figure dans le snapshot du lien) reste
 // vérifiée par le RPC nvstudio_share_media_allowed, qui déduit le maître.
 if(typeof token!=="string" || !/^[a-f0-9]{64}$/.test(token) || typeof path!=="string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9a-f]{64}(\.(?:thumb640|preview2048|web4096))?\.[a-z0-9]{1,8}$/.test(path))return reply(400,{error:"invalid_request"});
 // Use a token-keyed bounded counter; do not trust arbitrary forwarded IP headers.
 if(limited(token))return reply(429,{error:"rate_limited"});
 const client=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:budget,error:budgetError}=await client.rpc("nvstudio_media_rate_allow");
 if(budgetError)return reply(503,{error:"unavailable"});
 if(budget!==true)return reply(429,{error:"rate_limited"});
 const {data:allowed,error}=await client.rpc("nvstudio_share_media_allowed",{p_token:token,p_path:path});
 if(error)return reply(503,{error:"unavailable"});
 if(allowed!==true){failed(token);return reply(403,{error:"denied"});}
 const {data,error:signError}=await client.storage.from("nvstudio-media").createSignedUrl(path,120);
 if(signError||!data?.signedUrl)return reply(404,{error:"media_unavailable"});
 return reply(200,{url:data.signedUrl,expiresIn:120});
 }catch{return reply(400,{error:"invalid_request"});}
});