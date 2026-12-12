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
