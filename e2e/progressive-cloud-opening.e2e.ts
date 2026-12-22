import {expect,test} from '@playwright/test';
import {newProject,type StudioProject,type Scene} from '../src/storage';
const host='https://novastudioe2e.supabase.co';
const id='a1111111-1111-4111-8111-111111111111';
const user={id:'b1111111-1111-4111-8111-111111111111',email:'audit@example.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};

test('Cloud : la première vue et les vignettes apparaissent avant une vidéo lente, sans sauvegarde partielle',async({page,context})=>{
 test.setTimeout(100000);await page.emulateMedia({reducedMotion:'reduce'});await page.setViewportSize({width:1440,height:900});await page.goto('/visitor.html');
 const jpg=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=768;c.height=384;const ctx=c.getContext('2d')!;ctx.fillStyle='#267656';ctx.fillRect(0,0,768,384);ctx.fillStyle='#f9e4c3';ctx.fillRect(20,120,350,240);return c.toDataURL('image/jpeg');});const image=Buffer.from(jpg.split(',')[1],'base64');
 const scene=(s:string):Scene=>({id:s,name:'Panorama '+s,dataUrl:'nvmedia:u/p/'+s+'.jpg',hotspots:[]});const first=scene('entree');first.hotspots.push({id:'h',type:'video',title:'Vidéo fictive',target:'',text:'',yaw:.1,pitch:0,videoDataUrl:'nvmedia:u/p/slow.mp4'});
 const project:StudioProject={...newProject(),name:'Visite Cloud progressive fictive',preparationComplete:true,introEnabled:false,bottomBar:[],scenes:[first,scene('salon'),scene('cuisine')]};
 let release!:()=>void;const hold=new Promise<void>(ok=>release=ok);let delayed=false,writes=0;const downloads:string[]=[];
 await context.addInitScript(({user,id})=>{localStorage.setItem('sb-novastudioe2e-auth-token',JSON.stringify({access_token:'e2e',refresh_token:'e2e',token_type:'bearer',expires_at:4102444800,user}));localStorage.setItem('nvstudio-cloud-link',JSON.stringify({projectId:id,revision:7,version:3}));},{user,id});
 await context.route(host+'/**',async route=>{const url=new URL(route.request().url()),path=url.pathname;let result:unknown=[];
   if(path.includes('/storage/v1/object/')){downloads.push(path);if(path.endsWith('slow.mp4')){delayed=true;await hold;await route.fulfill({status:200,body:Buffer.from('AAAA'),contentType:'video/mp4',headers:{'access-control-allow-origin':'*'}});return;}await route.fulfill({status:200,body:image,contentType:'image/jpeg',headers:{'access-control-allow-origin':'*'}});return;}
   if(path==='/auth/v1/user')result=user;if(path.endsWith('/nvstudio_projects'))result=[{working:project,working_version:3,name:project.name}];if(path.endsWith('/nvstudio_revisions'))result=[{revision:7}];if(path.endsWith('/nvstudio_write_state'))result={canWrite:true,holderEmail:user.email,participants:[]};if(/save_working|add_revision|nvstudio_publish$/.test(path))writes++;
   await route.fulfill({json:result,headers:{'access-control-allow-origin':'*'}});
 });
 try{
   await page.goto('/');const opening=page.getByRole('dialog',{name:'Ouverture progressive de la dernière visite'});await expect(opening).toBeVisible({timeout:20000});
   await expect(opening.locator('.nv-hover-preview-viewer .psv-canvas')).toBeVisible({timeout:30000});
   await expect(opening.getByRole('region',{name:'Premiers panoramas'}).or(opening.locator('[aria-label="Premiers panoramas"]'))).toBeVisible();
   await expect.poll(()=>delayed,{timeout:15000}).toBe(true);await expect(opening.locator('.nv-cloud-opening-tile img').first()).toBeVisible({timeout:15000});
   expect(downloads.some(x=>x.endsWith('entree.preview2048.jpg'))).toBe(true);expect(writes).toBe(0);
   // The draft has not been opened yet: a still-blocked file cannot be saved or published.
   await expect(page.getByRole('button',{name:'Tout est enregistré',exact:true})).toBeDisabled();
   await page.screenshot({path:'audit-output/phase3/cloud-progressive-opening.png'});
   release();await expect(opening).toBeHidden({timeout:30000});await expect(page.getByRole('textbox',{name:'Nom du projet'})).toHaveValue(project.name,{timeout:30000});
   expect(writes).toBe(0);expect(downloads.some(x=>x.endsWith('entree.jpg'))).toBe(true);
 }finally{release();}
});

