import test from 'node:test';
import assert from 'node:assert/strict';
import {createNovaAIProdHandler,NOVAAI_PROD_ORIGIN,NOVAAI_PROD_WEBHOOK} from '../api/_novaai-prod.js';
import {createHealthRoute} from '../api/agent/health.js';
const owner='11111111-2222-4333-8444-555555555555',other='21111111-2222-4333-8444-555555555555';
const jwt='test.jwt.signature',apiKey='sb_publishable_fake_prod_test',secret='fake-webhook-test-only-1234567890-abcd';
const env={VERCEL_ENV:'production',VERCEL_GIT_COMMIT_REF:'main',NOVAAI_PROD_READY:'1',NOVAGEN_DIRECTORY_OWNER_ID:owner,NEXT_PUBLIC_SUPABASE_URL:'https://mock.supabase.co',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:apiKey,NOVAAI_PROD_N8N_WEBHOOK:NOVAAI_PROD_WEBHOOK,NOVAAI_PROD_N8N_SECRET:secret};
const requestId='12345678-9999-4234-8234-123456789abc';
const request=(changes={})=>({method:'POST',headers:{host:new URL(NOVAAI_PROD_ORIGIN).host,origin:NOVAAI_PROD_ORIGIN,'sec-fetch-site':'same-origin',authorization:'Bearer '+jwt,'content-type':'application/json'},query:{'novaai-prod':'1'},body:{message:'Masque le bouton paramètres',requestId,mode:'actions-v3'},...changes});
const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'content-type':'application/json'}});
const goodPlan={version:1,actions:[{kind:'settings-button',enabled:false,cible:null}]};
const upstreamResponse=(plan=goodPlan)=>({answer:'Discarded upstream answer',providers:[{id:'openai',status:'complete',text:JSON.stringify(plan)}]});
const response=()=>{const out={headers:{},code:null,body:null,setHeader(k,v){out.headers[k]=v;},status(c){out.code=c;return out;},json(v){out.body=v;return out;}};return out;};
async function run(h,req=request()){const out=response();await h(req,out);return out;}
function harness(opts={}){
 const calls=[];
 const h=createNovaAIProdHandler({env:{...env,...opts.env},authFetcher:async(url,init)=>{calls.push(['auth',url,init]);return opts.auth?opts.auth():json({id:owner});},
 quotaFetcher:async(url,init)=>{calls.push(['quota',url,init]);return opts.quota?opts.quota():json('reserved');},
 fetcher:async(url,init)=>{calls.push(['model',url,init]);return opts.model?opts.model():json(upstreamResponse());}});
 return {h,calls};
}
test('valid owner => auth, atomic reservation, model in this order; no quota credentials in model request',async()=>{
 const {h,calls}=harness(),out=await run(h);
 assert.equal(out.code,200);assert.equal(out.body.providers[0].text,JSON.stringify(goodPlan));assert.equal(out.body.actionProtocol,3);
 assert.deepEqual(calls.map(x=>x[0]),['auth','quota','model']);assert.equal(out.headers['Cache-Control'],'no-store');
 assert.equal(calls[1][1],'https://mock.supabase.co/rest/v1/rpc/novaai_prod_reserve_v1');
 assert.equal(calls[1][2].headers.Authorization,'Bearer '+jwt);assert.equal(calls[1][2].headers.apikey,apiKey);
 assert.deepEqual(JSON.parse(calls[1][2].body),{p_request_id:requestId});
 assert.equal(calls[2][1],NOVAAI_PROD_WEBHOOK);assert.equal(calls[2][2].headers['X-NovaAI-Key'],secret);
 assert.equal(calls[2][2].redirect,'error');
 const external=JSON.stringify(JSON.parse(calls[2][2].body));
 for(const forbidden of [jwt,apiKey,secret,owner])assert.equal(external.includes(forbidden),false);
 assert.equal(external.includes(requestId),true);assert.equal(JSON.stringify(out.body).includes('Discarded upstream answer'),false);
});
for (const [label,overrides,code,callsExpected] of [
 ['disabled',{env:{NOVAAI_PROD_READY:'0'}},404,[]],
 ['preview',{env:{VERCEL_ENV:'preview'}},404,[]],
 ['other branch',{env:{VERCEL_GIT_COMMIT_REF:'sandbox'}},404,[]],
 ['wrong URL',{env:{NOVAAI_PROD_N8N_WEBHOOK:NOVAAI_PROD_WEBHOOK+'?redirect=1'}},503,['auth']],
 ['test URL',{env:{NOVAAI_PROD_N8N_WEBHOOK:'https://novastudio-ai-test.app.n8n.cloud/webhook/test'}},503,['auth']],
 ['foreign host',{env:{NOVAAI_PROD_N8N_WEBHOOK:'https://evil.invalid/webhook/novaai-production-v1'}},503,['auth']],
 ['missing webhook secret',{env:{NOVAAI_PROD_N8N_SECRET:''}},503,['auth']],
 ['reused TEST credential',{env:{NOVAAI_N8N_SECRET:secret}},503,['auth']],
 ['non-owner',{auth:()=>json({id:other})},403,['auth']],
 ['expired token',{auth:()=>json({},401)},401,['auth']],
 ['quota exhausted',{quota:()=>json('limit')},429,['auth','quota']],
 ['duplicate request',{quota:()=>json('duplicate')},409,['auth','quota']],
 ['quota DB unavailable',{quota:()=>json({message:'sensitive error should not leak'},500)},503,['auth','quota']],
 ['quota missing migration',{quota:()=>json({code:'PGRST202'},404)},503,['auth','quota']],
 ['quota unexpected response',{quota:()=>json({status:'reserved'})},503,['auth','quota']],
 ['quota timeout',{quota:()=>{throw Error('secret db detail');}},503,['auth','quota']],
 ['bad plan',{model:()=>json(upstreamResponse({version:1,actions:[{kind:'unknown',cible:null}]}))},502,['auth','quota','model']],
 ['model timeout',{model:()=>{throw Error('sensitive upstream detail');}},502,['auth','quota','model']],
 ['model secret echo',{model:()=>json({...upstreamResponse(),answer:secret})},502,['auth','quota','model']],
 ['unexpected provider',{model:()=>json({...upstreamResponse(),providers:[...upstreamResponse().providers,{id:'claude',status:'complete',text:'extra'}]})},502,['auth','quota','model']],
 ]){
 test(label,async()=>{const {h,calls}=harness(overrides),out=await run(h);assert.equal(out.code,code);assert.deepEqual(calls.map(x=>x[0]),callsExpected);assert.equal(JSON.stringify(out.body).includes('sensitive'),false);assert.equal(JSON.stringify(out.body).includes(secret),false);});
}
test('GET status authenticates without quota or upstream; reports configuration only',async()=>{
 const {h,calls}=harness(),out=await run(h,request({method:'GET',body:undefined}));
 assert.equal(out.code,200);assert.equal(out.body.configured,true);assert.equal(out.body.dailyLimit,8);assert.deepEqual(calls.map(x=>x[0]),['auth']);
});
test('wrong host/origin/absent same origin blocked before authentication',async()=>{
 for(const headers of [{...request().headers,host:'attacker.invalid'},{...request().headers,origin:'https://attacker.invalid'},{...request().headers,'sec-fetch-site':'cross-site'}]){
  const {h,calls}=harness(),out=await run(h,request({headers}));assert.equal(out.code,403);assert.deepEqual(calls,[]);
 }
});
test('no bearer blocked before external auth request',async()=>{
 const {h,calls}=harness(),out=await run(h,request({headers:{...request().headers,authorization:''}}));assert.equal(out.code,401);assert.deepEqual(calls,[]);
});
test('invalid input denied before quota consumption',async()=>{
 for(const body of [{...request().body,requestId:'------------------------------------'},{...request().body,project:{name:'private'}},{...request().body,mode:'advice'},{...request().body,message:'email test@example.test'},{...request().body,message:secret},{...request().body,message:'a'.repeat(3001)}]){
  const {h,calls}=harness(),out=await run(h,request({body}));assert.equal(out.code,400);assert.deepEqual(calls.map(x=>x[0]),['auth']);
 }
});
test('empty valid action list is safe and returned as explicit plan, not an automatic execution',async()=>{const {h}=harness({model:()=>json(upstreamResponse({version:1,actions:[]}))});const out=await run(h);assert.equal(out.code,200);assert.equal(out.body.providers[0].text,'{"version":1,"actions":[]}');});
test('health dispatch preserves existing GET and pilot entry; no extra Vercel function',async()=>{
 const called=[];
 const route=createHealthRoute({original:()=>called.push('legacy'),pilot:()=>called.push('pilot'),prod:()=>called.push('prod')});
 route({query:{}},response());route({query:{'novaai-pilot':'1'}},response());route({query:{'novaai-prod':'1'}},response());
 assert.deepEqual(called,['legacy','pilot','prod']);
});
test('multiple server instances consume only successful reservations (mock quota service, not SQL concurrency certification)',async()=>{
 const seen=new Set();let granted=0;let modelCalls=0;
 const quotaFetcher=async(_url,init)=>{const id=JSON.parse(init.body).p_request_id;if(seen.has(id))return json('duplicate');if(granted>=8)return json('limit');seen.add(id);granted++;return json('reserved');};
 const instantiate=()=>createNovaAIProdHandler({env,authFetcher:async()=>json({id:owner}),quotaFetcher,fetcher:async()=>{modelCalls++;return json(upstreamResponse());}});
 const ids=Array.from({length:12},(_,i)=>'12345678-9999-4234-8234-'+String(i+1).padStart(12,'0'));
 const output=await Promise.all(ids.map(id=>run(instantiate(),request({body:{...request().body,requestId:id}}))));
 assert.equal(output.filter(x=>x.code===200).length,8);assert.equal(output.filter(x=>x.code===429).length,4);assert.equal(modelCalls,8);
 assert.equal((await run(instantiate(),request({body:{...request().body,requestId:ids[0]}}))).code,409);assert.equal(modelCalls,8);
});

