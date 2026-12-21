import {expect,test} from '@playwright/test';
import {newProject,type BottomBarItem} from '../src/storage';

test('La vague blanche ne laisse aucun rectangle derrière le panorama dans l’aperçu ordinateur',async({page,context})=>{
  test.setTimeout(60_000);
  await context.route('https://novastudioe2e.supabase.co/**',route=>route.abort());
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.setViewportSize({width:1440,height:840});
  await page.goto('/visitor.html');
  const media=await page.evaluate(()=>{
    const canvas=document.createElement('canvas');canvas.width=768;canvas.height=384;
    const c=canvas.getContext('2d')!;c.fillStyle='#426985';c.fillRect(0,0,768,384);
    return canvas.toDataURL('image/jpeg');
  });
  const bar:BottomBarItem={id:'infos',title:'Infos',type:'information',target:'',text:'Bienvenue',url:''};
  const base=newProject();
  const project={...base,name:'Panorama · contrôle de la vague',introEnabled:false,preparationComplete:true,vrEnabled:false,hideRoomNames:true,
    bottomBar:[bar],scenes:[{id:'scene-test',name:'Salon',dataUrl:media,hotspots:[]}]};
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
  const desktop=page.frameLocator('iframe[title="Visite 360° · Ordinateur"]');
  const canvas=desktop.locator('.tour-panorama .psv-canvas');
  const visitorBar=desktop.getByRole('navigation',{name:'Navigation de la visite'});
  const footer=page.locator('.nv-preview-footer');
  await expect(canvas).toBeVisible({timeout:20000});
  await expect(desktop.locator('.nv-tour-startup-mask')).toHaveCount(0,{timeout:20000});
  const stage=(await canvas.boundingBox())!,dock=(await footer.boundingBox())!,barBox=(await visitorBar.boundingBox())!;
  expect(stage.y+stage.height).toBeGreaterThanOrEqual(dock.y+dock.height-1);
  expect(barBox.y+barBox.height).toBeLessThan(dock.y);
  const screenshot=await page.screenshot({path:process.env.NV_WAVE_RECTANGLE_SCREENSHOT});
  const pixels=await page.evaluate(async ({png,y,w})=>{
    const pic=new Image();pic.src='data:image/png;base64,'+png;await pic.decode();
    const c=document.createElement('canvas');c.width=pic.width;c.height=pic.height;
    const ctx=c.getContext('2d')!;ctx.drawImage(pic,0,0);
    return [[5,y-3],[5,y+18],[w-6,y+18],[Math.round(w*.4),y+53]].map(([x,y])=>Array.from(ctx.getImageData(x,y,1,1).data));
  },{png:screenshot.toString('base64'),y:Math.round(dock.y),w:Math.round(dock.width)});
  expect(pixels[1]).toEqual(pixels[0]);
  expect(pixels[2]).toEqual(pixels[0]);
  expect(pixels[3]).toEqual([255,255,255,255]);
  await visitorBar.getByRole('button',{name:'Infos'}).click();
  await expect(desktop.locator('.tour-dialog')).toBeVisible();
  await desktop.getByRole('button',{name:'Fermer',exact:true}).click();
  await footer.getByRole('button',{name:'Réglages en direct',exact:true}).click();
  const side=page.getByRole('complementary',{name:'Réglages en direct'});
  await expect(side.getByRole('button',{name:'Enregistrer le brouillon'})).toBeInViewport();
  await footer.getByRole('button',{name:'Aperçu Tablette',exact:true}).click();
  const tablet=page.frameLocator('iframe[title="Visite 360° · Tablette"]');
  await expect(tablet.locator('html[data-nv-studio-desktop-preview]')).toHaveCount(0);
  expect(await tablet.locator('html').evaluate(el=>({width:el.clientWidth,height:el.clientHeight}))).toEqual({width:820,height:1180});
  await footer.getByRole('button',{name:'Aperçu Mobile',exact:true}).click();
  const mobile=page.frameLocator('iframe[title="Visite 360° · Mobile"]');
  await expect(mobile.locator('html[data-nv-studio-desktop-preview]')).toHaveCount(0);
  expect(await mobile.locator('html').evaluate(el=>({width:el.clientWidth,height:el.clientHeight}))).toEqual({width:390,height:844});
});