test('Cloud : annuler une ouverture lente ne remplace jamais le brouillon précédent',async({page,context})=>{
 test.setTimeout(100000);await page.emulateMedia({reducedMotion:'reduce'});await page.setViewportSize({width:1440,height:900});await page.goto('/visitor.html');
 const jpg=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=768;c.height=384;const ctx=c.getContext('2d')!;ctx.fillStyle='#267656';ctx.fillRect(0,0,768,384);return c.toDataURL('image/jpeg');});const image=Buffer.from(jpg.split(',')[1],'base64');
 const old:StudioProject={...newProject(),name:'Brouillon précédent',preparationComplete:true,introEnabled:false,bottomBar:[],scenes:[{id:'old',name:'Ancienne scène',dataUrl:jpg,hotspots:[]}]};
 const project:StudioProject={...newProject(),name:'Cloud à annuler',preparationComplete:true,introEnabled:false,bottomBar:[],scenes:[{id:'s',name:'Entrée Cloud',dataUrl:'nvmedia:u/p/entry.jpg',hotspots:[{id:'h',type:'video',title:'Vidéo fictive',target:'',text:'',yaw:0,pitch:0,videoDataUrl:'nvmedia:u/p/slow.mp4'}]}]};
 await page.evaluate(async snapshot=>{const db=await new Promise<IDBDatabase>((ok,fail)=>{const req=indexedDB.open('novavisio-studio-v1',1);req.onupgradeneeded=()=>req.result.createObjectStore('projects');req.onerror=fail;req.onsuccess=()=>ok(req.result);});await new Promise<void>((ok,fail)=>{const tx=db.transaction('projects','readwrite');tx.objectStore('projects').put(snapshot,'current');tx.oncomplete=()=>ok();tx.onerror=fail;});db.close();},old);
 let release!:()=>void;const hold=new Promise<void>(ok=>release=ok);let delayed=false,writes=0;
 await context.addInitScript(user=>{localStorage.setItem('sb-novastudioe2e-auth-token',JSON.stringify({access_token:'e2e',refresh_token:'e2e',token_type:'bearer',expires_at:4102444800,user}));},user);
 await context.route(host+'/**',async route=>{const url=new URL(route.request().url()),path=url.pathname;let result:unknown=[];
   if(path.includes('/storage/v1/object/')){if(path.endsWith('slow.mp4')){delayed=true;await hold;await route.fulfill({status:200,body:Buffer.from('AAAA'),contentType:'video/mp4',headers:{'access-control-allow-origin':'*'}});return;}await route.fulfill({status:200,body:image,contentType:'image/jpeg',headers:{'access-control-allow-origin':'*'}});return;}
   if(path==='/auth/v1/user')result=user;if(path.endsWith('/nvstudio_projects'))result=url.searchParams.get('select')?.includes('working,working_version')?[{working:project,working_version:3}]:[{id,name:project.name,working_version:3,owner_id:user.id,created_at:'2026-12-10T00:00:00Z'}];if(path.endsWith('/nvstudio_revisions'))result=[{project_id:id,revision:7,created_at:'2026-12-10T00:00:00Z'}];if(path.endsWith('/nvstudio_write_state'))result={canWrite:true,holderEmail:user.email,participants:[]};if(/save_working|add_revision|nvstudio_publish$/.test(path))writes++;
   await route.fulfill({json:result,headers:{'access-control-allow-origin':'*'}});
 });
 try{
   await page.goto('/');await expect(page.getByRole('textbox',{name:'Nom du projet'})).toHaveValue(old.name,{timeout:20000});
   const welcome=page.getByRole('status',{name:'Depuis ta dernière visite'});if(await welcome.isVisible())await welcome.getByRole('button',{name:'OK',exact:true}).press('Enter');
   await page.getByRole('button',{name:'Ouvrir le menu de navigation'}).click();await page.getByRole('button',{name:'Cloud',exact:true}).click();
   const dialog=page.getByRole('dialog',{name:/Mes projets Cloud/});await expect(dialog.getByText(project.name,{exact:true})).toBeVisible({timeout:20000});await dialog.getByRole('button',{name:'Ouvrir',exact:true}).first().click();
   const progress=dialog.getByRole('region',{name:'Aperçu de la visite en cours d’ouverture'});await expect(progress).toBeVisible({timeout:20000});await expect.poll(()=>delayed,{timeout:15000}).toBe(true);
   await progress.getByRole('button',{name:'Annuler l’ouverture'}).click();await expect(dialog).toBeHidden();release();await expect(page.getByRole('textbox',{name:'Nom du projet'})).toHaveValue(old.name);
   await page.waitForTimeout(1000);expect(await page.evaluate(()=>localStorage.getItem('nvstudio-cloud-link'))).toBeNull();expect(writes).toBe(0);
 }finally{release();}
});
