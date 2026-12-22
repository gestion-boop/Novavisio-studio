import {readFileSync} from 'node:fs';
import {expect,test,type Page} from '@playwright/test';
import {newProject,type Hotspot,type MediaLinkItem,type StudioProject} from '../src/storage';

async function choose(page:Page,kind:'photo'|'vidéo'){
  const hint=page.getByRole('button',{name:'Fermer l’indication',exact:true});
  if(await hint.isVisible())await hint.click();
  const narrow=page.getByRole('button',{name:'Colonne latérale',exact:true});
  if(await narrow.isVisible()&&await narrow.getAttribute('aria-pressed')==='true')await narrow.click();
  const dialog=page.getByRole('dialog',{name:'Contrôle du projet'});
  if(!await dialog.isVisible()){
    await page.getByRole('button',{name:/Notifications/}).first().click();
    await page.locator('.nv-bell-menu').getByText('Contrôle du projet',{exact:true}).click();
  }
  await dialog.locator('li').filter({hasText:'point '+kind+' sans '+kind}).getByRole('button',{name:'Corriger',exact:true}).click();
  return page.getByRole('dialog',{name:'Choisir une '+kind});
}
async function loadProject(page:Page,p:StudioProject){
  await page.locator('input[accept=".json,.nvstudio.json,application/json"]').setInputFiles({
    name:'test.nvstudio.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(p))
  });
  await page.getByRole('alertdialog').getByRole('button',{name:'Confirmer',exact:true}).click();
  await expect(page.getByRole('textbox',{name:'Nom du projet'})).toHaveValue(p.name);
}
test('le sélecteur réel ne propose ni les médias d’un autre projet, ni les anciens imports globaux',async({page})=>{
  test.setTimeout(75_000);
  await page.goto('/visitor.html');
  const img=await page.evaluate(()=>{
    const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;
    const c=canvas.getContext('2d')!;c.fillStyle='#164966';c.fillRect(0,0,1024,512);return canvas.toDataURL('image/jpeg');
  });
  const video='data:video/webm;base64,'+readFileSync('e2e/fixtures/tiny.webm').toString('base64');
  const make=(name:string,withMedia:boolean):StudioProject=>{
    const point=(type:'image'|'video'):Hotspot=>({id:type,title:type,text:'',type,target:'',yaw:type==='image'?0:.65,pitch:0});
    const mediaLibrary:MediaLinkItem[]=withMedia?[
      {id:'imageA',kind:'photo',name:'Photo visite A',provider:'local',url:'',data:img},
      {id:'videoA',kind:'video',name:'Vidéo visite A',provider:'local',url:'',data:video}
    ]:[];
    return {...newProject(),name,preparationComplete:true,mediaLibrary,scenes:[{id:'scene-shared',name:'Entrée',dataUrl:img,hotspots:[point('image'),point('video')]}]};
  };
  const a=make('Visite A',true),b=make('Visite B',false);
  await page.evaluate(async({a,img,video})=>{
    async function seed(name:string,store:string,setup:(db:IDBDatabase)=>void,items:(s:IDBObjectStore)=>void){
      const db=await new Promise<IDBDatabase>((resolve,reject)=>{
        const request=indexedDB.open(name,1);request.onupgradeneeded=()=>setup(request.result);
        request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
      });
      await new Promise<void>((resolve,reject)=>{const tx=db.transaction(store,'readwrite');items(tx.objectStore(store));tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);});
      db.close();
    }
    await seed('novavisio-studio-v1','projects',db=>db.createObjectStore('projects'),s=>s.put(a,'current'));
    await seed('novavisio-media-v1','items',db=>db.createObjectStore('items',{keyPath:'id'}),s=>{
      s.put({id:'x',kind:'image',name:'Photo globale à ne pas afficher',dataUrl:img,addedAt:1});
      s.put({id:'y',kind:'video',name:'Vidéo globale à ne pas afficher',dataUrl:video,addedAt:2});
    });
  },{a,img,video});
  await page.goto('/');
  await expect(page.getByRole('textbox',{name:'Nom du projet'})).toHaveValue('Visite A');
  const assistant=page.getByRole('dialog',{name:'NovaStudio AI'});
  if(await assistant.isVisible())await assistant.getByRole('button',{name:'Fermer',exact:true}).click();
  const aPicker=await choose(page,'photo');
  await expect(aPicker.getByText('Photo visite A',{exact:true})).toBeVisible();
  await aPicker.getByRole('button',{name:'Fermer',exact:true}).press('Enter');
  await expect(aPicker).toBeHidden();
  await loadProject(page,b);
  for(const kind of ['photo','vidéo'] as const){
    const picker=await choose(page,kind);
    await expect(picker.getByText(kind==='photo'?/Aucune photo ni PDF/:/Aucune vidéo /)).toBeVisible();
    await expect(picker.locator('.nv-media-tile')).toHaveCount(0);
    await expect(picker.getByText(/autres visites|globale|visite A/)).toHaveCount(0);
    await picker.getByRole('button',{name:'Fermer',exact:true}).press('Enter');
    await expect(picker).toBeHidden();
  }
  await loadProject(page,a);
  const aVideo=await choose(page,'vidéo');
  await expect(aVideo.getByText('Vidéo visite A',{exact:true})).toBeVisible();
});

