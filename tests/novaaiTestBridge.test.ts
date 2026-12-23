import {describe,expect,it,vi} from 'vitest';
// @ts-expect-error Vercel function is JavaScript and exercised as its runtime contract.
import {createNovaAIHandler} from '../api/novaai-test.js';

const env={VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:'test-chatgpt',NOVAAI_N8N_WEBHOOK:'https://novastudio-ai-test.app.n8n.cloud/webhook/novaai-test',NOVAAI_N8N_SECRET:'workflow-secret-test-fixture-1234567890',NOVAAI_ACCESS_SECRET:'owner-secret-test-fixture-1234567890'};
const message='Propose une correction de la sphère';
const requestId='01234567-89ab-cdef-0123-456789abcdef';
const makeReq=(patch={})=>({method:'POST',headers:{host:'novastudio-test.vercel.app',origin:'https://novastudio-test.vercel.app','content-type':'application/json',authorization:`Bearer ${env.NOVAAI_ACCESS_SECRET}`},body:{message,requestId},...patch});
function recorder(){const result:{status?:number;value?:unknown;headers:Record<string,string>}={headers:{}};return {result,res:{setHeader:(k:string,v:string)=>{result.headers[k]=v;},status:(s:number)=>{result.status=s;return {json:(v:unknown)=>{result.value=v;return result;}};}}};}
const valid={answer:'Bilan des spécialistes',providers:[{id:'openai',status:'complete',text:'Analyse'},{id:'claude',status:'complete',text:'Contrôle'}]};
const json=(v:unknown)=>new Response(JSON.stringify(v),{headers:{'Content-Type':'application/json'}});
async function invoke(handler:Function,request=makeReq()){const {res,result}=recorder();await handler(request,res);return result;}

