import {authFixtureEnv,ownerJwt,ownerAuthFetcher} from './fixtures/novaAIAuth';
import {describe,expect,it,vi} from 'vitest';
// @ts-expect-error Vercel function is JavaScript and exercised as its runtime contract.
import {createNovaAIHandler} from '../api/_novaai-test.js';
// @ts-expect-error Vercel route JavaScript.
import {createHealthRoute,config as healthConfig} from '../api/agent/health.js';
import {agentRoute} from '../api/_agent.js';
import {readdirSync,existsSync} from 'node:fs';
import {resolve,basename} from 'node:path';

const env={...authFixtureEnv,VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:'test-chatgpt',NOVAAI_N8N_WEBHOOK:'https://novastudio-ai-test.app.n8n.cloud/webhook/novaai-test',NOVAAI_N8N_SECRET:'workflow-secret-test-fixture-1234567890'};
const message='Propose une correction de la sphère';
const requestId='01234567-89ab-cdef-0123-456789abcdef';
const makeReq=(patch={})=>({method:'POST',headers:{host:'novastudio-test.vercel.app','sec-fetch-site':'same-origin',origin:'https://novastudio-test.vercel.app','content-type':'application/json',authorization:`Bearer ${ownerJwt}`},body:{message,requestId},...patch});
function recorder(){const result:{status?:number;value?:unknown;headers:Record<string,string>}={headers:{}};return {result,res:{setHeader:(k:string,v:string)=>{result.headers[k]=v;},status:(s:number)=>{result.status=s;return {json:(v:unknown)=>{result.value=v;return result;}};}}};}
const valid={answer:'Bilan des spécialistes',providers:[{id:'openai',status:'complete',text:'Analyse'},{id:'claude',status:'complete',text:'Contrôle'}]};
const json=(v:unknown)=>new Response(JSON.stringify(v),{headers:{'Content-Type':'application/json'}});
async function invoke(handler:Function,request=makeReq()){const {res,result}=recorder();await handler(request,res);return result;}

