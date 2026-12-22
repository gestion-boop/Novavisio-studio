import {readFileSync} from 'node:fs';
import {expect,test} from '@playwright/test';
import {newProject,type StudioProject} from '../src/storage';

test('Audit média : import MOV, sauvegarde, rechargement et nouvelle lecture',async({page,context})=>{
  test.setTimeout(120000);
  await context.route('https://novastudioe2e.supabase.co/**',route=>route.abort());
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.setViewportSize({width:1280,height:840});
  await page.goto('/visitor.html');
  const media=await page.evaluate(()=>{
    const canvas=document.createElement('canvas');canvas.width=768;canvas.height=384;
    const c=canvas.getContext('2d')!;c.fillStyle='#267656';c.fillRect(0,0,768,384);
    c.fillStyle='#eed3ad';c.fillRect(20,250,740,130);return canvas.toDataURL('image/jpeg');
  });
  const project={...newProject(),name:'Vidéo MOV en aperçu',introEnabled:false,preparationComplete:true,vrEnabled:false,bottomBar:[],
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
  const frame=page.frameLocator('iframe[title="Visite 360° · Ordinateur"]');
  await page.getByRole('group',{name:'Outils d’aperçu'}).getByRole('button',{name:'Ajouter une vidéo'}).click();
  const panel=page.getByRole('complementary',{name:'Ajouter une vidéo'});
  const file=panel.getByLabel('Fichier vidéo');
  await expect(file).toHaveAttribute('accept',/\.mov/);
  const bytes=readFileSync('e2e/fixtures/tiny-camera.mov');
  const place=async()=>{
    const pano=frame.locator('.tour-panorama[data-studio-pick=true]');
    await expect(pano).toBeVisible({timeout:15000});
    const bounds=(await pano.boundingBox())!;
    await page.mouse.click(bounds.x+bounds.width*.52,bounds.y+bounds.height*.44);
  };
  await file.setInputFiles({name:'Incomplet.mov',mimeType:'video/quicktime',buffer:Buffer.from('incomplete')});
  await place();
  await expect(panel.getByRole('status')).toContainText('illisible ou incomplet');
  // Simulates a file picker returning a generic MIME type for an uppercase extension.
  await file.setInputFiles({name:'Camera.MOV',mimeType:'application/octet-stream',buffer:bytes});
  await place();
  await expect(panel.getByRole('status')).toContainText('Point ajouté à l’aperçu',{timeout:30000});
  await panel.getByRole('button',{name:'Enregistrer le brouillon'}).press('Enter');
  await expect(panel.getByRole('status')).toContainText('Aucune visite republiée');
  const draft=await page.evaluate(()=>new Promise<StudioProject>((resolve,reject)=>{
    const db=indexedDB.open('novavisio-studio-v1',1);db.onerror=()=>reject(db.error);
    db.onsuccess=()=>{const req=db.result.transaction('projects').objectStore('projects').get('current');req.onerror=()=>reject(req.error);req.onsuccess=()=>{resolve(req.result);db.result.close();};};
  }));
  expect(draft.scenes[0].hotspots).toHaveLength(1);
  expect(draft.scenes[1].hotspots).toHaveLength(0);
  const point=draft.scenes[0].hotspots[0];
  expect(point).toMatchObject({type:'video',title:'Camera'});
  expect(point.videoDataUrl).toContain('data:video/mp4;base64,');
  expect(draft.mediaLibrary?.some(m=>m.kind==='video'&&m.data===point.videoDataUrl)).toBe(true);
  await page.reload();
  await expect(page.getByRole('textbox',{name:'Nom du projet'})).toHaveValue(project.name,{timeout:20000});
  const resumed=page.getByRole('status',{name:'Depuis ta dernière visite'});
  if(await resumed.isVisible())await resumed.getByRole('button',{name:'OK',exact:true}).press('Enter');
  await page.getByRole('button',{name:'Aperçu',exact:true}).press('Enter');
  await expect(frame.locator('[id$="'+point.id+'"]')).toBeVisible({timeout:20000});
  await frame.locator('[id$="'+point.id+'"]').click();
  const video=frame.locator('video').last();
  await expect(video).toBeVisible();
  expect(await video.getAttribute('src')).toBe(point.videoDataUrl);
  const supported=await video.evaluate((v:HTMLVideoElement)=>v.canPlayType('video/mp4; codecs="avc1.64000a,mp4a.40.2"'));
  if(supported){
    const start=frame.getByRole('button',{name:'Lancer la vidéo avec le son'});
    if(await start.isVisible())await start.click();
    await expect.poll(()=>video.evaluate((v:HTMLVideoElement)=>v.videoWidth),{timeout:10000}).toBe(96);
    await expect.poll(()=>video.evaluate((v:HTMLVideoElement)=>v.currentTime)).toBeGreaterThan(.1);
  }
  const exported=Buffer.from(point.videoDataUrl!.split(',')[1],'base64');
  expect(exported.toString('ascii',4,8)).toBe('ftyp');
  expect(exported.includes(Buffer.from('avc1'))).toBe(true);
  expect(exported.includes(Buffer.from('mp4a'))).toBe(true);
});
