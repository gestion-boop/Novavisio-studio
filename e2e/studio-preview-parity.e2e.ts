import {expect,test,type Page} from '@playwright/test';
import {newProject} from '../src/storage';

async function fixture(page:Page){
  await page.goto('/visitor.html');
  const media=await page.evaluate(()=>{
    const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;
    const c=canvas.getContext('2d')!;
    c.fillStyle='#426985';c.fillRect(0,0,1024,512);
    c.fillStyle='#d3e2e8';c.fillRect(90,90,760,270);
    return canvas.toDataURL('image/jpeg');
  });
  const p=newProject();
  return {...p,name:'Test couleurs et Plan',preparationComplete:true,vrEnabled:false,introEnabled:false,closeButtonColor:'#c09150',
    barStyle:{...p.barStyle,background:'#ffffff',button:'#e2e2e2',buttonOutline:'#806031',icon:'#201a10',logoPalette:false,planHautDroite:true},
    bottomBar:[{id:'espaces',title:'Espaces',type:'gallery' as const,target:'',text:'',url:'',builtinIcon:'grid' as const,
      gallery:[{sceneId:'sejour',label:'Séjour'},{sceneId:'chambre',label:'Chambre'}]}],
    floorPlans:[{id:'rdc',name:'Rez-de-chaussée',imageDataUrl:media,points:[{sceneId:'sejour',x:.5,y:.5}]}],
    scenes:[{id:'sejour',name:'Séjour',dataUrl:media,hotspots:[]},{id:'chambre',name:'Chambre',dataUrl:media,hotspots:[]}]};
}
async function loadEditor(page:Page,snapshot:unknown){
  await page.context().route('https://novastudioe2e.supabase.co/**',route=>route.abort());
  // The local draft is synthetic. Test the real Aperçu button without
  // spending this scenario's browser time on the separate import flow.
  await page.evaluate(async snapshot=>{
    const db=await new Promise<IDBDatabase>((resolve,reject)=>{
      const req=indexedDB.open('novavisio-studio-v1',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('projects');
      req.onerror=()=>reject(req.error);req.onsuccess=()=>resolve(req.result);
    });
    await new Promise<void>((resolve,reject)=>{
      const tx=db.transaction('projects','readwrite');
      tx.objectStore('projects').put(snapshot,'current');
      tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);
    });
    db.close();
  },snapshot);
  await page.goto('/');
  await expect(page.getByRole('textbox',{name:'Nom du projet'})).toHaveValue('Test couleurs et Plan',{timeout:15000});
  const welcome=page.getByRole('status',{name:'Depuis ta dernière visite'});
  if(await welcome.isVisible())await welcome.getByRole('button',{name:'OK',exact:true}).click();

}
async function exported(page:Page,snapshot:unknown){
  await page.route('**/visitor.html',async route=>{
    const res=await route.fetch();
    const html=(await res.text()).replace('<script id="nv-project-data" type="application/json">null</script>',()=>'<script id="nv-project-data" type="application/json">'+JSON.stringify(snapshot)+'</script>');
    await route.fulfill({response:res,body:html});
  });
  await page.goto('/visitor.html');
}

