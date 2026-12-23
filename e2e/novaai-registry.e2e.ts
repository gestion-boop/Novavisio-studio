import {expect,test,type Page} from '@playwright/test';
import {newProject,type StudioProject} from '../src/storage';
import {mockNovaAIAccount,loginNovaAIAccount,fixtureJWT} from './fixtures/novaai-auth';
test.skip(process.env.VITE_NV_TEST_CHATGPT!=='1'&&process.env.VERCEL_GIT_COMMIT_REF!=='test-chatgpt','Coordinateur disponible uniquement dans le build TEST isolé.');
async function images(page:Page){await page.goto('/visitor.html');return await page.evaluate(()=>['#267656','#305090','#b64b4f'].map(color=>{const c=document.createElement('canvas');c.width=768;c.height=384;const ctx=c.getContext('2d')!;ctx.fillStyle=color;ctx.fillRect(0,0,768,384);ctx.fillStyle='#eee';ctx.fillRect(40,40,130,80);return c.toDataURL('image/jpeg');}));}
async function load(page:Page,project:StudioProject){await page.evaluate(async snapshot=>{const db=await new Promise<IDBDatabase>((ok,fail)=>{const req=indexedDB.open('novavisio-studio-v1',1);req.onupgradeneeded=()=>req.result.createObjectStore('projects');req.onerror=fail;req.onsuccess=()=>ok(req.result);});await new Promise<void>((ok,fail)=>{const tx=db.transaction('projects','readwrite');tx.objectStore('projects').put(snapshot,'current');tx.oncomplete=()=>ok();tx.onerror=fail;});db.close();},project);await page.goto('/');await expect(page.getByRole('textbox',{name:'Nom du projet'})).toHaveValue(project.name,{timeout:20000});const welcome=page.getByRole('status',{name:'Depuis ta dernière visite'});if(await welcome.isVisible())await welcome.getByRole('button',{name:'OK',exact:true}).press('Enter');}
async function getDraft(page:Page){return page.evaluate(()=>new Promise<StudioProject>((ok,fail)=>{const r=indexedDB.open('novavisio-studio-v1',1);r.onerror=()=>fail(r.error);r.onsuccess=()=>{const req=r.result.transaction('projects').objectStore('projects').get('current');req.onsuccess=()=>{ok(req.result);r.result.close();};req.onerror=()=>fail(req.error);};}));}
const fab=(page:Page)=>page.getByRole('button',{name:'Ouvrir NovaAI',exact:true});
async function openAI(page:Page){await fab(page).click();const dialog=page.getByRole('dialog',{name:'NovaAI — Coordinateur TEST'});await expect(dialog).toBeVisible();return dialog;}

