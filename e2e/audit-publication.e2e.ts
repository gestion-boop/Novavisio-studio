import {expect,test} from '@playwright/test';
import {newProject,type StudioProject} from '../src/storage';
const host='https://novastudioe2e.supabase.co';
test('une sauvegarde Cloud laisse les publications et révisions publiques intactes',async({page,context})=>{
  test.setTimeout(80000);
  const user={id:'b1111111-1111-4111-8111-111111111111',email:'audit@example.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};
  const projectId='a1111111-1111-4111-8111-111111111111';
  let snapshot:StudioProject;let version=3,publishes=0,revisions=0,saves=0;
  await page.context().addInitScript(({user,projectId})=>{
    if(localStorage.getItem('audit-init'))return;
    localStorage.setItem('audit-init','1');
    localStorage.setItem('nvstudio-autopublish','1'); // préférence historique qui ne doit plus agir
    localStorage.setItem('nvstudio-cloud-link',JSON.stringify({projectId,revision:7,version:3}));
    localStorage.setItem('sb-novastudioe2e-auth-token',JSON.stringify({access_token:'e2e',refresh_token:'e2e',token_type:'bearer',expires_at:4102444800,user}));
  },{user,projectId});
  await context.route(host+'/**',async route=>{
    const url=new URL(route.request().url()),path=url.pathname;let result:unknown=[];
    if(path==='/auth/v1/user')result=user;
    if(path.endsWith('/nvstudio_projects')){
      const select=url.searchParams.get('select');result=select==='name'?[{name:snapshot.name}]:select==='working,working_version'?[{working:snapshot,working_version:version}]:[{working_version:version}];
    }
    if(path.endsWith('/nvstudio_revisions'))result=[{revision:7}];
    if(path.endsWith('/nvstudio_write_state'))result={canWrite:true,holderEmail:user.email,participants:[]};
    if(path.endsWith('/nvstudio_save_working')){saves++;version++;result={version};}
    if(path.endsWith('/nvstudio_add_revision'))revisions++;
    if(path.endsWith('/nvstudio_publish'))publishes++;
    if(path.endsWith('/nvstudio_publications'))result=[{token:'a'.repeat(64),published_revision:7,published_at:'2026-01-01T10:00:00Z',revoked_at:null}];
    await route.fulfill({json:result,headers:{'access-control-allow-origin':'*'}});
  });
  await page.goto('/visitor.html');
  const media=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=768;c.height=384;const ctx=c.getContext('2d')!;ctx.fillStyle='#267656';ctx.fillRect(0,0,768,384);return c.toDataURL('image/jpeg');});
  snapshot={...newProject(),name:'Audit sauvegarde',preparationComplete:true,introEnabled:false,bottomBar:[],scenes:[{id:'p1',name:'Entrée',dataUrl:media,hotspots:[]}]};
  await page.goto('/');
  const field=page.getByRole('textbox',{name:'Nom du projet'});await expect(field).toHaveValue(snapshot.name,{timeout:20000});
  const welcome=page.getByRole('status',{name:'Depuis ta dernière visite'});if(await welcome.isVisible())await welcome.getByRole('button',{name:'OK',exact:true}).press('Enter');
  // Mark the current project as dirty by changing the name with an explicitly accepted same-project guard.
  await field.fill('Audit sauvegarde modifiée');
  await page.keyboard.press('Control+s');
  const confirm=page.getByRole('alertdialog').getByRole('button',{name:'Confirmer',exact:true});await expect(confirm).toBeVisible({timeout:15000});await confirm.press('Enter');
  await expect.poll(()=>saves,{timeout:25000}).toBeGreaterThan(0);
  expect(publishes).toBe(0);expect(revisions).toBe(0);
});
