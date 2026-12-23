import {expect,test,type Page} from '@playwright/test';
import {newProject,type StudioProject} from '../src/storage';
test.skip(process.env.VITE_NV_TEST_CHATGPT!=='1'&&process.env.VERCEL_GIT_COMMIT_REF!=='test-chatgpt','Coordinateur disponible uniquement dans le build TEST isolé.');
async function images(page:Page){await page.goto('/visitor.html');return await page.evaluate(()=>['#267656','#305090','#b64b4f'].map(color=>{const c=document.createElement('canvas');c.width=768;c.height=384;const ctx=c.getContext('2d')!;ctx.fillStyle=color;ctx.fillRect(0,0,768,384);ctx.fillStyle='#eee';ctx.fillRect(40,40,130,80);return c.toDataURL('image/jpeg');}));}
async function load(page:Page,project:StudioProject){await page.evaluate(async snapshot=>{const db=await new Promise<IDBDatabase>((ok,fail)=>{const req=indexedDB.open('novavisio-studio-v1',1);req.onupgradeneeded=()=>req.result.createObjectStore('projects');req.onerror=fail;req.onsuccess=()=>ok(req.result);});await new Promise<void>((ok,fail)=>{const tx=db.transaction('projects','readwrite');tx.objectStore('projects').put(snapshot,'current');tx.oncomplete=()=>ok();tx.onerror=fail;});db.close();},project);await page.goto('/');await expect(page.getByRole('textbox',{name:'Nom du projet'})).toHaveValue(project.name,{timeout:20000});const welcome=page.getByRole('status',{name:'Depuis ta dernière visite'});if(await welcome.isVisible())await welcome.getByRole('button',{name:'OK',exact:true}).press('Enter');}
async function getDraft(page:Page){return page.evaluate(()=>new Promise<StudioProject>((ok,fail)=>{const r=indexedDB.open('novavisio-studio-v1',1);r.onerror=()=>fail(r.error);r.onsuccess=()=>{const req=r.result.transaction('projects').objectStore('projects').get('current');req.onsuccess=()=>{ok(req.result);r.result.close();};req.onerror=()=>fail(req.error);};}));}
const fab=(page:Page)=>page.getByRole('button',{name:'Ouvrir NovaAI',exact:true});
async function openAI(page:Page){await fab(page).click();const dialog=page.getByRole('dialog',{name:'NovaAI — Coordinateur TEST'});await expect(dialog).toBeVisible();return dialog;}

test('P4 : sphères locales dans une visite existante, navigation vraie, contrôle et no-op',async({page})=>{
 test.setTimeout(150000);await page.setViewportSize({width:1440,height:940});await page.emulateMedia({reducedMotion:'reduce'});
 let external=0;await page.route(/\/api\/agent\/health\?novaai-test=1$/,route=>{external++;return route.fulfill({status:500,json:{error:'No external calls allowed'}});});
 const media=await images(page);
 const original:StudioProject={...newProject(),name:'TEST sphères locales',preparationComplete:true,bottomBar:[],sphereLabels:true,scenes:[
 {id:'p1',name:'Entrée',dataUrl:media[0],hotspots:[]},{id:'p2',name:'Cuisine',dataUrl:media[1],hotspots:[]},{id:'p3',name:'Salon',dataUrl:media[2],hotspots:[]}]};
 await load(page,original);
 const request='Je veux que tu crées les sphères dans toute la visite';
 let dlg=await openAI(page);await dlg.getByLabel('Ta demande',{exact:true}).fill(request);await dlg.getByRole('button',{name:'Préparer les actions'}).click();
 const prop=dlg.getByRole('article',{name:'Proposition d’actions'});
 await expect(prop).toContainText('4 sphère(s) à vérifier');for(const pair of ['Entrée → Cuisine','Cuisine → Entrée','Cuisine → Salon','Salon → Cuisine'])await expect(prop).toContainText(pair);
 expect((await getDraft(page)).scenes.flatMap(x=>x.hotspots)).toHaveLength(0);
 await dlg.getByRole('button',{name:'Annuler',exact:true}).click();
 await dlg.getByLabel('Ta demande',{exact:true}).fill(request);await dlg.getByRole('button',{name:'Préparer les actions'}).click();await dlg.getByRole('button',{name:'Appliquer au brouillon'}).click();await expect(dlg).toBeHidden();
 // No duplicate and no commit or journal for a no-op analysis.
 dlg=await openAI(page);await dlg.getByLabel('Ta demande',{exact:true}).fill(request);await dlg.getByRole('button',{name:'Préparer les actions'}).click();
 await expect(dlg.getByRole('article',{name:'Proposition d’actions'})).toContainText('0 sphère(s) à vérifier');
 await expect(dlg.getByRole('button',{name:'Appliquer au brouillon'})).toHaveCount(0);await dlg.getByRole('button',{name:'Fermer le résumé'}).click();await dlg.getByRole('button',{name:'Fermer NovaAI'}).click();
 await fab(page).focus();await page.keyboard.press('Control+s');await expect.poll(async()=> (await getDraft(page)).scenes.flatMap(s=>s.hotspots).length,{timeout:15000}).toBe(4);
 const saved=await getDraft(page);const points=saved.scenes.flatMap(s=>s.hotspots);
 expect(points.every(h=>h.novaAIProvisional&&h.sphere&&h.arrivalYaw===undefined)).toBe(true);
 expect(saved.scenes.map(s=>s.dataUrl)).toEqual(original.scenes.map(s=>s.dataUrl));
 await page.getByRole('button',{name:'Aperçu',exact:true}).click();const frame=page.frameLocator('iframe[title="Visite 360° · Ordinateur"]');
 await expect(frame.locator('main.tour-app')).toHaveAttribute('data-scene','p1');
 await frame.locator('[id$="'+saved.scenes[0].hotspots[0].id+'"] .nv-sphere-hit').click();await expect(frame.locator('main.tour-app')).toHaveAttribute('data-scene','p2');
 await frame.locator('[id$="'+saved.scenes[1].hotspots.find(h=>h.target==='p3')!.id+'"] .nv-sphere-hit').click();await expect(frame.locator('main.tour-app')).toHaveAttribute('data-scene','p3');
 await page.getByRole('button',{name:'Éditer : revenir à l’éditeur'}).click();
 await page.getByRole('button',{name:'Outils',exact:true}).first().click();await page.getByRole('dialog',{name:'Outils NovaStudio'}).getByRole('button',{name:'Exporter ZIP',exact:true}).click();
 const exp=page.getByRole('dialog',{name:'Exporter un dossier HTML'});await expect(exp.getByText('4 liaison(s) NovaAI encore provisoire(s).',{exact:true})).toBeVisible();await expect(exp.getByRole('button',{name:'Exporter le dossier ZIP'})).toBeDisabled();
 await exp.getByRole('button',{name:'Annuler',exact:true}).click();await fab(page).focus();await page.keyboard.press('Control+z');await page.keyboard.press('Control+s');await expect.poll(async()=> (await getDraft(page)).scenes.flatMap(s=>s.hotspots).length,{timeout:15000}).toBe(0);
 expect(external).toBe(0);
});
