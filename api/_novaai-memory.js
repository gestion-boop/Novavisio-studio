/* Private owner memory + feedback. No external model, deployment, project mutation, or service role. */
import {novaAITestAuthConfig,novaAITestOrigin,verifyNovaAITestOwner} from './_novaai-pilot-auth.js';
import {MEMORY_RULE_VALUES,FEEDBACK_CATEGORIES,FEEDBACK_SUMMARIES,FEEDBACK_RESULTS,isMemoryUUID,isScope,isRule,safeTechnicalDescription,exactObject} from '../shared/novaaiMemoryContract.js';

const OFFICIAL='novavisio-studio.vercel.app',LIMIT=256*1024;
const config=env=>{
 const enabled=env.VERCEL_ENV==='production'&&env.VERCEL_GIT_COMMIT_REF==='main'&&env.NOVAAI_MEMORY_READY==='1', auth=novaAITestAuthConfig(env);
 return {enabled,auth,ready:enabled&&!!auth};
};
const OPS=Object.freeze({
 list:['op','scope','projectId'],
 'save-rule':['op','scope','projectId','key','value','confirmed'],
 'delete-rule':['op','scope','projectId','key','confirmed'],
 'create-ticket':['op','scope','projectId','id','category','summary','descriptionTechnique','confirmed'],
 'delete-ticket':['op','scope','projectId','id','confirmed'],
 'treat-ticket':['op','scope','projectId','id','result','confirmed'],
});
function parseInput(req){
 if(!/^application\/json(?:\s*;|$)/i.test(String(req.headers?.['content-type']||'')))return null;
 let body=req.body;
 try{
  if(typeof body==='string'){if(Buffer.byteLength(body)>4096)return null;body=JSON.parse(body);}
  if(!body||typeof body!=='object'||Array.isArray(body)||Buffer.byteLength(JSON.stringify(body))>4096)return null;
 }catch{return null;}
 const op=body.op;
 if(typeof op!=='string'||!Object.hasOwn(OPS,op)||!exactObject(body,OPS[op])||!isScope(body.scope,body.projectId))return null;
 if(op!=='list'&&body.confirmed!==true)return null;
 if(op==='save-rule'&&!isRule(body.key,body.value))return null;
 if(op==='delete-rule'&&(typeof body.key!=='string'||!Object.hasOwn(MEMORY_RULE_VALUES,body.key)))return null;
 if(['create-ticket','delete-ticket','treat-ticket'].includes(op)&&!isMemoryUUID(body.id))return null;
 if(op==='create-ticket'&&(!FEEDBACK_CATEGORIES.includes(body.category)||!FEEDBACK_SUMMARIES.includes(body.summary)||!safeTechnicalDescription(body.descriptionTechnique)))return null;
 if(op==='treat-ticket'&&!FEEDBACK_RESULTS.includes(body.result))return null;
 return {...body,projectId:body.projectId?.toLowerCase()??null,...(body.id?{id:body.id.toLowerCase()}:{})};
}
async function boundedJSON(response,max=LIMIT){
 if(!/^application\/json(?:\s*;|$)/i.test(response.headers.get('content-type')||'')||Number(response.headers.get('content-length')||0)>max||!response.body)return null;
 const r=response.body.getReader(),d=new TextDecoder();let size=0,text='';
 try{while(true){const {done,value}=await r.read();if(done)break;size+=value.byteLength;if(size>max){await r.cancel();return null;}text+=d.decode(value,{stream:true});}text+=d.decode();return JSON.parse(text);}catch{return null;}finally{r.releaseLock();}
}
const ISO=/^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}\.[0-9]{3}Z$/;
const validDate=d=>typeof d==='string'&&ISO.test(d)&&!Number.isNaN(Date.parse(d))&&new Date(d).toISOString()===d;
function validateRules(rules){
 if(!Array.isArray(rules)||rules.length>Object.keys(MEMORY_RULE_VALUES).length)return null;
 const keys=new Set();
 for(const r of rules){
  if(!exactObject(r,['key','value'])||!isRule(r.key,r.value)||keys.has(r.key))return null;
  keys.add(r.key);
 }
 return rules.map(r=>({key:r.key,value:r.value}));
}
function validateList(raw,rulesOnly=false){
 if(!exactObject(raw,rulesOnly?['rules']:['rules','tickets']))return null;
 const rules=validateRules(raw.rules);
 if(!rules)return null;
 if(rulesOnly)return {rules};
 if(!Array.isArray(raw.tickets)||raw.tickets.length>100)return null;
 const seen=new Set(),tickets=[];
 for(const t of raw.tickets){
  if(!exactObject(t,['id','category','summary','descriptionTechnique','status','result','createdAt','updatedAt'])||
   !isMemoryUUID(t.id)||seen.has(t.id.toLowerCase())||!FEEDBACK_CATEGORIES.includes(t.category)||!FEEDBACK_SUMMARIES.includes(t.summary)||
   !safeTechnicalDescription(t.descriptionTechnique)||!['pending','treated'].includes(t.status)||
   (t.status==='pending'?t.result!==null:!FEEDBACK_RESULTS.includes(t.result))||!validDate(t.createdAt)||!validDate(t.updatedAt)||t.updatedAt<t.createdAt)return null;
  seen.add(t.id.toLowerCase());tickets.push({id:t.id.toLowerCase(),category:t.category,summary:t.summary,descriptionTechnique:t.descriptionTechnique,status:t.status,result:t.result,createdAt:t.createdAt,updatedAt:t.updatedAt});
 }
 return {rules,tickets};
}
async function memoryRpc({auth,c,input,fetcher,rulesOnly=false}){
 // Only internal callers can access c.auth. SQL independently rechecks JWT owner and project ownership.
 if(!auth?.ok||typeof auth.bearer!=='string'||!c?.auth)return {ok:false,status:403};
 const url=c.auth.endpoint.replace(/\/auth\/v1\/user$/,'')+'/rest/v1/rpc/novaai_memory_v1';
 const payload={p_op:input.op,p_scope:input.scope,p_project_id:input.projectId,p_rule_key:input.key??null,p_rule_value:input.value??null,p_ticket_id:input.id??null,p_category:input.category??null,p_summary:input.summary??null,p_description_technique:input.descriptionTechnique??null,p_result:input.result??null,p_confirmed:input.confirmed===true};
 try{
  const response=await fetcher(url,{method:'POST',headers:{Authorization:'Bearer '+auth.bearer,apikey:c.auth.key,'Content-Type':'application/json',Accept:'application/json'},cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(8000),body:JSON.stringify(payload)});
  if(!response.ok){
   const code=response.status===401?401:response.status===403?403:response.status===409?409:response.status===400?400:503;
   return {ok:false,status:code};
  }
  const raw=await boundedJSON(response),value=validateList(raw,rulesOnly);
  return value?{ok:true,value}:{ok:false,status:503};
 }catch{return {ok:false,status:503};}
}
/** Internal, consented model integration only. Never fetch tickets or text. Caller owns consent and owner verification. */
export async function readMemoryRulesForModel({auth,c,projectId=null,fetcher=globalThis.fetch}){
 if(!auth?.ok||!c?.auth||!(projectId===null||isMemoryUUID(projectId)))throw Error('Mémoire privée non autorisée.');
 const scopes=projectId===null?[{scope:'global',projectId:null}]:[{scope:'global',projectId:null},{scope:'project',projectId:projectId.toLowerCase()}];
 const rows=[];
 for(const scope of scopes){
  const read=await memoryRpc({auth,c,input:{op:'list-rules',...scope},fetcher,rulesOnly:true});
  if(!read.ok)throw Error('Mémoire privée indisponible : aucune demande externe envoyée.');
  for(const rule of read.value.rules)rows.push({scope:scope.scope,key:rule.key,value:rule.value});
 }
 return rows;
}
const send=(res,status,value)=>res.status(status).json(value);
export function createNovaAIMemoryHandler({env=process.env,authFetcher=globalThis.fetch,fetcher=globalThis.fetch}={}){
 return async function handler(req,res){
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
  const c=config(env);
  if(!c.enabled)return send(res,404,{configured:false});
  if(!['GET','POST'].includes(req.method)){res.setHeader('Allow','GET, POST');return send(res,405,{error:'Méthode refusée.'});}
  if(req.headers?.host!==OFFICIAL||!novaAITestOrigin(req))return send(res,403,{error:'Origine refusée.'});
  const auth=await verifyNovaAITestOwner(req,{env,authFetcher});
  if(!auth.ok)return send(res,auth.status,{error:'Accès propriétaire refusé ou indisponible.'});
  if(req.method==='GET')return send(res,200,{configured:c.ready});
  if(!c.ready)return send(res,503,{error:'La mémoire privée n’est pas encore configurée.'});
  const input=parseInput(req);
  if(!input)return send(res,400,{error:'Demande de mémoire invalide ou description suspecte. Relis et retire les données privées.'});
  if(input.descriptionTechnique&&[auth.bearer,c.auth.key,c.auth.owner,c.auth.endpoint].some(s=>input.descriptionTechnique.includes(s)))return send(res,400,{error:'Description suspecte. Aucune mémoire enregistrée.'});
  const out=await memoryRpc({auth,c,input,fetcher});
  if(!out.ok)return send(res,out.status,{error:out.status===403?'Périmètre propriétaire refusé.':out.status===409?'Conflit de mémoire : recharge la liste.':out.status===400?'Action de mémoire refusée.':'Mémoire privée indisponible. Aucune réussite n’est simulée.'});
  return send(res,200,{configured:true,...out.value});
 };
}
export default createNovaAIMemoryHandler();
