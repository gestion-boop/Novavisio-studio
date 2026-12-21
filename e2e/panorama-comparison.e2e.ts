import {expect,test,type Page} from '@playwright/test';
import {newProject,type Hotspot,type StudioProject} from '../src/storage';

async function image(page:Page,color:string){
  return page.evaluate(color=>{
    const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;
    const c=canvas.getContext('2d')!;
    c.fillStyle=color;c.fillRect(0,0,1024,512);
    c.fillStyle='#b8a795';c.fillRect(0,340,1024,172);
    c.fillStyle='#e7e4c8';for(let i=0;i<4;i++)c.fillRect(i*256+68,148,118,106);
    return canvas.toDataURL('image/jpeg');
  },color);
}

function fixture(before:string,after?:string):StudioProject{
  const p=newProject();
  const marker=(id:string,phase:Hotspot['phase'],yaw:number):Hotspot=>({id,title:'Vers la suite',text:'',type:'navigation',target:'suite',yaw,pitch:0,sphere:true,phase});
  return {...p,name:'Test · Avant et Après',introEnabled:false,vrEnabled:false,preparationComplete:true,bottomBar:[],
    barStyle:{...p.barStyle,button:'#214a72',icon:'#fff3df',logoPalette:false},scenes:[
    {id:'entrée',name:'Entrée',dataUrl:before,...(after?{nightDataUrl:after,comparison:{showAfter:'Voir la rénovation',showBefore:'Revoir l’origine'}}:{}),
      hotspots:[marker('sphere-day','day',0),marker('sphere-both','both',.22),marker('sphere-night','night',-.27)]},
    {id:'suite',name:'Deuxième pièce',dataUrl:before,hotspots:[]}
  ]};
}

test('éditeur : comparaison depuis la visite sans import de fichiers ni création de scène',async({page})=>{
  test.setTimeout(75_000);
  await page.setViewportSize({width:1440,height:940});
  await page.goto('/visitor.html');
  const before=await image(page,'#af5a4a'),after=await image(page,'#377694');
  const p=fixture(before);
  const preset={...p,scenes:[p.scenes[0],{...p.scenes[1],dataUrl:after}]};
  await page.context().route('https://novastudioe2e.supabase.co/**',route=>route.abort());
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
  },preset);
  await page.goto('/');
  await expect(page.getByRole('textbox',{name:'Nom du projet'})).toHaveValue('Test · Avant et Après',{timeout:15000});
  const welcome=page.getByRole('status',{name:'Depuis ta dernière visite'});
  if(await welcome.isVisible())await welcome.getByRole('button',{name:'OK',exact:true}).press('Enter');
  await page.getByRole('toolbar',{name:'Actions de création dans le panorama'}).getByRole('button',{name:'Outils',exact:true}).press('Enter');
  await page.locator('[data-tool-key="panoramas"] button').press('Enter');
  await page.getByRole('navigation',{name:'Rubriques des panoramas'}).getByRole('button',{name:'Jour / Nuit',exact:true}).press('Enter');
  const nightBoard=page.getByRole('region',{name:'Réglages Jour / Nuit'});
  await expect(nightBoard.locator('.nv-comparison-card-head strong')).toHaveText(['Jour','Nuit']);
  await expect(nightBoard.locator('input[type="file"]')).toHaveCount(0);
  await nightBoard.getByRole('combobox',{name:'Panorama Nuit depuis la galerie'}).selectOption('suite');
  await expect(nightBoard.locator('.nv-comparison-view canvas')).toHaveCount(2);
  await page.getByRole('group',{name:'Type de comparaison panoramique'}).getByRole('button',{name:'Avant / Après'}).press('Enter');
  const board=page.getByRole('region',{name:'Réglages Avant / Après'});
  await expect(board).toBeVisible();
  expect(await board.locator('.nv-comparison-card-head strong').allTextContents()).toEqual(['Avant','Après']);
  const boxes=await board.locator('.nv-comparison-card').evaluateAll(nodes=>nodes.map(el=>el.getBoundingClientRect().x));
  expect(boxes[0]).toBeLessThan(boxes[1]);
  await expect(board.locator('input[type="file"]')).toHaveCount(0);
  const choice=board.getByRole('combobox',{name:'Panorama Après depuis la galerie'});
  await expect(choice.locator('option')).toHaveCount(2);
  await expect(choice.locator('option[value="entrée"]')).toHaveCount(0);
  await choice.selectOption('suite');
  await expect(choice).toHaveValue('suite');
  await expect(board.locator('.nv-comparison-view canvas')).toHaveCount(2);
  const saveView=board.getByRole('button',{name:'Enregistrer le cadrage Après'});
  await expect(saveView).toBeEnabled();
  const readStored=()=>page.evaluate(async()=>{
    const db=await new Promise<IDBDatabase>((ok,fail)=>{
      const req=indexedDB.open('novavisio-studio-v1',1);req.onsuccess=()=>ok(req.result);req.onerror=fail;
    });
    try{return await new Promise<StudioProject>((ok,fail)=>{
      const req=db.transaction('projects').objectStore('projects').get('current');req.onsuccess=()=>ok(req.result);req.onerror=fail;
    });}finally{db.close();}
  });
  const saveAndWait=async()=>{
    await expect(saveView).toBeEnabled({timeout:15000});
    await saveView.press('Enter');
    await page.keyboard.press('Control+s');
    await expect.poll(async()=> (await readStored())?.updatedAt,{timeout:10_000}).not.toBe(lastSave);
    const saved=await readStored();
    lastSave=saved.updatedAt;
    return saved.scenes[0].comparison!.afterView!;
  };
  let lastSave=(await readStored()).updatedAt;
  const initial=await saveAndWait();
  const drag=async(side:number)=>{
    const target=board.locator('.nv-comparison-view').nth(side);
    await target.scrollIntoViewIfNeeded();
    const r=(await target.boundingBox())!;
    await page.mouse.move(r.x+r.width*.5,r.y+r.height*.5);
    await page.mouse.down();
    await page.mouse.move(r.x+r.width*.77,r.y+r.height*.57,{steps:6});
    await page.mouse.up();
  };
  await drag(0);
  expect(await saveAndWait()).toEqual(initial);
  await drag(1);
  const turned=await saveAndWait();
  expect(Math.abs(turned.yaw-initial.yaw)).toBeGreaterThan(.05);
  const stored=(await readStored()).scenes;
  expect(stored[0].arrivalYaw).toBeUndefined();
  expect(stored[1].arrivalYaw).toBeUndefined();
  await board.getByLabel('Libellé à droite').fill('Voir la rénovation');
  await expect(board.getByLabel('Libellé à droite')).toHaveValue('Voir la rénovation');
  await expect(choice.locator('option')).toHaveCount(2);
  await board.getByLabel('Fond du bouton').fill('#203950');
  await board.getByLabel('Couleur du contour').fill('#ff7722');
  await board.getByLabel('Épaisseur du contour').fill('3');
  await page.getByRole('button',{name:'Fermer les réglages',exact:true}).press('Enter');

});

