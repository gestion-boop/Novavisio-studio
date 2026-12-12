import {expect,test} from '@playwright/test';

test('Mes projets Cloud : recherche par espace, filtres, regroupement et actions',async({page,context})=>{
  const origin='https://novastudioe2e.supabase.co';
  const user={id:'b1111111-1111-4111-8111-111111111111',email:'e2e@example.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};
  const owned=[
    {id:'p1',name:'Figurotta - Cottage',owner_id:user.id,working_version:1,created_at:'2026-12-10T00:00:00Z'},
    {id:'p2',name:'Figurotta - Accueil',owner_id:user.id,working_version:1,created_at:'2026-12-09T00:00:00Z'},
  ];
  const shared={id:'p3',name:'Narbo Via',owner_id:'other',working_version:1,created_at:'2026-12-08T00:00:00Z'};
  let writes=0;
  await context.addInitScript(user=>localStorage.setItem('sb-novastudioe2e-auth-token',JSON.stringify({access_token:'e2e',refresh_token:'e2e',token_type:'bearer',expires_at:4102444800,user})),user);
  await context.route(origin+'/**',async route=>{
    const url=new URL(route.request().url()),path=url.pathname, selected=url.searchParams;
    let json:unknown=[];
    if(path==='/auth/v1/user')json=user;
    if(path.endsWith('/nvstudio_members'))json=selected.has('email')?[{project_id:'p3'}]:[];
    if(path.endsWith('/nvstudio_projects'))json=selected.has('owner_id')?owned:[shared];
    if(path.endsWith('/nvstudio_project_spaces'))json=[{project_id:'p1',space_id:'s1',name:'Terrasse ombragée',panorama_count:2}];
    if(path.endsWith('/nvstudio_project_stats'))json=[{project_id:'p1',scenes:8,spaces:1}];
    if(path.endsWith('/nvstudio_publications'))json=[{project_id:'p1'}];
    if(/save|delete|publish$/.test(path))writes++;
    await route.fulfill({json,headers:{'access-control-allow-origin':'*'}});
  });
  await page.goto('/');
  const prep=page.getByRole('dialog',{name:'NovaStudio AI'}).getByRole('button',{name:'Fermer',exact:true});
  await expect(prep).toBeVisible(); await prep.click();
  const cloud=page.getByRole('button',{name:'Cloud',exact:true});
  if(!(await cloud.first().isVisible()))await page.locator('.nv-menu-trigger').filter({hasText:'Cloud'}).evaluate((b:HTMLButtonElement)=>b.click());
  else await cloud.first().click();
  const dialog=page.getByRole('dialog',{name:/Mes projets Cloud/});
  await expect(dialog.getByText('Figurotta - Cottage',{exact:true})).toBeVisible();
  await expect(dialog.getByRole('button',{name:'Modifier le titre : Figurotta - Cottage'})).toBeVisible();
  await expect(page.locator('.nv-welcome')).toBeHidden();
  await page.screenshot({path:'test-results/cloud-panel-layout.png'});
  const search=dialog.getByRole('searchbox');
  await search.fill('terrasse ombragee');
  await expect(dialog.getByText('Figurotta - Cottage',{exact:true})).toBeVisible();
  await expect(dialog.getByText('Figurotta - Accueil',{exact:true})).toHaveCount(0);
  await search.clear();
  const group=dialog.getByRole('button',{name:/Figurotta.*2 projets/});
  await group.click();
  await expect(group).toHaveAttribute('aria-expanded','false');
  await group.click();
  await expect(dialog.getByText('Figurotta - Accueil',{exact:true})).toBeVisible();
  await dialog.getByRole('button',{name:/Partagées avec moi/}).click();
  await expect(dialog.getByText('Narbo Via',{exact:true})).toBeVisible();
  await expect(dialog.getByRole('button',{name:'Modifier le titre : Narbo Via'})).toHaveCount(0);
  await expect(dialog.getByRole('button',{name:/Plus d’actions pour Narbo Via/})).toHaveCount(0);
  await dialog.getByRole('button',{name:/Liens publics actifs/}).click();
  const actions=dialog.getByRole('button',{name:'Plus d’actions pour Figurotta - Cottage'});
  await actions.click();
  await expect(dialog.getByRole('menuitem',{name:'Supprimer…'})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(actions).toHaveAttribute('aria-expanded','false');
  const settings=dialog.getByRole('button',{name:/Réglages Cloud/});
  await expect(settings).toHaveAttribute('aria-expanded','false');
  await settings.click();
  await expect(dialog.getByText('Toujours écraser la version précédente',{exact:true})).toBeVisible();
  await page.screenshot({path:'test-results/cloud-panel.png'});
  await dialog.getByRole('button',{name:'Fermer Mes projets Cloud'}).click();
  await expect(dialog).toHaveCount(0);
  expect(writes).toBe(0);
});
