import {expect,test} from '@playwright/test';

test('le thème de l’éditeur est mémorisé sans s’appliquer au lecteur visiteur',async({page,context})=>{
  await page.setViewportSize({width:1440,height:940});
  await context.route('https://novastudioe2e.supabase.co/**',route=>route.fulfill({json:[]}));
  await page.goto('/');
  const wizard=page.getByRole('dialog',{name:'NovaStudio AI'});
  await expect(wizard).toBeVisible();
  await expect(wizard.locator('.nv-ai-body')).toHaveCSS('background-color','rgb(255, 255, 255)');
  await wizard.getByRole('button',{name:'Fermer',exact:true}).click();
  const top=page.locator('.topbar.nv-topbar-v3');
  const theme=page.getByRole('button',{name:'Mode nuit de l’éditeur'});
  await expect(theme).toHaveAttribute('aria-pressed','false');
  await expect(top).toHaveCSS('background-color','rgb(255, 255, 255)');
  await theme.click();
  await expect(theme).toHaveAttribute('aria-pressed','true');
  await expect(top).toHaveCSS('background-color','rgb(21, 35, 43)');
  await page.reload();
  await expect(wizard).toBeVisible();
  await expect(wizard.locator('.nv-ai-body')).toHaveCSS('background-color','rgb(21, 35, 43)');
  await expect(wizard.locator('.nv-ai-body')).toHaveCSS('color','rgb(232, 244, 246)');
  await wizard.getByRole('button',{name:'Fermer',exact:true}).click();
  await expect(theme).toHaveAttribute('aria-pressed','true');
  const visitor=await context.newPage();
  await visitor.goto('/visitor.html');
  await expect(visitor.locator('html')).not.toHaveAttribute('data-nv-editor-theme','night');
  await theme.click();
  await expect(top).toHaveCSS('background-color','rgb(255, 255, 255)');
});