describe('NovaAI TEST : pont sans accès au projet',()=>{
  it.each([{VERCEL_ENV:'production'},{VERCEL_GIT_COMMIT_REF:'main'},{VERCEL_ENV:'development'},{}])('refuse tout appel hors TEST Preview ou variables absentes (%o)',async patch=>{
    const fetcher=vi.fn();const handler=createNovaAIHandler({env:Object.keys(patch).length?{...env,...patch}:{},fetcher});
    expect((await invoke(handler,makeReq({method:'GET'}))).status).toBe(404);
    expect((await invoke(handler)).status).toBe(404);expect(fetcher).not.toHaveBeenCalled();
  });
  it.each(['https://evil.example/webhook/novaai-test','https://novastudio-ai-test.app.n8n.cloud.evil.example/webhook/no','https://novastudio-ai-test.app.n8n.cloud/webhook-test/no','https://novastudio-ai-test.app.n8n.cloud/webhook/no?secret=x','http://novastudio-ai-test.app.n8n.cloud/webhook/no'])('refuse les cibles non autorisées %s',async url=>{
    const fetcher=vi.fn(),h=createNovaAIHandler({env:{...env,NOVAAI_N8N_WEBHOOK:url},fetcher});
    expect((await invoke(h,makeReq({method:'GET'}))).value).toEqual({configured:false,providers:{openai:false,claude:false,muse:false}});
    expect((await invoke(h)).status).toBe(503);expect(fetcher).not.toHaveBeenCalled();
  });
  it('ne révèle aucun secret dans le statut GET',async()=>{
    const h=createNovaAIHandler({env});const r=await invoke(h,makeReq({method:'GET'}));
    expect(r.value).toEqual({configured:true,providers:{openai:true,claude:true,muse:false}});expect(r.headers['Cache-Control']).toBe('no-store');
  });
  it('empêche la réutilisation de la clé webhook comme clé de propriétaire',async()=>{
    const h=createNovaAIHandler({env:{...env,NOVAAI_ACCESS_SECRET:env.NOVAAI_N8N_SECRET}});expect((await invoke(h)).status).toBe(503);
  });
  it('refuse origine tierce, clé absente ou incorrecte et méthode GET remplacée',async()=>{
    const fetcher=vi.fn(),h=createNovaAIHandler({env,fetcher});const req=makeReq();
    expect((await invoke(h,makeReq({method:'DELETE'}))).status).toBe(405);
    expect((await invoke(h,makeReq({headers:{...req.headers,origin:'https://evil.example'}}))).status).toBe(403);
    expect((await invoke(h,makeReq({headers:{...req.headers,authorization:'Bearer bad'}}))).status).toBe(401);
    expect((await invoke(h,makeReq({headers:{...req.headers,authorization:''}}))).status).toBe(401);expect(fetcher).not.toHaveBeenCalled();
  });
  it.each([{message,requestId,project:'UUID privé'},{message:'',requestId},{message:'x'.repeat(3001),requestId},{message:'token: test-secret',requestId},{message:'https://example.com/share.html?t=private',requestId},{message,requestId:'bad'}])('bloque données ou demande invalides %o',async body=>{
    const fetcher=vi.fn(),h=createNovaAIHandler({env,fetcher});expect((await invoke(h,makeReq({body}))).status).toBe(400);expect(fetcher).not.toHaveBeenCalled();
  });
  it('ne transmet que le texte choisi à n8n, authentifié sans secret propriétaire',async()=>{
    const fetcher=vi.fn().mockResolvedValue(json({...valid,internal:'not returned'})),h=createNovaAIHandler({env,fetcher});const r=await invoke(h);
    expect(r.status).toBe(200);expect(r.value).toEqual(valid);
    expect(fetcher).toHaveBeenCalledExactlyOnceWith(env.NOVAAI_N8N_WEBHOOK,expect.objectContaining({method:'POST',redirect:'error',headers:{'Content-Type':'application/json','X-NovaAI-Key':env.NOVAAI_N8N_SECRET,Accept:'application/json'},body:JSON.stringify({message,requestId})}));
    expect(JSON.stringify(fetcher.mock.calls)).not.toContain(env.NOVAAI_ACCESS_SECRET);
  });
  it.each([{answer:'',providers:valid.providers},{answer:'fake',providers:[{id:'claude',status:'complete'}]},{answer:'fake',providers:[...valid.providers,{id:'muse',status:'complete'}]},{answer:'too big',providers:[{id:'openai',status:'complete',text:'x'.repeat(70000)}]}])('refuse une réponse frauduleuse ou incomplète',async value=>{
    const h=createNovaAIHandler({env,fetcher:vi.fn().mockResolvedValue(json(value))});expect((await invoke(h)).status).toBe(502);
  });
  it('accepte une contribution Muse seulement après activation explicite',async()=>{
    const v={...valid,providers:[...valid.providers,{id:'muse',status:'complete',text:'Maquette proposée'}]};const h=createNovaAIHandler({env:{...env,NOVAAI_MUSE_READY:'1'},fetcher:vi.fn().mockResolvedValue(json(v))});expect((await invoke(h)).value).toEqual(v);
  });
  it('refuse doublons et sixième demande dans la même instance',async()=>{
    const fetcher=vi.fn().mockImplementation(()=>json(valid)),h=createNovaAIHandler({env,fetcher,now:()=>1});expect((await invoke(h)).status).toBe(200);expect((await invoke(h)).status).toBe(409);
    for(let i=1;i<=5;i++){const res=await invoke(h,makeReq({body:{message,requestId:requestId.slice(0,-1)+i}}));expect(res.status).toBe(i===5?429:200);}
    expect(fetcher).toHaveBeenCalledTimes(5);
  });
  it('ne renvoie ni erreur fournisseur brute ni clé, et ne relance jamais',async()=>{
    const fetcher=vi.fn().mockRejectedValue(new Error(env.NOVAAI_N8N_SECRET)),h=createNovaAIHandler({env,fetcher});const r=await invoke(h);expect(r.status).toBe(502);expect(JSON.stringify(r)).not.toContain(env.NOVAAI_N8N_SECRET);expect((await invoke(h)).status).toBe(409);expect(fetcher).toHaveBeenCalledTimes(1);
  });
});
