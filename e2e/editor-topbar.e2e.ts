import {expect,test} from '@playwright/test';

test('la barre supérieure reste utilisable avec des commandes rondes sans texte visible',async({page})=>{
  await page.setViewportSize({width:1280,height:800});
  await page.goto('/');
  await page.getByRole('dialog',{name:'NovaStudio AI'}).getByRole('button',{name:'Fermer',exact:true}).click();
  const top=page.locator('.topbar.nv-topbar-v3');
  for(const name of ['Ouvrir le menu de navigation','Éditer','Aperçu','Mode nuit de l’éditeur','Capture annotée']){
    const b=top.getByRole('button',{name,exact:true});
    await expect(b).toBeVisible();
    await expect(b).toHaveCSS('border-radius','50%');
    await expect(b).toHaveCSS('width','42px');
    await expect(b).toHaveCSS('height','42px');
    await expect(b).toHaveCSS('font-size','0px');
  }
  await expect(top.getByRole('textbox',{name:'Nom du projet'})).toBeVisible();
  expect(await top.evaluate(node=>node.scrollWidth<=node.clientWidth)).toBe(true);
  await top.getByRole('button',{name:'Ouvrir le menu de navigation'}).click();
  await expect(top.getByRole('navigation',{name:'Navigation NovaStudio'})).toBeVisible();
});

test('le mode actif reste identifiable sans survol et suit la sélection',async({page,context})=>{
  await page.setViewportSize({width:1440,height:940});
  await context.route('https://novastudioe2e.supabase.co/**',route=>route.fulfill({json:[]}));
  await page.goto('/');
  await page.getByRole('dialog',{name:'NovaStudio AI'}).getByRole('button',{name:'Fermer',exact:true}).click();
  const top=page.locator('.topbar.nv-topbar-v3');
  const edit=top.getByRole('button',{name:'Éditer',exact:true});
  const preview=top.getByRole('button',{name:'Aperçu',exact:true});
  const tablet=top.getByRole('button',{name:/^Aperçu tablette/i});
  await expect(edit).toHaveAttribute('aria-pressed','true');
  await expect(edit).toHaveCSS('background-color','rgb(231, 243, 244)');
  await expect(edit).toHaveCSS('color','rgb(21, 61, 71)');
  await expect(edit).toHaveCSS('box-shadow',/rgb\(47, 121, 134\)/);
  await expect(preview).toHaveCSS('background-color','rgb(255, 255, 255)');
  await top.getByRole('button',{name:'Mode nuit de l’éditeur'}).click();
  await preview.hover();
  await expect(edit).toHaveCSS('background-color','rgb(109, 224, 227)');
  await expect(edit).toHaveCSS('color','rgb(9, 40, 50)');
  await expect(preview).toHaveCSS('background-color','rgb(21, 35, 43)');
  await tablet.click();
  await page.mouse.move(10,240);
  await expect(edit).toHaveAttribute('aria-pressed','false');
  await expect(preview).toHaveAttribute('aria-pressed','true');
  await expect(preview).toHaveCSS('background-color','rgb(109, 224, 227)');
  await expect(tablet).toHaveCSS('background-color','rgb(109, 224, 227)');
  await edit.click();
  await expect(preview).toHaveAttribute('aria-pressed','false');
  await expect(edit).toHaveCSS('background-color','rgb(109, 224, 227)');
});
