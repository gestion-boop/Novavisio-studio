const { chromium, expect } = require('../../sphere-production/node_modules/@playwright/test');
const fs=require('node:fs/promises');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage']});
 const ctx=await b.newContext({viewport:{width:1440,height:960},acceptDownloads:true});
 const page=await ctx.newPage(); const errors=[];page.on('pageerror',e=>errors.push(e.message));
 let open=false,modelCalls=0;
 await page.route('**/auth/v1/token?**',r=>r.fulfill({status:200,headers:{'access-control-allow-origin':'*'},json:{access_token:'synthetic-fixture'}}));
 await page.route('**/api/pilot?**',r=>{
  const op=new URL(r.request().url()).searchParams.get('op');
  if(op==='plan'){modelCalls++;return r.fulfill({status:200,json:{reply:'Proposition libre reçue.',actions:[]}});}
  if(op==='login')open=true;if(op==='logout')open=false;
  return r.fulfill({status:open||op==='logout'?200:401,json:open?{authenticated:true,model:true}:{error:'Connexion requise'}});
 });
 await page.addInitScript(()=>{class MockRecognition{start(){this.onstart();this.onresult({results:[[{transcript:'Fais un audit du projet'}]]});this.onend();}stop(){}abort(){}}window.SpeechRecognition=MockRecognition;});
 await page.goto(process.env.PILOT);await expect(page.getByRole('heading',{name:'Accès privé.'})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Le poste de commande.'})).toBeHidden();
 await page.locator('#password').fill('fixture');await page.getByRole('button',{name:'Ouvrir la console'}).click();await expect(page.getByText('Atelier Horizon',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Mission en 2 étapes'}).click();await expect(page.locator('#plan')).toBeVisible();
 await expect(page.locator('#changes')).toContainText('Panorama de départ → Rooftop');
 await page.getByRole('button',{name:'Exécuter sur la copie'}).click();
 await expect(page.locator('#panels .row').first()).toContainText('Rooftop');
 await page.reload();await expect(page.locator('#panels .row').first()).toContainText('Rooftop');
 await page.getByRole('button',{name:'↶ Annuler la dernière mission'}).click();await expect(page.locator('#panels .row').first()).toContainText('Accueil');
 await page.getByRole('button',{name:'Fondu 700 ms'}).click();await page.getByRole('button',{name:'Exécuter sur la copie'}).click();await expect(page.locator('#panels')).toContainText('700 ms');
 await page.getByRole('button',{name:'Activer le micro'}).click();await expect(page.locator('#command')).toHaveValue('Fais un audit du projet');
 await page.getByRole('button',{name:'Envoyer'}).click();await expect(page.locator('#reply')).toContainText('Contrôle terminé');
 await page.getByRole('button',{name:'Mémoire'}).click();await page.getByRole('textbox',{name:'Note à retenir'}).fill('Fondu court et animations douces');await page.getByRole('button',{name:'Retenir'}).click();await expect(page.locator('#panels')).toContainText('Fondu court');
 expect(modelCalls).toBe(0);
 await page.locator('#command').fill('Comment organiser ce projet pour un musée ?');await page.getByRole('button',{name:'Envoyer'}).click();await expect(page.locator('#reply')).toContainText('Proposition libre reçue');expect(modelCalls).toBe(1);
 await page.reload();await page.getByRole('button',{name:'Mémoire'}).click();await expect(page.locator('#panels')).toContainText('Fondu court');
 const pending=page.waitForEvent('download');await page.getByRole('button',{name:'Exporter pour NovaStudio'}).click();const download=await pending;await download.saveAs('/tmp/nova-ai-browser-test.nvstudio.json');
 const p=JSON.parse(await fs.readFile('/tmp/nova-ai-browser-test.nvstudio.json','utf8'));expect(p.scenes[0].transitionMs).toBe(700);
 page.once('dialog',d=>d.accept());await page.locator('#file').setInputFiles('/tmp/nova-ai-browser-test.nvstudio.json');await expect(page.locator('#reply')).toContainText('Copie importée');
 await page.setViewportSize({width:390,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
 await page.getByRole('button',{name:'Déconnexion'}).click();await expect(page.getByRole('heading',{name:'Accès privé.'})).toBeVisible();
 expect(errors).toEqual([]);await b.close();console.log('Pass: auth fixture, speech transcript fixture, mission/undo, audit, persistent notes, reload, NovaStudio export/import, 390 px, logout.');
})().catch(err=>{console.error(err);process.exit(1);});
