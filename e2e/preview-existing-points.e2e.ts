import {expect,test} from '@playwright/test';
import {newProject,type StudioProject} from '../src/storage';

test('Modification directe du point existant depuis l’aperçu : clic, édition et lecture normale',async({page,context})=>{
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
  const project={...newProject(),name:'Inspecteur de point en aperçu',introEnabled:false,preparationComplete:true,vrEnabled:false,bottomBar:[],
    scenes:[{id:'p1',name:'Entrée',dataUrl:media,hotspots:[{id:'p-info',type:'information' as const,title:'Couette',text:'Ancienne phrase',target:'',yaw:0,pitch:0},{id:'p-nav',type:'navigation' as const,title:'Aller au salon',text:'',target:'p2',yaw:.35,pitch:.1}]},{id:'p2',name:'Salon',dataUrl:media,hotspots:[{id:'other-info',type:'information' as const,title:'Autre point',text:'Ne pas modifier',target:'',yaw:0,pitch:0}]}]};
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
  const frame=page.frameLocator('iframe[title="Visite 360° · Ordinateur"]');
  const marker=frame.locator('[id$="p-info"]');
  await expect(marker).toBeVisible({timeout:20000});
  await page.getByRole('button',{name:'Réglages en direct'}).click();
  const panel=page.getByRole('complementary',{name:'Réglages en direct'});
  await panel.getByRole('button',{name:'Points',exact:true}).click();
  await expect(panel.getByRole('button',{name:'Couette Information'})).toBeVisible();
  await expect(panel.getByText('Autre point',{exact:true})).toHaveCount(0);
  await marker.click();
  await expect(panel.getByRole('textbox',{name:'Nom du point'})).toHaveValue('Couette');
  await panel.getByRole('textbox',{name:'Nom du point'}).fill('Couette et oreillers');
  await panel.getByLabel('Texte de l’information').fill('Dans le tiroir.');
  await panel.getByRole('button',{name:'Appliquer au point',exact:true}).click();
  await expect(panel.getByRole('status')).toContainText('Point modifié dans le brouillon.');
  await panel.getByRole('button',{name:'Enregistrer le brouillon'}).press('Enter');
  await expect(panel.getByRole('status')).toContainText('Aucune visite republiée');
  const draft=await page.evaluate(()=>new Promise<StudioProject>((resolve,reject)=>{
    const db=indexedDB.open('novavisio-studio-v1',1);db.onerror=()=>reject(db.error);
    db.onsuccess=()=>{const req=db.result.transaction('projects').objectStore('projects').get('current');req.onerror=()=>reject(req.error);req.onsuccess=()=>{resolve(req.result);db.result.close();};};
  }));
  expect(draft.scenes[0].hotspots).toHaveLength(2);
  expect(draft.scenes[0].hotspots[0]).toMatchObject({id:'p-info',title:'Couette et oreillers',text:'Dans le tiroir.',yaw:0,pitch:0});
  expect(draft.scenes[1].hotspots[0].text).toBe('Ne pas modifier');
  await panel.getByRole('button',{name:'Fermer le panneau'}).click();
  await marker.click();
  await expect(frame.getByRole('region',{name:'Couette et oreillers'})).toContainText('Dans le tiroir.');
  await frame.getByRole('region',{name:'Couette et oreillers'}).getByRole('button',{name:'Fermer',exact:true}).click();
  await frame.locator('[id$="p-nav"]').click();
  await page.getByRole('button',{name:'Réglages en direct'}).click();
  await expect(panel.getByRole('button',{name:'Autre point Information'})).toBeVisible({timeout:20000});
  await expect(panel.getByText('Couette et oreillers',{exact:true})).toHaveCount(0);
});