test('la bibliothèque d’un espace ne rend pas éditables les fiches media propriétaires d’un autre espace',async({page})=>{
  test.setTimeout(75_000);
  await page.setViewportSize({width:1440,height:940});
  await page.goto('/visitor.html');
  const img=await page.evaluate(()=>{
    const canvas=document.createElement('canvas');canvas.width=768;canvas.height=384;
    const c=canvas.getContext('2d')!;c.fillStyle='#317a84';c.fillRect(0,0,768,384);return canvas.toDataURL('image/jpeg');
  });
  const foreign:MediaLinkItem={id:'foreign',kind:'photo',name:'Fiche de B',provider:'local',url:'',data:img,spaceId:'b'};
  const shared:Hotspot={id:'point-a',title:'Photo déjà posée',type:'image',target:'',text:'',yaw:0,pitch:0,imageDataUrl:img};
  const draft:StudioProject={...newProject(),name:'Isolation espaces',preparationComplete:true,scenes:[{id:'one',name:'Entrée A',dataUrl:img,hotspots:[shared]},{id:'two',name:'Entrée B',dataUrl:img,hotspots:[]}],spaces:[{id:'a',name:'Espace A',sceneIds:['one']},{id:'b',name:'Espace B',sceneIds:['two']}],mediaLibrary:[foreign]};
  await page.evaluate(async draft=>{
    const db=await new Promise<IDBDatabase>((resolve,reject)=>{const req=indexedDB.open('novavisio-studio-v1',1);req.onupgradeneeded=()=>req.result.createObjectStore('projects');req.onerror=()=>reject(req.error);req.onsuccess=()=>resolve(req.result);});
    await new Promise<void>((resolve,reject)=>{const tx=db.transaction('projects','readwrite');tx.objectStore('projects').put(draft,'current');tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);});db.close();
  },draft);
  await page.goto('/');
  await expect(page.getByRole('textbox',{name:'Nom du projet'})).toHaveValue(draft.name,{timeout:25000});
  const welcome=page.getByRole('status',{name:'Depuis ta dernière visite'});
  if(await welcome.isVisible())await welcome.getByRole('button',{name:'OK',exact:true}).press('Enter');
  const tools=page.locator('button[title="Tous les outils de configuration"]');
  const drawer=page.locator('#nv-workspace-spaces');
  if(!await drawer.getByRole('tab',{name:/Espace A/}).isVisible()){
    await tools.press('Enter');await page.locator('[data-tool-key="spaces"] button').press('Enter');
  }
  await drawer.getByRole('tab',{name:/Espace A/}).press('Enter');
  await tools.press('Enter');await page.locator('[data-tool-key="medialib"] button').press('Enter');
  const media=page.locator('.nv-medialib');
  await expect(media.getByText('Aucun élément pour le moment.')).toBeVisible();
  await expect(media.getByRole('textbox',{name:'Nom',exact:true})).toHaveCount(0);
  // Revenir au projet complet ne doit pas avoir supprimé ou renommé le média de B.
  const close=page.getByRole('button',{name:'Fermer',exact:true});
  if(await close.count()===1&&await close.isVisible())await close.press('Enter');
  else await page.keyboard.press('Escape');
  // La donnée persistante de B reste intacte ; aucun clic sur une suppression n'a été proposé depuis A.
  const stored=await page.evaluate(async()=>{
    const db=await new Promise<IDBDatabase>((resolve,reject)=>{const req=indexedDB.open('novavisio-studio-v1',1);req.onerror=()=>reject(req.error);req.onsuccess=()=>resolve(req.result);});
    const value=await new Promise<any>((resolve,reject)=>{const req=db.transaction('projects','readonly').objectStore('projects').get('current');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});db.close();return value.mediaLibrary.map((m:{id:string;name:string;spaceId:string})=>({id:m.id,name:m.name,spaceId:m.spaceId}));
  });
  expect(stored).toEqual([{id:'foreign',name:'Fiche de B',spaceId:'b'}]);
});
