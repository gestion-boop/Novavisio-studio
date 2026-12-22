import {expect, test} from '@playwright/test';
import {newProject,type Hotspot,type StudioProject} from '../src/storage';

test('Navigation en aperçu : sphère stylée, destination choisie ou importée, brouillon seulement',async({page,context})=>{
  test.setTimeout(110000);
  await context.route('https://novastudioe2e.supabase.co/**',route=>route.abort());
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.setViewportSize({width:1280,height:840});
  await page.goto('/visitor.html');
  const media=await page.evaluate(()=>{
    const canvas=document.createElement('canvas');canvas.width=768;canvas.height=384;
    const c=canvas.getContext('2d')!;c.fillStyle='#267656';c.fillRect(0,0,768,384);
    c.fillStyle='#eed3ad';c.fillRect(20,250,740,130);return canvas.toDataURL('image/jpeg');
  });
  const destinationMedia=await page.evaluate(()=>{
    const canvas=document.createElement('canvas');canvas.width=768;canvas.height=384;
    const c=canvas.getContext('2d')!;
    c.fillStyle='#ca2020';c.fillRect(0,0,500,384);
    c.fillStyle='#155de0';c.fillRect(500,0,268,384);
    return canvas.toDataURL('image/jpeg');
  });
  const original:Hotspot={id:'modele',type:'navigation',sphere:true,title:'Ancien accès',text:'',target:'p2',
    yaw:2,pitch:.6,arrivalYaw:1,arrivalCustom:true,isReturn:true,sphereRimColor:'#3cab72',sphereZoom:55,sphereBounce:20,iconSize:49};
  const project={...newProject(),name:'Nav et import e2e',introEnabled:false,preparationComplete:true,vrEnabled:false,bottomBar:[],
    scenes:[{id:'p1',name:'Entrée',dataUrl:media,hotspots:[original]},{id:'p2',name:'Salon',dataUrl:destinationMedia,arrivalYaw:1.75,arrivalPitch:.25,arrivalZoom:80,arrivalZoomModel:'wide' as const,hotspots:[]},{id:'p4',name:'Couloir',dataUrl:media,hotspots:[]},
      {id:'p3',name:'Exclu',dataUrl:media,hotspots:[],excluded:true}]};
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
  const group=page.getByRole('group',{name:'Outils d’aperçu'});
  const opener=group.getByRole('button',{name:'Navigation',exact:true});
  await expect(group.getByRole('button').first()).toHaveAttribute('aria-label','Navigation');
  await opener.click();
  const panel=page.getByRole('complementary',{name:'Navigation',exact:true});
  const dest=panel.getByRole('group',{name:'Panorama de destination'});
  await expect(dest.getByRole('button')).toHaveCount(2);
  await expect(dest.getByRole('button',{name:'Salon',exact:true})).toHaveCount(1);
  const frame=page.frameLocator('iframe[title="Visite 360° · Ordinateur"]');
  await expect(panel.locator('.nv-preview-destination')).toHaveCount(0);
  await dest.getByRole('button',{name:'Salon',exact:true}).click();
  const thumb=panel.getByRole('img',{name:'Vue d’arrivée : Salon',exact:true});
  await expect(thumb).toBeVisible({timeout:15000});
  const center=await thumb.evaluate(async (img:HTMLImageElement)=>{
    await img.decode();
    const canvas=document.createElement('canvas');canvas.width=1;canvas.height=1;
    const ctx=canvas.getContext('2d')!;
    ctx.drawImage(img,img.naturalWidth/2,img.naturalHeight/2,1,1,0,0,1,1);
    return {size:[img.naturalWidth,img.naturalHeight],pixel:Array.from(ctx.getImageData(0,0,1,1).data)};
  });
  expect(center.size).toEqual([512,320]);
  // The target has a red default orientation, but its stored arrival points at the blue half.
  expect(center.pixel[2]).toBeGreaterThan(150);
  expect(center.pixel[0]).toBeLessThan(80);
  await dest.getByRole('button',{name:'Couloir',exact:true}).click();
  await expect(thumb).toHaveCount(0);
  await expect(panel.getByRole('img',{name:'Vue d’arrivée : Couloir',exact:true})).toBeVisible({timeout:15000});
  await expect(frame.locator('main.tour-app')).toHaveAttribute('data-scene','p1');
  await dest.getByRole('button',{name:'Salon',exact:true}).click();
  await expect(thumb).toBeVisible();
  const place=async(x:number,y:number)=>{
    await panel.getByRole('button',{name:'Placer la sphère'}).click();
    const pano=frame.locator('.tour-panorama[data-studio-pick=true]');
    await expect(pano).toBeVisible({timeout:15000});
    const box=(await pano.boundingBox())!;
    await page.mouse.click(box.x+box.width*x,box.y+box.height*y);
  };
  // Real browser drag across the iframe, not a synthetic pick event.
  const source=dest.getByRole('button',{name:'Salon',exact:true});
  await expect(source).toHaveAttribute('draggable','true');
  await expect(source.locator('img')).toBeVisible({timeout:15000});
  const pano=frame.locator('.tour-panorama');await expect(pano).toBeVisible();
  const from=(await source.boundingBox())!,to=(await pano.boundingBox())!;
  await page.mouse.move(from.x+from.width/2,from.y+from.height/2);
  await page.mouse.down();
  await page.mouse.move(from.x+from.width/2-14,from.y+from.height/2,{steps:5});
  await page.mouse.move(to.x+to.width*.4,to.y+to.height*.42,{steps:24});
  await page.mouse.move(to.x+to.width*.4+1,to.y+to.height*.42,{steps:2});
  await page.mouse.up();
  await expect(panel.getByRole('status')).toContainText('Sphère ajoutée');
  await expect(panel.locator('.nv-preview-destination')).toHaveCount(0);
  await panel.getByLabel('Ou importer une photo 360°').setInputFiles({
    name:'Terrasse.jpg',mimeType:'image/jpeg',buffer:Buffer.from(media.split(',')[1],'base64'),
  });
  await place(.63,.53);
  await expect(panel.getByRole('status')).toContainText('Panorama importé et sphère ajoutée');
  await panel.getByRole('button',{name:'Enregistrer le brouillon'}).press('Enter');
  await expect(panel.getByRole('status')).toContainText('Aucune visite republiée');
  const draft=await page.evaluate(()=>new Promise<StudioProject>((resolve,reject)=>{
    const db=indexedDB.open('novavisio-studio-v1',1);db.onerror=()=>reject(db.error);
    db.onsuccess=()=>{const req=db.result.transaction('projects').objectStore('projects').get('current');req.onerror=()=>reject(req.error);req.onsuccess=()=>{resolve(req.result);db.result.close();};};
  }));
  const imported=draft.scenes.find(s=>s.name==='Terrasse')!;
  expect(imported.dataUrl).toContain('data:image/jpeg;base64,');
  const [unchanged,existing,newSphere]=draft.scenes[0].hotspots;
  expect(unchanged).toEqual(original);
  for(const [point,target] of [[existing,'p2'],[newSphere,imported.id]] as const){
    expect(point).toMatchObject({type:'navigation',sphere:true,target,sphereRimColor:'#3cab72',sphereZoom:55,sphereBounce:20,iconSize:49});
    expect(point.id).not.toBe(original.id);
    expect(point.arrivalYaw).toBeUndefined();
    expect(point.isReturn).toBeUndefined();
    expect(point.yaw).not.toBe(original.yaw);
  }
  await panel.getByRole('button',{name:'Fermer le panneau'}).click();
  const mode=group.locator('.nv-preview-select-mode');
  await expect(mode).toHaveAttribute('aria-pressed','false');
  await expect(mode).toContainText('Éditer les points');
  // Explicit editing is still available, and closing its inspector restores visitor navigation.
  await mode.click();
  await expect(mode).toHaveAttribute('aria-pressed','true');
  await frame.locator('[id$="'+newSphere.id+'"] .nv-sphere-hit').click();
  const edit=page.getByRole('heading',{name:'Point · Navigation'});
  await expect(edit).toBeVisible();
  await page.getByRole('button',{name:'Fermer les réglages du point'}).click();
  await expect(mode).toHaveAttribute('aria-pressed','false');
  await frame.locator('[id$="'+newSphere.id+'"] .nv-sphere-hit').click();
  await expect(frame.locator('main.tour-app')).toHaveAttribute('data-scene',imported.id);
  await page.setViewportSize({width:320,height:740});
  const btn=(await opener.boundingBox())!;
  const exit=(await page.getByRole('button',{name:'Éditer : revenir à l’éditeur'}).boundingBox())!;
  expect(btn.x).toBeGreaterThanOrEqual(0);
  expect(exit.x+exit.width).toBeLessThanOrEqual(320);
});
