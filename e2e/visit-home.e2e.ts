import {expect,test} from '@playwright/test';
import {newProject,type StudioProject} from '../src/storage';
import {DEVICE_PREVIEW_VIEW,type PreviewView} from '../src/devicePreview';
import {readFileSync} from 'node:fs';
import Zip from 'jszip';

test('Ciel : l’étoile sélectionne l’accueil sans réordonner le projet ; l’aperçu et le nouvel export en partent',async({page,context})=>{
  test.setTimeout(110_000);
  await context.route('https://novastudioe2e.supabase.co/**',route=>route.abort());
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.setViewportSize({width:1440,height:940});
  await page.goto('/visitor.html');
  const media=await page.evaluate(()=>['#317a84','#bc7730','#345678'].map(color=>{
    const c=document.createElement('canvas');c.width=768;c.height=384;
    const ctx=c.getContext('2d')!;ctx.fillStyle=color;ctx.fillRect(0,0,768,384);
    ctx.fillStyle='#eee';ctx.fillRect(60,40,120,190);return c.toDataURL('image/jpeg');
  }));
  const project:StudioProject={...newProject(),name:'Figurotta · Test accueil',preparationComplete:true,introEnabled:false,bottomBar:[],
    scenes:[{id:'p56',name:'56',dataUrl:media[0],hotspots:[]},
      {id:'p50',name:'50',dataUrl:media[1],arrivalYaw:1.1,arrivalPitch:-.15,arrivalZoom:37,arrivalZoomModel:'wide',hotspots:[]},
      {id:'p60',name:'60',dataUrl:media[2],hotspots:[]}],
    spaces:[{id:'ciel',name:'Ciel',sceneIds:['p56','p50'],entrySceneId:'p56'},{id:'tipi',name:'Tipi',sceneIds:['p60']}]};
  await page.evaluate(async snapshot=>{
    const db=await new Promise<IDBDatabase>((ok,fail)=>{
      const req=indexedDB.open('novavisio-studio-v1',1);req.onupgradeneeded=()=>req.result.createObjectStore('projects');req.onerror=fail;req.onsuccess=()=>ok(req.result);
    });
    try{await new Promise<void>((ok,fail)=>{const tx=db.transaction('projects','readwrite');tx.objectStore('projects').put(snapshot,'current');tx.oncomplete=()=>ok();tx.onerror=fail;});}finally{db.close();}
  },project);
  await page.goto('/');
  await expect(page.getByRole('textbox',{name:'Nom du projet'})).toHaveValue(project.name,{timeout:20000});
  const welcome=page.getByRole('status',{name:'Depuis ta dernière visite'});
  if(await welcome.isVisible())await welcome.getByRole('button',{name:'OK',exact:true}).click();
  const tools=async(key:string)=>{
    const tile=page.locator('[data-tool-key="'+key+'"] button');
    if(!await tile.isVisible())await page.getByRole('button',{name:'Outils',exact:true}).first().click();
    await tile.press('Enter');
  };
  if(!await page.locator('#nv-workspace-spaces').getByRole('tab',{name:/Ciel/}).isVisible())await tools('spaces');
  await page.locator('#nv-workspace-spaces').getByRole('tab',{name:/Ciel/}).click();
  await tools('panoramas');
  const star=page.getByRole('button',{name:'Définir comme accueil : 50',exact:true});
  await expect(page.getByRole('button',{name:'Accueil : 56',exact:true})).toBeVisible();
  await star.click();
  await expect(page.getByRole('button',{name:'Accueil : 50',exact:true})).toHaveAttribute('aria-pressed','true');
  expect(await page.locator('.scene-slot .nv-scene-description strong').allTextContents()).toEqual(['56','50']);
  await expect(page.getByRole('button',{name:'Définir comme accueil : 56',exact:true})).toBeVisible();
  // Changer l’accueil ne déplace ni la caméra ni le panorama actif.
  await expect(page.getByRole('combobox',{name:'Panorama à prévisualiser'})).toHaveValue('p56');
  await page.evaluate(event=>{
    document.addEventListener(event,e=>{if(e.target instanceof HTMLIFrameElement)document.body.dataset.testCamera=JSON.stringify((e as CustomEvent).detail);},true);
  },DEVICE_PREVIEW_VIEW);
  const pose=async():Promise<PreviewView|null>=>{const raw=await page.locator('body').getAttribute('data-test-camera');return raw?JSON.parse(raw):null;};
  await page.getByRole('button',{name:'Tester l’accueil',exact:true}).click();
  await expect.poll(async()=> (await pose())?.sceneId,{timeout:20000}).toBe('p50');
  const view=(await pose())!;
  expect(view.yaw).toBeCloseTo(1.1,2);
  expect(view.pitch).toBeCloseTo(-.15,2);
  expect(view.zoom).toBeCloseTo(37,1);
  await page.getByRole('button',{name:'Éditer : revenir à l’éditeur'}).click();
  // Nouvelle archive HTML : l’entrée est effectivement en premier dans le snapshot statique.
  // Aucun ancien fichier n’est ouvert ni modifié.
  const exportTile=page.getByRole('button',{name:'Exporter ZIP',exact:true});
  if(!await exportTile.isVisible())await page.getByRole('button',{name:'Outils',exact:true}).first().click();
  await exportTile.click();
  const dialog=page.getByRole('dialog',{name:/export/i});
  await dialog.getByText('Espace « Ciel »',{exact:true}).click();
  const wait=page.waitForEvent('download');
  await dialog.getByRole('button',{name:'Exporter le dossier ZIP'}).click();
  const download=await wait;
  const zip=await Zip.loadAsync(readFileSync((await download.path())!));
  const snapshot=JSON.parse(await zip.file('data/visite.json')!.async('string')) as StudioProject;
  expect(snapshot.scenes.map(s=>s.id)).toEqual(['p50','p56']);
  expect(snapshot.scenes[0].arrivalYaw).toBeCloseTo(1.1);
  expect(snapshot.spaces).toEqual([]);
});
