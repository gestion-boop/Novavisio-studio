import {describe,it,expect,vi} from 'vitest';
import {createHash} from 'node:crypto';
import {novaAIDynamicManifest,selectNovaAIModelCatalogue,novaAIModelSchema,modelActionPlan} from '../src/novaAIActions';
// @ts-expect-error server module
import manifest from '../api/_novaai-catalogue.generated.js';
// @ts-expect-error server module
import {makeDynamicEnvelope,validDynamicPlan,selectDynamicCatalogue} from '../api/_novaai-dynamic-catalogue.js';
// @ts-expect-error server module
import {createNovaAIHandler} from '../api/_novaai-test.js';
import {authFixtureEnv,ownerJwt,ownerAuthFetcher} from './fixtures/novaAIAuth';
const message='Je souhaite que la vue soit plus claire avec exposition exactement 25';
const id='01234567-89ab-cdef-0123-456789abcdef';
const env={...authFixtureEnv,VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:'test-chatgpt',NOVAAI_N8N_WEBHOOK:'https://novastudio-ai-test.app.n8n.cloud/webhook/novaai-test',NOVAAI_N8N_SECRET:'workflow-secret-test-fixture-1234567890',NOVAAI_DYNAMIC_CATALOGUE_READY:'1'};
const req=(body:unknown,method='POST')=>({method,body,headers:{host:'novastudio-test.vercel.app','sec-fetch-site':'same-origin',origin:'https://novastudio-test.vercel.app','content-type':'application/json',authorization:'Bearer '+ownerJwt}});
const result=async(h:Function,request:ReturnType<typeof req>)=>{let status=0,value:any;await h(request,{setHeader(){},status(s:number){status=s;return {json(v:unknown){value=v;}}}});return {status,value};};
const plan=(a:unknown[])=>JSON.stringify({version:1,actions:a});
const action={kind:'scene-grade',control:'exposure',value:25,cible:{portee:'panorama',ref:null}};
const provider=(text:string,extra=[] as unknown[])=>new Response(JSON.stringify({answer:'Une proposition.',providers:[{id:'openai',status:'complete',text},...extra]}),{headers:{'Content-Type':'application/json'}});
describe('P2 catalogue dynamique source unique',()=>{
 it('nouveau descripteur settings-button disponible v3, pas v2 sans modification n8n',()=>{
   const q='Je souhaite retirer le bouton paramètres en bas à droite';
   const candidate={kind:'settings-button',enabled:false,cible:null};
   expect(selectDynamicCatalogue(q).some((d:{kind:string})=>d.kind==='settings-button')).toBe(true);
   expect(selectNovaAIModelCatalogue(q).some(d=>d.kind==='settings-button')).toBe(false);
   expect(validDynamicPlan(plan([candidate]),makeDynamicEnvelope(q,id).chosen)).toBe(true);
   expect(()=>modelActionPlan(plan([candidate]),undefined,2)).toThrow();
   expect(modelActionPlan(plan([candidate]),['settings-button'],3).actions[0].kind).toBe('settings-button');
 });
 it('manifest statique identique au registre front et empreinte version exacte',()=>{
   const {revision,...rest}=manifest;
   expect(rest).toEqual(novaAIDynamicManifest);expect(revision).toBe(createHash('sha256').update(JSON.stringify(rest)).digest('hex'));
   expect(manifest.actions.some((a:{kind:string})=>a.kind==='arrival-view')).toBe(false);
 });
 it.each([message,'Noms sous les sphères','Réglages du plan','Je veux changer la couleur de la croix','Mets une transition douce','Je veux un effet lumineux','Changer la barre du bas','Changer un paramètre non reconnu'])('parité top10 et strict schema %s',q=>{
   const d=makeDynamicEnvelope(q,id);
   expect(selectDynamicCatalogue(q).map((a:{kind:string})=>a.kind)).toEqual(selectNovaAIModelCatalogue(q,3).map(a=>a.kind));
   expect(d.envelope.schema).toEqual(novaAIModelSchema(q,3));expect(d.envelope.catalogue.length).toBeLessThanOrEqual(10);
   expect(d.envelope.catalogue.every((p:Record<string,unknown>)=>Object.keys(p).sort().join(',')==='defaultScope,doc,kind,scopes')).toBe(true);
 });
 it.each(['https://example.test/x','a@example.test','secret: secret-value','06 11 22 33 44','42 rue du test',ownerJwt,'x'.repeat(3001),'x'.repeat(2900)])('bloque données privées ou trop longues',q=>expect(makeDynamicEnvelope(q,id)).toBeNull());
 it('refuse plan non autorisé, hors plage, adjonction ou cible frauduleuse',()=>{
   const {chosen}=makeDynamicEnvelope(message,id);
   for(const a of [{...action,value:101},{...action,value:2.5},{...action,unexpected:true},{...action,control:'secret'},{...action,cible:{portee:'point',ref:null}},{...action,cible:{portee:'panorama',ref:'a@example.test'}},{kind:'arrival-view',yaw:1,pitch:2,zoom:3,cible:null},{kind:'exec',cible:null},{...action,cible:undefined}])expect(validDynamicPlan(plan([a]),chosen)).toBe(false);
   expect(validDynamicPlan(plan([action]),chosen)).toBe(true);expect(validDynamicPlan(plan([]),chosen)).toBe(true);expect(validDynamicPlan(plan([action,action]),chosen)).toBe(false);
 });
 it('le serveur produit lui-même le sous-catalogue, aucun JWT ni données supplémentaires',async()=>{
   const fetcher=vi.fn().mockResolvedValue(provider(plan([action])));
   const handler=createNovaAIHandler({env,fetcher,authFetcher:ownerAuthFetcher});
   const r=await result(handler,req({message,requestId:id,mode:'actions-v3'}));
   expect(r.status).toBe(200);expect(r.value.registryRevision).toBe(manifest.revision);
   const request=fetcher.mock.calls[0][1];expect(JSON.parse(request.body)).toEqual(makeDynamicEnvelope(message,id).envelope);expect(request.headers['X-NovaAI-Key']).toBe(env.NOVAAI_N8N_SECRET);
   expect(request.body).not.toContain(ownerJwt);expect(request.body).not.toContain(env.NOVAAI_N8N_SECRET);
 });
 it.each([{catalogue:[]},{schema:{}},{registryRevision:'fake'},{projectId:'private'}])('rejette catalogue ou projet fourni par le client',async extra=>{
   const fetcher=vi.fn(),h=createNovaAIHandler({env,fetcher,authFetcher:ownerAuthFetcher});
   expect((await result(h,req({message,requestId:id,mode:'actions-v3',...extra}))).status).toBe(400);expect(fetcher).not.toHaveBeenCalled();
 });
 it('mode explicite seulement, ancienne voie et statut conservés sans opt-in',async()=>{
   const fetcher=vi.fn(),h=createNovaAIHandler({env:{...env,NOVAAI_DYNAMIC_CATALOGUE_READY:'0'},fetcher,authFetcher:ownerAuthFetcher});
   const r=await result(h,req(null,'GET'));expect(r.value.actionProtocol).toBeUndefined();
   expect((await result(h,req({message,requestId:id,mode:'actions-v3'}))).status).toBe(409);
   expect((await result(h,req({message,requestId:id,mode:'other'}))).status).toBe(400);expect(fetcher).not.toHaveBeenCalled();
 });
 it.each([plan([{...action,value:200}]),plan([{kind:'arrival-view',yaw:0,pitch:0,zoom:1,cible:null}]),'not JSON'])('rejette réponse modèle invalide',async text=>{
   const h=createNovaAIHandler({env,fetcher:vi.fn().mockResolvedValue(provider(text)),authFetcher:ownerAuthFetcher});
   expect((await result(h,req({message,requestId:id,mode:'actions-v3'}))).status).toBe(502);
 });
 it('rejette réponse Claude en mode Nova seul',async()=>{
   const h=createNovaAIHandler({env,fetcher:vi.fn().mockResolvedValue(provider(plan([action]),[{id:'claude',status:'complete',text:'audit'}])),authFetcher:ownerAuthFetcher});
   expect((await result(h,req({message,requestId:id,mode:'actions-v3'}))).status).toBe(502);
 });
});
