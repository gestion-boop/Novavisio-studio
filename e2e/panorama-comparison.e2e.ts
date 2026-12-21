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
  await page.goto('/');
  const assistant=page.getByRole('dialog',{name:'NovaStudio AI'});
  await expect(assistant).toBeVisible({timeout:15000});
  await assistant.getByRole('button',{name:'Fermer',exact:true}).click();
  await page.locator('input[accept=".json,.nvstudio.json,application/json"]').setInputFiles({
    name:'comparaison.nvstudio.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(preset))
  });
  await page.getByRole('alertdialog').getByRole('button',{name:'Confirmer',exact:true}).click();
  await expect(page.getByRole('textbox',{name:'Nom du projet'})).toHaveValue('Test · Avant et Après');
  await page.getByRole('button',{name:/Tous les outils : panoramas/}).first().click();
  await page.locator('[data-tool-key="panoramas"] button').click();
  await page.getByRole('navigation',{name:'Rubriques des panoramas'}).getByRole('button',{name:'Jour / Nuit',exact:true}).click();
  const nightBoard=page.getByRole('region',{name:'Réglages Jour / Nuit'});
  await expect(nightBoard.locator('.nv-comparison-card-head strong')).toHaveText(['Jour','Nuit']);
  await expect(nightBoard.locator('input[type="file"]')).toHaveCount(0);
  await nightBoard.getByRole('combobox',{name:'Panorama Nuit depuis la galerie'}).selectOption('suite');
  await expect(nightBoard.locator('.nv-comparison-view canvas')).toHaveCount(2);
  await page.getByRole('group',{name:'Type de comparaison panoramique'}).getByRole('button',{name:'Avant / Après'}).click();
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
  await board.getByLabel('Texte pour passer à l’Après').fill('Voir la rénovation');
  await expect(board.getByLabel('Texte pour passer à l’Après')).toHaveValue('Voir la rénovation');
  await expect(choice.locator('option')).toHaveCount(2);
  await board.getByLabel('Fond du bouton').fill('#203950');
  await board.getByLabel('Couleur du contour').fill('#ff7722');
  await board.getByLabel('Épaisseur du contour').fill('3');
  await page.getByRole('button',{name:'Fermer les réglages',exact:true}).click();
  const closeTools=page.getByRole('button',{name:'Fermer les outils',exact:true});
  await closeTools.click({timeout:4000}).catch(async error=>{if(await closeTools.isVisible())throw error;});
  await expect(closeTools).not.toBeVisible();
  const editButton=page.locator('.nv-comparison-switch').getByRole('button',{name:'Avant / Après'});
  await expect(editButton).toHaveCSS('background-color','rgb(32, 57, 80)');
  await expect(editButton).toHaveCSS('border-top-color','rgb(255, 119, 34)');
  await expect(editButton).toHaveCSS('border-top-width','3px');
  await editButton.click();
  await expect(board.getByLabel('Fond du bouton')).toHaveValue('#203950');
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
  await expect(day).toHaveCount(1);await expect(both).toHaveCount(1);await expect(night).toHaveCount(1);
  await button.click();
  const back=page.getByRole('button',{name:'Revoir l’origine'});
  await expect(back).toBeVisible();
  await expect(page.getByRole('status').filter({hasText:'Vue Après'})).toBeVisible();
  await expect(day).toHaveCount(0);await expect(both).toHaveCount(0);await expect(night).toHaveCount(0);
  await page.setViewportSize({width:390,height:844});await expect(back).toBeInViewport();
  await back.click();
  await expect(day).toHaveCount(1);await expect(both).toHaveCount(1);
});
