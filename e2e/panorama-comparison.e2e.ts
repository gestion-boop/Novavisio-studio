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

test('éditeur : Avant à gauche, Après à droite, deux imports, libellé et aucun panorama dupliqué',async({page})=>{
  test.setTimeout(75_000);
  await page.setViewportSize({width:1440,height:940});
  await page.goto('/visitor.html');
  const before=await image(page,'#af5a4a'),after=await image(page,'#377694');
  await page.evaluate(async p=>{
    const db=await new Promise<IDBDatabase>((resolve,reject)=>{
      const r=indexedDB.open('novavisio-studio-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('projects');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
    });
    await new Promise<void>((resolve,reject)=>{
      const tx=db.transaction('projects','readwrite');tx.objectStore('projects').put(p,'current');tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);
    });db.close();
  },fixture(before));
  await page.goto('/');
  await expect(page.getByRole('textbox',{name:'Nom du projet'})).toHaveValue('Test · Avant et Après');
  const assistant=page.getByRole('dialog',{name:'NovaStudio AI'});if(await assistant.isVisible())await assistant.getByRole('button',{name:'Fermer',exact:true}).click();
  await page.getByRole('button',{name:/Tous les outils : panoramas/}).first().click();
  await page.locator('[data-tool-key="panoramas"] button').click();
  await page.getByRole('navigation',{name:'Rubriques des panoramas'}).getByRole('button',{name:'Jour / Nuit',exact:true}).click();
  await page.getByRole('group',{name:'Type de comparaison panoramique'}).getByRole('button',{name:'Avant / Après'}).click();
  const board=page.getByRole('region',{name:'Réglages Avant / Après'});
  await expect(board).toBeVisible();
  expect(await board.locator('.nv-comparison-card-head strong').allTextContents()).toEqual(['Avant','Après']);
  const boxes=await board.locator('.nv-comparison-card').evaluateAll(nodes=>nodes.map(el=>el.getBoundingClientRect().x));
  expect(boxes[0]).toBeLessThan(boxes[1]);
  await board.getByLabel('Importer le panorama Après',{exact:true}).setInputFiles({name:'apres.jpg',mimeType:'image/jpeg',buffer:Buffer.from(after.split(',')[1],'base64')});
  await expect(board.locator('.nv-comparison-view canvas')).toHaveCount(2);
  await board.getByLabel('Texte pour passer à l’Après').fill('Voir la rénovation');
  await expect(board.getByLabel('Texte pour passer à l’Après')).toHaveValue('Voir la rénovation');
  await board.getByLabel('Importer le panorama Avant',{exact:true}).setInputFiles({name:'avant.jpg',mimeType:'image/jpeg',buffer:Buffer.from(before.split(',')[1],'base64')});
  await expect(board.getByRole('button',{name:'Remplacer l’Avant'})).toBeEnabled();
  await expect(board.getByRole('combobox',{name:'Panorama Après depuis la galerie'}).locator('option')).toHaveCount(2);
});

test('lecteur exporté : un bouton reprend la palette et masque toutes les sphères seulement en Après',async({page})=>{
  test.setTimeout(75_000);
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
  await expect(day).toHaveCount(1);await expect(both).toHaveCount(1);
  await button.click();
  const back=page.getByRole('button',{name:'Revoir l’origine'});
  await expect(back).toBeVisible();
  await expect(day).toHaveCount(0);await expect(both).toHaveCount(0);await expect(night).toHaveCount(0);
  await page.setViewportSize({width:390,height:844});await expect(back).toBeInViewport();
  await back.click();
  await expect(day).toHaveCount(1);await expect(both).toHaveCount(1);
});
