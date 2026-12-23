import {expect,test,type Page} from '@playwright/test';
import {newProject} from '../src/storage';
import {buildNovaAIModelActionRequest} from '../src/novaAIActions';

test.skip(process.env.VITE_NV_TEST_CHATGPT!=='1'&&process.env.VERCEL_GIT_COMMIT_REF!=='test-chatgpt','Coordinateur disponible uniquement dans le build TEST isolé.');
const secret='owner-secret-test-fixture-1234567890';
const prompt='Analyse le bug : en aperçu, cliquer sur une sphère doit naviguer.';
async function openStudio(page:Page){
  await page.context().route('https://novastudioe2e.supabase.co/**',route=>route.abort());
  await page.goto('/visitor.html');
  const snapshot={...newProject(),name:'Copie locale — test NovaAI',closeButtonColor:'#a0522d',preparationComplete:true,clientProfile:undefined};
  await page.evaluate(async snapshot=>{const db=await new Promise<IDBDatabase>((ok,fail)=>{const req=indexedDB.open('novavisio-studio-v1',1);req.onupgradeneeded=()=>req.result.createObjectStore('projects');req.onerror=fail;req.onsuccess=()=>ok(req.result);});await new Promise<void>((ok,fail)=>{const tx=db.transaction('projects','readwrite');tx.objectStore('projects').put(snapshot,'current');tx.oncomplete=()=>ok();tx.onerror=fail;});db.close();},snapshot);
  await page.goto('/');
  await expect(page.getByRole('textbox',{name:'Nom du projet'})).toHaveValue(snapshot.name,{timeout:20000});
  const welcome=page.getByRole('status',{name:'Depuis ta dernière visite'});if(await welcome.isVisible())await welcome.getByRole('button',{name:'OK',exact:true}).press('Enter');
  await page.getByRole('button',{name:'Ouvrir le menu de navigation'}).click();await page.getByRole('button',{name:'NovaStudio AI',exact:true}).click();
  const dialog=page.getByRole('dialog',{name:'NovaAI — Coordinateur TEST'});await expect(dialog).toBeVisible();return dialog;
}

test('Menu NovaStudio AI : demande explicite, résultat réel contractuel, aucune donnée projet et Muse non connecté',async({page})=>{
  test.setTimeout(140_000);
  await page.setViewportSize({width:1440,height:900});const posted:Array<{body:unknown;auth?:string}>=[];
  await page.route(/\/api\/agent\/health\?novaai-test=1$/,async route=>{const req=route.request();if(req.method()==='GET')return route.fulfill({json:{configured:true,providers:{openai:true,claude:true,muse:false}}});posted.push({body:req.postDataJSON(),auth:(await req.allHeaders()).authorization});return route.fulfill({json:{answer:'Bilan : vérifier le clic normal.<script>window.pwned=1</script>',providers:[{id:'openai',status:'complete',text:'Analyse Nova'},{id:'claude',status:'complete',text:'Contrôle Claude'}]}});});
  const dialog=await openStudio(page);await expect(dialog.getByText('Commandes locales · sans appel IA',{exact:true})).toBeVisible();await dialog.getByRole('button',{name:'Consulter les IA'}).click();await expect(dialog.getByText('Coordinateur TEST disponible',{exact:true})).toBeVisible();
  await expect(dialog.locator('article').filter({hasText:'Muse'})).toContainText('Non connecté');
  await expect(dialog.getByRole('button',{name:'Envoyer la demande'})).toBeDisabled();
  await dialog.getByLabel('Code privé NovaAI').fill(secret);await dialog.getByLabel('Ta demande',{exact:true}).fill(prompt);
  await dialog.getByRole('button',{name:'Envoyer la demande'}).click();
  await expect(dialog.getByText('Bilan : vérifier le clic normal.<script>window.pwned=1</script>',{exact:true})).toBeVisible();
  expect(await page.evaluate(()=>[...document.scripts].some(s=>s.textContent==='window.pwned=1'))).toBe(false);
  expect(posted).toHaveLength(1);expect(posted[0].body).toEqual({message:prompt,requestId:expect.stringMatching(/^[a-f0-9-]{36}$/)});expect(posted[0].auth).toBe(`Bearer ${secret}`);
  await expect(dialog.locator('article').filter({hasText:'Pilotage · OpenAI'})).toContainText('A répondu');await expect(dialog.locator('article').filter({hasText:'Audit technique'})).toContainText('A répondu');
  await dialog.getByText('Claude · Contribution',{exact:true}).click();await expect(dialog.getByText('Contrôle Claude',{exact:true})).toBeVisible();
  await page.screenshot({path:'test-results/novaai-desktop.png'});
  expect(await page.evaluate(secret=>JSON.stringify({...localStorage,...sessionStorage}).includes(secret),secret)).toBe(false);
  await dialog.getByRole('button',{name:'Fermer NovaAI'}).click();await expect(dialog).toBeHidden();await expect(page.getByRole('textbox',{name:'Nom du projet'})).toHaveValue('Copie locale — test NovaAI');
  await page.getByRole('button',{name:'Ouvrir le menu de navigation'}).click();await page.getByRole('button',{name:'NovaStudio AI',exact:true}).click();await dialog.getByRole('button',{name:'Consulter les IA'}).click();await expect(dialog.getByLabel('Code privé NovaAI')).toHaveValue(secret);await dialog.getByRole('button',{name:'Déconnecter NovaAI'}).click();await expect(dialog.getByLabel('Code privé NovaAI')).toHaveValue('');
});

