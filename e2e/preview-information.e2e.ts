import {expect,test} from '@playwright/test';
import {newProject,type StudioProject} from '../src/storage';

test('Information depuis la vague : pose, lecture et sauvegarde sans republier',async({page,context})=>{
  test.setTimeout(80000);
  await context.route('https://novastudioe2e.supabase.co/**',route=>route.abort());
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.setViewportSize({width:1280,height:840});
  await page.goto('/visitor.html');
  const media=await page.evaluate(()=>{
    const canvas=document.createElement('canvas');canvas.width=768;canvas.height=384;
    const c=canvas.getContext('2d')!;c.fillStyle='#267656';c.fillRect(0,0,768,384);
    c.fillStyle='#eed3ad';c.fillRect(20,250,740,130);return canvas.toDataURL('image/jpeg');
  });
  const project={...newProject(),name:'Information en aperçu',introEnabled:false,preparationComplete:true,vrEnabled:false,bottomBar:[],
    scenes:[{id:'p1',name:'Entrée',dataUrl:media,hotspots:[]},{id:'p2',name:'Salon',dataUrl:media,hotspots:[]}]};
  await page.evaluate(async snapshot=>{
    const db=await new Promise<IDBDatabase>((ok,fail)=>{
      const req=indexedDB.open('novavisio-studio-v1',1);req.onupgradeneeded=()=>req.result.createObjectStore('projects');req.onerror=fail;req.onsuccess=()=>ok(req.result);
    });
    try{await new Promise<void>((ok,fail)=>{
      const tx=db.transaction('projects','readwrite');tx.objectStore('projects').put(snapshot,'current');tx.oncomplete=()=>ok();tx.onerror=fail;
    });}finally{db.close();}
  },project);
  await page.goto('/');
  await expect(page.getByRole('textbox',{name:'Nom du projet'})).toHaveValue(project.name,{timeout:20000});
  const welcome=page.getByRole('status',{name:'Depuis ta dernière visite'});
  if(await welcome.isVisible())await welcome.getByRole('button',{name:'OK',exact:true}).press('Enter');
  await page.getByRole('button',{name:'Aperçu',exact:true}).press('Enter');
  const button=page.getByRole('group',{name:'Outils d’aperçu'}).getByRole('button',{name:'Ajouter un point d’information'});
  const frame=page.frameLocator('iframe[title="Visite 360° · Ordinateur"]');
  await button.click();
  const panel=page.getByRole('complementary',{name:'Ajouter un point d’information'});
  const place=panel.getByRole('button',{name:'Placer le point d’information'});
  await expect(place).toHaveCount(0);
  await panel.getByLabel('Titre').fill('Où trouver la couette');
  await panel.getByLabel('Texte de l’information').fill('  Dans le tiroir du meuble.  ');
  await place.click();
  const pano=frame.locator('.tour-panorama[data-studio-pick=true]');
  await expect(pano).toBeVisible({timeout:15000});
  const box=(await pano.boundingBox())!;
  await page.mouse.click(box.x+box.width*.52,box.y+box.height*.44);
  await expect(panel.getByRole('status')).toContainText('Point ajouté à l’aperçu');
  await panel.getByRole('button',{name:'Enregistrer le brouillon'}).press('Enter');
  await expect(panel.getByRole('status')).toContainText('Aucune visite republiée');
  const draft=await page.evaluate(()=>new Promise<StudioProject>((resolve,reject)=>{
    const db=indexedDB.open('novavisio-studio-v1',1);db.onerror=()=>reject(db.error);
    db.onsuccess=()=>{const req=db.result.transaction('projects').objectStore('projects').get('current');req.onerror=()=>reject(req.error);req.onsuccess=()=>{resolve(req.result);db.result.close();};};
  }));
  expect(draft.scenes[0].hotspots).toHaveLength(1);
  const point=draft.scenes[0].hotspots[0];
  expect(point).toMatchObject({type:'information',title:'Où trouver la couette',text:'Dans le tiroir du meuble.'});
  expect(draft.scenes[1].hotspots).toHaveLength(0);
  await panel.getByRole('button',{name:'Fermer le panneau'}).click();
  await frame.locator('[id$="'+point.id+'"]').click();
  const popup=frame.getByRole('region',{name:'Où trouver la couette'});
  await expect(popup).toContainText('Dans le tiroir du meuble.');
  await popup.getByRole('button',{name:'Fermer',exact:true}).click();
  await page.setViewportSize({width:320,height:740});
  const exit=(await page.getByRole('button',{name:'Éditer : revenir à l’éditeur'}).boundingBox())!;
  expect(exit.x+exit.width).toBeLessThanOrEqual(320);
  expect((await button.boundingBox())!.x).toBeGreaterThanOrEqual(0);
  await button.click();
  await expect(panel.getByLabel('Texte de l’information')).toBeVisible();
});