test('Registre : formulation libre via NovaAI, cible résolue locale, nouvelle action appliquée et journal isolé',async({page})=>{
 test.setTimeout(110000);await page.setViewportSize({width:1440,height:940});await page.emulateMedia({reducedMotion:'reduce'});
 await mockNovaAIAccount(page);const posts:any[]=[];
 await page.route(/\/api\/agent\/health\?novaai-test=1$/,async r=>{
  if(r.request().method()==='GET')return r.fulfill({json:{configured:true,providers:{openai:true,claude:false,muse:false}}});
  expect(r.request().headers().authorization).toBe('Bearer '+fixtureJWT);posts.push(r.request().postDataJSON());if(posts.length===3){await new Promise(resolve=>setTimeout(resolve,2000));try{return await r.fulfill({json:{answer:'Trop tard',providers:[{id:'openai',status:'complete',text:JSON.stringify({version:1,actions:[{kind:'close-color',color:'#ff0000'}]})}]}});}catch{return;}}return r.fulfill({json:{answer:'Proposition à confirmer.',providers:[{id:'openai',status:'complete',text:JSON.stringify(posts.length===1?{version:1,actions:[{kind:'scene-name',name:'Pièce principale',cible:{portee:'panorama',ref:'Cuisine'}}]}:{version:1,actions:[]})}]}});
 });
 const media=await images(page);
 const original:StudioProject={...newProject(),name:'CLIENT_PRIVÉ_TEST',preparationComplete:true,bottomBar:[],scenes:[{id:'p1',name:'Cuisine',dataUrl:media[0],hotspots:[]},{id:'p2',name:'Salon secret',dataUrl:media[1],hotspots:[]}]};
 await load(page,original);
 let dlg=await openAI(page);const request='Je souhaite que la pièce Cuisine soit renommée Pièce principale';
 await dlg.getByLabel('Ta demande',{exact:true}).fill(request);await dlg.getByRole('button',{name:'Préparer les actions'}).click();await expect(dlg.getByRole('alert')).toContainText('n’est pas une action exécutable reconnue');expect(posts).toHaveLength(0);
 await dlg.getByRole('button',{name:'Autoriser Nova seule pour les demandes non reconnues'}).click();
 await loginNovaAIAccount(dlg);await expect(dlg.getByText('Coordinateur TEST disponible',{exact:true})).toBeVisible();
 await dlg.getByRole('button',{name:'Préparer les actions'}).click();await expect(dlg.getByRole('article',{name:'Proposition d’actions'})).toContainText('Pièce principale');
 expect(posts).toHaveLength(1);expect(posts[0].message).toContain(request);expect(posts[0].message).not.toContain('CLIENT_PRIVÉ_TEST');expect(posts[0].message).not.toContain('Salon secret');expect(posts[0].message).not.toContain(media[0]);expect(Object.keys(posts[0]).sort()).toEqual(['message','requestId']);
 
 expect((await getDraft(page)).scenes[0].name).toBe('Cuisine');
 await dlg.getByRole('button',{name:'Appliquer au brouillon'}).click();await expect(dlg).toBeHidden();
 await page.getByRole('button',{name:'Aperçu',exact:true}).click();
 const frame=page.frameLocator('iframe[title="Visite 360° · Ordinateur"]');
 await expect(frame.locator('.nv-tour-room-heading')).toContainText('Pièce principale',{timeout:20000});
 await page.getByRole('button',{name:'Éditer : revenir à l’éditeur'}).click();
 dlg=await openAI(page);
 await expect(dlg.getByText('Local d’abord · Nova autorisée si nécessaire',{exact:true})).toBeVisible();
 await expect(dlg.getByLabel('Code privé NovaAI')).toHaveCount(0);
 await dlg.getByLabel('Ta demande',{exact:true}).fill('Je souhaiterais une transition beaucoup plus douce');await dlg.getByRole('button',{name:'Préparer les actions'}).click();
 await expect(dlg.getByText('Nova n’a pas fourni de plan JSON valide ou exécutable. Aucune action.',{exact:true})).toBeVisible();expect(posts).toHaveLength(2);
 await dlg.getByLabel('Ta demande',{exact:true}).fill('Mon email est sylvain@example.test, modifie le contraste');await dlg.getByRole('button',{name:'Préparer les actions'}).click();
 await expect(dlg.getByText(/Retire les noms clients/)).toBeVisible();expect(posts).toHaveLength(2);
 await dlg.getByText('Règles & journal local',{exact:true}).click();await expect(dlg.getByText('Appliqué · scene-name · panorama',{exact:true})).toBeVisible();
 await expect(dlg.getByText('Demande non reconnue',{exact:true}).first()).toBeVisible();
 const journal=await page.evaluate(()=>Object.keys(sessionStorage).filter(k=>k.startsWith('nvstudio-novaai-journal')).map(k=>sessionStorage.getItem(k)).join(''));
 expect(journal).not.toContain('Cuisine');expect(journal).not.toContain('Pièce principale');expect(journal).not.toContain('secret-owner');
 await dlg.getByRole('button',{name:'Effacer le journal'}).click();await expect(dlg.getByText('Appliqué · scene-name · panorama',{exact:true})).toHaveCount(0);
 await dlg.getByLabel('Ta demande',{exact:true}).fill('Je souhaiterais une autre couleur pour la croix');await dlg.getByRole('button',{name:'Préparer les actions'}).click();await expect.poll(()=>posts.length).toBe(3);
 await dlg.getByRole('button',{name:'Déconnecter NovaAI'}).click();await expect(dlg.getByText('NovaAI déconnectée. Aucune action appliquée.',{exact:true})).toBeVisible();
 await expect(dlg.getByRole('article',{name:'Proposition d’actions'})).toHaveCount(0);
 await expect(dlg.getByText('Commandes locales · sans appel IA',{exact:true})).toBeVisible();
 await dlg.getByRole('button',{name:'Fermer NovaAI'}).click();
 await fab(page).focus();await page.keyboard.press('Control+z');await page.getByRole('button',{name:'Aperçu',exact:true}).click();
 await expect(frame.locator('.nv-tour-room-heading')).toContainText('Cuisine',{timeout:20000});
});