test('Mobile : pont non configuré, pas de réponse simulée, assistant de création conservé',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.route(/\/api\/agent\/health\?novaai-test=1$/,route=>route.fulfill({json:{configured:false,providers:{openai:false,claude:false,muse:false}}}));
  const dialog=await openStudio(page);await dialog.getByRole('button',{name:'Consulter les IA'}).click();await expect(dialog.getByText('Connexion à terminer',{exact:true})).toBeVisible();
  await expect(dialog.getByRole('button',{name:'Envoyer la demande'})).toBeDisabled();await expect(dialog.getByLabel('Code privé NovaAI')).toBeDisabled();
  expect(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
  await page.screenshot({path:'test-results/novaai-mobile.png'});
  await dialog.getByRole('button',{name:'Créer une visite'}).click();await expect(dialog).toBeHidden();const builder=page.getByRole('dialog',{name:'NovaAI — Créer une visite locale'});await expect(builder).toBeVisible();await builder.getByRole('button',{name:'Assistant de création classique'}).click();await expect(page.getByRole('dialog',{name:'NovaStudio AI',exact:true})).toBeVisible();
});


test('Une réponse de Nova peut proposer un plan JSON strict, mais jamais appliquer sans confirmation',async({page})=>{
 await page.setViewportSize({width:1440,height:940});const commands:Array<{message:string;requestId:string}>=[];const request='Je voudrais une teinte bleue pour chacun des boutons de fermeture';
 await page.route(/\/api\/agent\/health\?novaai-test=1$/,async route=>{
   if(route.request().method()==='GET')return route.fulfill({json:{configured:true,providers:{openai:true,claude:true,muse:false}}});commands.push(route.request().postDataJSON());
   const text=commands.length===1?JSON.stringify({version:1,actions:[{kind:'close-color',color:'#305090'}]}):'{"version":1,"actions":[{"kind":"delete-project"}]}';
   return route.fulfill({json:{answer:commands.length===1?'Proposition de Nova à vérifier':'Proposition invalide',providers:[{id:'openai',status:'complete',text},{id:'claude',status:'complete',text:'{"version":1,"actions":[{"kind":"close-color","color":"#ff0000"}]}'}]}});
 });
 let dialog=await openStudio(page);await dialog.getByRole('button',{name:'Consulter les IA'}).click();await expect(dialog.getByText('Coordinateur TEST disponible',{exact:true})).toBeVisible();await dialog.getByLabel('Code privé NovaAI').fill(secret);await dialog.getByLabel('Ta demande',{exact:true}).fill(request);
 const original=await page.locator('html').evaluate(el=>getComputedStyle(el).getPropertyValue('--nv-close-bg').trim());
 await dialog.getByRole('button',{name:'Proposer des actions via NovaAI'}).click();await expect(dialog.getByRole('button',{name:'Vérifier et préparer les actions'})).toBeVisible();
 expect(commands[0].message).toBe(buildNovaAIModelActionRequest(request));expect(commands[0].message).not.toContain('Copie locale — test NovaAI');expect(Object.keys(commands[0]).sort()).toEqual(['message','requestId']);
 await expect(page.locator('html')).toHaveCSS('--nv-close-bg',original);await dialog.getByRole('button',{name:'Vérifier et préparer les actions'}).click();await expect(dialog.getByRole('article',{name:'Proposition d’actions'})).toContainText('Après : #305090');await expect(page.locator('html')).toHaveCSS('--nv-close-bg',original);
 await dialog.getByRole('button',{name:'Appliquer au brouillon'}).click();await expect(dialog).toBeHidden();await expect(page.locator('html')).toHaveCSS('--nv-close-bg','#305090');
 await page.getByRole('button',{name:'Ouvrir NovaAI',exact:true}).click();dialog=page.getByRole('dialog',{name:'NovaAI — Coordinateur TEST'});await dialog.getByRole('button',{name:'Consulter les IA'}).click();await expect(dialog.getByText('Coordinateur TEST disponible',{exact:true})).toBeVisible();await dialog.getByLabel('Code privé NovaAI').fill(secret);await dialog.getByLabel('Ta demande',{exact:true}).fill('Je voudrais une teinte rouge pour chacun des boutons de fermeture');await dialog.getByRole('button',{name:'Proposer des actions via NovaAI'}).click();await expect(dialog.getByText('Nova n’a pas fourni de plan JSON valide ou exécutable. Aucune action.',{exact:true})).toBeVisible();await expect(dialog.getByRole('button',{name:'Vérifier et préparer les actions'})).toHaveCount(0);await expect(page.locator('html')).toHaveCSS('--nv-close-bg','#305090');
});