test('legacy coordinator may include skipped provider metadata only; never return it',async()=>{const {h}=harness({model:()=>json({...upstreamResponse(),providers:[...upstreamResponse().providers,{id:'claude',status:'skipped'},{id:'muse',status:'skipped',text:''}]})});const out=await run(h);assert.equal(out.code,200);assert.deepEqual(out.body.providers,[{id:'openai',status:'complete',text:JSON.stringify(goodPlan)}]);});
test('skipped provider with content is refused',async()=>{const {h}=harness({model:()=>json({...upstreamResponse(),providers:[...upstreamResponse().providers,{id:'claude',status:'skipped',text:'unexpected content'}]})});assert.equal((await run(h)).code,502);});
test('extra provider error or duplicate provider rejected',async()=>{
 for(const extra of [{id:'muse',status:'error'},{id:'openai',status:'complete',text:JSON.stringify(goodPlan)}]){
  const {h}=harness({model:()=>json({...upstreamResponse(),providers:[...upstreamResponse().providers,extra]})});
  assert.equal((await run(h)).code,502);
 }
});
test('consentement mémoire: règle scope pertinente, pas ID/texte ticket dans enveloppe, aucun modèle sans mémoire lisible',async()=>{
 const calls=[],projectId='33333333-4444-4555-8666-777777777777';
 const h=createNovaAIProdHandler({env:{...env,NOVAAI_MEMORY_READY:'1'},authFetcher:async()=>json({id:owner}),memoryFetcher:async(url,init)=>{calls.push(['memory',JSON.parse(init.body)]);return json({rules:[{key:'palette',value:JSON.parse(init.body).p_scope==='project'?'project':'bar'}]});},quotaFetcher:async()=>{calls.push(['quota']);return json('reserved');},fetcher:async(url,init)=>{const envelope=JSON.parse(init.body);calls.push(['model',envelope]);return json(upstreamResponse({version:1,actions:[]}));}});
 const body={...request().body,message:'Harmonise les couleurs de la palette et des boutons',memory:{consent:true,projectId}};const out=await run(h,request({body}));assert.equal(out.code,200);assert.deepEqual(calls.map(x=>x[0]),['memory','memory','quota','model']);assert.equal(calls[0][1].p_op,'list-rules');assert.equal(calls[1][1].p_project_id,projectId);const envelope=calls[3][1];assert.equal(envelope.rules.find(r=>r.id==='USR-02').scope,'scope');assert.ok(envelope.rules.length<=8);assert.ok(!JSON.stringify(envelope).includes(projectId));
 const failed=createNovaAIProdHandler({env:{...env,NOVAAI_MEMORY_READY:'1'},authFetcher:async()=>json({id:owner}),memoryFetcher:async()=>json({},403),quotaFetcher:async()=>{throw Error('quota must not be used');},fetcher:async()=>{throw Error('model must not be used');}});assert.equal((await run(failed,request({body}))).code,503);
 const disabled=harness();assert.equal((await run(disabled.h,request({body}))).code,503);assert.deepEqual(disabled.calls.map(x=>x[0]),['auth']);assert.equal((await run(disabled.h,request({body:{...body,memory:{consent:false,projectId}}}))).code,400);
});
