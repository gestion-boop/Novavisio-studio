import {describe,it,expect,vi} from 'vitest';
import {authFixtureEnv,ownerJwt,ownerAuthFetcher} from './fixtures/novaAIAuth';
// @ts-expect-error server JS
import {createNovaAIHandler} from '../api/_novaai-test.js';
const env={...authFixtureEnv,VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:'test-chatgpt',NOVAAI_ATELIER_READY:'1'};
const req={method:'GET',query:{'novaai-test':'1',atelier:'1'},headers:{host:'novastudio-test.vercel.app',origin:'https://novastudio-test.vercel.app','sec-fetch-site':'same-origin',authorization:'Bearer '+ownerJwt}};
const run=async(h:Function,r:unknown=req)=>{let status=0,value:any;await h(r,{setHeader(){},status(s:number){status=s;return {json(v:unknown){value=v;}}}});return {status,value};};
describe('Atelier namespace propriétaire et flag fermé',()=>{
 it('owner only : namespace stable, sans JWT ni ID propriétaire ni webhook',async()=>{const fetcher=vi.fn(),h=createNovaAIHandler({env,authFetcher:ownerAuthFetcher,fetcher});const a=await run(h),b=await run(h);expect(a.status).toBe(200);expect(a.value.atelierNamespace).toMatch(/^owner-[a-f0-9]{32}$/);expect(b).toEqual(a);expect(JSON.stringify(a)).not.toContain(ownerJwt);expect(JSON.stringify(a)).not.toContain(authFixtureEnv.NOVAGEN_DIRECTORY_OWNER_ID);expect(fetcher).not.toHaveBeenCalled()});
 it('owner différent refusé',async()=>{const f=vi.fn().mockResolvedValue(new Response(JSON.stringify({id:'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'}),{headers:{'Content-Type':'application/json'}}));expect((await run(createNovaAIHandler({env,authFetcher:f}))).status).toBe(403)});
 it('opt-in absent refuse',async()=>expect((await run(createNovaAIHandler({env:{...env,NOVAAI_ATELIER_READY:''},authFetcher:ownerAuthFetcher}))).status).toBe(503));
 it('atelier fallback V3 refuse flag absent et envoie uniquement demande explicite si flag autorisé',async()=>{
 const cfg={...env,NOVAAI_N8N_WEBHOOK:'https://novastudio-ai-test.app.n8n.cloud/webhook/novaai-test',NOVAAI_N8N_SECRET:'workflow-secret-test-fixture-1234567890',NOVAAI_DYNAMIC_CATALOGUE_READY:'1'};
 const post={...req,method:'POST',query:{'novaai-test':'1',atelier:'1',bridge:'1'},headers:{...req.headers,'content-type':'application/json'},body:{message:'Change la largeur de la barre à 780',requestId:'01234567-89ab-cdef-0123-456789abcdef',mode:'actions-v3'}};
 const fetcher=vi.fn().mockResolvedValue(new Response(JSON.stringify({answer:'Proposition',providers:[{id:'openai',status:'complete',text:JSON.stringify({version:1,actions:[{kind:'bar-width',px:780,cible:null}]})}]}),{headers:{'Content-Type':'application/json'}}));
 expect((await run(createNovaAIHandler({env:cfg,authFetcher:ownerAuthFetcher,fetcher}),post)).status).toBe(503);expect(fetcher).not.toHaveBeenCalled();
 const h=createNovaAIHandler({env:{...cfg,NOVAAI_ATELIER_MODEL_READY:'1'},authFetcher:ownerAuthFetcher,fetcher});expect((await run(h)).value.modelAllowed).toBe(true);
 expect((await run(h,{...post,body:{...post.body,mode:undefined}})).status).toBe(400);
 expect((await run(h,post)).status).toBe(200);expect(fetcher).toHaveBeenCalledTimes(1);const body=JSON.parse(fetcher.mock.calls[0][1].body);expect(body.message).toBe(post.body.message);expect(JSON.stringify(body)).not.toContain(ownerJwt);
 });
 it('prod refuse avant authentification',async()=>{const f=vi.fn();expect((await run(createNovaAIHandler({env:{...env,VERCEL_ENV:'production'},authFetcher:f}))).status).toBe(404);expect(f).not.toHaveBeenCalled()});
});
