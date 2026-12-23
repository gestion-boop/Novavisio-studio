import {expect,test} from '@playwright/test';
import {newProject,type StudioProject} from '../src/storage';
const host='https://novastudioe2e.supabase.co';
const masterA='a1111111-1111-4111-8111-111111111111',masterB='a2222222-2222-4222-8222-222222222222';
const childA='b1111111-1111-4111-8111-111111111111',childB='b2222222-2222-4222-8222-222222222222',childC='b3333333-3333-4333-8333-333333333333';
const tokenA='a'.repeat(64),tokenB='b'.repeat(64),tokenC='c'.repeat(64);
const user={id:'c1111111-1111-4111-8111-111111111111',email:'scope@example.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};
test('permanent links are stable after slow and failed checks, with no writes or scope confusion',async({page,context})=>{
  test.setTimeout(170000);await page.setViewportSize({width:1440,height:940});
  let master=masterA;let drafts:Record<string,StudioProject>={};let writes:string[]=[];let readGate:Promise<void>|null=null;let releaseRead:(()=>void)|null=null;let failReadOnce=false;let reads=0;
  const bindings=[{masterId:masterA,spaceId:'copied',child:childA,token:tokenA},{masterId:masterA,spaceId:'second',child:childB,token:tokenB},{masterId:masterB,spaceId:'copied',child:childC,token:tokenC}];
  await page.addInitScript(({user,masterA,childB})=>{
    if(localStorage.getItem('scope-session'))return;
    localStorage.setItem('scope-session','yes');
    localStorage.setItem('nvstudio-cloud-link',JSON.stringify({projectId:masterA,revision:7,version:3}));
    // This global legacy key is deliberately wrong for both copied spaces.
    localStorage.setItem('nvstudio-space-cloud-v1:public:copied',JSON.stringify({projectId:childB,revision:7}));
    localStorage.setItem('sb-novastudioe2e-auth-token',JSON.stringify({access_token:'e2e',refresh_token:'e2e',token_type:'bearer',expires_at:4102444800,user}));
  },{user,masterA,childB});
  await context.route(host+'/**',async route=>{
    const url=new URL(route.request().url()),path=url.pathname,method=route.request().method();
    let result:unknown=[];const id=url.searchParams.get('project_id')?.replace(/^eq\./,'')??'';
    const select=url.searchParams.get('select')??'';
    if(path==='/auth/v1/user')result=user;
    if(path.endsWith('/nvstudio_projects')){
      const projectId=url.searchParams.get('id')?.replace(/^eq\./,'')??master;
      result=select==='name'?[{name:drafts[projectId]?.name}]:select==='working,working_version'?[{working:drafts[projectId],working_version:3}]:[{working_version:3}];
    }
    if(path.endsWith('/nvstudio_revisions')){
      const condition=url.searchParams.get('snapshot');
      if(condition?.startsWith('cs.'))throw Error('Broad JSON scan forbidden');
      else if(select.includes('scope:snapshot'))result=bindings.filter(b=>b.child===id).map(b=>({scope:{masterId:b.masterId,spaceId:b.spaceId}}));
      else result=[{revision:7}];
    }
    if(path.endsWith('/nvstudio_find_public_scope')){const scope=route.request().postDataJSON();result=bindings.filter(b=>b.masterId===scope.p_master&&b.spaceId===scope.p_space).map(b=>({child_project_id:b.child,latest_revision:7,latest_master_id:b.masterId,latest_space_id:b.spaceId}));}
    if(path.endsWith('/nvstudio_publications')){reads++;if(readGate)await readGate;if(failReadOnce){failReadOnce=false;await route.fulfill({status:403,json:{message:'Lecture momentanément impossible'},headers:{'access-control-allow-origin':'*'}});return;}result=bindings.filter(b=>b.child===id).map(b=>({token:b.token,published_revision:7,published_at:'2026-01-01T10:00:00Z',revoked_at:null}));}
    if(path.endsWith('/nvstudio_write_state'))result={canWrite:true,holderEmail:user.email,participants:[]};
    if(method==='POST'&&/nvstudio_(?:publish|add_revision|create_share|save_working)/.test(path))writes.push(path);
    await route.fulfill({json:result,headers:{'access-control-allow-origin':'*'}});
  });
  await page.goto('/visitor.html');
  const media=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=768;c.height=384;const ctx=c.getContext('2d')!;ctx.fillStyle='#267656';ctx.fillRect(0,0,768,384);return c.toDataURL('image/jpeg');});
  const scenes=[{id:'p1',name:'Intérieur',dataUrl:media,hotspots:[]},{id:'p2',name:'Entrée',dataUrl:media,hotspots:[]}];
  drafts={
    [masterA]:{...newProject(),name:'Projet A',preparationComplete:true,introEnabled:false,bottomBar:[],scenes,spaces:[{id:'copied',name:'Novatour',sceneIds:['p1']},{id:'second',name:'Livret',sceneIds:['p2']}]},
    [masterB]:{...newProject(),name:'Projet B',preparationComplete:true,introEnabled:false,bottomBar:[],scenes,spaces:[{id:'copied',name:'Novatour',sceneIds:['p1']}]}
  };
  const open=async(name:string)=>{
    await page.goto('/');
    await expect(page.getByRole('textbox',{name:'Nom du projet'})).toHaveValue(name,{timeout:25000});
    const welcome=page.getByRole('status',{name:'Depuis ta dernière visite'});if(await welcome.isVisible())await welcome.getByRole('button',{name:'OK',exact:true}).click();
  };
  const checkLink=async(name:string,token:string,fail=false)=>{
    const drawer=page.locator('#nv-workspace-spaces');
    const tab=drawer.getByRole('tab',{name:new RegExp(name)});
    if(!await tab.isVisible()){
      await page.getByRole('button',{name:'Outils',exact:true}).first().click();
      await page.locator('[data-tool-key="spaces"] button').press('Enter');
    }
    await tab.click();
    const priorReads=reads;readGate=new Promise<void>(resolve=>{releaseRead=resolve;});failReadOnce=fail;
    await page.getByRole('button',{name:'Partager',exact:true}).click();
    await page.getByRole('menuitem',{name:'🔗 Partage',exact:true}).click();
    const modal=page.getByRole('dialog',{name:'Partage de la visite'});
    await expect(modal.locator('.nv-share-state-title')).toContainText('Vérification en cours');
    await expect.poll(()=>reads,{timeout:20000}).toBeGreaterThan(priorReads);
    await expect(modal.locator('.nv-share-state-title')).toContainText('Vérification en cours');
    await expect(modal.getByRole('button',{name:'Publier la visite',exact:true})).toBeDisabled();
    await expect(modal.getByRole('button',{name:/Créer le lien temporaire/})).toBeDisabled();
    await expect(modal.getByRole('textbox',{name:'Lien permanent (cliquer pour tout sélectionner)'})).toHaveCount(0);
    releaseRead?.();readGate=null;
    if(fail){await expect(modal.locator('.nv-share-state-title')).toContainText('État non vérifié');await expect(modal.getByRole('button',{name:'Publier la visite',exact:true})).toBeDisabled();await expect(modal.getByRole('button',{name:/Créer le lien temporaire/})).toBeDisabled();await modal.getByRole('button',{name:'Réessayer la vérification'}).click();}
    await expect(modal.getByRole('textbox',{name:'Lien permanent (cliquer pour tout sélectionner)'})).toContainText(token,{timeout:20000});
    await expect(modal.locator('.nv-share-state-title')).toContainText('Publiée');
    await modal.getByRole('button',{name:'Fermer le partage'}).click();
  };
  await open('Projet A');
  await checkLink('Novatour',tokenA);
  await checkLink('Novatour',tokenA,true);
  await checkLink('Livret',tokenB);
  master=masterB;
  await page.evaluate(id=>localStorage.setItem('nvstudio-cloud-link',JSON.stringify({projectId:id,revision:7,version:3})),masterB);
  await open('Projet B');
  await checkLink('Novatour',tokenC);
  expect(writes).toEqual([]);
});
