import {expect,test,type Page} from '@playwright/test';

const zone=[
  {yaw:6.14,pitch:0.14},{yaw:0.14,pitch:0.14},
  {yaw:0.14,pitch:-0.14},{yaw:6.14,pitch:-0.14},
];

async function openPublishedTour(page:Page){
  await page.goto('/version.json');
  const dataUrl=await page.evaluate(()=>{
    const canvas=document.createElement('canvas');
    canvas.width=1024;canvas.height=512;
    const ctx=canvas.getContext('2d')!;
    ctx.fillStyle='#9ac5d1';ctx.fillRect(0,0,1024,512);
    ctx.fillStyle='#709553';ctx.fillRect(0,256,1024,256);
    return canvas.toDataURL('image/jpeg');
  });
  const scene={id:'exterior',name:'Extérieur',dataUrl,hotspots:[],ambientButterflies:true,ambientBirds:true,flightZones:{butterflies:zone,birds:zone}};
  const snapshot={version:1,name:'Test des effets',preparationComplete:true,scenes:[scene],icons:[],audioTracks:[],bottomBar:[],introEnabled:false,introUrl:'',introDuration:6,barStyle:{background:'#112334',outline:'#355055',button:'#275377',buttonOutline:'#97bbff',icon:'#ffffff',outlineWidth:2,buttonOutlineWidth:1,roundness:60}};
  await page.route('https://novastudioe2e.supabase.co/**',route=>
    route.request().url().includes('nvstudio_get_share')?route.fulfill({json:{status:'ok',permanent:true,snapshot}}):route.abort());
  await page.goto('/share.html?t='+'a'.repeat(64));
  await expect(page.locator('.tour-panorama canvas').first()).toBeVisible();
}

async function checkEffects(page:Page,butterflies:number,birds:number){
  const butterfly=page.locator('.tour-panorama .nv-panorama-butterflies');
  const flock=page.locator('.tour-panorama .nv-panorama-birds');
  await expect(butterfly.locator('.nv-butterfly-trajectory')).toHaveCount(butterflies);
  await expect(flock.locator('.nv-bird-trajectory')).toHaveCount(birds);
  for(const layer of [butterfly,flock]){
    await expect(layer).toBeVisible();
    await expect(layer).toHaveCSS('clip-path',/^polygon\(/);
    await expect(layer).toHaveCSS('pointer-events','none');
    await expect.poll(()=>layer.locator(':scope > div').first().evaluate(el=>Number(getComputedStyle(el).opacity))).toBeGreaterThan(0.2);
  }
  await expect(page.locator('.nv-flight-guides')).toHaveCount(0);
}

test('la visite tactile anime les zones avec moins de sprites et respecte la réduction des animations',async({browser})=>{
  const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:3});
  try{
    const page=await ctx.newPage();
    await openPublishedTour(page);
    expect(await page.evaluate(()=>matchMedia('(pointer: coarse)').matches)).toBe(true);
    await checkEffects(page,1,2);
    await page.emulateMedia({reducedMotion:'reduce'});
    await expect(page.locator('.tour-panorama .nv-flight-bounded')).toHaveCount(0);
    await page.emulateMedia({reducedMotion:'no-preference'});
    await checkEffects(page,1,2);
  }finally{await ctx.close();}
});

test('la visite sur ordinateur conserve les deux papillons et quatre oiseaux',async({browser})=>{
  const ctx=await browser.newContext({viewport:{width:1440,height:900},isMobile:false,hasTouch:false});
  try{
    const page=await ctx.newPage();
    await openPublishedTour(page);
    await checkEffects(page,2,4);
  }finally{await ctx.close();}
});
