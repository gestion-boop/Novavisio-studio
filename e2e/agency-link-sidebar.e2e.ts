import {expect,test,type Page} from '@playwright/test';

const supabase='https://novastudioe2e.supabase.co';
const projectId='a1111111-1111-4111-8111-111111111111';
const userId='b1111111-1111-4111-8111-111111111111';
const user={id:userId,email:'e2e@example.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};
async function seedSession(page:Page,link?:{projectId:string;revision:number;version:number}){
  await page.context().addInitScript(({user,link})=>{
    if(localStorage.getItem('e2e-initialized'))return;
    localStorage.setItem('e2e-initialized','yes');
    if(link)localStorage.setItem('nvstudio-cloud-link',JSON.stringify(link));
    localStorage.setItem('sb-novastudioe2e-auth-token',JSON.stringify({access_token:'e2e',refresh_token:'e2e',token_type:'bearer',expires_at:4102444800,user}));
  },{user,link});
}

async function panorama(page:Page){
  return await page.evaluate(()=>{
    const image=document.createElement('canvas');
    image.width=1024;image.height=512;
    const ctx=image.getContext('2d')!;
    ctx.fillStyle='#17425c';ctx.fillRect(0,0,1024,512);
    ctx.fillStyle='#edcb85';ctx.fillRect(320,150,150,150);
    return image.toDataURL('image/jpeg');
  });
}

async function importPanoramas(page:Page,image:string){
  const data=Buffer.from(image.split(',')[1],'base64');
  await page.locator('input[type="file"][multiple][accept^="image/jpeg,image/png,image/webp,"][accept*="video/mp4"]').first().setInputFiles(
    ['Entrée','Salon'].map(name=>({name:name+'.jpg',mimeType:'image/jpeg',buffer:data})),
  );
  await expect(page.locator('.panorama canvas').first()).toBeVisible();
}

async function closePreparation(page:Page){
  const prepare=page.getByRole('dialog',{name:'NovaStudio AI'}).getByRole('button',{name:'Fermer',exact:true});
  await expect(prepare).toBeVisible();
  await prepare.click();
}

test('barre de gauche et sélection d’un conseiller sans toucher aux autres réglages',async({page,context})=>{
  test.skip(test.info().project.name!=='Chromium','Panneau large PC');
  await page.setViewportSize({width:1440,height:940});
  await seedSession(page);
  await context.route(supabase+'/**',async route=>{
    const path=new URL(route.request().url()).pathname;
    let json:unknown=[];
    if(path==='/auth/v1/user')json=user;
    if(path.endsWith('/nvstudio_agencies'))json=[
      {id:'agency-a',name:'Agence Test',address:'',region:'',logo_url:''},
      {id:'agency-b',name:'Autre agence',address:'',region:'',logo_url:''}
    ];
    if(path.endsWith('/nvstudio_agents'))json=[
      {id:'a',owner_id:userId,first_name:'Camille',last_name:'Martin',phone:'',info_url:'https://demo-conseiller.vercel.app/infos/',intro_url:''},
      {id:'b',owner_id:userId,first_name:'Claude',last_name:'Sans lien',phone:'',info_url:'',intro_url:''}
    ];
    if(path.endsWith('/nvstudio_agent_details'))json=[
      {agent_id:'a',agency_id:'agency-a',email:'',card_url:''},
      {agent_id:'b',agency_id:'agency-b',email:'',card_url:''}
    ];
    await route.fulfill({json,headers:{'access-control-allow-origin':'*'}});
  });
  await page.goto('/');
  await closePreparation(page);
  const image=await panorama(page);
  await importPanoramas(page,image);
  await page.locator('.visitor-bottom-bar').getByRole('button',{name:'Informations',exact:true}).click();
  const inspector=page.locator('#nv-panorama-inspector');
  const nav=inspector.getByRole('navigation',{name:'Navigation rapide du panneau'});
  await expect(nav.getByRole('button',{name:/Barre/})).toHaveCSS('color','rgb(255, 255, 255)');
  await expect(nav.getByRole('button',{name:/Barre/})).toHaveCSS('border-radius','999px');
  await inspector.getByRole('textbox',{name:'Texte',exact:true}).fill('Texte conservé');
  await inspector.getByRole('button',{name:'Choisir un conseiller de l’annuaire'}).click();
  const agency=inspector.getByRole('combobox',{name:'Agence',exact:true});
  await expect(agency.locator('option')).toHaveText(['Choisir une agence…','Agence Test']);
  await expect(inspector.getByRole('combobox',{name:'Conseiller',exact:true})).toBeDisabled();
  await agency.selectOption('agency-a');
  await inspector.getByRole('combobox',{name:'Conseiller',exact:true}).selectOption('a');
  await inspector.getByRole('button',{name:'Utiliser le lien du conseiller',exact:true}).click();
  await expect(inspector.getByLabel('Ou page web intégrée')).toHaveValue('https://demo-conseiller.vercel.app/infos/');
  await expect(inspector.getByRole('textbox',{name:'Texte',exact:true})).toHaveValue('Texte conservé');
  await page.screenshot({path:'test-results/nova-sidebar.png'});
});