describe('NovaAI TEST : pont sans accès au projet',()=>{
  it.each([{VERCEL_ENV:'production'},{VERCEL_GIT_COMMIT_REF:'main'},{VERCEL_ENV:'development'},{}])('refuse tout appel hors TEST Preview ou variables absentes (%o)',async patch=>{
    const fetcher=vi.fn();const handler=createNovaAIHandler({authFetcher:ownerAuthFetcher,env:Object.keys(patch).length?{...env,...patch}:{},fetcher});
    expect((await invoke(handler,makeReq({method:'GET'}))).status).toBe(404);
    expect((await invoke(handler)).status).toBe(404);expect(fetcher).not.toHaveBeenCalled();
  });
  it.each(['https://evil.example/webhook/novaai-test','https://novastudio-ai-test.app.n8n.cloud.evil.example/webhook/no','https://novastudio-ai-test.app.n8n.cloud/webhook-test/no','https://novastudio-ai-test.app.n8n.cloud/webhook/no?secret=x','http://novastudio-ai-test.app.n8n.cloud/webhook/no'])('refuse les cibles non autorisées %s',async url=>{
    const fetcher=vi.fn(),h=createNovaAIHandler({authFetcher:ownerAuthFetcher,env:{...env,NOVAAI_N8N_WEBHOOK:url},fetcher});
    expect((await invoke(h,makeReq({method:'GET'}))).value).toEqual({configured:false,providers:{openai:false,claude:false,muse:false}});
    expect((await invoke(h)).status).toBe(503);expect(fetcher).not.toHaveBeenCalled();
  });
  it('ne révèle aucun secret dans le statut GET',async()=>{
    const h=createNovaAIHandler({authFetcher:ownerAuthFetcher,env});const r=await invoke(h,makeReq({method:'GET'}));
    expect(r.value).toEqual({configured:true,providers:{openai:true,claude:true,muse:false}});expect(r.headers['Cache-Control']).toBe('no-store');
  });
  it('refuse le pont sans configuration Auth propriétaire, sans aucun ancien code de secours',async()=>{
    const h=createNovaAIHandler({authFetcher:ownerAuthFetcher,env:{...env,NOVAGEN_DIRECTORY_OWNER_ID:'',NOVAAI_ACCESS_SECRET:'old-static-fixture'}});expect((await invoke(h)).status).toBe(503);
  });
  it('refuse origine tierce, clé absente ou incorrecte et méthode GET remplacée',async()=>{
    const fetcher=vi.fn(),h=createNovaAIHandler({authFetcher:ownerAuthFetcher,env,fetcher});const req=makeReq();
    expect((await invoke(h,makeReq({method:'DELETE'}))).status).toBe(405);
    expect((await invoke(h,makeReq({headers:{...req.headers,origin:'https://evil.example'}}))).status).toBe(403);
    expect((await invoke(h,makeReq({headers:{...req.headers,authorization:'Bearer bad'}}))).status).toBe(401);
    expect((await invoke(h,makeReq({headers:{...req.headers,authorization:''}}))).status).toBe(401);expect(fetcher).not.toHaveBeenCalled();
  });
  it.each([{message,requestId,project:'UUID privé'},{message:'',requestId},{message:'x'.repeat(3001),requestId},{message:'token: test-secret',requestId},{message:'https://example.com/share.html?t=private',requestId},{message,requestId:'bad'}])('bloque données ou demande invalides %o',async body=>{
    const fetcher=vi.fn(),h=createNovaAIHandler({authFetcher:ownerAuthFetcher,env,fetcher});expect((await invoke(h,makeReq({body}))).status).toBe(400);expect(fetcher).not.toHaveBeenCalled();
  });
  it('ne transmet que le texte choisi à n8n, authentifié sans secret propriétaire',async()=>{
    const fetcher=vi.fn().mockResolvedValue(json({...valid,internal:'not returned'})),h=createNovaAIHandler({authFetcher:ownerAuthFetcher,env,fetcher});const r=await invoke(h);
    expect(r.status).toBe(200);expect(r.value).toEqual(valid);
    expect(fetcher).toHaveBeenCalledExactlyOnceWith(env.NOVAAI_N8N_WEBHOOK,expect.objectContaining({method:'POST',redirect:'error',headers:{'Content-Type':'application/json','X-NovaAI-Key':env.NOVAAI_N8N_SECRET,Accept:'application/json'},body:JSON.stringify({message,requestId})}));
    expect(JSON.stringify(fetcher.mock.calls)).not.toContain(ownerJwt);
  });
  it.each([{answer:'',providers:valid.providers},{answer:'fake',providers:[{id:'claude',status:'complete'}]},{answer:'fake',providers:[...valid.providers,{id:'muse',status:'complete'}]},{answer:'too big',providers:[{id:'openai',status:'complete',text:'x'.repeat(70000)}]}])('refuse une réponse frauduleuse ou incomplète',async value=>{
    const h=createNovaAIHandler({authFetcher:ownerAuthFetcher,env,fetcher:vi.fn().mockResolvedValue(json(value))});expect((await invoke(h)).status).toBe(502);
  });
  it('accepte une contribution Muse seulement après activation explicite',async()=>{
    const v={...valid,providers:[...valid.providers,{id:'muse',status:'complete',text:'Maquette proposée'}]};const h=createNovaAIHandler({authFetcher:ownerAuthFetcher,env:{...env,NOVAAI_MUSE_READY:'1'},fetcher:vi.fn().mockResolvedValue(json(v))});expect((await invoke(h)).value).toEqual(v);
  });
  it('refuse doublons et sixième demande dans la même instance',async()=>{
    const fetcher=vi.fn().mockImplementation(()=>json(valid)),h=createNovaAIHandler({authFetcher:ownerAuthFetcher,env,fetcher,now:()=>1});expect((await invoke(h)).status).toBe(200);expect((await invoke(h)).status).toBe(409);
    for(let i=1;i<=5;i++){const res=await invoke(h,makeReq({body:{message,requestId:requestId.slice(0,-1)+i}}));expect(res.status).toBe(i===5?429:200);}
    expect(fetcher).toHaveBeenCalledTimes(5);
  });
  it('ne renvoie ni erreur fournisseur brute ni clé, et ne relance jamais',async()=>{
    const fetcher=vi.fn().mockRejectedValue(new Error(env.NOVAAI_N8N_SECRET)),h=createNovaAIHandler({authFetcher:ownerAuthFetcher,env,fetcher});const r=await invoke(h);expect(r.status).toBe(502);expect(JSON.stringify(r)).not.toContain(env.NOVAAI_N8N_SECRET);expect((await invoke(h)).status).toBe(409);expect(fetcher).toHaveBeenCalledTimes(1);
  });
});


