import {expect,test} from '@playwright/test';
import {newProject,type StudioProject} from '../src/storage';

test('Éditeur de points : panorama, inspecteur unique et palette du projet',async({page,context})=>{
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
  const project={...newProject(),name:'Points harmonisés',introEnabled:false,preparationComplete:true,vrEnabled:false,bottomBar:[],
    scenes:[{id:'p1',name:'Entrée',dataUrl:media,hotspots:[{id:'link-one',name:'Arrivée',type:'lien',title:'Consigne d’arrivée',url:'https://example.test/',text:'',target:'',yaw:0,pitch:0}]},{id:'p2',name:'Salon',dataUrl:media,hotspots:[]}]};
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
  const stage=page.locator('.nv-viewer-host');
  const marker=stage.locator('[id$="link-one"]');
  await expect(marker).toBeVisible({timeout:20000});
  await marker.click();
  const inspector=page.locator('#nv-panorama-inspector');
  const point=inspector.locator('#nv-selected-point');
  await expect(point).toBeVisible();
  await expect(stage.locator('.psv-canvas')).toBeVisible();
  await expect(inspector.getByRole('button',{name:'Panneau fusionné'})).toHaveCount(0);
  await expect(inspector.getByRole('button',{name:'Écrans séparés'})).toHaveCount(0);
  await expect(page.getByRole('complementary',{name:'Points du panorama'}).getByRole('button',{name:/Consigne d’arrivée/})).toBeVisible();
  await expect(point.getByLabel('Adresse du lien')).toHaveValue('https://example.test/');
  await point.getByRole('button',{name:'Style',exact:true}).click();
  await expect(point.getByLabel('Adresse du lien')).toBeHidden();
  const glyphs=point.getByRole('group',{name:'Pictogrammes NovaStudio'});
  await glyphs.getByRole('button',{name:'Clé',exact:true}).click();
  await expect(glyphs.getByRole('button',{name:'Clé',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(point.getByLabel('États de l’icône sélectionnée').locator('img')).toHaveCount(3);
  const old=await point.getByLabel('États de l’icône sélectionnée').locator('img').first().getAttribute('src');
  await inspector.getByRole('button',{name:'Palette du projet',exact:true}).first().click();
  await inspector.getByLabel('Fond',{exact:true}).fill('#ffe7aa');
  await inspector.getByRole('button',{name:'Appliquer à ce projet',exact:true}).click();
  await expect.poll(()=>point.getByLabel('États de l’icône sélectionnée').locator('img').first().getAttribute('src')).not.toBe(old);
  await point.getByRole('button',{name:'Avancé',exact:true}).click();
  await expect(point.getByRole('group',{name:'Affichage jour ou nuit'})).toBeVisible();
  const toolbar=page.getByRole('toolbar',{name:'Actions de création dans le panorama'});
  await toolbar.getByRole('button',{name:'Ajouter un point',exact:true}).click();
  const choices=toolbar.getByRole('group',{name:'Choisir le type de point'});
  await expect(choices.getByRole('button',{name:'Lien',exact:true})).toBeVisible();
  await choices.getByRole('button',{name:'Lien',exact:true}).click();
  const pano=await stage.boundingBox();
  await page.mouse.click(pano!.x+pano!.width*.3,pano!.y+pano!.height*.5);
  await expect(inspector.locator('#nv-selected-point')).toContainText('Ouvrir un lien');
  await inspector.getByRole('button',{name:'Enregistrer le brouillon'}).click();
  const draft=async()=>page.evaluate(()=>new Promise<StudioProject>((resolve,reject)=>{
    const db=indexedDB.open('novavisio-studio-v1',1);db.onerror=()=>reject(db.error);
    db.onsuccess=()=>{const req=db.result.transaction('projects').objectStore('projects').get('current');req.onerror=()=>reject(req.error);req.onsuccess=()=>{resolve(req.result);db.result.close();};};
  }));
  await expect.poll(async()=> (await draft()).pointIconPalette?.background).toBe('#ffe7aa');
  const saved=await draft();
  expect(saved.scenes[0].hotspots).toHaveLength(2);
  expect(saved.scenes[0].hotspots[0]).toMatchObject({url:'https://example.test/',iconId:'nv-point-mono-v1-key-normal'});
  expect(saved.scenes[0].hotspots[1].iconId).toBe('nv-point-mono-v1-link-normal');
  expect(saved.scenes[1].hotspots).toHaveLength(0);
  expect(saved.barStyle).toEqual(project.barStyle);
});
