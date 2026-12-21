import {expect,test} from '@playwright/test';
import {readFileSync,writeFileSync} from 'node:fs';
import {newProject,type BottomBarItem} from '../src/storage';

test('Retouches dans la vue tablette et téléphone, sans rechargement du lecteur',async({page,context})=>{
  test.setTimeout(100_000);
  const pictures=process.env.NV_CAPTURE_PATH;
  await context.route('https://novastudioe2e.supabase.co/**',route=>route.abort());
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.setViewportSize({width:1060,height:910});
  await page.goto('/visitor.html');
  const media=pictures&&process.env.NV_CAPTURE_PANORAMA
    ?'data:image/jpeg;base64,'+readFileSync(process.env.NV_CAPTURE_PANORAMA).toString('base64')
    :await page.evaluate(()=>{
      const canvas=document.createElement('canvas');canvas.width=768;canvas.height=384;
      const c=canvas.getContext('2d')!;c.fillStyle='#426985';c.fillRect(0,0,768,384);
      c.fillStyle='#dfceaa';c.fillRect(20,240,740,144);return canvas.toDataURL('image/jpeg');
    });
  const bar:BottomBarItem[]=[
    {id:'map',title:'Carte',type:'plan',builtinIcon:'map',target:'',text:'',url:''},
    {id:'pics',title:'Photos',type:'photos',builtinIcon:'images',target:'',text:'',url:''},
    {id:'info',title:'Infos',type:'information',builtinIcon:'info',target:'',text:'Bienvenue',url:''},
  ];
  const sample=newProject();
  const project={...sample,mediaLibrary:[{id:'p-test-library',kind:'photo',name:'IMG_0349.JPG',provider:'local',url:'',data:media}],name:'NovaStudio · Réglages en direct',introEnabled:false,preparationComplete:true,vrEnabled:false,hideRoomNames:true,
    barStyle:{...sample.barStyle,background:'#ffffff',button:'#eaf4f5',icon:'#0c6370',buttonOutline:'#97b9c3',planHautDroite:true,barrePilule:true,useBarGlyphs:true},
    bottomBar:bar,scenes:[{id:'salon-test',name:'Salon',dataUrl:media,hotspots:[],nightSourceSceneId:'salon-apres',comparison:{}},{id:'salon-apres',name:'Salon après',dataUrl:media,hotspots:[]}],
    floorPlans:[{id:'plan',name:'Plan',imageDataUrl:media,points:[]}]};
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
  const editorDock=page.getByRole('toolbar',{name:'Actions de création dans le panorama'});
  await expect(editorDock.getByRole('button',{name:'Navigation',exact:true})).toBeVisible();
  await expect(editorDock.getByRole('button',{name:'Aperçu Tablette',exact:true})).toBeVisible();
  await expect(page.locator('.nv-app-footer')).toHaveCount(0);
  const dockAtBottom=(await editorDock.boundingBox())!;
  expect(dockAtBottom.y+dockAtBottom.height).toBeGreaterThanOrEqual(909);
  expect((await editorDock.boundingBox())!.y).toBeGreaterThanOrEqual((await page.locator('.view-area').boundingBox())!.y+(await page.locator('.view-area').boundingBox())!.height-1);
  const editorPanorama=page.locator('.nv-viewer-host .psv-canvas').first();
  await expect(editorPanorama).toBeVisible({timeout:20000});
  const editorView=(await editorPanorama.boundingBox())!;
  await page.mouse.move(editorView.x+editorView.width*.4,editorView.y+editorView.height*.45);
  await page.mouse.down();
  await page.mouse.move(editorView.x+editorView.width*.57,editorView.y+editorView.height*.51,{steps:6});
  await page.mouse.up();
  await editorDock.getByRole('button',{name:'Enregistrer la vue de cible'}).press('Enter');
  await expect(page.getByRole('status').filter({hasText:'Vue d’arrivée de ce panorama enregistrée dans le brouillon.'})).toBeVisible({timeout:15000});
  const yaw=await page.evaluate(()=>new Promise<number>((resolve,reject)=>{
    const db=indexedDB.open('novavisio-studio-v1',1);
    db.onerror=()=>reject(db.error);
    db.onsuccess=()=>{const req=db.result.transaction('projects').objectStore('projects').get('current');
      req.onerror=()=>reject(req.error);req.onsuccess=()=>{resolve(req.result.scenes[0].arrivalYaw);db.result.close();};};
  }));
  expect(Number.isFinite(yaw)&&Math.abs(yaw)>.05).toBe(true);
  const edit=pictures?await page.screenshot():undefined;
  await page.getByRole('button',{name:'Aperçu Tablette',exact:true}).press('Enter');
  const visitor=page.frameLocator('iframe[title="Visite 360° · Tablette"]');
  const tabletBar=visitor.getByRole('navigation',{name:'Navigation de la visite'});
  await expect(tabletBar).toBeVisible({timeout:20000});
  const footer=page.locator('.nv-preview-footer');
  await expect(footer.getByRole('button',{name:'Aperçu Tablette',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('.topbar').getByRole('button',{name:'Aperçu Tablette',exact:true})).toHaveCount(0);
  await expect(page.getByRole('complementary',{name:'Réglages en direct'})).toHaveCount(0);
  await footer.getByRole('button',{name:'Réglages en direct',exact:true}).press('Enter');
  const settings=page.getByRole('complementary',{name:'Réglages en direct'});
  await settings.getByLabel('Fond de la barre',{exact:true}).fill('#e5f4f4');
  await expect(tabletBar).toHaveCSS('--nv-bar-bg','#e5f4f4');
  const stage=(await page.locator('.nv-device-preview-viewport').boundingBox())!, beside=(await settings.boundingBox())!, bottom=(await footer.boundingBox())!;
  expect(beside.x).toBeGreaterThanOrEqual(stage.x+stage.width-1);
  expect(bottom.y).toBeGreaterThanOrEqual(beside.y+beside.height-1);
  expect(bottom.width).toBeGreaterThan(1000);
  const items=await footer.getByRole('button').all();
  const first=(await items[0].boundingBox())!,last=(await items[items.length-1].boundingBox())!;
  expect(Math.abs((first.x+last.x+last.width)/2-(bottom.x+bottom.width/2))).toBeLessThan(12);
  await expect.poll(async()=>{const shell=(await page.locator(".nv-device-preview-shell").boundingBox())!;return shell.y+shell.height-bottom.y;},{timeout:5000}).toBeLessThanOrEqual(1);
  await expect(visitor.getByRole('button',{name:'Ajouter une photo',exact:true})).toHaveCount(0);
  const tablet=pictures?await page.screenshot():undefined;
  await footer.getByRole('button',{name:'Aperçu Mobile',exact:true}).press('Enter');
  const mobile=page.frameLocator('iframe[title="Visite 360° · Mobile"]');
  await expect(mobile.getByRole('navigation',{name:'Navigation de la visite'})).toHaveCSS('--nv-bar-bg','#e5f4f4',{timeout:20000});
  expect(await page.locator('iframe[title="Visite 360° · Mobile"]').getAttribute('width')).toBe('390');
  await settings.getByRole('button',{name:'Bouton Plan',exact:true}).press('Enter');
  await settings.getByLabel('Fond · Normal',{exact:true}).fill('#d4efeb');
  await expect(mobile.getByRole('button',{name:'Plan',exact:true})).toHaveCSS('background-color','rgb(212, 239, 235)',{timeout:15000});
  await footer.getByRole('button',{name:'Ajouter un lien',exact:true}).press('Enter');
  const link=page.getByRole('complementary',{name:'Ajouter un lien'});
  await link.getByLabel('Titre').fill('Guide de la visite');
  await link.getByLabel('Adresse du lien').fill('https://example.com/guide');
  const pickAt=async(x:number)=>{
    const pano=mobile.locator('.tour-panorama[data-studio-pick=true]');
    await expect(pano).toBeVisible({timeout:15000});
    const box=(await pano.boundingBox())!;
    await page.mouse.click(box.x+box.width*x,box.y+box.height*.42);
  };
  await link.getByRole('button',{name:'Placer le lien'}).press('Enter');
  await pickAt(.35);
  await expect(link.getByText('Point ajouté à l’aperçu.',{exact:false})).toBeVisible();
  await expect(mobile.locator('.psv-marker')).toHaveCount(1,{timeout:15000});
  await footer.getByRole('button',{name:'Ajouter une photo',exact:true}).press('Enter');
  const photo=page.getByRole('complementary',{name:'Ajouter une photo'});
  await photo.getByLabel('Titre').fill('Le coin salon');
  await mobile.getByRole('button',{name:'Après',exact:true}).click();
  await expect(photo.getByText('Reviens à « Avant »', {exact:false})).toBeVisible();
  await mobile.getByRole('button',{name:'Avant',exact:true}).click();
  await expect(photo.getByText('Reviens à « Avant »', {exact:false})).toHaveCount(0);
  await photo.getByLabel('ou média de cet espace').selectOption({label:'IMG_0349.JPG'});
  await expect(photo.getByText('Clique dans le panorama', {exact:true})).toBeVisible();
  const phone=pictures?await page.screenshot():undefined;
  await pickAt(.6);
  await expect(photo.getByText('Point ajouté à l’aperçu.',{exact:false})).toBeVisible();
  await expect(mobile.locator('.psv-marker')).toHaveCount(2,{timeout:15000});
  // Record a tiny, real video instead of relying on a third-party file in CI.
  const movie=await page.evaluate(async()=>{
    const canvas=document.createElement('canvas');canvas.width=64;canvas.height=64;
    const c=canvas.getContext('2d')!,stream=canvas.captureStream(20),r=new MediaRecorder(stream,{mimeType:'video/webm'});
    const chunks:Blob[]=[];r.ondataavailable=event=>chunks.push(event.data);
    const done=new Promise<number[]>(ok=>r.onstop=async()=>ok(Array.from(new Uint8Array(await new Blob(chunks).arrayBuffer()))));
    r.start();c.fillStyle='#007580';c.fillRect(0,0,64,64);await new Promise(ok=>setTimeout(ok,200));r.stop();return done;
  });
  await footer.getByRole('button',{name:'Ajouter une vidéo',exact:true}).press('Enter');
  const video=page.getByRole('complementary',{name:'Ajouter une vidéo'});
  await video.getByLabel('Fichier vidéo').setInputFiles({name:'salon.webm',mimeType:'video/webm',buffer:Buffer.from(movie)});
  await expect(video.getByText('Clique dans le panorama',{exact:true})).toBeVisible();
  await pickAt(.7);
  await expect(video.getByText('Point ajouté à l’aperçu.',{exact:false})).toBeVisible();
  await expect(mobile.locator('.psv-marker')).toHaveCount(3,{timeout:15000});
  await video.getByRole('button',{name:'Enregistrer le brouillon'}).press('Enter');
  await expect(video.getByRole('status')).toContainText('Brouillon enregistré');
  await video.getByRole('heading').press('Escape');
  await expect(video).toHaveCount(0);
  await expect(footer.getByRole('button',{name:'Ajouter une vidéo'})).toBeFocused();
  await page.setViewportSize({width:390,height:844});
  const narrow=(await footer.boundingBox())!;
  for(const button of await footer.getByRole('button').all()){
    const b=(await button.boundingBox())!;
    expect(b.x).toBeGreaterThanOrEqual(narrow.x-1);
    expect(b.x+b.width).toBeLessThanOrEqual(narrow.x+narrow.width+1);
  }
  if(pictures&&edit&&tablet&&phone){
    writeFileSync(pictures+'/edition.png',edit);writeFileSync(pictures+'/tablette.png',tablet);writeFileSync(pictures+'/telephone.png',phone);
    const sheet=await context.newPage();
    await sheet.setViewportSize({width:1600,height:1550});
    await sheet.setContent(`<!doctype html><meta charset="utf-8"><style>
    *{box-sizing:border-box}body{margin:0;padding:24px 30px;background:#edf5f5;color:#142f3a;font:17px system-ui}
    h1{font-size:35px;margin:0 0 3px}p{margin:0;color:#42606c}.grid{display:grid;grid-template-columns:1fr 1fr;gap:17px;margin-top:18px}
    article{border:1px solid #aac4cb;border-radius:12px;background:white;overflow:hidden}
    h2{margin:0;padding:10px 15px;font-size:17px}img{display:block;width:100%;height:auto;border-top:1px solid #cadae0}
    .wide{grid-column:1/-1;width:70%;justify-self:center}
    </style><h1>NovaStudio · Tout en bas</h1><p>Une vague pour les outils, un seul panneau latéral à la fois.</p>
    <div class="grid"><article><h2>1. Aperçu tablette · régler les couleurs</h2><img src="data:image/png;base64,${tablet.toString('base64')}"></article>
    <article><h2>2. Aperçu téléphone · placer une photo</h2><img src="data:image/png;base64,${phone.toString('base64')}"></article>
    <article class="wide"><h2>3. Mode Éditer · outils placés sous le panorama</h2><img src="data:image/png;base64,${edit.toString('base64')}"></article></div>`);
    await sheet.screenshot({path:pictures+'/NovaStudio-Barre-Vague-Edition-Tablette-Telephone.png',fullPage:true});
    await sheet.close();
  }
});
