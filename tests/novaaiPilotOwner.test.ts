import {describe,it,expect,vi} from 'vitest';
import {newProject} from '../src/storage';
import {preparePilotCopy,NOVAAI_PILOT_URL} from '../src/novaAIPilotCopy';
import {authFixtureEnv,ownerJwt,ownerAuthFetcher} from './fixtures/pilotAuth';
// @ts-expect-error server JS
import {createPilotOwnerHandler} from '../api/_novaai-pilot-owner.js';
// @ts-expect-error server JS
import {createHealthRoute} from '../api/agent/health.js';
const env={...authFixtureEnv,VERCEL_ENV:'production',VERCEL_GIT_COMMIT_REF:'main',NOVAAI_PILOT_MENU_READY:'1'};
const req={method:'GET',headers:{host:'novavisio-studio.vercel.app',origin:'https://novavisio-studio.vercel.app','sec-fetch-site':'same-origin',authorization:'Bearer '+ownerJwt}};
const run=async(h:Function,r:unknown=req)=>{let status=0,value:any;await h(r,{setHeader(){},status(s:number){status=s;return {json(v:unknown){value=v;}}}});return {status,value};};
describe('Pilote propriétaire production, lecture seule et flag off par défaut',()=>{
 it('owner vérifié, aucun JWT ni ID dans la réponse',async()=>expect(await run(createPilotOwnerHandler({env,authFetcher:ownerAuthFetcher}))).toEqual({status:200,value:{allowed:true}}));
 it('autre compte refusé',async()=>{const f=vi.fn().mockResolvedValue(new Response(JSON.stringify({id:'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'}),{headers:{'Content-Type':'application/json'}}));expect((await run(createPilotOwnerHandler({env,authFetcher:f}))).status).toBe(403)});
 it.each([{NOVAAI_PILOT_MENU_READY:''},{VERCEL_ENV:'preview'},{VERCEL_GIT_COMMIT_REF:'other'}])('flag/env refuse %o',async v=>{const f=vi.fn();expect((await run(createPilotOwnerHandler({env:{...env,...v},authFetcher:f}))).status).toBe(404);expect(f).not.toHaveBeenCalled()});
 it('origin et token invalides refusés sans requête',async()=>{const f=vi.fn(),h=createPilotOwnerHandler({env,authFetcher:f});expect((await run(h,{...req,headers:{...req.headers,host:'evil.example'}})).status).toBe(403);expect((await run(h,{...req,headers:{...req.headers,authorization:'Bearer bad'}})).status).toBe(401);expect(f).not.toHaveBeenCalled()});
 it('health historique non modifié, sélecteur exact seulement',async()=>{const original=vi.fn((_q,res)=>res.status(204).json({legacy:true})),pilot=vi.fn((_q,res)=>res.status(200).json({allowed:true})),h=createHealthRoute({original,pilot});expect((await run(h,req)).status).toBe(204);expect((await run(h,{...req,query:{'novaai-pilot':['1']}})).status).toBe(204);expect((await run(h,{...req,query:{'novaai-pilot':'1'}})).status).toBe(200)});
 it('copie autonome : source immuable, aucune liaison cloud de publication, URL fixe',()=>{const p={...newProject(),name:'Original',publicScope:{masterId:'m',spaceId:'s'},scenes:[{id:'p1',name:'Pièce',dataUrl:'data:image/jpeg;base64,AAAA',hotspots:[]}]},snap=JSON.stringify(p),c=preparePilotCopy(p),q=JSON.parse(c.parts.join(''));expect(q.publicScope).toBeUndefined();expect(q.name).toBe('Original · Brouillon NovaAI TEST');expect(q.scenes).toEqual(p.scenes);expect(JSON.stringify(p)).toBe(snap);expect(c.filename).toContain('-Brouillon-NovaAI-TEST.nvstudio.json');expect(NOVAAI_PILOT_URL).toBe('https://novavisio-studio-git-test-chatgpt-crm-novasphere.vercel.app/atelier.html')});
});
