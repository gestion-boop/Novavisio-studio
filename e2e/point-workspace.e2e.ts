import {expect,test} from '@playwright/test';
import {newProject,type StudioProject} from '../src/storage';

test('Éditeur de points : panorama, inspecteur unique et palette du projet',async({page,context})=>{
  test.setTimeout(80000);
  await context.route('https://novastudioe2e.supabase.co/**',route=>route.abort());
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.setViewportSize({width:1440,height:1000});
  await page.goto('/visitor.html');
  const media=await page.evaluate(()=>{
    const canvas=document.createElement('canvas');canvas.width=768;canvas.height=384;
    const c=canvas.getContext('2d')!;c.fillStyle='#267656';c.fillRect(0,0,768,384);
    c.fillStyle='#eed3ad';c.fillRect(20,250,740,130);return canvas.toDataURL('image/jpeg');
  });
  const icon=await page.evaluate(()=>{const canvas=document.createElement('canvas');canvas.width=120;canvas.height=120;const c=canvas.getContext('2d')!;c.fillStyle='#2877a6';c.fillRect(0,0,120,120);c.fillStyle='#ffc1d9';c.fillRect(31,35,58,50);return canvas.toDataURL();});
  const base=newProject();
  const project={...base,icons:[{id:'bar-pack',name:'Bleu et rose',dataUrl:icon}],name:'Points harmonisés',introEnabled:false,preparationComplete:true,vrEnabled:false,bottomBar:[{...base.bottomBar[0],iconId:'bar-pack'}],
    scenes:[{id:'p1',name:'Entrée',dataUrl:media,hotspots:[{id:'link-one',name:'Arrivée',type:'lien',title:'Consigne d’arrivée',url:'https://example.test/',text:'',target:'',yaw:0,pitch:0}]},{id:'p2',name:'Salon',dataUrl:media,hotspots:[{id:'info-bare',type:'information',title:'Info standard',text:'bonjour',url:'',target:'',yaw:0,pitch:0},{id:'link-custom',type:'lien',title:'Logo original',url:'https://example.test/',text:'',target:'',yaw:0,pitch:0,iconId:'bar-pack'},{id:'nav-sphere',type:'navigation',sphere:true,target:'p1',title:'Retour',url:'',text:'',yaw:0,pitch:0}]}]};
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
  await point.getByRole('button',{name:'Reprendre les couleurs de la barre',exact:true}).click();
  await expect(point.getByLabel('États de l’icône sélectionnée').locator('i').first()).toHaveCSS('background-color','rgb(40, 119, 166)');
  await expect(inspector.getByRole('button',{name:'Palette du projet',exact:true})).toHaveCount(1);
  const iconAfter=await point.getByLabel('États de l’icône sélectionnée').locator('img').first().getAttribute('src');
  await expect(marker.locator('img.nv-state-normal')).toHaveAttribute('src',iconAfter!);
  await expect(point.getByLabel('États de l’icône sélectionnée').locator('i').nth(1)).toHaveCSS('background-color','rgb(255, 193, 217)');
  await page.screenshot({path:'audit-output/palette-point-visible.png'});
  await point.getByRole('button',{name:'Palette du projet',exact:true}).click();
  await expect(point.getByLabel('Fond',{exact:true})).toBeVisible();
  await expect(point.getByLabel('Fond',{exact:true})).toHaveValue('#2877a6');
  await expect(point.getByLabel('Pictogramme',{exact:true})).toHaveValue('#ffc1d9');
  await point.getByLabel('Fond',{exact:true}).fill('#174886');
  await point.getByRole('button',{name:'Appliquer à ce projet',exact:true}).click();
  await expect(point.getByLabel('États de l’icône sélectionnée').locator('i').first()).toHaveCSS('background-color','rgb(23, 72, 134)');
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
  await expect.poll(async()=> (await draft()).pointIconPalette?.background).toBe('#174886');
  const saved=await draft();
  expect(saved.scenes[0].hotspots).toHaveLength(2);
  expect(saved.scenes[0].hotspots[0]).toMatchObject({url:'https://example.test/',iconId:'nv-point-mono-v1-key-normal'});
  expect(saved.scenes[0].hotspots[1].iconId).toBe('nv-point-mono-v1-link-normal');
  expect(saved.scenes[1].hotspots[0]).toMatchObject({iconId:'nv-point-mono-v1-info-normal',text:'bonjour'});
  expect(saved.scenes[1].hotspots[1]).toMatchObject({iconId:'bar-pack',url:'https://example.test/'});
  expect(saved.scenes[1].hotspots[2]).toMatchObject({sphere:true,target:'p1'});
  expect(saved.scenes[1].hotspots[2].iconId).toBeUndefined();
  expect(saved.icons.find(i=>i.id==='bar-pack')?.dataUrl).toBe(icon);
  expect(saved.barStyle).toEqual(project.barStyle);
});
