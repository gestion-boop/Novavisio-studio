import {expect,test,type Page} from '@playwright/test';
import {newProject,type StudioProject} from '../src/storage';
import {mockNovaAIAccount,loginNovaAIAccount,fixtureJWT} from './fixtures/novaai-auth';
test.skip(process.env.VITE_NV_TEST_CHATGPT!=='1'&&process.env.VERCEL_GIT_COMMIT_REF!=='test-chatgpt','Coordinateur disponible uniquement dans le build TEST isolé.');
async function images(page:Page){await page.goto('/visitor.html');return await page.evaluate(()=>['#267656','#305090','#b64b4f'].map(color=>{const c=document.createElement('canvas');c.width=768;c.height=384;const ctx=c.getContext('2d')!;ctx.fillStyle=color;ctx.fillRect(0,0,768,384);ctx.fillStyle='#eee';ctx.fillRect(40,40,130,80);return c.toDataURL('image/jpeg');}));}
async function load(page:Page,project:StudioProject){await page.evaluate(async snapshot=>{const db=await new Promise<IDBDatabase>((ok,fail)=>{const req=indexedDB.open('novavisio-studio-v1',1);req.onupgradeneeded=()=>req.result.createObjectStore('projects');req.onerror=fail;req.onsuccess=()=>ok(req.result);});await new Promise<void>((ok,fail)=>{const tx=db.transaction('projects','readwrite');tx.objectStore('projects').put(snapshot,'current');tx.oncomplete=()=>ok();tx.onerror=fail;});db.close();},project);await page.goto('/');await expect(page.getByRole('textbox',{name:'Nom du projet'})).toHaveValue(project.name,{timeout:20000});const welcome=page.getByRole('status',{name:'Depuis ta dernière visite'});if(await welcome.isVisible())await welcome.getByRole('button',{name:'OK',exact:true}).press('Enter');}
async function getDraft(page:Page){return page.evaluate(()=>new Promise<StudioProject>((ok,fail)=>{const r=indexedDB.open('novavisio-studio-v1',1);r.onerror=()=>fail(r.error);r.onsuccess=()=>{const req=r.result.transaction('projects').objectStore('projects').get('current');req.onsuccess=()=>{ok(req.result);r.result.close();};req.onerror=()=>fail(req.error);};}));}
const fab=(page:Page)=>page.getByRole('button',{name:'Ouvrir NovaAI',exact:true});
async function openAI(page:Page){await fab(page).click();const dialog=page.getByRole('dialog',{name:'NovaAI — Coordinateur TEST'});await expect(dialog).toBeVisible();return dialog;}

