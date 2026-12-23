import {expect,test,type Page} from '@playwright/test';
import {newProject,emptyClientProfile,type StudioProject} from '../src/storage';

test.skip(process.env.VITE_NV_TEST_CHATGPT!=='1'&&process.env.VERCEL_GIT_COMMIT_REF!=='test-chatgpt','Commandes NovaAI locales isolées dans TEST.');
const frameOf=(page:Page)=>page.frameLocator('iframe[title="Visite 360° · Ordinateur"]');
async function loadFixture(page:Page,spaces=false,missingPhone=false){
  await page.setViewportSize({width:1440,height:940});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.context().route('https://novastudioe2e.supabase.co/**',r=>r.abort());
  let posted=0;
  await page.route(/\/api\/agent\/health\?novaai-test=1$/,r=>{
    if(r.request().method()==='POST')posted++;
    return r.fulfill({json:{configured:false,providers:{openai:false,claude:false,muse:false}}});
  });
  await page.goto('/visitor.html');
  const media=await page.evaluate(()=>['#317a84','#bc7730'].map(color=>{
    const c=document.createElement('canvas');c.width=768;c.height=384;const ctx=c.getContext('2d')!;
    ctx.fillStyle=color;ctx.fillRect(0,0,768,384);ctx.fillStyle='#eee';ctx.fillRect(40,40,130,80);return c.toDataURL('image/jpeg');
  }));
  const project:StudioProject={...newProject(),name:'Mandat TEST fictif',preparationComplete:true,introEnabled:false,bottomBar:missingPhone?[{id:'gallery',title:'Galerie',type:'gallery',target:'',text:'',url:'',builtinIcon:'grid',gallery:[{sceneId:'p1',label:'Entrée'},{sceneId:'p2',label:'Salon'}]}]:[],sphereLabels:true,...(missingPhone?{}:{clientProfile:{...emptyClientProfile(),name:'Fixture',phone:'04 68 00 00 01',agentPhone:'06 00 00 00 02'}}),
    scenes:[{id:'p1',name:'CAM-test-entrée',dataUrl:media[0],hotspots:[{id:'sphere-p2',type:'navigation',title:'Salon',text:'',target:'p2',yaw:0,pitch:-.18,sphere:true,iconSize:64}]},
      {id:'p2',name:'Salon',dataUrl:media[1],hotspots:[]}],
    ...(spaces?{spaces:[{id:'ciel',name:'Ciel',sceneIds:['p1','p2']},{id:'tipi',name:'Tipi',sceneIds:['p1','p2'],showRoomName:true}]}:{})};
  await page.evaluate(async snapshot=>{
    const db=await new Promise<IDBDatabase>((ok,fail)=>{const req=indexedDB.open('novavisio-studio-v1',1);req.onupgradeneeded=()=>req.result.createObjectStore('projects');req.onerror=fail;req.onsuccess=()=>ok(req.result);});
    await new Promise<void>((ok,fail)=>{const tx=db.transaction('projects','readwrite');tx.objectStore('projects').put(snapshot,'current');tx.oncomplete=()=>ok();tx.onerror=fail;});db.close();
  },project);
  await page.goto('/');
  await expect(page.getByRole('textbox',{name:'Nom du projet'})).toHaveValue(project.name,{timeout:20000});
  const welcome=page.getByRole('status',{name:'Depuis ta dernière visite'});if(await welcome.isVisible())await welcome.getByRole('button',{name:'OK',exact:true}).press('Enter');
  return ()=>posted;
}
async function preview(page:Page){
  await page.getByRole('button',{name:'Aperçu',exact:true}).click();
  const frame=frameOf(page);
  await expect(frame.locator('main.tour-app')).toHaveAttribute('data-scene','p1',{timeout:45000});
  return frame;
}
async function edit(page:Page){await page.getByRole('button',{name:'Éditer : revenir à l’éditeur'}).click();}
async function action(page:Page,request:string){
  await page.getByRole('button',{name:'Ouvrir le menu de navigation'}).click();
  await page.getByRole('button',{name:'NovaStudio AI',exact:true}).click();
  const dialog=page.getByRole('dialog',{name:'NovaAI — Coordinateur TEST'});
  await expect(dialog).toBeVisible();
  await dialog.getByLabel('Ta demande',{exact:true}).fill(request);
  await dialog.getByRole('button',{name:'Préparer les actions'}).click();
  return dialog;
}


test('ajoute appel et galerie sur le vrai éditeur puis aperçu, annule sans appel ni IA',async({page})=>{
 const posted=await loadFixture(page);const nav=page.getByRole('navigation',{name:'Barre interactive de la visite'});const d=await action(page,"en bas d'ajouter le bouton appel et galerie");const proposal=d.getByRole('article',{name:'Proposition d’actions'});await expect(proposal).toContainText('Bouton Appel');await expect(proposal).toContainText('Bouton Galerie');await expect(proposal).not.toContainText('0600000002');await d.getByRole('button',{name:'Appliquer au brouillon'}).click();await expect(nav.getByRole('button',{name:'Appel',exact:true})).toBeVisible();await expect(nav.getByRole('button',{name:'Galerie',exact:true})).toBeVisible();
 const f=await preview(page);await expect(f.getByRole('button',{name:'Appel',exact:true})).toBeEnabled();await f.getByRole('button',{name:'Galerie',exact:true}).click();await expect(f.getByText('Salon',{exact:true}).last()).toBeVisible();await edit(page);await page.getByRole('button',{name:'Ouvrir NovaAI',exact:true}).focus();await page.keyboard.press('Control+z');await expect(nav.getByRole('button',{name:'Appel',exact:true})).toHaveCount(0);await expect(nav.getByRole('button',{name:'Galerie',exact:true})).toHaveCount(0);expect(posted()).toBe(0);
});

test('Mandat sans téléphone, galerie existante : Appel à configurer et aucun appel',async({page})=>{
 const posted=await loadFixture(page,false,true);const nav=page.getByRole('navigation',{name:'Barre interactive de la visite'});const d=await action(page,"en bas d'ajouter le bouton appel et galerie");const proposal=d.getByRole('article',{name:'Proposition d’actions'});await expect(proposal).toContainText('Appel à configurer');await expect(proposal).toContainText('Conservé');await d.getByRole('button',{name:'Appliquer au brouillon'}).click();await expect(nav.getByRole('button',{name:'Appel à configurer',exact:true})).toBeVisible();await expect(nav.getByRole('button',{name:'Galerie',exact:true})).toHaveCount(1);
 await nav.getByRole('button',{name:'Appel à configurer',exact:true}).click();await expect(page.getByLabel('Lien',{exact:true}).first()).toHaveValue('');expect(posted()).toBe(0);
});
