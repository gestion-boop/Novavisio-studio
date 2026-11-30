import { createClient } from "npm:@supabase/supabase-js@2.49.4";
const headers={"Content-Type":"application/json","Cache-Control":"no-store","Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"content-type,authorization,apikey,x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS"};
const reply=(status:number,body:unknown)=>new Response(JSON.stringify(body),{status,headers});
Deno.serve(async(req)=>{
 if(req.method==="OPTIONS") return new Response(null,{status:204,headers});
 if(req.method!=="POST") return reply(405,{error:"method_not_allowed"});
 try {
 const raw=await req.text(); if(raw.length>4096)return reply(413,{error:"invalid_request"});
 const {token,path}=JSON.parse(raw);
 if(typeof token!=="string" || !/^[a-f0-9]{64}$/.test(token) || typeof path!=="string" || !/^[0-9a-f-]{36}\/[0-9a-f-]{36}\/[0-9a-f]{64}\.[a-z0-9]{1,8}$/.test(path))return reply(400,{error:"invalid_request"});
 const client=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:allowed,error}=await client.rpc("nvstudio_share_media_allowed",{p_token:token,p_path:path});
 if(error)return reply(503,{error:"unavailable"});
 if(allowed!==true)return reply(403,{error:"denied"});
 const {data,error:signError}=await client.storage.from("nvstudio-media").createSignedUrl(path,120);
 if(signError||!data?.signedUrl)return reply(404,{error:"media_unavailable"});
 return reply(200,{url:data.signedUrl,expiresIn:120});
 }catch{return reply(400,{error:"invalid_request"});}
});