test('Aperçu ordinateur : vrai lecteur, Plan en haut, Éditer en bas et styles identiques à l’export',async({page,context})=>{
  test.setTimeout(75_000);
  await page.setViewportSize({width:1440,height:940});
  const snapshot=await fixture(page);
  await loadEditor(page,snapshot);
  const editablePlan=page.getByRole('button',{name:'Modifier le bouton Plan'});
  await editablePlan.press('Enter');
  const planSettings=page.getByRole('region',{name:'Apparence du bouton Plan'});
  await expect(planSettings).toBeVisible();
  await expect(planSettings.getByRole('group',{name:'État du bouton Plan'})).toBeVisible();
  await page.getByRole('button',{name:'Fermer les réglages',exact:true}).press('Enter');
  await page.getByRole('button',{name:'Aperçu',exact:true}).first().click();
  const iframe=page.locator('iframe[title="Visite 360° · Ordinateur"]');
  const reader=iframe.contentFrame();
  const plan=reader.getByRole('button',{name:'Plan',exact:true});
  const edit=page.getByRole('button',{name:'Éditer : revenir à l’éditeur'});
  await expect(plan).toBeVisible({timeout:15000});
  const [canvasBounds,planBounds]=await Promise.all([iframe.boundingBox(),plan.boundingBox()]);
  expect(Math.abs(planBounds!.x+planBounds!.width/2-canvasBounds!.x-canvasBounds!.width/2)).toBeLessThan(2);
  expect((await plan.boundingBox())!.y).toBeLessThan(80);
  expect((await edit.boundingBox())!.y).toBeGreaterThan(825);
  await reader.getByRole('button',{name:'Plan',exact:true}).click();
  await expect(reader.locator('.nv-minimap-pill.is-zoomed')).toBeVisible();
  await plan.click();
  await reader.getByRole('button',{name:'Espaces',exact:true}).click();
  const current=reader.locator('.nv-gallery-card.is-current');
  await expect(current).toHaveCSS('background-color','rgb(255, 255, 255)');
  await expect(current.locator('strong')).toHaveCSS('color','rgb(20, 51, 61)');
  const close=reader.getByRole('button',{name:'Fermer',exact:true});
  /* La croix des Espaces suit la couleur de fermeture du projet (#c09150), comme toutes les fenêtres. */
  await expect(close).toHaveCSS('background-color','rgb(192, 145, 80)');
  const second=reader.locator('.nv-gallery-card').filter({hasText:'Chambre'});
  await second.hover();
  await expect(second).toHaveCSS('background-color','rgb(217, 238, 240)');
  await page.mouse.down();
  await expect(second).toHaveCSS('background-color','rgb(195, 227, 231)');
  const publicPage=await context.newPage();
  await exported(publicPage,snapshot);
  await expect(publicPage.getByRole('button',{name:'Plan',exact:true})).toBeVisible();
  await publicPage.getByRole('button',{name:'Espaces',exact:true}).click();
  await expect(publicPage.locator('.nv-gallery-card.is-current')).toHaveCSS('background-color','rgb(255, 255, 255)');
  await expect(publicPage.getByRole('button',{name:'Éditer : revenir à l’éditeur'})).toHaveCount(0);
  await publicPage.close();
  await page.mouse.move(7,7);await page.mouse.up();
  await close.press('Escape');
  await expect(reader.locator('.nv-gallery-overlay')).toHaveCount(0);
  await expect(edit).toBeVisible();
  await reader.locator('.tour-app').evaluate(el=>{(el as HTMLElement).tabIndex=0;(el as HTMLElement).focus();});
  await page.keyboard.press('Escape');
  await expect(iframe).toHaveCount(0);
  await expect(page.getByRole('textbox',{name:'Nom du projet'})).toHaveValue('Test couleurs et Plan',{timeout:15000});
});

test('Le lecteur mobile garde les couleurs spécifiquement choisies pour une galerie',async({page})=>{
  const snapshot=await fixture(page);
  await page.setViewportSize({width:390,height:844});
  const item=snapshot.bottomBar[0];
  await exported(page,{...snapshot,bottomBar:[{...item,galleryCardTheme:{normal:'#153548',hover:'#77a545',pressed:'#102835',ink:'#ffffff'}}]});
  await expect(page.getByRole('button',{name:'Plan',exact:true})).toBeInViewport();
  await page.getByRole('button',{name:'Espaces',exact:true}).click();
  await expect(page.locator('.nv-gallery-card').first()).toHaveCSS('background-color','rgb(21, 53, 72)');
  await expect(page.getByRole('button',{name:'Plan',exact:true})).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Fermer',exact:true})).toBeInViewport();
});

