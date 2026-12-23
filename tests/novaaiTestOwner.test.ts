import {describe,expect,it,vi} from 'vitest';
import {authFixtureEnv,ownerJwt} from './fixtures/novaAIAuth';
// @ts-expect-error Vercel runtime JS
import {verifyNovaAITestOwner,novaAITestAuthConfig} from '../api/_novaai-auth.js';
// @ts-expect-error Vercel runtime JS
import {createNovaAIHandler} from '../api/_novaai-test.js';
// @ts-expect-error Vercel runtime JS
import {createGiraffeHandler} from '../api/_giraffe-test.js';

const env={...authFixtureEnv,VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:'test-chatgpt',NOVAAI_N8N_WEBHOOK:'https://novastudio-ai-test.app.n8n.cloud/webhook/novaai-test',NOVAAI_N8N_SECRET:'workflow-secret-test-fixture-1234567890',GIRAFFE360_API_TOKEN:'giraffe-token-fixture-not-a-real-key',NOVAAI_ACCESS_SECRET:'old-static-owner-code-123456789'};
const headers={host:'test.vercel.app','sec-fetch-site':'same-origin',origin:'https://test.vercel.app',authorization:'Bearer '+ownerJwt,'content-type':'application/json'};
const req={method:'POST',headers,body:{message:'Change la couleur du bouton.',requestId:'01234567-89ab-cdef-0123-456789abcdef'}};
const json=(value:unknown,status=200)=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json'}});
const owner=()=>json({id:authFixtureEnv.NOVAGEN_DIRECTORY_OWNER_ID,email:'private-owner@example.test',user_metadata:{id:'arbitrary'}});
const nonOwner=()=>json({id:'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',user_metadata:{id:authFixtureEnv.NOVAGEN_DIRECTORY_OWNER_ID}});
async function call(handler:Function,request:unknown=req){const result:{status?:number;value?:unknown;headers:Record<string,string>}={headers:{}};await handler(request,{setHeader:(k:string,v:string)=>result.headers[k]=v,status:(s:number)=>{result.status=s;return {json:(v:unknown)=>result.value=v}}});return result;}

describe('Supabase verification Auth-only on exact TEST owner',()=>{
 it('GET /auth/v1/user: fixed origin, no redirects, publishable key, exact server owner ID',async()=>{
   const f=vi.fn().mockImplementation(owner);
   expect(await verifyNovaAITestOwner(req,{env,authFetcher:f})).toEqual({ok:true,bearer:ownerJwt});
   expect(f).toHaveBeenCalledExactlyOnceWith(authFixtureEnv.NEXT_PUBLIC_SUPABASE_URL+'/auth/v1/user',expect.objectContaining({method:'GET',headers:{Authorization:'Bearer '+ownerJwt,apikey:authFixtureEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,Accept:'application/json'},redirect:'error',cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:expect.anything()}));
 });
 it.each([undefined,'','Bearer '+env.NOVAAI_ACCESS_SECRET,'Bearer fake','Bearer a.b.c.extra'])('rejects missing/static/malformed authorization %s without provider access',async authorization=>{
   const f=vi.fn();const result=await verifyNovaAITestOwner({headers:{authorization}},{env,authFetcher:f});expect(result.status).toBe(401);expect(f).not.toHaveBeenCalled();
 });
 it('rejects expired, fabricated or another user even if metadata claims owner',async()=>{
   for(const [factory,status] of [[()=>json({message:'JWT expired'},401),401],[nonOwner,403]] as const){
     const result=await verifyNovaAITestOwner(req,{env,authFetcher:vi.fn().mockImplementation(factory)});expect(result.status).toBe(status);
     expect(JSON.stringify(result)).not.toContain(ownerJwt);
   }
 });
 it.each([{NEXT_PUBLIC_SUPABASE_URL:'https://evil.example'},{NEXT_PUBLIC_SUPABASE_URL:'https://x.supabase.co.evil.example'},{NEXT_PUBLIC_SUPABASE_URL:'https://x.supabase.co/rest/v1'},{NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'sb_secret_nope'},{NOVAGEN_DIRECTORY_OWNER_ID:'not-an-id'}])('fails closed misconfiguration %o',async patch=>{
   expect(novaAITestAuthConfig({...env,...patch})).toBeNull();const f=vi.fn();expect((await verifyNovaAITestOwner(req,{env:{...env,...patch},authFetcher:f})).status).toBe(503);expect(f).not.toHaveBeenCalled();
 });
 it('fails closed timeout, redirects, malformed/oversize responses without leaking provider errors',async()=>{
   for(const f of [vi.fn().mockRejectedValue(new Error(ownerJwt)),vi.fn().mockResolvedValue(new Response('',{status:302,headers:{Location:'https://evil.example'}})),vi.fn().mockResolvedValue(json({id:'not-a-user'})),vi.fn().mockResolvedValue(new Response('{}',{headers:{'Content-Type':'application/json','Content-Length':'9999999'}}))]){
     const result=await verifyNovaAITestOwner(req,{env,authFetcher:f});expect(result.status).toBe(503);expect(JSON.stringify(result)).not.toContain(ownerJwt);
   }
 });
 it('NovaAI GET/POST and Giraffe GET all reject another real user; no n8n/Giraffe/CDN call',async()=>{
   const f=vi.fn(),authFetcher=vi.fn().mockImplementation(nonOwner);
   const nova=createNovaAIHandler({env,fetcher:f,authFetcher});const giraffe=createGiraffeHandler({env,fetcher:f,authFetcher});
   const get={method:'GET',headers,query:{'giraffe-test':'1'}};
   expect((await call(nova,{...req,method:'GET'})).status).toBe(403);
   expect((await call(nova)).status).toBe(403);expect((await call(giraffe,get)).status).toBe(403);
   expect(f).not.toHaveBeenCalled();
 });
 it('does not trust preview host/cookies without Supabase session',async()=>{
   const authFetcher=vi.fn(),fetcher=vi.fn();const nova=createNovaAIHandler({env,authFetcher,fetcher});const giraffe=createGiraffeHandler({env,authFetcher,fetcher});
   const naked={...headers,authorization:undefined,cookie:'vercel=x'};
   expect((await call(nova,{...req,method:'GET',headers:naked})).status).toBe(401);expect((await call(nova,{...req,headers:naked})).status).toBe(401);
   expect((await call(giraffe,{method:'GET',query:{'giraffe-test':'1'},headers:naked})).status).toBe(401);
   expect(authFetcher).not.toHaveBeenCalled();expect(fetcher).not.toHaveBeenCalled();
 });
});
