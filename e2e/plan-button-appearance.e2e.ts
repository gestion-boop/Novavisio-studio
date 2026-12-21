import {expect,test,type Page} from '@playwright/test';
import {newProject,type StudioProject} from '../src/storage';

async function fixture(page:Page):Promise<StudioProject>{
  await page.goto('/visitor.html');
  const media=await page.evaluate(()=>{
    const canvas=document.createElement('canvas');canvas.width=768;canvas.height=384;
    const c=canvas.getContext('2d')!;c.fillStyle='#426985';c.fillRect(0,0,768,384);
    return canvas.toDataURL('image/jpeg');
  });
  const p=newProject();
  return {...p,name:'Test couleurs bouton Plan',preparationComplete:true,vrEnabled:false,introEnabled:false,
    barStyle:{...p.barStyle,background:'#ffffff',button:'#242b38',buttonOutline:'#476179',icon:'#ffffff',planHautDroite:true},
    floorPlans:[{id:'rdc',name:'Rez-de-chaussée',imageDataUrl:media,points:[{sceneId:'sejour',x:.5,y:.5}]}],
    scenes:[{id:'sejour',name:'Séjour',dataUrl:media,hotspots:[]}]};
}
async function exported(page:Page,snapshot:StudioProject){
  await page.route('**/visitor.html',async route=>{
    const response=await route.fetch();
    const body=(await response.text()).replace('<script id="nv-project-data" type="application/json">null</script>',()=>'<script id="nv-project-data" type="application/json">'+JSON.stringify(snapshot)+'</script>');
    await route.fulfill({response,body});
  });
  await page.reload();
}

test('Plan centré : héritage du bouton Plan, survol et état ouvert contrastés',async({page},info)=>{
  const snapshot=await fixture(page);
  snapshot.bottomBar=[{id:'lower-plan',title:'Carte',type:'plan',target:'',text:'',url:'',buttonColors:{background:'#305090',ink:'#ffffff',outline:'#224a95'}}];
  await exported(page,snapshot);
  const pill=page.getByRole('button',{name:'Plan',exact:true});
  await expect(pill).toHaveCSS('background-color','rgb(48, 80, 144)');
  await expect(pill).toHaveCSS('border-top-color','rgb(34, 74, 149)');
  if(info.project.name==='Chromium'){
    await pill.hover();
    await expect(pill).toHaveCSS('background-color','rgb(81, 108, 162)');
  }
  await pill.click();
  await expect(pill).toHaveCSS('background-color','rgb(38, 64, 115)');
  await expect(page.locator('.nv-minimap-pill.is-zoomed')).toBeVisible();
  await pill.click();await page.mouse.move(7,7);
  await expect(pill).toHaveCSS('background-color','rgb(48, 80, 144)');
});

test('Plan centré : couleurs personnalisées et texte lisible sans changer le bouton du bas',async({page},info)=>{
  const snapshot=await fixture(page);
  snapshot.barStyle.planButtonColors={normal:{background:'#d9eee8',ink:'#d9eee8'},hover:{background:'#b6dac7'},pressed:{background:'#104950',ink:'#ffffff',outline:'#117c72'}};
  snapshot.bottomBar=[{id:'lower-plan',title:'Carte',type:'plan',target:'',text:'',url:'',buttonColors:{background:'#305090',ink:'#ffffff',outline:'#224a95'}}];
  await exported(page,snapshot);
  const pill=page.getByRole('button',{name:'Plan',exact:true});
  const bar=page.getByRole('button',{name:'Carte',exact:true});
  await expect(bar).toHaveCSS('--nv-button-bg','#305090');
  await expect(pill).toHaveCSS('background-color','rgb(217, 238, 232)');
  await expect(pill).toHaveCSS('color','rgb(17, 17, 17)');
  if(info.project.name==='Chromium'){
    await pill.hover();await expect(pill).toHaveCSS('background-color','rgb(182, 218, 199)');
  }
  await pill.click();
  await expect(pill).toHaveCSS('background-color','rgb(16, 73, 80)');
  await expect(pill).toHaveCSS('border-top-color','rgb(17, 124, 114)');
  await expect(pill).toHaveCSS('color','rgb(255, 255, 255)');
  await expect(bar).toHaveCSS('--nv-button-bg','#305090');
});

test('un œil sur le plan ouvre le panorama qui lui correspond',async({page})=>{
  const snapshot=await fixture(page);
  snapshot.scenes[1]={...snapshot.scenes[0],id:'chambre',name:'Chambre'};
  snapshot.floorPlans![0].points.push({sceneId:'chambre',x:52,y:53});
  await page.setViewportSize({width:390,height:844});
  await exported(page,snapshot);
  await page.getByRole('button',{name:'Plan',exact:true}).click();
  const destination=page.getByRole('button',{name:'Aller à : Chambre'});
  await expect(destination.locator('svg.nv-plan-point-eye')).toBeVisible();
  await expect(destination).toHaveText('');
  await destination.click();
  await expect(page.locator('main.tour-app')).toHaveAttribute('data-scene','chambre');
  await expect(page.locator('.nv-minimap.is-zoomed')).toHaveCount(0);
});


for(const width of [1440,390,320]){
  test(`Plan reste tout en haut, au centre du lecteur (${width}px)`,async({page})=>{
    const snapshot=await fixture(page);
    snapshot.scenes[0].nightDataUrl=snapshot.scenes[0].dataUrl;
    snapshot.scenes[0].comparison={};
    await page.setViewportSize({width,height:800});
    await exported(page,snapshot);
    const plan=page.getByRole('button',{name:'Plan',exact:true});
    const heading=page.locator('.nv-tour-room-heading');
    const compare=page.locator('.nv-comparison-switch');
    await expect(plan).toBeVisible();
    await expect(compare).toBeVisible();
    const [viewport,pill,room,switcher]=await Promise.all([
      page.locator('.tour-app').boundingBox(),plan.boundingBox(),heading.boundingBox(),compare.boundingBox(),
    ]);
    expect(Math.abs(pill!.x+pill!.width/2-viewport!.x-viewport!.width/2)).toBeLessThan(2);
    expect(pill!.y-viewport!.y).toBeLessThan(30);
    expect(pill!.y+pill!.height).toBeLessThan(room!.y);
    expect(room!.y+room!.height).toBeLessThan(switcher!.y);
    await plan.click();
    const map=page.locator('.nv-minimap-pill.is-zoomed .nv-minimap-body');
    await expect(map).toBeVisible();
    await expect.poll(async()=>(await map.boundingBox())!.y).toBeGreaterThan(pill!.y+pill!.height);
    await plan.click();
    await expect(map).toHaveCount(0);
  });
}
