import {writeFileSync} from 'node:fs';
import {expect,test} from '@playwright/test';

test('la création intelligente accepte 40 Mo par panorama et refuse au-delà',async({page,context},info)=>{
  await context.route('https://novastudioe2e.supabase.co/**',route=>route.fulfill({json:[]}));
  await page.goto('/');
  const wizard=page.getByRole('dialog',{name:'NovaStudio AI'});
  await wizard.getByRole('button',{name:/Sans site : saisie rapide/}).click();
  await wizard.getByPlaceholder(/Le Mas des Oliviers/).fill('Test limite panoramas');
  await wizard.getByRole('button',{name:/Préparer la visite/}).click();
  for(let i=0;i<2;i++)await wizard.getByRole('button',{name:/^Suivant/}).click();
  const data=await page.evaluate(()=>{
    const canvas=document.createElement('canvas');
    canvas.width=1024;canvas.height=512;
    return canvas.toDataURL('image/jpeg').split(',')[1];
  });
  const image=Buffer.from(data,'base64');
  const limit=40*1024*1024;
  const accepted=info.outputPath('Panorama.jpg');
  const rejected=info.outputPath('Trop lourd.jpg');
  const padded=Buffer.alloc(limit+1);
  image.copy(padded);
  writeFileSync(accepted,padded.subarray(0,limit));
  writeFileSync(rejected,padded);
  const input=wizard.locator('input[type=file][multiple]').first();
  await input.setInputFiles(rejected);
  await expect(wizard.getByRole('alert')).toContainText('dépasse 40 Mo');
  await input.setInputFiles(accepted);
  await expect(wizard.getByLabel('Nom du panorama')).toHaveValue('Panorama');
  await expect(wizard.getByRole('alert')).toHaveCount(0);
  expect(await wizard.locator('.nv-ai-media-list img').evaluate((img:HTMLImageElement)=>img.src.length)).toBeLessThan(image.length*5);
});
