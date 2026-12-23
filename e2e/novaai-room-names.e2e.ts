import {expect,test,type Page} from '@playwright/test';
import {newProject,type StudioProject} from '../src/storage';

test.skip(process.env.VITE_NV_TEST_CHATGPT!=='1'&&process.env.VERCEL_GIT_COMMIT_REF!=='test-chatgpt','Commandes NovaAI locales isolées dans TEST.');
const frameOf=(page:Page)=>page.frameLocator('iframe[title="Visite 360° · Ordinateur"]');
async function loadFixture(page:Page,spaces=false){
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
  const project:StudioProject={...newProject(),name:'Mandat TEST fictif',preparationComplete:true,introEnabled:false,bottomBar:[],sphereLabels:true,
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
  await page.getByRole('button',{name:'Ouvrir NovaAI',exact:true}).click();
  const dialog=page.getByRole('dialog',{name:'NovaAI — Coordinateur TEST'});
  await expect(dialog).toBeVisible();
  await dialog.getByLabel('Ta demande',{exact:true}).fill(request);
  await dialog.getByRole('button',{name:'Préparer les actions'}).click();
  return dialog;
}

test('Exact « supprime en haut les noms des panoramas » agit dans l’éditeur et l’aperçu, restaure via annulation',async({page})=>{
  test.setTimeout(160_000);
  const posted=await loadFixture(page);
  let frame=await preview(page);
  await expect(frame.locator('.nv-tour-room-heading')).toContainText('CAM-test-entrée',{timeout:20000});
  await expect(frame.locator('.nv-sphere-label')).toContainText('Salon',{timeout:20000});
  await edit(page);
  const dialog=await action(page,'supprime en haut les noms des panoramas');
  const proposal=dialog.getByRole('article',{name:'Proposition d’actions'});
  await expect(proposal).toContainText('Nom du panorama en haut · projet complet');
  await expect(proposal).toContainText('Avant : Affiché sur tous les panoramas');
  await expect(proposal).toContainText('Après : Masqué sur tous les panoramas');
  await dialog.getByRole('button',{name:'Appliquer au brouillon'}).click();
  await expect(dialog).toBeHidden();
  frame=await preview(page);
  await expect(frame.locator('.nv-sphere-label')).toContainText('Salon',{timeout:20000});
  await expect(frame.locator('.nv-tour-room-heading')).toHaveCount(0);
  await edit(page);
  await page.getByRole('button',{name:'Ouvrir NovaAI',exact:true}).focus();
  await page.keyboard.press('Control+z');
  frame=await preview(page);
  await expect(frame.locator('.nv-tour-room-heading')).toContainText('CAM-test-entrée',{timeout:20000});
  await expect(frame.locator('.nv-sphere-label')).toContainText('Salon');
  expect(posted()).toBe(0);
});

test('Le masquage d’un espace ne fuit pas dans un autre espace utilisant les mêmes panoramas',async({page})=>{
  test.setTimeout(160_000);
  const posted=await loadFixture(page,true);
  const drawer=page.locator('#nv-workspace-spaces');
  const select=async(name:string)=>{
    const tab=drawer.getByRole('tab',{name:new RegExp(name)});
    if(!await tab.isVisible()){
      await page.getByRole('button',{name:'Outils',exact:true}).first().click();
      await page.locator('[data-tool-key="spaces"] button').press('Enter');
    }
    // La notification permanente existante peut couvrir la barre d'espaces.
    const dismiss=page.getByRole('button',{name:'Masquer le message',exact:true});
    if(await dismiss.isVisible())await dismiss.click();
    await tab.click();
  };
  await select('Ciel');
  const dialog=await action(page,'Enlève les noms des panoramas en haut');
  await expect(dialog.getByRole('article',{name:'Proposition d’actions'})).toContainText('Nom du panorama en haut · Ciel');
  await dialog.getByRole('button',{name:'Appliquer au brouillon'}).click();
  let frame=await preview(page);
  await expect(frame.locator('.nv-sphere-label')).toContainText('Salon',{timeout:20000});
  await expect(frame.locator('.nv-tour-room-heading')).toHaveCount(0);
  await edit(page);
  await select('Tipi');
  frame=await preview(page);
  await expect(frame.locator('.nv-tour-room-heading')).toContainText('CAM-test-entrée',{timeout:20000});
  expect(posted()).toBe(0);
});