import {createNovaAIHandler} from '../api/_novaai-test.js';
import {authFixtureEnv,ownerAuthFetcher,ownerJwt} from '../tests/fixtures/novaAIAuth';
import {dynamicCatalogueVersion} from '../api/_novaai-dynamic-catalogue.js';
test('P3 : largeur, arrondi et couleur du Plan via catalogue dynamique, appliquer et annuler',async({page})=>{
 test.setTimeout(110000);await page.setViewportSize({width:1440,height:940});await page.emulateMedia({reducedMotion:'reduce'});
 await mockNovaAIAccount(page);const posts:any[]=[],sent:any[]=[];
 const handler=createNovaAIHandler({env:{...authFixtureEnv,VERCEL_ENV:'preview',VERCEL_GIT_COMMIT_REF:'test-chatgpt',NOVAAI_N8N_WEBHOOK:'https://novastudio-ai-test.app.n8n.cloud/webhook/novaai-test',NOVAAI_N8N_SECRET:'workflow-secret-test-fixture-1234567890',NOVAAI_DYNAMIC_CATALOGUE_READY:'1'},authFetcher:ownerAuthFetcher,fetcher:async(_url:any,options:any)=>{
  sent.push(JSON.parse(options.body));return new Response(JSON.stringify({answer:'Proposition',providers:[{id:'openai',status:'complete',text:JSON.stringify({version:1,actions:[{kind:'bar-width',px:780,cible:null},{kind:'bar-roundness',px:25,cible:null},{kind:'plan-color',state:'normal',field:'background',color:'#26765d',cible:null}]})}]}),{headers:{'Content-Type':'application/json'}});
 }});
 await page.route(/\/api\/agent\/health\?novaai-test=1$/,async route=>{
  const r=route.request(),method=r.method();expect(r.headers().authorization).toBe('Bearer '+fixtureJWT);const body=method==='POST'?r.postDataJSON():undefined;if(body)posts.push(body);
  // JWT identity mocked deliberately; real handler/selection/validation executed in Node.
  let status=500,value:unknown;await handler({method,body,headers:{host:'novastudio-test.vercel.app',origin:'https://novastudio-test.vercel.app','sec-fetch-site':'same-origin','content-type':'application/json',authorization:'Bearer '+ownerJwt}},{setHeader(){},status(s:number){status=s;return {json(v:unknown){value=v;}}}});
  await route.fulfill({status,json:value});
 });
 const media=await images(page);
 const original:StudioProject={...newProject(),name:'CLIENT_PRIVÉ_TEST',preparationComplete:true,barStyle:{...newProject().barStyle,planHautDroite:true},floorPlans:[{id:'floor',name:'RDC',imageDataUrl:media[0],points:[]}],scenes:[{id:'p1',name:'Cuisine',dataUrl:media[0],hotspots:[]},{id:'p2',name:'Salon secret',dataUrl:media[1],hotspots:[]}]};
 await load(page,original);
 const dlg=await openAI(page);const request='Je souhaite une largeur de la barre à 780 px, un arrondi de 25 px, et le fond normal du bouton Plan en #26765d';
 await dlg.getByLabel('Ta demande',{exact:true}).fill(request);await dlg.getByRole('button',{name:'Préparer les actions'}).click();await expect(dlg.getByText('NovaAI ne maîtrise pas encore ce réglage. Aucune modification n’a été faite.',{exact:false})).toBeVisible();expect(posts).toHaveLength(0);
 await dlg.getByRole('button',{name:'Demander à Nova'}).click();await loginNovaAIAccount(dlg);await expect(dlg.getByText('Coordinateur TEST disponible',{exact:true})).toBeVisible();
 await dlg.getByRole('button',{name:'Préparer les actions'}).click();await expect(dlg.getByRole('article',{name:'Proposition d’actions'})).toContainText('780 px');await expect(dlg.getByRole('article',{name:'Proposition d’actions'})).toContainText('25 px');await expect(dlg.getByRole('article',{name:'Proposition d’actions'})).toContainText('#26765d');
 expect(posts).toHaveLength(1);expect(posts[0].message).toBe(request);expect(posts[0].mode).toBe('actions-v3');expect(Object.keys(posts[0]).sort()).toEqual(['message','mode','requestId']);
 expect(sent).toHaveLength(1);expect(sent[0].registryRevision).toBe(dynamicCatalogueVersion);expect(sent[0].catalogue.length).toBeLessThanOrEqual(10);expect(JSON.stringify(sent)).not.toContain('CLIENT_PRIVÉ_TEST');expect(JSON.stringify(sent)).not.toContain('Salon secret');expect(JSON.stringify(sent)).not.toContain(media[0]);expect(JSON.stringify(sent)).not.toContain(ownerJwt);
 expect((await getDraft(page)).barStyle.width).toBeUndefined();const editorPlan=page.getByRole('button',{name:'Modifier le bouton Plan'});await expect(editorPlan).toBeVisible();const css=(locator:any,key:string)=>locator.evaluate((node:HTMLElement,k:string)=>getComputedStyle(node).getPropertyValue(k).trim(),key);const beforePlan=await css(editorPlan,'--nv-plan-normal-background');const body=page.locator('html');
 await dlg.getByRole('button',{name:'Appliquer au brouillon'}).click();await expect(dlg).toBeHidden();
 await expect.poll(()=>css(body,'--nv-bar-width')).toBe('780px');await expect.poll(()=>css(body,'--nv-bar-roundness')).toBe('25px');await expect.poll(()=>css(editorPlan,'--nv-plan-normal-background')).toBe('#26765d');
 await page.getByRole('button',{name:'Aperçu',exact:true}).click();
 const frame=page.frameLocator('iframe[title="Visite 360° · Ordinateur"]'),app=frame.locator('main.tour-app');
 await expect(app).toBeVisible();await expect.poll(()=>css(app,'--nv-bar-width')).toBe('780px');await expect.poll(()=>css(app,'--nv-bar-roundness')).toBe('25px');await expect.poll(()=>css(frame.locator('.tour-plan-pill'),'--nv-plan-normal-background')).toBe('#26765d');
 await page.getByRole('button',{name:'Éditer : revenir à l’éditeur'}).click();
 await fab(page).focus();await page.keyboard.press('Control+z');
 await expect.poll(()=>css(body,'--nv-bar-width')).toBe('max-content');await expect.poll(()=>css(body,'--nv-bar-roundness')).toBe('60px');await expect.poll(()=>css(editorPlan,'--nv-plan-normal-background')).toBe(beforePlan);
 await page.getByRole('button',{name:'Aperçu',exact:true}).click();await expect.poll(()=>css(app,'--nv-bar-width')).toBe('max-content');await expect.poll(()=>css(app,'--nv-bar-roundness')).toBe('60px');await expect.poll(()=>css(frame.locator('.tour-plan-pill'),'--nv-plan-normal-background')).toBe(beforePlan);
});