test('Fiche Narbonnais : un drapeau, menu vertical et bandeau bleu supprimé',async({page})=>{
  const snapshot=await fixture(page);
  await page.route('https://instant-narbonnais-info.vercel.app/**',route=>{
    const lang=new URL(route.request().url()).searchParams.get('lang')??'fr';
    return route.fulfill({contentType:'text/html',body:'<!doctype html><html lang="'+lang+'"><body><h1>Fiche du logement</h1></body></html>'});
  });
  await exported(page,{...snapshot,languages:['fr','en','es','de','nl','it'],bottomBar:[...snapshot.bottomBar,{
    id:'info',type:'information',title:'Informations',text:'',target:'',url:'https://instant-narbonnais-info.vercel.app/',linkMode:'embed'
  }]});
  await page.getByRole('button',{name:'Informations',exact:true}).click();
  const dialog=page.locator('.tour-dialog');
  const current=dialog.locator('.nv-compact-language-active');
  await expect(current).toHaveAttribute('aria-expanded','false');
  await expect(dialog.locator('.nv-compact-language-list button')).toHaveCount(0);
  await expect(dialog.locator('header')).toHaveCSS('height','48px');
  await expect(dialog.locator('.nv-narbonnais-info-controls')).toHaveCSS('position','absolute');
  await current.click();
  const row=dialog.locator('.nv-compact-language-list button');
  await expect(row).toHaveCount(5);
  const boxes=await row.evaluateAll(nodes=>nodes.map(el=>el.getBoundingClientRect()));
  expect(boxes.every((b,i)=>i===0||b.y>boxes[i-1].y)).toBe(true);
  await row.filter({hasText:'English'}).click();
  await expect(current).toHaveAttribute('aria-expanded','false');
  await expect(dialog.locator('iframe')).toHaveAttribute('src',/lang=en/);
  await page.setViewportSize({width:390,height:844});
  await expect(current).toBeInViewport();
  await current.click();
  await expect(row.first()).toBeInViewport();
  await current.press('Escape');
  await expect(current).toHaveAttribute('aria-expanded','false');
  await expect(dialog).toBeVisible();
});

test('Plan au premier plan sur desktop et mobile, sans collision avec Avant / Après',async({page})=>{
  test.setTimeout(75_000);
  const snapshot=await fixture(page);
  const source=snapshot.scenes[0];
  Object.assign(source,{nightSourceSceneId:'chambre',comparison:{}});
  snapshot.scenes[1].dataUrl=source.dataUrl.replace('image/jpeg','image/jpg');
  await exported(page,snapshot);
  const plan=page.getByRole('button',{name:'Plan',exact:true});
  const group=page.getByRole('group',{name:'Avant / Après'});
  const before=group.getByRole('button',{name:'Avant',exact:true});
  const after=group.getByRole('button',{name:'Après',exact:true});
  await expect(before).toHaveAttribute('aria-pressed','true');
  await expect(after).toHaveAttribute('aria-pressed','false');
  for(const size of [{width:1440,height:940},{width:390,height:844},{width:320,height:680}]){
    await page.setViewportSize(size);
    const a=(await before.boundingBox())!,b=(await after.boundingBox())!,c=(await plan.boundingBox())!;
    expect(a.x+a.width).toBeLessThanOrEqual(b.x);
    if(size.width<600)expect(b.y).toBeGreaterThan(c.y+c.height);
    await plan.click();
    await expect(page.locator('.nv-minimap.is-zoomed')).toBeVisible();
    await expect.poll(()=>after.evaluate(el=>{
      const r=el.getBoundingClientRect();
      return !!document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('.nv-minimap,.nv-minimap-backdrop');
    })).toBe(true);
    await page.keyboard.press('Escape');
    await expect(page.locator('.nv-minimap.is-zoomed')).toHaveCount(0);
  }
  await after.click();
  await expect(after).toHaveAttribute('aria-pressed','true');
  await expect(before).toHaveAttribute('aria-pressed','false');
  await before.click();
  await expect(before).toHaveAttribute('aria-pressed','true');
});

