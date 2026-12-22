import {expect,test} from '@playwright/test';
import {newProject} from '../src/storage';

test('Atelier rapide : scènes et outils accessibles sans masquer le panorama',async({page,context})=>{
  test.setTimeout(80000);
  await context.route('https://novastudioe2e.supabase.co/**',route=>route.abort());
  await page.emulateMedia({reducedMotion:'reduce'});await page.setViewportSize({width:1440,height:900});
  await page.goto('/visitor.html');
  const media=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=768;c.height=384;const ctx=c.getContext('2d')!;ctx.fillStyle='#267656';ctx.fillRect(0,0,768,384);return c.toDataURL('image/jpeg');});
  const project={...newProject(),name:'Audit atelier test',preparationComplete:true,introEnabled:false,bottomBar:[],
    scenes:[{id:'p1',name:'Entrée',dataUrl:media,hotspots:[]},{id:'p2',name:'Cuisine',dataUrl:media,hotspots:[]}]};
  await page.evaluate(async snapshot=>{const db=await new Promise<IDBDatabase>((ok,fail)=>{const req=indexedDB.open('novavisio-studio-v1',1);req.onupgradeneeded=()=>req.result.createObjectStore('projects');req.onerror=fail;req.onsuccess=()=>ok(req.result);});
    await new Promise<void>((ok,fail)=>{const tx=db.transaction('projects','readwrite');tx.objectStore('projects').put(snapshot,'current');tx.oncomplete=()=>ok();tx.onerror=fail;});db.close();},project);
  await page.goto('/');
  await expect(page.getByRole('textbox',{name:'Nom du projet'})).toHaveValue(project.name,{timeout:20000});
  const welcome=page.getByRole('status',{name:'Depuis ta dernière visite'});if(await welcome.isVisible())await welcome.getByRole('button',{name:'OK',exact:true}).press('Enter');
  const stage=page.locator('.nv-viewer-host .psv-canvas');await expect(stage).toBeVisible({timeout:20000});
  const rail=page.getByRole('navigation',{name:'Panoramas de l’atelier'});
  await expect(rail.getByRole('button',{name:'Cuisine',exact:true})).toBeVisible();
  await rail.getByRole('button',{name:'Cuisine',exact:true}).click();
  await expect(rail.getByRole('button',{name:'Cuisine',exact:true})).toHaveAttribute('aria-current','true');
  await page.getByRole('button',{name:'Outils',exact:true}).click();
  const dialog=page.getByRole('dialog',{name:'Outils NovaStudio'});
  await expect(dialog).toBeVisible();const box=(await dialog.boundingBox())!;expect(box.width).toBeLessThan(500);await expect(stage).toBeVisible();
  const input=dialog.getByRole('searchbox',{name:'Rechercher un outil'});
  await input.fill('croix');await expect(dialog.getByRole('button',{name:'Paramètres de la visite',exact:true})).toBeVisible();
  await expect(dialog.getByRole('button',{name:'Musique',exact:true})).toHaveCount(0);
  await dialog.getByRole('button',{name:'Paramètres de la visite',exact:true}).click();
  const inspector=page.locator('#nv-panorama-inspector');await expect(inspector).toBeVisible();await expect(inspector.getByRole('button',{name:'Interface complète'})).toBeVisible();
  await inspector.getByRole('button',{name:'Croix de fermeture',exact:false}).first().click();await expect(inspector.getByText('Croix de fermeture',{exact:true})).toBeVisible();
  await inspector.getByRole('button',{name:'Fermer les réglages'}).click();await expect(dialog).toBeHidden();
  await expect(rail.getByRole('button',{name:'Cuisine',exact:true})).toHaveAttribute('aria-current','true');
});
