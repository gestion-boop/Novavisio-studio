import {expect,test} from '@playwright/test';
import {newProject,type StudioProject} from '../src/storage';

const miozaItem='624b7179-dd97-4f59-9c38-224fe9ae3577';
const token='9'.repeat(64);

for(const viewport of [{width:1280,height:800},{width:375,height:720}]){
  test('Mioza : flèches centrées sous la photo, au-dessus des vignettes ('+viewport.width+' px)',async({page,context})=>{
    await page.setViewportSize(viewport);
    await page.goto('/visitor.html');
    const [panorama,tallPhoto,widePhoto]=await page.evaluate(()=>{
      const draw=(w:number,h:number,color:string)=>{
        const cv=document.createElement('canvas');cv.width=w;cv.height=h;
        const ctx=cv.getContext('2d')!;ctx.fillStyle=color;ctx.fillRect(0,0,w,h);
        return cv.toDataURL('image/jpeg');
      };
      return [draw(1024,512,'#734a35'),draw(550,1100,'#234537'),draw(800,450,'#234563')];
    });
    let currentId=miozaItem;
    await context.route('https://novastudioe2e.supabase.co/rest/v1/rpc/nvstudio_get_share',async route=>{
      const snapshot:StudioProject={...newProject(),name:'Le Mioza',
        scenes:[{id:'p',name:'Entrée',dataUrl:panorama,hotspots:[]}],
        bottomBar:[{id:currentId,type:'photos',title:'Photos',target:'',text:'',url:'',
          photos:[{id:'one',kind:'photo',provider:'local',name:'Affiche',url:'',data:tallPhoto},
            {id:'two',kind:'photo',provider:'local',name:'Menu',url:'',data:widePhoto}]}]};
      await route.fulfill({json:{status:'ok',permanent:true,snapshot},headers:{'access-control-allow-origin':'*'}});
    });
    const check=async(centered:boolean)=>{
      await page.goto('/share.html?t='+token);
      const intro=page.getByRole('button',{name:/Sans le son/i});
      if(await intro.isVisible())await intro.click();
      await page.getByRole('button',{name:'Photos',exact:true}).click();
      const dlg=page.getByRole('dialog',{name:'Photos'});
      await dlg.getByRole('button',{name:'Affiche',exact:true}).click();
      const viewer=dlg.locator('.nv-pg-viewer');
      const prev=viewer.getByRole('button',{name:'Précédent',exact:true}),next=viewer.getByRole('button',{name:'Suivant',exact:true});
      await expect(next).toBeVisible();
      const galleryImg=viewer.locator('figure img');
      await expect(galleryImg).toBeVisible();
      await expect.poll(()=>galleryImg.evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth>0)).toBe(true);
      await page.waitForTimeout(500);
      const [left,right,img,thumbs]=await Promise.all([prev.boundingBox(),next.boundingBox(),galleryImg.boundingBox(),viewer.locator('.nv-pg-strip').boundingBox()]);
      expect(right!.x).toBeGreaterThan(left!.x);
      if(centered){
        expect(left!.width).toBeGreaterThanOrEqual(44);
        expect(right!.x-left!.x-left!.width).toBeLessThan(16);
        expect(Math.abs((left!.x+right!.x+right!.width)/2-viewport.width/2)).toBeLessThan(4);
        expect(left!.y).toBeGreaterThanOrEqual(img!.y+img!.height-1);
        expect(left!.y+left!.height).toBeLessThanOrEqual(thumbs!.y+1);
      }else{
        expect(right!.x-left!.x-left!.width).toBeGreaterThan(100);
      }
      await next.click();await expect(galleryImg).toHaveAttribute('alt','Menu');
      await page.keyboard.press('ArrowLeft');await expect(galleryImg).toHaveAttribute('alt','Affiche');
      await viewer.locator('.nv-pg-strip').getByRole('button',{name:'Menu',exact:true}).click();
      await expect(galleryImg).toHaveAttribute('alt','Menu');
      if(centered)await viewer.getByRole('button',{name:'Retour à la galerie'}).click();
      else await page.keyboard.press('Escape');
      await expect(viewer).toHaveCount(0);
    };
    await check(true);
    currentId='other-gallery';
    await check(false);
  });
}