test('Aperçu NovaStudio : le portail s’ouvre dans la visite, avec la croix centrée',async({page,context})=>{
  test.setTimeout(75_000);
  await page.setViewportSize({width:1440,height:940});
  const snapshot=await fixture(page);
  // A synthetic fragment tests exact forwarding without including a real invite.
  const portal='https://instant-narbonnais-arrivee.vercel.app/portail/#invite=test-portal';
  const pageUrl='https://example.com/content';
  const link={type:'lien' as const,text:'',target:'',linkMode:'embed' as const};
  await context.route('https://instant-narbonnais-arrivee.vercel.app/portail/**',route=>route.fulfill({
    contentType:'text/html',headers:{'content-security-policy':"frame-ancestors "+new URL(page.url()).origin+""},body:'<!doctype html><h1>Portail de test</h1>',
  }));
  await context.route(pageUrl,route=>route.fulfill({contentType:'text/html',body:'<!doctype html><h1>Contenu de test</h1>'}));
  await loadEditor(page,{...snapshot,bottomBar:[...snapshot.bottomBar,
    {...link,id:'test-embed',title:'Contenu',url:pageUrl},
    {...link,id:'test-portal',title:'Portail',url:portal},
  ]});
  await page.getByRole('button',{name:'Aperçu',exact:true}).first().click();
  const reader=page.frameLocator('iframe[title="Visite 360° · Ordinateur"]');
  const plan=reader.getByRole('button',{name:'Plan',exact:true});
  await expect(plan).toBeVisible({timeout:20000});
  await reader.getByRole('button',{name:'Contenu',exact:true}).click();
  const window=reader.locator('.tour-dialog');
  await expect(window.frameLocator('iframe').getByRole('heading',{name:'Contenu de test'})).toBeVisible();
  await expect(plan).toHaveCount(0);
  await window.getByRole('button',{name:'Fermer',exact:true}).click();
  await expect(plan).toBeVisible();
  await reader.getByRole('button',{name:'Portail',exact:true}).click();
  const gate=window.locator('iframe');
  await expect(gate).toHaveAttribute('src',/#invite=test-portal$/);
  await expect(window.frameLocator('iframe').getByRole('heading',{name:'Portail de test'})).toBeVisible();
  const close=window.getByRole('button',{name:'Fermer',exact:true});
  const [dialogBox,closeBox]=await Promise.all([window.boundingBox(),close.boundingBox()]);
  expect(Math.abs(dialogBox!.x+dialogBox!.width/2-closeBox!.x-closeBox!.width/2)).toBeLessThan(2);
  await expect(plan).toHaveCount(0);
  await close.click();
  await expect(window).toHaveCount(0);
  await expect(plan).toBeVisible();
  expect(context.pages()).toHaveLength(1);
});

test('Partager est la dernière action du dock et ouvre Partage sans quitter l’aperçu',async({page})=>{
  test.setTimeout(75_000);
  await page.setViewportSize({width:1440,height:940});
  const snapshot=await fixture(page);
  await loadEditor(page,snapshot);
  await page.getByRole('button',{name:'Aperçu',exact:true}).first().click();
  const iframe=page.locator('iframe[title="Visite 360° · Ordinateur"]');
  const footer=page.locator('.nv-preview-footer');
  const share=footer.getByRole('button',{name:'Partager la visite'});
  await expect(iframe).toBeVisible();
  expect(await footer.locator(':scope > button').last().getAttribute('aria-label')).toBe('Partager la visite');
  await share.click();
  const dialog=page.getByRole('dialog',{name:'Partage de la visite'});
  const shareClose=dialog.getByRole('button',{name:'Fermer le partage'});
  const checkCloseCentered=async()=>{
    await expect(shareClose).toBeVisible();
    const [frame,close]=await Promise.all([dialog.boundingBox(),shareClose.boundingBox()]);
    expect(Math.abs(frame!.x+frame!.width/2-close!.x-close!.width/2)).toBeLessThan(3);
  };
  await expect(dialog).toBeVisible();
  await checkCloseCentered();
  await expect(iframe).toBeAttached();
  await shareClose.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(iframe).toBeVisible();
  await page.setViewportSize({width:320,height:740});
  await expect(share).toBeInViewport({ratio:1});
  await share.click();
  await expect(dialog).toBeVisible();
  await checkCloseCentered();
  await shareClose.click();
  await expect(iframe).toBeVisible();
});
