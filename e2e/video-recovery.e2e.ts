import {expect,test} from '@playwright/test';
import {newProject,type Hotspot} from '../src/storage';
import {readFileSync} from 'node:fs';

test('la bibliothèque retrouve une vidéo posée, la récupère une seule fois par tentative et cloisonne les espaces',async({page,context})=>{
  test.setTimeout(120000);
  const origin='https://novastudioe2e.supabase.co',ref='nvmedia:uid/projet/legacy-du-midi.webm';
  const file=readFileSync('e2e/fixtures/tiny.webm'),other='data:video/webm;base64,'+file.toString('base64');
  let downloads=0,writes=0;
  await context.route(origin+'/**',async route=>{
    const request=route.request(),path=new URL(request.url()).pathname;
    if(request.method()==='OPTIONS')return route.fulfill({status:200,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS'}});
    if(path.endsWith('/legacy-du-midi.webm')&&request.method()==='GET'){
      downloads++;await new Promise(r=>setTimeout(r,200));
      return downloads===1?route.fulfill({status:404,json:{message:'not found'}}):route.fulfill({status:200,contentType:'video/webm',body:file});
    }
    if(request.method()!=='GET')writes++;
    return route.fulfill({json:[]});
  });
  await page.goto('/visitor.html');
  const img=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=768;c.height=384;const ctx=c.getContext('2d')!;ctx.fillStyle='#267656';ctx.fillRect(0,0,768,384);return c.toDataURL('image/jpeg');});
  const point=(id:string,data:string,title:string):Hotspot=>({id,title,type:'video',text:'',target:'',yaw:.2,pitch:.1,videoDataUrl:data,mediaDisplay:'popup'});
  const p={...newProject(),name:'Figurotta fictif',preparationComplete:true,spaces:[{id:'a',name:'Ciel test',sceneIds:['a1','a2']},{id:'b',name:'Autre test',sceneIds:['b1']}],mediaLibrary:[],scenes:[{id:'a1',name:'Salon A',dataUrl:img,hotspots:[point('v1',ref,'Côte du Midi Combi')]},{id:'a2',name:'Salon B',dataUrl:img,hotspots:[point('v2',ref,'Côte du Midi Combi')]},{id:'b1',name:'Autre',dataUrl:img,hotspots:[point('v3',other,'Vidéo autre espace')]}]};
  await page.evaluate(async snapshot=>{const db=await new Promise<IDBDatabase>((ok,fail)=>{const r=indexedDB.open('novavisio-studio-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('projects');r.onsuccess=()=>ok(r.result);r.onerror=fail;});await new Promise<void>((ok,fail)=>{const t=db.transaction('projects','readwrite');t.objectStore('projects').put(snapshot,'current');t.oncomplete=()=>ok();t.onabort=fail;});db.close();},p);
  await page.goto('/');
  await expect(page.getByRole('textbox',{name:'Nom du projet'})).toHaveValue(p.name);
  const welcome=page.getByRole('status',{name:'Depuis ta dernière visite'});if(await welcome.isVisible())await welcome.getByRole('button',{name:'OK',exact:true}).press('Enter');
  const tools=async(key:string)=>{const tile=page.locator(`[data-tool-key="${key}"] button`);if(!await tile.isVisible())await page.getByRole('button',{name:'Outils',exact:true}).first().click();await tile.press('Enter');};
  const selectSpace=async(name:string)=>{const tab=page.locator('#nv-workspace-spaces').getByRole('tab',{name:new RegExp(name)});if(!await tab.isVisible())await tools('spaces');if(await page.locator('.nv-medialib').isVisible())await tab.press('Enter');else await tab.click();await expect(tab).toHaveAttribute('aria-selected','true');if(!await page.locator('.nv-medialib').isVisible())await tools('medialib');};
  await selectSpace('Ciel test');
  const panel=page.locator('.nv-medialib');
  const placed=panel.getByRole('region',{name:'Vidéos déjà utilisées hors bibliothèque'});
  await expect(placed.getByText('Côte du Midi Combi',{exact:true})).toHaveCount(1);
  await expect(placed.getByText(/2 point\(s\).*Média Cloud non chargé/)).toBeVisible();
  await expect(panel.getByText('Vidéo autre espace',{exact:true})).toHaveCount(0);
  await placed.getByRole('button',{name:'Récupérer la vidéo',exact:true}).click();
  await expect.poll(()=>downloads).toBe(1);
  await expect(placed.getByRole('button',{name:'Récupérer la vidéo',exact:true})).toBeEnabled({timeout:15000});
  await placed.getByRole('button',{name:'Récupérer la vidéo',exact:true}).click();
  await expect(placed.getByRole('button',{name:'Référencer dans la bibliothèque',exact:true})).toBeVisible({timeout:15000});
  expect(downloads).toBe(2);
  await placed.getByRole('button',{name:'Référencer dans la bibliothèque',exact:true}).click();
  await expect(placed).toHaveCount(0);
  await expect(panel.getByRole('textbox',{name:'Nom',exact:true})).toHaveValue('Côte du Midi Combi');
  await panel.getByRole('button',{name:'Retirer de la bibliothèque',exact:true}).click();
  await page.getByRole('alertdialog').getByRole('button',{name:'Confirmer',exact:true}).click();
  await expect(placed.getByRole('button',{name:'Référencer dans la bibliothèque'})).toBeVisible();
  await expect(panel.getByRole('textbox',{name:'Nom',exact:true})).toHaveCount(0);
  await selectSpace('Autre test');
  await expect(placed.getByText('Vidéo autre espace',{exact:true})).toBeVisible();
  await expect(panel.getByText('Côte du Midi Combi',{exact:true})).toHaveCount(0);
  expect(writes).toBe(0);
});
