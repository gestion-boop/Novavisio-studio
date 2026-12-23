import {expect,test,type Page} from '@playwright/test';
import {newProject,type StudioProject} from '../src/storage';

test.setTimeout(120_000);

const brokenHome='data:image/jpeg;base64,bm90LWEtanBlZw==';
const missingHome='nvmedia:fixtures/recovery/missing.jpg';

async function seedFromPage(page:Page){
  await page.route('**/fixture-update-recovery',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><title>Fixture</title>'}));
  await page.goto('/fixture-update-recovery');
  return page.evaluate(()=>{
    const canvas=document.createElement('canvas');
    canvas.width=1024;canvas.height=512;
    const context=canvas.getContext('2d')!;
    context.fillStyle='#17425c';context.fillRect(0,0,1024,512);
    context.fillStyle='#edcb85';context.fillRect(320,150,150,150);
    return canvas.toDataURL('image/jpeg');
  });
}
async function setLocalProject(page:Page,project:StudioProject){
  await page.evaluate(project=>new Promise<void>((resolve,reject)=>{
    const req=indexedDB.open('novavisio-studio-v1',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('projects');
    req.onerror=()=>reject(req.error);
    req.onsuccess=()=>{
      const db=req.result;
      const tx=db.transaction('projects','readwrite');
      tx.objectStore('projects').put(project,'current');
      tx.oncomplete=()=>{db.close();resolve();};
      tx.onerror=()=>{db.close();reject(tx.error);};
    };
  }),project);
}
async function waitForViewer(page:Page){
  await expect(page.locator('.nv-viewer-host .psv-container .psv-canvas')).toBeVisible({timeout:15_000});
  await expect(page.locator('.nv-viewer-host .psv-loader-container')).toBeHidden({timeout:15_000});
}
async function saveRuntimePosition(page:Page){
  return page.evaluate(()=>{
    window.dispatchEvent(new Event('pagehide'));
    return JSON.parse(localStorage.getItem('nvstudio-resume')??'null') as {sceneId:string;spaceId:string;yaw:number;pitch:number;zoom:number;at:number}|null;
  });
}
async function trackTextureLoads(page:Page){
  await page.addInitScript(()=>{
    const record=(url:string)=>{if(url.includes('bm90LWEtanBlZw==')||url.includes('fixtures/recovery/missing.jpg')){
      sessionStorage.setItem('test-bad-panorama-attempt',String(Number(sessionStorage.getItem('test-bad-panorama-attempt')??0)+1));
    }};
    const descriptor=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src')!;
    Object.defineProperty(HTMLImageElement.prototype,'src',{...descriptor,set(value:string){record(String(value));descriptor.set?.call(this,value);}});
    const open=XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open=function(...args:Parameters<typeof open>){record(String(args[1]));return open.apply(this,args);};
    const nativeFetch=window.fetch;
    window.fetch=function(input,init){
      record(input instanceof Request?input.url:String(input));
      return nativeFetch.call(window,input,init);
    };
    window.addEventListener('unhandledrejection',()=>sessionStorage.setItem('test-unhandled-render-error','1'));
  });
}

test('Actualiser restaure directement espace, panorama et caméra sans charger l’accueil invalide',async({page})=>{
  const image=await seedFromPage(page);
  await trackTextureLoads(page);
  const project:StudioProject={...newProject(),name:'Reprise édition multi-espace',preparationComplete:true,homeSceneId:'home',
    scenes:[
      {id:'home',name:'Accueil',dataUrl:image,hotspots:[]},
      {id:'kitchen',name:'Cuisine',dataUrl:image,hotspots:[]},
      {id:'patio',name:'Patio',dataUrl:image,hotspots:[]},
    ],
    spaces:[
      {id:'inside',name:'Hébergement',sceneIds:['kitchen']},
      {id:'outside',name:'Extérieur',sceneIds:['patio']},
    ],
  };
  await setLocalProject(page,project);
  let advertised=false;
  await page.route('**/version.json?check=*',route=>route.fulfill({json:{buildTime:advertised?'2099-12-01T10:00:00Z':'2020-12-01T10:00:00Z'}}));
  await page.goto('/');
  await waitForViewer(page);
  await page.getByRole('button',{name:'Outils',exact:true}).click();
  await page.locator('[data-tool-key="spaces"] button').filter({visible:true}).first().click();
  const space=page.getByRole('tab',{name:/Hébergement/});
  await space.click();
  await waitForViewer(page);
  const canvas=await page.locator('.nv-viewer-host .psv-canvas').boundingBox();
  expect(canvas).not.toBeNull();
  const x=canvas!.x+canvas!.width/2,y=canvas!.y+canvas!.height/2;
  await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+180,y+40,{steps:10});await page.mouse.up();
  await expect.poll(async()=>{const v=await saveRuntimePosition(page);return v?.spaceId==='inside'&&v.sceneId==='kitchen'&&Math.abs(v.yaw)>0.1;}).toBe(true);
  await setLocalProject(page,{...project,scenes:project.scenes.map(s=>s.id==='home'?{...s,dataUrl:brokenHome}:s)});
  advertised=true;
  await page.evaluate(()=>window.dispatchEvent(new Event('online')));
  const update=page.locator('.nv-pilot-update');
  await expect(update).toBeVisible();
  await Promise.all([page.waitForNavigation(),update.getByRole('button',{name:'Actualiser',exact:true}).click()]);
  advertised=false;
  const before=await page.evaluate(()=>JSON.parse(localStorage.getItem('nvstudio-resume')??'null') as {sceneId:string;spaceId:string;yaw:number;pitch:number;zoom:number;at:number});
  expect(before).toMatchObject({sceneId:'kitchen',spaceId:'inside'});
  await expect(page.getByText('Mise à jour appliquée · vue de travail restaurée sans modifier les vues enregistrées').first()).toBeVisible();
  await waitForViewer(page);
  await expect.poll(async()=>{const v=await saveRuntimePosition(page); return !!v&&v.at>before!.at&&v.sceneId==='kitchen'&&v.spaceId==='inside'&&Math.abs(v.yaw-before!.yaw)<0.02&&Math.abs(v.pitch-before!.pitch)<0.02&&Math.abs(v.zoom-before!.zoom)<1;}).toBe(true);
  await expect(page.locator('.nv-viewer-host .psv-overlay')).toBeHidden();
  expect(await page.evaluate(()=>sessionStorage.getItem('test-bad-panorama-attempt'))).toBeNull();
  expect(await page.evaluate(()=>sessionStorage.getItem('test-unhandled-render-error'))).toBeNull();
});

test('une texture introuvable reste signalée et ne recharge pas l’éditeur',async({page})=>{
  await seedFromPage(page);
  await trackTextureLoads(page);
  await setLocalProject(page,{...newProject(),name:'Panorama manquant',preparationComplete:true,scenes:[{id:'home',name:'Accueil',dataUrl:missingHome,hotspots:[]}]});
  let navigations=0;
  page.on('framenavigated',frame=>{if(frame===page.mainFrame())navigations++;});
  await page.goto('/');
  await expect(page.locator('.nv-viewer-host .psv-overlay')).toBeVisible();
  await expect(page.locator('.nv-viewer-host .psv-overlay')).toContainText('Impossible de charger ce panorama.');
  expect(await page.evaluate(()=>Number(sessionStorage.getItem('test-bad-panorama-attempt')))).toBeGreaterThan(0);
  expect(await page.evaluate(()=>sessionStorage.getItem('test-unhandled-render-error'))).toBeNull();
  expect(navigations).toBe(1);
});
