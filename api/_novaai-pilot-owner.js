import {novaAITestOrigin,verifyNovaAITestOwner} from './_novaai-pilot-auth.js';
export function createPilotOwnerHandler({env=process.env,authFetcher=globalThis.fetch}={}){
 return async function(req,res){
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
  const fail=(status)=>res.status(status).json({allowed:false});
  if(env.NOVAAI_PILOT_MENU_READY!=='1'||env.VERCEL_ENV!=='production'||env.VERCEL_GIT_COMMIT_REF!=='main')return fail(404);
  if(req.method!=='GET'){res.setHeader('Allow','GET');return fail(405);}
  if(req.headers?.host!=='novavisio-studio.vercel.app'||!novaAITestOrigin(req))return fail(403);
  const a=await verifyNovaAITestOwner(req,{env,authFetcher});
  return a.ok?res.status(200).json({allowed:true}):fail(a.status);
 };
}
export default createPilotOwnerHandler();
