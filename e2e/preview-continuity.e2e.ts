import {expect,test} from '@playwright/test';
import {newProject} from '../src/storage';
import {DEVICE_PREVIEW_VIEW,type PreviewView} from '../src/devicePreview';

test('Édition ↔ Aperçu : conserve la pièce, la direction et le zoom',async({page})=>{
  test.setTimeout(110_000);
  await page.context().route('https://novastudioe2e.supabase.co/**',route=>route.abort());
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.setViewportSize({width:1150,height:770});
  await page.goto('/visitor.html');
  const media=await page.evaluate(()=>['#426985','#457b69'].map(color=>{
    const canvas=document.createElement('canvas');canvas.width=768;canvas.height=384;
    const c=canvas.getContext('2d')!;c.fillStyle=color;c.fillRect(0,0,768,384);
    c.fillStyle='#ddd';c.fillRect(30,90,120,190);return canvas.toDataURL('image/jpeg');
  }));
  const base=newProject();
  const marker=(id:string)=>({id,name:id==='entree'?'Entrée':'Salon',arrivalYaw:id==='entree' ? .2:1,arrivalPitch:-.1,arrivalZoom:35,arrivalZoomModel:'wide' as const,dataUrl:media[id==='entree'?0:1],hotspots:[]});
  const project={...base,name:'Test retour exact',preparationComplete:true,vrEnabled:false,introEnabled:false,bottomBar:[],
    hideRoomNames:false,barStyle:{...base.barStyle,planHautDroite:true},scenes:[marker('entree'),marker('salon')],
    floorPlans:[{id:'p',name:'Plan',imageDataUrl:media[0],points:[{sceneId:'entree',x:20,y:25},{sceneId:'salon',x:65,y:65}]}]};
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
    // Wait for Photo Sphere Viewer’s eased wheel movement before reading its
    // committed camera. The switch itself remains immediate, without a delay.
    await page.waitForTimeout(300);
  };
  await expect(page.locator('.nv-viewer-host .psv-canvas').first()).toBeVisible({timeout:20000});
  await expect(page.locator('.nv-viewer-host .psv-loader').first()).toBeHidden({timeout:20000});
  await drag('.nv-viewer-host .psv-canvas');
  const open=()=>page.getByRole('button',{name:'Aperçu',exact:true}).press('Enter');
  await open();
  const reader=page.frameLocator('iframe[title="Visite 360° · Ordinateur"]');
  await expect.poll(async()=> (await pose())?.sceneId,{timeout:20000}).toBe('entree');
  const entry=(await pose())!;
  expect(Math.abs(entry.yaw-.2)).toBeGreaterThan(.05);
  expect(Math.abs(entry.zoom-35)).toBeGreaterThan(1);
  await reader.getByRole('button',{name:'Plan',exact:true}).press('Enter');
  await reader.getByRole('button',{name:'Aller à : Salon'}).press('Enter');
  await expect.poll(async()=> (await pose())?.sceneId,{timeout:20000}).toBe('salon');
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
});
