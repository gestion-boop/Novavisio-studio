import {readFileSync} from 'node:fs';
import {expect,test,type Page} from '@playwright/test';
import {newProject,type StudioProject} from '../src/storage';

const origin='https://novastudioe2e.supabase.co';
const user={id:'a1111111-1111-4111-8111-111111111111',email:'demo@example.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};
const projectId='b2222222-2222-4222-8222-222222222222';
async function importVisit(page:Page){
  await page.goto('/visitor.html');
  const media=await page.evaluate(()=>{
    const c=document.createElement('canvas');c.width=1024;c.height=512;
    const ctx=c.getContext('2d')!;ctx.fillStyle='#317a84';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#fcc772';ctx.fillRect(0,0,290,360);
    return c.toDataURL('image/jpeg');
  });
  const scene=(id:string,name:string)=>({id,name,dataUrl:media,hotspots:[]});
  const project:StudioProject={...newProject(),name:'Figurotta · Brouillon test',preparationComplete:true,scenes:[scene('tipi','Tipi'),scene('cabane','Cabane')],
    spaces:[{id:'visite-tipi',name:'Espace Tipi',sceneIds:['tipi'],barUrls:{info:'https://example.com/tipi'}}],
    bottomBar:[{id:'info',type:'information',title:'Informations',text:'Fiche originale',target:'',url:''}]};
  await page.evaluate(async snapshot=>{
    const db=await new Promise<IDBDatabase>((resolve,reject)=>{
      const req=indexedDB.open('novavisio-studio-v1',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('projects');
      req.onerror=()=>reject(req.error);req.onsuccess=()=>resolve(req.result);
    });
    await new Promise<void>((resolve,reject)=>{
      const tx=db.transaction('projects','readwrite');
      tx.objectStore('projects').put(snapshot,'current');
      tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);
    });
    db.close();
  },project);
  await page.goto('/');
  await expect(page.getByRole('textbox',{name:'Nom du projet'})).toHaveValue(project.name,{timeout:15000});
  const welcome=page.getByRole('status',{name:'Depuis ta dernière visite'});
  if(await welcome.isVisible())await welcome.getByRole('button',{name:'OK',exact:true}).click();
}
async function requestCopy(page:Page){
  const drawer=page.locator('#nv-workspace-spaces');
  const copy=drawer.getByRole('button',{name:'Dupliquer l’espace Espace Tipi',exact:true});
  if(!await copy.isVisible()){
    await page.locator('button[title="Tous les outils de configuration"]').press('Enter');
    await page.locator('[data-tool-key="spaces"] button').press('Enter');
  }
  await expect(copy).toBeVisible();
  await copy.click();
  const dialog=page.getByRole('dialog',{name:'Dupliquer l’espace',exact:true});
  await expect(dialog).toContainText('visite indépendante');
  await dialog.getByRole('textbox',{name:'Nom du nouveau brouillon'}).fill('Tipi · Livret d’accueil');
  return dialog;
}

test('barre Espaces : télécharge une visite indépendante sans changer le projet',async({page,context})=>{
  test.setTimeout(80000);
  await page.setViewportSize({width:1440,height:940});
  await context.route(origin+'/**',route=>route.abort());
  await importVisit(page);
  const dialog=await requestCopy(page);
  const download=page.waitForEvent('download');
  await dialog.getByRole('button',{name:'Télécharger une copie'}).click();
  const file=await download;
  expect(file.suggestedFilename()).toMatch(/\.nvstudio\.json$/);
  const copy=JSON.parse(readFileSync((await file.path())!,'utf8')) as StudioProject;
  expect(copy.name).toBe('Tipi · Livret d’accueil');
  expect(copy.scenes.map(s=>s.name)).toEqual(['Tipi']);
  expect(copy.scenes[0].id).not.toBe('tipi');
  expect(copy.bottomBar[0].url).toBe('https://example.com/tipi');
  expect(copy.spaces).toEqual([]);
  await expect(dialog.getByRole('status')).toContainText('aucun lien n’a été publié');
  await dialog.getByRole('button',{name:'Fermer',exact:true}).last().click();
  await expect(page.getByRole('textbox',{name:'Nom du projet'})).toHaveValue('Figurotta · Brouillon test');
  await expect(page.locator('#nv-workspace-spaces').getByRole('tab',{name:/Espace Tipi/})).toBeVisible();
});

test('barre Espaces : un brouillon Cloud est créé sans publication ou changement de projet',async({page,context})=>{
  test.setTimeout(80000);
  await page.setViewportSize({width:1440,height:940});
  await page.addInitScript(({user})=>{
    if(!localStorage.getItem('e2e-space-session')){
      localStorage.setItem('e2e-space-session','yes');
      localStorage.setItem('sb-novastudioe2e-auth-token',JSON.stringify({access_token:'e2e',refresh_token:'e2e',token_type:'bearer',expires_at:4102444800,user}));
    }
  },{user});
  let inserts=0;let saved:Record<string,unknown>|undefined;const published:string[]=[];
  await context.route(origin+'/**',async route=>{
    const url=new URL(route.request().url()),path=url.pathname,method=route.request().method();
    let json:unknown=[];
    if(path==='/auth/v1/user')json=user;
    if(path.endsWith('/nvstudio_projects')&&method==='POST'){inserts++;json={id:projectId};}
    if(path.endsWith('/nvstudio_save_working')){
      saved=route.request().postDataJSON();json={version:1};
    }
    if(path.startsWith('/storage/v1/object/'))json={Key:path};
    if(method==='POST'&&/nvstudio_(?:publish|refresh|(?:create_)?share|revisions)/.test(path))published.push(path);
    await route.fulfill({json,headers:{'access-control-allow-origin':'*'}});
  });
  await importVisit(page);
  const previous=await page.evaluate(()=>localStorage.getItem('nvstudio-cloud-link'));
  const dialog=await requestCopy(page);
  await dialog.getByRole('button',{name:'Créer le brouillon privé'}).click();
  await expect(dialog.getByRole('status')).toContainText('Nouveau brouillon privé',{timeout:20000});
  expect(inserts).toBe(1);
  expect(saved).toMatchObject({p_project:projectId,p_expected:0,p_name:'Tipi · Livret d’accueil',
    p_snapshot:{spaces:[],bottomBar:[{url:'https://example.com/tipi'}]}});
  expect((saved?.p_snapshot as StudioProject).scenes[0].dataUrl).toContain('nvmedia:'+user.id+'/'+projectId+'/');
  expect(published).toEqual([]);
  const after=await page.evaluate(()=>localStorage.getItem('nvstudio-cloud-link'));
  expect(after).toBe(previous);
  await dialog.getByRole('button',{name:'Fermer',exact:true}).last().click();
  await expect(page.getByRole('textbox',{name:'Nom du projet'})).toHaveValue('Figurotta · Brouillon test');
});
