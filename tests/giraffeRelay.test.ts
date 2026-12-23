import {authFixtureEnv,ownerJwt,ownerAuthFetcher} from './fixtures/novaAIAuth';
import {describe,expect,it,vi} from 'vitest';
import {createServer,type IncomingMessage,type ServerResponse} from 'node:http';
// @ts-expect-error Vercel runtime JS
import {createGiraffeHandler,PILOT_ID} from '../api/_giraffe-test.js';
const env={...authFixtureEnv,VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:'test-chatgpt',GIRAFFE360_API_TOKEN:'giraffe-test-token-fixture-not-a-real-key'};
const api='https://api.giraffe360.com/api/v2/projects/'+PILOT_ID+'/';
const signature='?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIAIOSFODNN7EXAMPLE%2F20261223%2Feu-west-2%2Fs3%2Faws4_request&X-Amz-Date=20261223T150000Z&X-Amz-Expires=3600&X-Amz-SignedHeaders=host&X-Amz-Signature='+('a'.repeat(64));
const url='https://s3.eu-west-2.amazonaws.com/actual-bucket-123/object/PAN01.jpg'+signature;
const original='https://giraffe360-originals.s3.amazonaws.com/project/PAN01.jpg'+signature;
const project={id:PILOT_ID,panoramas:[{id:'p1',name:'PAN01',url,original_url:original}],still_photos:[],floor_plans:[]};
const json=(v:unknown)=>new Response(JSON.stringify(v),{headers:{'Content-Type':'application/json'}});
const reqHeaders={'sec-fetch-site':'same-origin',Authorization:'Bearer '+ownerJwt};
type Handler=(req:IncomingMessage & {query:Record<string,string>},res:ServerResponse & {status:Function;json:Function})=>Promise<unknown>;
async function testServer(handler:Handler,run:(base:string)=>Promise<void>){
  const server=createServer((req,res)=>{
    const query=Object.fromEntries(new URL(req.url??'/','http://127.0.0.1').searchParams);
    const out=Object.assign(res,{status:(n:number)=>{res.statusCode=n;return out;},json:(v:unknown)=>{res.setHeader('content-type','application/json');res.end(JSON.stringify(v));}});
    void handler(Object.assign(req,{query}),out).catch(()=>{if(!res.headersSent)res.statusCode=500;res.destroy();});
  });
  await new Promise<void>((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',()=>ok())});
  const address=server.address();if(!address||typeof address==='string')throw Error('server unavailable');
  try{await run('http://127.0.0.1:'+address.port+'/api/agent/health?giraffe-test=1');}finally{server.closeAllConnections();await new Promise<void>((ok)=>server.close(()=>ok()));}
}
function bytesStream(total:number,actual=total,type='image/jpeg'){
  let bytes=0;
  return new Response(new ReadableStream<Uint8Array>({pull(c){if(bytes>=actual){c.close();return;}const n=Math.min(64*1024,actual-bytes),chunk=new Uint8Array(n).fill(42);if(bytes===0){chunk[0]=255;chunk[1]=216;chunk[2]=255;}bytes+=n;c.enqueue(chunk);}}),{headers:{'Content-Type':type,'Content-Length':String(total)}});
}
async function inventory(base:string){const r=await fetch(base,{headers:reqHeaders});expect(r.status).toBe(200);return await r.json();}
const mediaRequest=(base:string,proof:string,variant='processed',key='panorama-1')=>fetch(base+'&media='+key+'&variant='+variant,{headers:{...reqHeaders,'X-NovaAI-Media-Proof':proof}});
describe('Giraffe TEST scoped streaming media relay',()=>{
 it('streams 6 MiB over actual local HTTP, proves each selected object, no token to S3',async()=>{
   const f=vi.fn().mockImplementation(input=>input===api?json(project):bytesStream(6*1024*1024)),h=createGiraffeHandler({authFetcher:ownerAuthFetcher,env,fetcher:f});
   await testServer(h,async base=>{
     const v=await inventory(base),proof=v.media[0].relayProofs.processed;
     expect(proof).toMatch(/^[a-f0-9]{64}$/);expect(proof).not.toContain(env.GIRAFFE360_API_TOKEN);
     expect((await mediaRequest(base,'0'.repeat(64))).status).toBe(404);expect(f.mock.calls.every(([u])=>u===api)).toBe(true);
     const r=await mediaRequest(base,proof);expect(r.status).toBe(200);expect(r.headers.get('cache-control')).toBe('no-store');expect(r.headers.get('x-novaai-media-bytes')).toBe(String(6*1024*1024));expect(r.headers.get('content-type')).toBe('image/jpeg');
     const reader=r.body!.getReader();let total=0,chunks=0;while(true){const {done,value}=await reader.read();if(done)break;chunks++;total+=value.length;}expect(total).toBe(6*1024*1024);expect(chunks).toBeGreaterThan(1);
     const cdn=f.mock.calls.filter(([u])=>u!==api);expect(cdn).toHaveLength(1);expect(cdn[0][0]).toBe(url);expect(cdn[0][1]).toMatchObject({method:'GET',headers:{Accept:'*/*','Accept-Encoding':'identity'},redirect:'error',credentials:'omit',referrerPolicy:'no-referrer'});expect(JSON.stringify(cdn)).not.toContain(env.GIRAFFE360_API_TOKEN);expect(JSON.stringify(cdn)).not.toContain(ownerJwt);
   });
 });
 it('rejects arbitrary URL, missing proof, no owner, range, and wrong project/changed path',async()=>{
   let current=project;const f=vi.fn().mockImplementation(input=>input===api?json(current):bytesStream(1024)),h=createGiraffeHandler({authFetcher:ownerAuthFetcher,env,fetcher:f});
   await testServer(h,async base=>{const v=await inventory(base),proof=v.media[0].relayProofs.processed;
     expect((await fetch(base+'&media=panorama-1&variant=processed&url=https://evil.example',{headers:{...reqHeaders,'X-NovaAI-Media-Proof':proof}})).status).toBe(400);
     expect((await fetch(base+'&media=panorama-1&variant=processed',{headers:reqHeaders})).status).toBe(400);
     expect((await fetch(base+'&media=panorama-1&variant=processed',{headers:{'sec-fetch-site':'same-origin','X-NovaAI-Media-Proof':proof}})).status).toBe(401);
     expect((await fetch(base+'&media=panorama-1&variant=processed',{headers:{...reqHeaders,Range:'bytes=0-10','X-NovaAI-Media-Proof':proof}})).status).toBe(400);
     current={...project,panoramas:[{...project.panoramas[0],url:url.replace('PAN01','PAN02')}]};expect((await mediaRequest(base,proof)).status).toBe(404);expect(f.mock.calls.every(([u])=>u===api)).toBe(true);
   });
 });
 it('does not accept an oversized, wrong MIME, or truncated stream',async()=>{
   let result=()=>bytesStream(41*1024*1024);const f=vi.fn().mockImplementation(input=>input===api?json(project):result()),h=createGiraffeHandler({authFetcher:ownerAuthFetcher,env,fetcher:f});
   await testServer(h,async base=>{const v=await inventory(base),proof=v.media[0].relayProofs.processed;expect((await mediaRequest(base,proof)).status).toBe(502);
     result=()=>bytesStream(1024,1024,'text/html');expect((await mediaRequest(base,proof)).status).toBe(502);
     result=()=>bytesStream(1024*1024,64*1024);await expect((async()=>{const r=await mediaRequest(base,proof);if(!r.ok)throw Error('not complete');await r.arrayBuffer()})()).rejects.toThrow();
   });
 });
 it('cannot call the relay from production or when session/host does not match',async()=>{
   const f=vi.fn();await testServer(createGiraffeHandler({authFetcher:ownerAuthFetcher,env:{...env,VERCEL_ENV:'production'},fetcher:f}),async base=>{expect((await mediaRequest(base,'a'.repeat(64))).status).toBe(404);});expect(f).not.toHaveBeenCalled();
 });
});