test('lecteur exporté : un bouton reprend la palette et masque toutes les sphères seulement en Après',async({page})=>{
  test.setTimeout(75_000);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/visitor.html');
  const before=await image(page,'#af5a4a'),after=await image(page,'#377694');
  const snapshot=fixture(before,after);
  await page.route('**/visitor.html',async route=>{
    const res=await route.fetch();
    const html=(await res.text()).replace('<script id="nv-project-data" type="application/json">null</script>',()=>'<script id="nv-project-data" type="application/json">'+JSON.stringify(snapshot)+'</script>');
    await route.fulfill({response:res,body:html});
  });
  await page.reload();
  const button=page.getByRole('button',{name:'Voir la rénovation',exact:true});
  await expect(button).toBeVisible();
  await expect(button).toHaveCSS('background-color','rgb(33, 74, 114)');
  const day=page.locator('#psv-marker-sphere-day'),both=page.locator('#psv-marker-sphere-both'),night=page.locator('#psv-marker-sphere-night');
  await expect(day).toHaveCount(1);await expect(both).toHaveCount(1);await expect(night).toHaveCount(1);
  await button.click();
  const back=page.getByRole('button',{name:'Revoir l’origine'});
  await expect(back).toBeVisible();
  await expect(button).toHaveAttribute('aria-pressed','true');
  await expect(day).toHaveCount(0);await expect(both).toHaveCount(0);await expect(night).toHaveCount(0);
  const pano=page.locator('.tour-panorama');
  await expect(pano).not.toHaveAttribute('aria-busy','true');
  await page.setViewportSize({width:390,height:844});await expect(back).toBeInViewport();
  // Observe every marker mutation during the real, animated transition, not just
  // the final DOM. Before the fix a Before sphere flashed on the After photo.
  await pano.evaluate(root=>{
    const violations:string[]=[];
    const observer=new MutationObserver(()=>{
      if(root.getAttribute('aria-busy')==='true'){
        for(const m of root.querySelectorAll('[id^="psv-marker-sphere"]'))violations.push(m.id);
      }
    });
    observer.observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-busy']});
    (window as Window&{comparisonFlashes?:string[]}).comparisonFlashes=violations;
  });
  await back.evaluate(el=>(el as HTMLButtonElement).click());
  await expect(pano).toHaveAttribute('aria-busy','true',{timeout:1500});
  await expect(day).toHaveCount(0);await expect(both).toHaveCount(0);await expect(night).toHaveCount(0);
  await expect(pano).not.toHaveAttribute('aria-busy','true');
  await expect(day).toHaveCount(1);await expect(both).toHaveCount(1);await expect(night).toHaveCount(1);
  expect(await page.evaluate(()=>(window as Window&{comparisonFlashes?:string[]}).comparisonFlashes)).toEqual([]);

});
