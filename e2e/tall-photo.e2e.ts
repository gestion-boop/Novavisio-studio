import {expect,test} from '@playwright/test';
import {newProject,type Hotspot} from '../src/storage';
for(const size of [{width:1440,height:940},{width:390,height:844}]){
 test('affiche verticale : lecture, défilement, vue entière '+size.width,async({page})=>{
  test.setTimeout(80000);
  await page.setViewportSize(size);await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/visitor.html');
  const media=await page.evaluate(()=>{
   const c=document.createElement('canvas');c.width=768;c.height=384;const ctx=c.getContext('2d')!;ctx.fillStyle='#267656';ctx.fillRect(0,0,768,384);
   const pano=c.toDataURL('image/jpeg');
   c.width=800;c.height=2000;ctx.fillStyle='#f3eee1';ctx.fillRect(0,0,800,2000);ctx.fillStyle='#17273f';ctx.font='36px sans-serif';for(let i=0;i<38;i++)ctx.fillText('Affiche de démonstration — chapitre '+(i+1),28,48+i*51);
   return {pano,photo:c.toDataURL('image/png')};
  });
  const point:Hotspot={id:'photo',type:'image',title:'Affiche',text:'',target:'',yaw:0,pitch:0,url:'',imageDataUrl:media.photo,mediaDisplay:'popup',fadeOnClick:false};
  const project={...newProject(),name:'Affiche de test',preparationComplete:true,vrEnabled:false,introEnabled:false,bottomBar:[],closeButtonPosition:'center',closeButtonColor:'#2396c9',scenes:[{id:'p1',name:'Entrée',dataUrl:media.pano,hotspots:[point]}]};
  await page.route('**/visitor.html',async route=>{
   const response=await route.fetch();const body=(await response.text()).replace('<script id="nv-project-data" type="application/json">null</script>',()=>'<script id="nv-project-data" type="application/json">'+JSON.stringify(project)+'</script>');await route.fulfill({response,body});
  });await page.reload();await page.locator('[id$="photo"]').click();
  const scroll=page.getByRole('region',{name:'Affiche à parcourir'}),photo=scroll.locator('img'),wrap=page.locator('.nv-zoom-wrap'),x=wrap.getByRole('button',{name:'Fermer',exact:true});await expect(scroll).toBeVisible();
  await expect.poll(async()=> (await photo.boundingBox())!.width).toBeGreaterThan(size.width===1440?650:300);
  const a=(await photo.boundingBox())!,b=(await x.boundingBox())!;expect(b.y+b.height).toBeLessThanOrEqual(a.y+2);
  expect(await scroll.evaluate(el=>el.scrollHeight-el.clientHeight)).toBeGreaterThan(100);
  await scroll.evaluate(el=>{el.scrollTop=el.scrollHeight;});await expect.poll(async()=>scroll.evaluate(el=>el.scrollTop)).toBeGreaterThan(80);
  await wrap.getByRole('button',{name:'Vue entière'}).click();await expect.poll(async()=>scroll.evaluate(el=>el.scrollHeight-el.clientHeight)).toBeLessThan(12);
  await wrap.getByRole('button',{name:'Lire en grand'}).click();await expect.poll(async()=>scroll.evaluate(el=>el.scrollHeight-el.clientHeight)).toBeGreaterThan(100);
  const prev=(await photo.boundingBox())!.width;await wrap.getByRole('button',{name:'Agrandir',exact:true}).click();await expect.poll(async()=> (await photo.boundingBox())!.width).toBeGreaterThan(prev+40);
  await wrap.getByRole('button',{name:'Vue entière'}).click();await expect.poll(async()=>scroll.evaluate(el=>el.scrollHeight-el.clientHeight)).toBeLessThan(12);
  await x.click();await expect(wrap).toHaveCount(0);
 });
}
