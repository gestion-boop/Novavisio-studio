import {expect,test} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {newProject,type StudioProject} from '../src/storage';
import {authFixtureEnv,ownerJwt} from '../tests/fixtures/pilotAuth';
import {createPilotOwnerHandler} from '../api/_novaai-pilot-owner.js';
const host='https://novastudioe2e.supabase.co';
for(const isOwner of [true,false])test('menu atelier '+(isOwner?'owner':'non-owner'),async({page,context})=>{
 test.setTimeout(120000);await page.setViewportSize({width:1440,height:940});
 const user={id:isOwner?authFixtureEnv.NOVAGEN_DIRECTORY_OWNER_ID:'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',email:'fixture@example.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};
 let writes:string[]=[],checks=0;
 await page.addInitScript(({user,ownerJwt})=>{if(localStorage.getItem('pilot-seed'))return;localStorage.setItem('pilot-seed','1');localStorage.setItem('sb-novastudioe2e-auth-token',JSON.stringify({access_token:ownerJwt,refresh_token:'fixture-refresh',token_type:'bearer',expires_at:4102444800,user}));},{user,ownerJwt});
 await context.route(host+'/**',async route=>{
  const path=new URL(route.request().url()).pathname,method=route.request().method();
  const headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'authorization,apikey,content-type,x-client-info,x-supabase-api-version'};
  if(method==='OPTIONS')return route.fulfill({status:204,headers});
  if(path==='/auth/v1/user')return route.fulfill({json:user,headers});
  if(method!=='GET')writes.push(path);
  return route.fulfill({json:[],headers});
 });
 const h=createPilotOwnerHandler({env:{...authFixtureEnv,NOVAAI_PILOT_MENU_READY:'1',VERCEL_ENV:'production',VERCEL_GIT_COMMIT_REF:'main'},authFetcher:async()=>new Response(JSON.stringify(user),{headers:{'Content-Type':'application/json'}})});
 await page.route(/\/api\/agent\/health\?novaai-pilot=1$/,async route=>{checks++;let status=500,value:unknown;await h({method:'GET',headers:{host:'novavisio-studio.vercel.app',origin:'https://novavisio-studio.vercel.app','sec-fetch-site':'same-origin',authorization:route.request().headers().authorization}},{setHeader(){},status(s:number){status=s;return {json(v:unknown){value=v;}}}});return route.fulfill({status,json:value});});
 await page.goto('/visitor.html');await expect(page.getByRole('button',{name:'Ouvrir NovaAI',exact:true})).toHaveCount(0);
 const media=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=768;c.height=384;return c.toDataURL('image/jpeg');});
 const p:StudioProject={...newProject(),name:'Original local main',preparationComplete:true,publicScope:{masterId:'m',spaceId:'s'},scenes:[{id:'p1',name:'Pièce',dataUrl:media,hotspots:[]}]};
 await page.evaluate(async snapshot=>{const db=await new Promise<IDBDatabase>((ok,fail)=>{const r=indexedDB.open('novavisio-studio-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('projects');r.onsuccess=()=>ok(r.result);r.onerror=fail});await new Promise<void>((ok,fail)=>{const tx=db.transaction('projects','readwrite');tx.objectStore('projects').put(snapshot,'current');tx.oncomplete=()=>ok();tx.onerror=fail});db.close();},p);
 await page.goto('/');await expect(page.getByRole('textbox',{name:'Nom du projet'})).toHaveValue(p.name,{timeout:25000});
 const welcome=page.getByRole('status',{name:'Depuis ta dernière visite'});if(await welcome.isVisible())await welcome.getByRole('button',{name:'OK',exact:true}).click();
 await page.getByRole('button',{name:'Ouvrir le menu de navigation'}).click();
 const button=page.getByRole('button',{name:'Atelier NovaAI TEST · propriétaire',exact:true});await expect.poll(()=>checks,{timeout:20000}).toBeGreaterThan(0);
 if(!isOwner){await expect(button).toHaveCount(0);await expect(page.getByRole('button',{name:'Ouvrir NovaAI',exact:true})).toHaveCount(0);expect(writes).toEqual([]);return;}
 await expect(button).toBeVisible();await expect(page.getByRole('button',{name:'Ouvrir NovaAI',exact:true})).toBeVisible();await button.click();
 const panel=page.getByRole('region',{name:'Atelier NovaAI TEST isolé'}),link=panel.getByRole('link',{name:'Ouvrir l’atelier TEST séparé'});
 await expect(link).toHaveAttribute('href','https://novavisio-studio-git-test-chatgpt-crm-novasphere.vercel.app/atelier.html');await expect(link).toHaveAttribute('rel','noopener noreferrer');
 const d=page.waitForEvent('download');await panel.getByRole('button',{name:'Télécharger une copie pour TEST'}).click();const copied=JSON.parse(await readFile(await(await d).path()!,'utf8'));
 expect(copied.publicScope).toBeUndefined();expect(copied.scenes).toEqual(p.scenes);expect(copied.name).toBe(p.name+' · Brouillon NovaAI TEST');
 await expect(page.getByRole('textbox',{name:'Nom du projet'})).toHaveValue(p.name);expect(writes).toEqual([]);
});
