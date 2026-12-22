import {expect,test,type Locator,type Page} from '@playwright/test';
import {newProject,type StudioProject,type Hotspot} from '../src/storage';
async function fixture(page:Page):Promise<StudioProject>{
 await page.goto('/visitor.html');
 const media=await page.evaluate(()=>{
  const c=document.createElement('canvas');c.width=768;c.height=384;const ctx=c.getContext('2d')!;ctx.fillStyle='#267656';ctx.fillRect(0,0,768,384);return c.toDataURL('image/jpeg');
 });
 const common={text:'',target:'',yaw:0,pitch:0};
 const hotspots:Hotspot[]=[{...common,id:'photo',type:'image',title:'Photo test',url:'',yaw:-.32,imageDataUrl:media,mediaDisplay:'popup',fadeOnClick:false},{...common,id:'link',type:'lien',title:'Page test',url:'https://example.test/fiche',yaw:.32,linkMode:'embed'}];
 const p=newProject();
 return {...p,name:'Test position croix',preparationComplete:true,vrEnabled:false,introEnabled:false,bottomBar:[],closeButtonColor:'#2f9fd8',scenes:[{id:'p1',name:'Entrée',dataUrl:media,hotspots}]};
}
async function aligned(close:Locator,window:Locator,position:'left'|'center'|'right'){
 await expect(close).toBeVisible();
 await expect.poll(async()=>{
 const b=(await close.boundingBox())!,w=(await window.boundingBox())!;
 const target=position==='center'?w.x+w.width/2:position==='left'?w.x+8+b.width/2:w.x+w.width-8-b.width/2;
 return Math.abs(b.x+b.width/2-target);
 }).toBeLessThan(3);
 const b=(await close.boundingBox())!,w=(await window.boundingBox())!;
 expect(b.y).toBeGreaterThanOrEqual(w.y-2);expect(b.y-w.y).toBeLessThan(65);
}
for (const position of ['left','center','right'] as const){
 test('lecteur exporté : photo et lien '+position,async({page})=>{
  test.setTimeout(80000);
  await page.emulateMedia({reducedMotion:'reduce'});await page.setViewportSize({width:position==='right'?390:1280,height:840});
  const project=await fixture(page);if(position!=='center')project.closeButtonPosition=position;
  await page.route('https://example.test/**',r=>r.fulfill({contentType:'text/html',body:'<p>Fiche intégrée</p>'}));
  await page.route('**/visitor.html',async route=>{
   const response=await route.fetch();const body=(await response.text()).replace('<script id="nv-project-data" type="application/json">null</script>',()=>'<script id="nv-project-data" type="application/json">'+JSON.stringify(project)+'</script>');await route.fulfill({response,body});
  });await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-nv-close-position',position);
  await page.locator('[id$="photo"]').click();
  const photo=page.locator('.nv-zoom-wrap'),close=photo.getByRole('button',{name:'Fermer',exact:true});await aligned(close,photo,position);await close.click();
  await page.locator('[id$="link"]').click();
  const frame=page.locator('.tour-dialog'),linkClose=frame.getByRole('button',{name:'Fermer',exact:true});await aligned(linkClose,frame,position);await linkClose.click();await expect(frame).toHaveCount(0);
 });
}
test('choix de position depuis les paramètres : aperçu réel et conservation au rechargement',async({page,context})=>{
 test.setTimeout(100000);await context.route('https://novastudioe2e.supabase.co/**',r=>r.abort());await context.route('https://example.test/**',r=>r.fulfill({contentType:'text/html',body:'<p>Fiche intégrée</p>'}));
 const project=await fixture(page);await page.emulateMedia({reducedMotion:'reduce'});await page.setViewportSize({width:1440,height:940});
 await page.evaluate(async snapshot=>{
 const db=await new Promise<IDBDatabase>((ok,fail)=>{const r=indexedDB.open('novavisio-studio-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('projects');r.onerror=fail;r.onsuccess=()=>ok(r.result);});
 await new Promise<void>((ok,fail)=>{const t=db.transaction('projects','readwrite');t.objectStore('projects').put(snapshot,'current');t.oncomplete=()=>ok();t.onerror=fail;});db.close();
 },project);
 await page.goto('/');await expect(page.getByRole('textbox',{name:'Nom du projet'})).toHaveValue(project.name,{timeout:20000});
 const welcome=page.getByRole('status',{name:'Depuis ta dernière visite'});if(await welcome.isVisible())await welcome.getByRole('button',{name:'OK',exact:true}).press('Enter');
 await page.getByRole('button',{name:'Outils',exact:true}).click();
 await page.getByText('Paramètres de la visite',{exact:true}).first().click();
 await page.getByRole('button',{name:'Croix de fermeture',exact:true}).first().click();
 const choice=page.getByRole('group',{name:'Position de la croix'});
 await expect(choice.getByRole('button',{name:'Haut centre'})).toHaveAttribute('aria-pressed','true');
 await choice.getByRole('button',{name:'Haut gauche'}).click();await expect(page.locator('html')).toHaveAttribute('data-nv-close-position','left',{timeout:25000});
 await expect(choice.getByRole('button',{name:'Haut gauche'})).toHaveAttribute('aria-pressed','true');await expect(choice.getByRole('button',{name:'Haut centre'})).toHaveAttribute('aria-pressed','false');
 await page.mouse.move(10,100);
 await aligned(page.locator('.nv-close-demo-x'),page.locator('.nv-close-demo-head'),'left');
 await page.screenshot({path:'audit-output/close-position-settings.png'});
 await page.getByRole('button',{name:'Enregistrer les réglages'}).click();
 await expect.poll(async()=>page.evaluate(()=>new Promise<string|undefined>((resolve,reject)=>{const db=indexedDB.open('novavisio-studio-v1',1);db.onerror=()=>reject(db.error);db.onsuccess=()=>{const req=db.result.transaction('projects').objectStore('projects').get('current');req.onsuccess=()=>{resolve(req.result.closeButtonPosition);db.result.close();};};}))).toBe('left');
 await page.getByRole('button',{name:'Aperçu',exact:true}).press('Enter');
 const frame=page.frameLocator('iframe[title="Visite 360° · Ordinateur"]');
 await expect(frame.locator('html')).toHaveAttribute('data-nv-close-position','left',{timeout:25000});
 await frame.locator('[id$="photo"]').click();const photo=frame.locator('.nv-zoom-wrap'),close=photo.getByRole('button',{name:'Fermer',exact:true});
 await aligned(close,photo,'left');await close.click();
 await frame.locator('[id$="link"]').click();const dialog=frame.locator('.tour-dialog'),x=dialog.getByRole('button',{name:'Fermer',exact:true});await aligned(x,dialog,'left');await x.click();
});
