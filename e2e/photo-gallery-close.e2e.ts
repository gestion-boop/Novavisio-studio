import {expect,test,type Page} from '@playwright/test';
import {newProject} from '../src/storage';

async function openPhotoGallery(page:Page,custom=false){
  await page.goto('/visitor.html');
  const media=await page.evaluate(()=>{
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
    const c=canvas.getContext('2d')!;c.fillStyle='#426985';c.fillRect(0,0,512,256);
    return canvas.toDataURL('image/png');
  });
  const project=newProject();
  const snapshot={...project,vrEnabled:false,introEnabled:false,closeButtonColor:'#ffffff',
    barStyle:{...project.barStyle,background:'#ffffff',button:'#e2e2e2'},
    ...(custom?{closeIconId:'close',icons:[{id:'close',name:'Croix',dataUrl:media}]}:{}),
    bottomBar:[{id:'photos',title:'Photos',type:'photos',target:'',text:'',url:'',
      photos:[{id:'sejour-photo',name:'Séjour',kind:'photo',provider:'local',url:'',data:media}]}],
    scenes:[{id:'sejour',name:'Séjour',dataUrl:media,hotspots:[]}]};
  await page.route('**/visitor.html',async route=>{
    const response=await route.fetch();
    const body=(await response.text()).replace('<script id="nv-project-data" type="application/json">null</script>',()=>'<script id="nv-project-data" type="application/json">'+JSON.stringify(snapshot)+'</script>');
    await route.fulfill({response,body});
  });
  await page.reload();
  await page.getByRole('button',{name:'Photos',exact:true}).click();
  return page.getByRole('dialog',{name:'Photos'});
}
test('croix de Photos : centrée, fond blanc et croix noire (réglage de fermeture du projet), au repos et au survol',async({page})=>{
  const gallery=await openPhotoGallery(page);
  const close=gallery.getByRole('button',{name:'Fermer la galerie'});
  await expect(close).toHaveCSS('background-color','rgb(255, 255, 255)');
  await expect(close).toHaveCSS('color','rgb(17, 17, 17)');
  const box=await close.boundingBox(), g=await gallery.boundingBox();
  expect(Math.abs((box!.x+box!.width/2)-(g!.x+g!.width/2))).toBeLessThan(3);
  await close.hover();
  await expect(close).toHaveCSS('background-color','rgb(255, 255, 255)');
  await gallery.getByRole('button',{name:'Séjour'}).click();
  const back=gallery.getByRole('button',{name:'Retour à la galerie'});
  await expect(back).toHaveCSS('color','rgb(17, 17, 17)');
  await back.click();await close.click();
  await expect(gallery).toHaveCount(0);
});
test('croix personnalisée dans Photos : image visible avec et sans survol',async({page})=>{
  const gallery=await openPhotoGallery(page,true);
  const close=gallery.getByRole('button',{name:'Fermer la galerie'});
  await expect(close).toHaveCSS('background-image',/^url/);
  await expect(close.locator('svg')).toHaveCSS('opacity','0');
  await close.hover();
  await expect(close).toHaveCSS('background-image',/^url/);
  await close.click();
  await expect(gallery).toHaveCount(0);
});
