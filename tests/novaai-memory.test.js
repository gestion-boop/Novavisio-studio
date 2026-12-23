import test from 'node:test';
import assert from 'node:assert/strict';
import {createNovaAIMemoryHandler,readMemoryRulesForModel} from '../api/_novaai-memory.js';
import {createHealthRoute} from '../api/agent/health.js';
import {safeTechnicalDescription,MEMORY_RULE_VALUES,FEEDBACK_CATEGORIES,FEEDBACK_SUMMARIES,FEEDBACK_RESULTS} from '../shared/novaaiMemoryContract.js';
const owner='11111111-2222-4333-8444-555555555555',other='21111111-2222-4333-8444-555555555555';
const project='31111111-2222-4333-8444-555555555555',id='41111111-2222-4333-8444-555555555555';
const jwt='test.jwt.signature',apiKey='sb_publishable_fake_prod_test',host='novavisio-studio.vercel.app',origin='https://'+host;
const env={VERCEL_ENV:'production',VERCEL_GIT_COMMIT_REF:'main',NOVAAI_MEMORY_READY:'1',NOVAGEN_DIRECTORY_OWNER_ID:owner,NEXT_PUBLIC_SUPABASE_URL:'https://mock.supabase.co',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:apiKey};
const config={auth:{owner,key:apiKey,endpoint:'https://mock.supabase.co/auth/v1/user'}};
const descriptionTechnique='Le bouton réglages devrait rester visible en aperçu.';
const ticket={id,category:'editor',summary:'missing-control',descriptionTechnique,status:'pending',result:null,createdAt:'2026-12-23T12:00:00.000Z',updatedAt:'2026-12-23T12:00:00.000Z'};
const list={rules:[{key:'transition',value:'soft'}],tickets:[ticket]};
const request=(changes={})=>({method:'POST',headers:{host,origin,'sec-fetch-site':'same-origin',authorization:'Bearer '+jwt,'content-type':'application/json'},query:{'novaai-memory':'1'},body:{op:'list',scope:'global',projectId:null},...changes});
const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'content-type':'application/json'}});
const response=()=>{const out={headers:{},code:null,body:null,setHeader(k,v){out.headers[k]=v;},status(c){out.code=c;return out;},json(v){out.body=v;return out;}};return out;};
async function run(h,req=request()){const out=response();await h(req,out);return out;}
function harness(opts={}){
 const calls=[];
 const h=createNovaAIMemoryHandler({env:{...env,...opts.env},authFetcher:async(url,init)=>{calls.push(['auth',url,init]);return opts.auth?opts.auth():json({id:owner});},
 fetcher:async(url,init)=>{calls.push(['rpc',url,init]);return opts.rpc?opts.rpc(url,init):json(list);}});
 return {h,calls};
}
test('owner lists typed global scope, only existing authenticated Supabase calls',async()=>{
 const {h,calls}=harness(),out=await run(h);
 assert.equal(out.code,200);assert.deepEqual(out.body,{configured:true,...list});assert.equal(out.headers['Cache-Control'],'no-store');
 assert.deepEqual(calls.map(x=>x[0]),['auth','rpc']);
 assert.equal(calls[1][1],'https://mock.supabase.co/rest/v1/rpc/novaai_memory_v1');
 assert.equal(calls[1][2].headers.Authorization,'Bearer '+jwt);assert.equal(calls[1][2].headers.apikey,apiKey);assert.equal(calls[1][2].redirect,'error');
 const payload=JSON.parse(calls[1][2].body);
 assert.equal(payload.p_scope,'global');assert.equal(payload.p_project_id,null);assert.equal(payload.p_op,'list');
 assert.equal(JSON.stringify(out.body).includes(owner),false);assert.equal(JSON.stringify(out.body).includes(jwt),false);
});
test('owner lists project exact scope; UUID normalized',async()=>{
 const {h,calls}=harness(),p='aaaaaaaa-2222-4333-8444-555555555555';
 const out=await run(h,request({body:{op:'list',scope:'project',projectId:p.toUpperCase()}}));assert.equal(out.code,200);
 assert.equal(JSON.parse(calls[1][2].body).p_project_id,p);
});
for(const [name,body,field,value] of [
 ['save rule',{op:'save-rule',scope:'global',projectId:null,key:'palette',value:'bar',confirmed:true},'p_rule_value','bar'],
 ['delete rule',{op:'delete-rule',scope:'project',projectId:project,key:'transition',confirmed:true},'p_rule_key','transition'],
 ['create feedback',{op:'create-ticket',scope:'project',projectId:project,id,category:'editor',summary:'missing-control',descriptionTechnique,confirmed:true},'p_description_technique',descriptionTechnique],
 ['delete feedback',{op:'delete-ticket',scope:'global',projectId:null,id,confirmed:true},'p_ticket_id',id],
 ['treat feedback',{op:'treat-ticket',scope:'project',projectId:project,id,result:'documented',confirmed:true},'p_result','documented']
]){
 test(name+' confirmed => exact scope/operation to RPC',async()=>{
  const {h,calls}=harness();const out=await run(h,request({body}));assert.equal(out.code,200);
  const payload=JSON.parse(calls[1][2].body);assert.equal(payload.p_op,body.op);assert.equal(payload.p_confirmed,true);assert.equal(payload.p_project_id,body.projectId);assert.equal(payload[field],value);
 });
 test(name+' missing confirmation => no RPC',async()=>{const {h,calls}=harness();const out=await run(h,request({body:{...body,confirmed:false}}));assert.equal(out.code,400);assert.deepEqual(calls.map(x=>x[0]),['auth']);});
}
for(const [label,overrides,code,callsExpected] of [
 ['disabled',{env:{NOVAAI_MEMORY_READY:'0'}},404,[]],
 ['preview',{env:{VERCEL_ENV:'preview'}},404,[]],
 ['other branch',{env:{VERCEL_GIT_COMMIT_REF:'sandbox'}},404,[]],
 ['non-owner',{auth:()=>json({id:other})},403,['auth']],
 ['expired token',{auth:()=>json({},401)},401,['auth']],
 ['project not owned',{rpc:()=>json({message:'private project'},403)},403,['auth','rpc']],
 ['conflict',{rpc:()=>json({message:'private conflict'},409)},409,['auth','rpc']],
 ['missing migration',{rpc:()=>json({code:'PGRST202'},404)},503,['auth','rpc']],
 ['database failure',{rpc:()=>json({message:'private secret'},500)},503,['auth','rpc']],
 ['database timeout',{rpc:()=>{throw Error('private db detail');}},503,['auth','rpc']],
 ['response extra field',{rpc:()=>json({...list,ownerId:owner})},503,['auth','rpc']],
 ['response extra ticket field',{rpc:()=>json({...list,tickets:[{...ticket,projectId:project}]})},503,['auth','rpc']],
 ['response invalid rule',{rpc:()=>json({...list,rules:[{key:'arbitrary',value:'script'}]})},503,['auth','rpc']],
 ['response suspect description',{rpc:()=>json({...list,tickets:[{...ticket,descriptionTechnique:'Contact : test@example.fr'}]})},503,['auth','rpc']],
 ['response duplicate rule',{rpc:()=>json({...list,rules:[...list.rules,...list.rules]})},503,['auth','rpc']],
 ['response duplicate tickets',{rpc:()=>json({...list,tickets:[ticket,ticket]})},503,['auth','rpc']],
 ['response invalid treated result',{rpc:()=>json({...list,tickets:[{...ticket,status:'treated'}]})},503,['auth','rpc']],
 ['response invalid dates',{rpc:()=>json({...list,tickets:[{...ticket,updatedAt:'2026-02-31T12:00:00.000Z'}]})},503,['auth','rpc']]
]){
 test(label,async()=>{const {h,calls}=harness(overrides),out=await run(h);assert.equal(out.code,code);assert.deepEqual(calls.map(x=>x[0]),callsExpected);assert.equal(JSON.stringify(out.body).includes('private'),false);assert.equal(JSON.stringify(out.body).includes(owner),false);});
}
test('GET status authenticates without database (status only)',async()=>{
 const {h,calls}=harness();const out=await run(h,request({method:'GET',body:undefined}));
 assert.deepEqual(out.body,{configured:true});assert.deepEqual(calls.map(x=>x[0]),['auth']);
});
test('wrong host/origin and absent bearer denied before database',async()=>{
 for(const headers of [{...request().headers,host:'attacker.invalid'},{...request().headers,origin:'https://attacker.invalid'},{...request().headers,'sec-fetch-site':'cross-site'},{...request().headers,authorization:''}]){
  const {h,calls}=harness();const out=await run(h,request({headers}));assert.ok([401,403].includes(out.code));assert.deepEqual(calls,[]);
 }
});
test('local and API input filters reject common PII, secrets, URLs and executable text',async()=>{
 assert.equal(safeTechnicalDescription(descriptionTechnique),true);
 assert.equal(safeTechnicalDescription('Ajouter un aperçu 1080 x 1920 pour la galerie.'),true);
 const suspicious=['Contacter test@example.fr','https://example.fr','www.example.fr','example.com','06 11 22 33 44','+33 6 11 22 33 44','12 rue des Lilas','Mme Dupont','client : Dupont','IBAN FR76 1234 1234','token: xyz','sk-abcdefghijklmnopqrstuvwxyz','eyJabcdefghijklmnopqrstuvwxyz.abc.def','<script>alert(1)</script>','javascript:alert(1)','`rm -rf`','rm -rf tous les fichiers','curl example','function()','{{instruction}}','/home/user/file','C:\\users\\private','texte\nmultiligne','a'.repeat(501),id,'abc123456',''];
 const base={op:'create-ticket',scope:'project',projectId:project,id,category:'editor',summary:'missing-control',confirmed:true};
 for(const value of suspicious){assert.equal(safeTechnicalDescription(value),false,value);const {h,calls}=harness();const out=await run(h,request({body:{...base,descriptionTechnique:value}}));assert.equal(out.code,400,value);assert.deepEqual(calls.map(x=>x[0]),['auth']);}
});
test('invalid scopes, extra fields, raw rules and summaries denied before RPC',async()=>{
 const invalid=[{op:'list',scope:'global',projectId:project},{op:'list',scope:'project',projectId:null},{op:'list',scope:'project',projectId:'00000000-0000-0000-0000-000000000000'},{op:'list',scope:'workspace',projectId:project},{op:'list',scope:'global',projectId:null,all:true},
 {op:'save-rule',scope:'global',projectId:null,key:'transition',value:'script',confirmed:true},{op:'save-rule',scope:'global',projectId:null,key:'__proto__',value:'x',confirmed:true},{op:'treat-ticket',scope:'global',projectId:null,id,result:'écrit libre',confirmed:true},{op:'create-ticket',scope:'project',projectId:project,id,category:'editor',summary:'texte libre',descriptionTechnique,confirmed:true}];
 for(const body of invalid){const {h,calls}=harness();const out=await run(h,request({body}));assert.equal(out.code,400,JSON.stringify(body));assert.deepEqual(calls.map(x=>x[0]),['auth']);}
});
test('model helper retrieves rules only global+exact project, returns no IDs/tickets/description',async()=>{
 const calls=[];const rows=await readMemoryRulesForModel({auth:{ok:true,bearer:jwt},c:config,projectId:project,fetcher:async(url,init)=>{const body=JSON.parse(init.body);calls.push([url,body]);return json({rules:body.p_scope==='global'?[{key:'transition',value:'soft'}]:[{key:'transition',value:'instant'}]});}});
 assert.deepEqual(rows,[{scope:'global',key:'transition',value:'soft'},{scope:'project',key:'transition',value:'instant'}]);
 assert.deepEqual(calls.map(x=>[x[1].p_op,x[1].p_scope,x[1].p_project_id]),[['list-rules','global',null],['list-rules','project',project]]);
 assert.equal(JSON.stringify(rows).includes(project),false);
});
test('model helper fails closed on unauthorized project or accidental ticket response',async()=>{
 for(const fetcher of [async(_url,init)=>JSON.parse(init.body).p_scope==='project'?json({},403):json({rules:[]}),async()=>json(list)]){
  await assert.rejects(readMemoryRulesForModel({auth:{ok:true,bearer:jwt},c:config,projectId:project,fetcher}),/Mémoire privée/);
 }
});
test('health dispatch preserves legacy/pilot/prod and memory default off; no extra Vercel function',async()=>{
 const called=[];
 const route=createHealthRoute({original:()=>called.push('legacy'),pilot:()=>called.push('pilot'),prod:()=>called.push('prod'),memory:()=>called.push('memory')});
 route({query:{}},response());route({query:{'novaai-pilot':'1'}},response());route({query:{'novaai-prod':'1'}},response());route({query:{'novaai-memory':'1'}},response());
 assert.deepEqual(called,['legacy','pilot','prod','memory']);
});
test('rule and feedback enums constrained; no actionable publication or payload field',()=>{
 assert.equal(Object.keys(MEMORY_RULE_VALUES).length,10);assert.ok(FEEDBACK_CATEGORIES.includes('sharing'));assert.ok(FEEDBACK_SUMMARIES.includes('unsupported-action'));assert.ok(FEEDBACK_RESULTS.includes('not-supported'));
 assert.equal(Object.hasOwn(MEMORY_RULE_VALUES,'publish'),false);
});
