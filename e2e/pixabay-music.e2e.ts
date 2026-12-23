import {expect,test} from '@playwright/test';
import {newProject} from '../src/storage';

test('la bibliothèque musicale ouvre le catalogue Pixabay sans perdre le projet, puis importe un fichier local',async({page,context})=>{
  test.setTimeout(150_000);
  await context.route('https://novastudioe2e.supabase.co/**',r=>r.abort());
  let catalogueRequests=0;
  await context.route('https://pixabay.com/**',r=>{catalogueRequests++;return r.fulfill({contentType:'text/html',body:'<h1>Catalogue musical simulé</h1>'});});
  await page.setViewportSize({width:1440,height:940});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/visitor.html');
  const media=await page.evaluate(()=>{
    const c=document.createElement('canvas');c.width=768;c.height=384;
    const ctx=c.getContext('2d')!;ctx.fillStyle='#267656';ctx.fillRect(0,0,768,384);
    return c.toDataURL('image/jpeg');
  });
  const project={...newProject(),name:'Essai Pixabay',preparationComplete:true,introEnabled:false,bottomBar:[],
    scenes:[{id:'p1',name:'Entrée',dataUrl:media,hotspots:[]}]};
  await page.evaluate(async snapshot=>{
    const db=await new Promise<IDBDatabase>((ok,fail)=>{const req=indexedDB.open('novavisio-studio-v1',1);req.onupgradeneeded=()=>req.result.createObjectStore('projects');req.onerror=fail;req.onsuccess=()=>ok(req.result);});
    await new Promise<void>((ok,fail)=>{const tx=db.transaction('projects','readwrite');tx.objectStore('projects').put(snapshot,'current');tx.oncomplete=()=>ok();tx.onerror=fail;});db.close();
  },project);
  await page.goto('/');
  await expect(page.getByRole('textbox',{name:'Nom du projet'})).toHaveValue(project.name,{timeout:20000});
  const welcome=page.getByRole('status',{name:'Depuis ta dernière visite'});
  if(await welcome.isVisible())await welcome.getByRole('button',{name:'OK',exact:true}).press('Enter');
  await expect(page.locator('.panorama canvas').first()).toBeVisible({timeout:20000});
  await page.getByRole('button',{name:'Outils',exact:true}).click();
  const tools=page.getByRole('dialog',{name:'Outils NovaStudio'});
  await tools.getByRole('button',{name:'Musique',exact:true}).click();
  const library=page.locator('.nv-music-premium');
  await expect(library).toBeVisible();
  const link=library.getByRole('link',{name:'Rechercher une musique sur Pixabay'});
  await expect(link).toHaveAttribute('href','https://pixabay.com/fr/music/');
  const popupPromise=page.waitForEvent('popup');
  await link.click();
  const popup=await popupPromise;
  await expect.poll(()=>catalogueRequests,{timeout:20000}).toBeGreaterThan(0);
  await expect(popup).toHaveURL('https://pixabay.com/fr/music/',{timeout:20000});
  expect(await popup.evaluate(()=>window.opener===null)).toBe(true);
  await popup.close();
  await expect(page.getByRole('textbox',{name:'Nom du projet'})).toHaveValue('Essai Pixabay');
  const audio=Buffer.alloc(46);
  audio.write('RIFF',0);audio.writeUInt32LE(38,4);audio.write('WAVEfmt ',8);
  audio.writeUInt32LE(16,16);audio.writeUInt16LE(1,20);audio.writeUInt16LE(1,22);
  audio.writeUInt32LE(8000,24);audio.writeUInt32LE(16000,28);audio.writeUInt16LE(2,32);
  audio.writeUInt16LE(16,34);audio.write('data',36);audio.writeUInt32LE(2,40);
  await page.locator('input[accept^="audio/mpeg,audio/mp3"]').first().setInputFiles({
    name:'Ambiance test.wav',mimeType:'audio/wav',buffer:audio
  });
  await expect(library.getByText(/Ambiance test/).first()).toBeVisible();
  await expect(library.getByText(/1 Panoramas sonorisés/)).toBeVisible();
});
