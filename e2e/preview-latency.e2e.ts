import {expect,test} from '@playwright/test';
import {newProject} from '../src/storage';
import {DEVICE_PREVIEW_VIEW,type PreviewView} from '../src/devicePreview';

test('Aperçu multi-espace : texture légère puis HD et cadrage conservé',async({page})=>{
  test.setTimeout(180_000);
  let cloudRequests=0;
  await page.context().route('https://novastudioe2e.supabase.co/**',route=>{cloudRequests++;return route.abort();});
  await page.addInitScript(()=>window.addEventListener('nvstudio:device-preview',e=>{const p=(e as CustomEvent).detail.initialPreview;document.body.dataset.entryPreview=p?.url??'none';}));
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.setViewportSize({width:1150,height:770});
  await page.goto('/visitor.html');
  const media=await page.evaluate(()=>['#426985','#457b69'].map(color=>{
    const canvas=document.createElement('canvas');canvas.width=3072;canvas.height=1536;
    const c=canvas.getContext('2d')!;const im=c.createImageData(canvas.width,canvas.height);let seed=color==='#426985'?1:2;for(let i=0;i<im.data.length;i+=4){seed=(Math.imul(seed,1664525)+1013904223)|0;im.data[i]=seed>>>24;im.data[i+1]=seed>>>16;im.data[i+2]=seed>>>8;im.data[i+3]=255;}c.putImageData(im,0,0);
    c.fillStyle='#ddd';c.fillRect(30,90,120,190);return canvas.toDataURL('image/jpeg',.88);
  }));
  const plan=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=512;c.height=256;return c.toDataURL('image/png');});
  const base=newProject();
  const marker=(id:string)=>({id,name:id==='entree'?'Entrée':'Salon',arrivalYaw:id==='entree' ? .2:1,arrivalPitch:-.1,arrivalZoom:35,arrivalZoomModel:'wide' as const,dataUrl:media[id==='entree'?0:1],hotspots:[]});
  const project={...base,name:'Test retour exact',preparationComplete:true,vrEnabled:false,introEnabled:false,bottomBar:[],
    hideRoomNames:false,barStyle:{...base.barStyle,planHautDroite:true},scenes:[marker('entree'),marker('salon'),{...marker('autre'),id:'autre',name:'Autre espace'}],spaces:[{id:'a',name:'Ciel test',sceneIds:['entree','salon']},{id:'b',name:'Autre test',sceneIds:['autre']}],
    floorPlans:[{id:'p',name:'Plan',spaceId:'a',imageDataUrl:plan,points:[{sceneId:'entree',x:20,y:25},{sceneId:'salon',x:65,y:65}]}]};
  await page.evaluate(async snapshot=>{
    const db=await new Promise<IDBDatabase>((ok,fail)=>{
      const req=indexedDB.open('novavisio-studio-v1',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('projects');req.onerror=fail;req.onsuccess=()=>ok(req.result);
    });
    try{await new Promise<void>((ok,fail)=>{
      const tx=db.transaction('projects','readwrite');tx.objectStore('projects').put(snapshot,'current');tx.oncomplete=()=>ok();tx.onerror=fail;
    });}finally{db.close();}
  },project);
  await page.goto('/');
  await expect(page.getByRole('textbox',{name:'Nom du projet'})).toHaveValue(project.name,{timeout:20000});
  const welcome=page.getByRole('status',{name:'Depuis ta dernière visite'});
  if(await welcome.isVisible())await welcome.getByRole('button',{name:'OK',exact:true}).press('Enter');
  const tools=async(key:string)=>{const tile=page.locator('[data-tool-key="'+key+'"] button');if(!await tile.isVisible())await page.getByRole('button',{name:'Outils',exact:true}).first().click();await tile.press('Enter');};
  if(!await page.locator('#nv-workspace-spaces').getByRole('tab',{name:/Ciel test/}).isVisible())await tools('spaces');
  await page.locator('#nv-workspace-spaces').getByRole('tab',{name:/Ciel test/}).click();
  await tools('panoramas');
  await page.evaluate(event=>{
    document.addEventListener(event,e=>{if(e.target instanceof HTMLIFrameElement)document.body.dataset.testCamera=JSON.stringify((e as CustomEvent).detail);},true);
  },DEVICE_PREVIEW_VIEW);
  const pose=async():Promise<PreviewView|null>=>{
    const raw=await page.locator('body').getAttribute('data-test-camera');return raw?JSON.parse(raw):null;
  };
  const drag=async(selector:string,frame=false)=>{
    const canvas=frame?page.frameLocator('iframe[title="Visite 360° · Ordinateur"]').locator(selector):page.locator(selector);
    const r=(await canvas.boundingBox())!;
    await page.mouse.move(r.x+r.width*.43,r.y+r.height*.46);
    await page.mouse.down();
    await page.mouse.move(r.x+r.width*.66,r.y+r.height*.55,{steps:5});
    await page.mouse.up();
    await page.mouse.wheel(0,-195);
  };
  await expect(page.locator('.nv-viewer-host .psv-canvas').first()).toBeVisible({timeout:20000});
  // Heavy software-WebGL textures may render after the canvas is mounted.
  // Wait for the first image, then let the editor prebuild its 2048 copy.
  await expect(page.locator('.nv-viewer-host .psv-loader').first()).toBeHidden({timeout:30000});
  await page.waitForTimeout(3000);
  const open=()=>page.getByRole('button',{name:'Aperçu',exact:true}).press('Enter');
  const started=Date.now();
  await open();
  const reader=page.frameLocator('iframe[title="Visite 360° · Ordinateur"]');
  await expect.poll(async()=> (await pose())?.sceneId,{timeout:20000}).toBe('entree');
  console.log('first preview ready ms',Date.now()-started);
  await expect(reader.locator('body')).toHaveAttribute('data-entry-preview',/^blob:/);
  const entry=(await pose())!;
  expect(entry.yaw).toBeCloseTo(.2,2);
  expect(entry.zoom).toBeCloseTo(35,1);
  await reader.getByRole('button',{name:'Plan',exact:true}).press('Enter');
  const navStarted=Date.now();
  await reader.getByRole('button',{name:'Aller à : Salon'}).press('Enter');
  await expect(reader.locator('main.tour-app')).toHaveAttribute('data-scene','salon',{timeout:10000});
  await expect.poll(async()=> (await pose())?.sceneId,{timeout:30000}).toBe('salon');
  console.log('plan navigation ready ms',Date.now()-navStarted);
  await reader.locator('.tour-panorama .psv-loader').waitFor({state:'hidden',timeout:30000});
  await drag('.tour-panorama .psv-canvas',true);
  await expect.poll(async()=>Math.abs(((await pose())?.zoom??35)-35),{timeout:10000}).toBeGreaterThan(1);
  await page.getByRole('button',{name:'Éditer : revenir à l’éditeur'}).press('Enter');
  const fromPreview=(await pose())!;
  await expect(page.locator('.nv-viewer-host .psv-canvas').first()).toBeVisible({timeout:20000});
  await page.evaluate(()=>delete document.body.dataset.testCamera);
  await open();
  await expect.poll(async()=> (await pose())?.sceneId,{timeout:20000}).toBe('salon');
  const reopened=(await pose())!;
  expect(reopened.yaw).toBeCloseTo(fromPreview.yaw,3);
  expect(reopened.pitch).toBeCloseTo(fromPreview.pitch,3);
  expect(reopened.zoom).toBeCloseTo(fromPreview.zoom,2);
  await page.getByRole('button',{name:'Aperçu Mobile',exact:true}).press('Enter');
  const mobile=page.frameLocator('iframe[title="Visite 360° · Mobile"]');
  await expect(mobile.locator('main.tour-app')).toHaveAttribute('data-scene','salon');
  expect(await page.locator('iframe[title="Visite 360° · Mobile"]').getAttribute('width')).toBe('390');
  const mobilePose=(await pose())!;expect(mobilePose.sceneId).toBe('salon');
  expect(mobilePose.yaw).toBeCloseTo(reopened.yaw,3);expect(mobilePose.pitch).toBeCloseTo(reopened.pitch,3);expect(mobilePose.zoom).toBeCloseTo(reopened.zoom,2);
  expect(cloudRequests).toBe(0);
});