describe('Partage non conflictuel de la fonction Health (Hobby 12 fonctions max)',()=>{
  it('conserve les 12 routes existantes, aucun point d’entrée serveur supplémentaire',()=>{
    const routes=readdirSync(resolve('api'),{recursive:true}).map(String).filter(p=>p.endsWith('.js')&&!basename(p).startsWith('_'));
    expect(routes).toHaveLength(12);expect(routes).toContain('agent/health.js');expect(existsSync('api/novaai-test.js')).toBe(false);expect(healthConfig.maxDuration).toBe(120);
  });
  it('route les appels anciens au handler d’origine, y compris les sélecteurs ambigus',async()=>{
    const original=vi.fn().mockImplementation((_req,res)=>res.status(200).json({legacy:true})),novaAIHandler=vi.fn();const handler=createHealthRoute({original,novaAIHandler});
    for(const query of [undefined,{}, {'novaai-test':'0'}, {'novaai-test':['1','1']}])expect((await invoke(handler,makeReq({method:'GET',query}))).value).toEqual({legacy:true});
    expect(original).toHaveBeenCalledTimes(4);expect(novaAIHandler).not.toHaveBeenCalled();
  });
  it.each([{VERCEL_ENV:'production'},{VERCEL_GIT_COMMIT_REF:'main'},{VERCEL_GIT_COMMIT_REF:'other-preview'}])('envoie le sélecteur exact au pont et préserve le refus hors Preview même à travers Health (%o)',async patch=>{
    const original=vi.fn(),fetcher=vi.fn();const novaAIHandler=createNovaAIHandler({authFetcher:ownerAuthFetcher,env:{...env,...patch},fetcher});const h=createHealthRoute({original,novaAIHandler});
    expect((await invoke(h,makeReq({method:'GET',query:{'novaai-test':'1'}}))).status).toBe(404);
    expect((await invoke(h,makeReq({query:{'novaai-test':'1'}}))).status).toBe(404);expect(original).not.toHaveBeenCalled();expect(fetcher).not.toHaveBeenCalled();
  });
  it('GET Health sans query est strictement identique au vrai handler historique avec ou sans la clé agent',async()=>{
    const cfg={apiKey:'legacy-agent-key-test',ownerId:'fixture',supabaseUrl:'https://fixture.example',serviceKey:'fixture'};
    const original=agentRoute('GET','health',{config:cfg});const n=vi.fn();const combined=createHealthRoute({original,novaAIHandler:n});
    for(const authorization of ['',`Bearer ${cfg.apiKey}`]){const request=makeReq({method:'GET',headers:{authorization},query:{}});expect(await invoke(combined,request)).toEqual(await invoke(original,request));}
    expect(n).not.toHaveBeenCalled();
  });
  it('le sélecteur exact et le JWT propriétaire vérifié authentifient le vrai contrat sans passer par l’API agent',async()=>{
    const original=vi.fn(),fetcher=vi.fn().mockResolvedValue(json(valid));const h=createHealthRoute({original,novaAIHandler:createNovaAIHandler({authFetcher:ownerAuthFetcher,env,fetcher})});
    expect((await invoke(h,makeReq({method:'GET',query:{'novaai-test':'1'}}))).value).toEqual({configured:true,providers:{openai:true,claude:true,muse:false}});
    expect((await invoke(h,makeReq({query:{'novaai-test':'1'}}))).value).toEqual(valid);expect(original).not.toHaveBeenCalled();expect(fetcher).toHaveBeenCalledTimes(1);
  });
});
