import {readFileSync} from 'node:fs';
import {expect,test,type Page} from '@playwright/test';
import {DEFAULT_IMMERSIVE_ZOOM,newProject,type StudioProject} from '../src/storage';

const supabase='https://novastudioe2e.supabase.co';
const projectId='a1111111-1111-4111-8111-111111111111';
const userId='b1111111-1111-4111-8111-111111111111';
const shareToken='a'.repeat(64);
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
  const prepare=page.getByRole('button',{name:'Fermer la préparation'});
  await expect(prepare).toBeVisible();
  await prepare.click();
}

test('récupère un projet importé et modifié après perte du réseau et fermeture',async({page,context})=>{
  await context.route(supabase+'/**',route=>route.abort());
  await page.goto('/');
  await closePreparation(page);
  const image=await panorama(page);
  await importPanoramas(page,image);
  await context.setOffline(true);
  await page.getByRole('textbox',{name:'Nom du projet'}).fill('Visite récupérée hors ligne');
  await expect.poll(async()=>await page.evaluate(async()=>{
    const open=indexedDB.open('novavisio-studio-v1',1);
    return await new Promise<string[]>(resolve=>{
      open.onsuccess=()=>{
        const db=open.result;
        const read=db.transaction('projects').objectStore('projects').getAll(
          IDBKeyRange.bound('recovery-index:v1:local/','recovery-index:v1:local/\uffff'),
        );
        read.onsuccess=()=>{resolve(read.result.map(row=>row.name));db.close();};
      };
    });
  })).toContain('Visite récupérée hors ligne');
  await page.close();

  await context.setOffline(false);
  const reopened=await context.newPage();
  await reopened.goto('/');
  await closePreparation(reopened);
  await reopened.getByRole('button',{name:/Reprendre « Visite récupérée hors ligne »/}).click();
  await expect(reopened.getByRole('textbox',{name:'Nom du projet'})).toHaveValue('Visite récupérée hors ligne');
  await expect(reopened.locator('.panorama canvas').first()).toBeVisible();
  await reopened.keyboard.press('Control+s');
  await expect(reopened.getByRole('status').filter({hasText:'Sauvegardé localement'})).toBeVisible();
  await reopened.reload();
  await expect(reopened.getByRole('textbox',{name:'Nom du projet'})).toHaveValue('Visite récupérée hors ligne');
});

test('reprend le brouillon Cloud sans écraser une version distante plus récente',async({page,context})=>{
  // L'écrasement automatique est le réglage par défaut : ce test vérifie le mode prudent (case décochée).
  await page.addInitScript(()=>localStorage.setItem('nvstudio-always-overwrite','0'));
  await page.goto('/visitor.html');
  const image=await panorama(page);
  const name='Brouillon client';
  const remote={...newProject(),name,preparationComplete:true,scenes:[{id:'a',name:'Entrée',dataUrl:image,hotspots:[]}]};
  let version=3;
  let writes=0;
  let offline=false;
  await seedSession(page,{projectId,revision:1,version:3});
  await context.route(supabase+'/**',async route=>{
    const url=new URL(route.request().url());
    const path=url.pathname;
    if(offline)return route.abort();
    let json:unknown=[];
    if(path==='/auth/v1/user')json=user;
    if(path.endsWith('/nvstudio_projects')){
      const select=url.searchParams.get('select');
      json=select==='name'?[{name}]:select==='working,working_version'
        ?[{working:remote,working_version:version}]:[{working_version:version}];
    }
    if(path.endsWith('/nvstudio_revisions'))json=[{revision:1}];
    if(path.endsWith('/nvstudio_write_state'))json={canWrite:true,holderEmail:user.email,participants:[]};
    if(path.endsWith('/nvstudio_save_working'))writes++;
    await route.fulfill({json,headers:{'access-control-allow-origin':'*'}});
  });
  await page.goto('/');
  await expect(page.getByRole('textbox',{name:'Nom du projet'})).toHaveValue(name);
  await expect(page.locator('.panorama canvas').first()).toBeVisible();
  offline=true;
  await page.getByRole('textbox',{name:'Nom du projet'}).fill(name+' modifié');
  await expect.poll(async()=>await page.evaluate(async({userId,projectId})=>{
    const result=await new Promise<IDBDatabase>((resolve,reject)=>{
      const request=indexedDB.open('novavisio-studio-v1',1);
      request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
    });
    const prefix='recovery-index:v1:cloud:'+userId+':'+projectId+'/';
    return await new Promise<string[]>(resolve=>{
      const read=result.transaction('projects').objectStore('projects').getAll(IDBKeyRange.bound(prefix,prefix+'\uffff'));
      read.onsuccess=()=>{resolve(read.result.map(row=>row.name));result.close();};
    });
  },{userId,projectId})).toContain(name+' modifié');
  await page.reload();
  await expect(page.getByRole('button',{name:/Reprendre « Brouillon client modifié »/})).toBeVisible({timeout:15_000});
  offline=false;version=4;
  await page.reload();
  await page.getByRole('button',{name:/Reprendre « Brouillon client modifié »/}).click();
  await expect(page.getByRole('textbox',{name:'Nom du projet'})).toHaveValue(name+' modifié');
  await page.keyboard.press('Control+s');
  const confirmation=page.getByRole('alertdialog').getByRole('button',{name:'Confirmer',exact:true});
  await confirmation.click();
  await expect(page.getByRole('alertdialog',{name:'Sauvegarde impossible'})).toBeVisible();
  expect(writes).toBe(0);
});

test('ouvre la visite publiée et passe dans la deuxième scène à 0 ms',async({page,context})=>{
  await page.goto('/visitor.html');
  const image=await panorama(page);
  const snapshot:StudioProject={...newProject(),name:'Visite publiée',transitionMs:0,scenes:[
    {id:'a',name:'Entrée',dataUrl:image,hotspots:[{id:'navigation-a',title:'Vers le salon',text:'',type:'navigation',target:'b',yaw:0,pitch:0}]},
    {id:'b',name:'Salon',dataUrl:image,arrivalYaw:.65,arrivalPitch:.12,hotspots:[
      {id:'poster',title:'Affiche fixe',text:'',target:'',type:'image',imageDataUrl:image,yaw:.65,pitch:.12,imageBounce:false},
      {id:'sphere',title:'Vers l’entrée',text:'',type:'navigation',target:'a',yaw:.78,pitch:.12,sphere:true},
    ]},
  ]};
  await context.route(supabase+'/rest/v1/rpc/nvstudio_get_share',route=>route.fulfill({json:{
    status:'ok',permanent:true,snapshot,
  },headers:{'access-control-allow-origin':'*'}}));
  await page.goto('/share.html?t='+shareToken);
  await expect(page.getByText('Entrée',{exact:true})).toBeVisible();
  await page.locator('#psv-marker-navigation-a').click();
  await expect(page.locator('#psv-marker-sphere')).toBeVisible();
  await expect(page.getByText('Salon',{exact:true})).toBeVisible();
  await expect(page.locator('#psv-marker-navigation-a')).toHaveCount(0);
});

test('la croix du zoom 3D reprend le doré choisi dans le projet',async({page,context})=>{
  await page.goto('/visitor.html');
  const image=await panorama(page);
  const snapshot:StudioProject={...newProject(),name:'Affiche et zoom 3D',bottomBar:[],
    closeButtonColor:'#e6c17c',closeButtonInk:'#281b12',
    scenes:[{id:'a',name:'Entrée',dataUrl:image,hotspots:[
      {id:'poster-zoom',title:'Affiche du test',type:'image',target:'',text:'',imageDataUrl:image,yaw:0,pitch:0,
        imageBounce:false,mediaDisplay:'inline',immersiveZoom:{...DEFAULT_IMMERSIVE_ZOOM,enabled:true,duration:200}},
    ]}],
  };
  await context.route(supabase+'/rest/v1/rpc/nvstudio_get_share',route=>route.fulfill({
    json:{status:'ok',permanent:true,snapshot},headers:{'access-control-allow-origin':'*'},
  }));
  await page.goto('/share.html?t='+shareToken);
  await expect(page.getByText('Entrée',{exact:true})).toBeVisible();
  await page.locator('.tour-app canvas').first().click();
  const dialog=page.getByRole('dialog',{name:'Affiche du test'});
  const close=dialog.getByRole('button',{name:'Fermer l’image'});
  await expect(close).toBeEnabled();
  await page.mouse.move(0,0);
  await expect(close).toHaveCSS('background-color','rgb(230, 193, 124)');
  await expect(close).toHaveCSS('color','rgb(40, 27, 18)');
  await close.click();
  await expect(dialog).toHaveCount(0);
});

test('importe, édite et publie une visite que le lecteur peut ouvrir',async({page,context})=>{
  await seedSession(page);
  const name='Parcours de publication';
  let media:Buffer;
  let snapshot:StudioProject|undefined;
  let revision=0;
  let published=false;
  let workingVersion=0;
  const publishedAt='2026-01-01T10:00:00Z';
  await context.route(supabase+'/**',async route=>{
    const request=route.request();
    const url=new URL(request.url());
    const path=url.pathname;
    const headers={'access-control-allow-origin':'*'};
    if(path.startsWith('/storage/v1/object/')&&request.method()==='GET'){
      await route.fulfill({body:media,contentType:'image/jpeg',headers});return;
    }
    let json:unknown=[];
    if(path==='/auth/v1/user')json=user;
    if(path.endsWith('/nvstudio_projects')){
      if(request.method()==='POST')json={id:projectId};
      else if(url.searchParams.get('select')==='name')json=[{name}];
      else json=[{working_version:workingVersion}];
    }
    if(path.endsWith('/nvstudio_save_working'))json={version:++workingVersion};
    if(path.endsWith('/nvstudio_revisions')){
      if(request.method()==='POST'){
        const entry=request.postDataJSON();
        snapshot=entry.snapshot;
        revision=entry.revision;
      }else json=revision?[{revision}]:[];
    }
    if(path.endsWith('/nvstudio_add_revision')){
      const entry=request.postDataJSON();
      snapshot=entry.p_snapshot;
      revision=entry.p_revision;
      json=entry.p_revision;
    }
    if(path.endsWith('/nvstudio_publish')){
      published=true;
      json={token:shareToken,published_at:publishedAt,revision};
    }
    if(path.endsWith('/nvstudio_publications'))json=published?[{
      token:shareToken,published_revision:revision,published_at:publishedAt,revoked_at:null,
    }]:[];
    if(path.endsWith('/nvstudio_get_share'))json=published?{status:'ok',permanent:true,snapshot}:{status:'invalid'};
    await route.fulfill({json,headers});
  });
  await page.goto('/');
  await closePreparation(page);
  const image=await panorama(page);
  media=Buffer.from(image.split(',')[1],'base64');
  await importPanoramas(page,image);
  await page.getByRole('textbox',{name:'Nom du projet'}).fill(name);
  await page.getByRole('button',{name:/Tous les outils : panoramas/}).first().click();
  await page.getByRole('button',{name:'Publier',exact:true}).click();
  await page.getByRole('alertdialog',{name:'Publier sur NovaVisio'}).getByRole('button',{
    name:/Confirmer la publication|Publier quand même/,
  }).click();
  await expect(page.getByRole('alertdialog',{name:'Résultat de la publication'})).toContainText('publié · révision 1');
  expect(snapshot?.name).toBe(name);
  expect(snapshot?.scenes.map(scene=>scene.name)).toEqual(['Entrée','Salon']);
  const visitor=await context.newPage();
  await visitor.goto('/share.html?t='+shareToken);
  await expect(visitor.getByText('Entrée',{exact:true})).toBeVisible();
});

test('NovaStudio AI démarre une visite vierge et conserve le brouillon précédent',async({page,context})=>{
  await context.route(supabase+'/**',route=>route.abort());
  await page.goto('/');
  await closePreparation(page);
  await importPanoramas(page,await panorama(page));
  await page.getByRole('textbox',{name:'Nom du projet'}).fill('Visite précédente');

  const openAssistant=async()=>{
    await page.getByRole('button',{name:'Ouvrir le menu de navigation'}).click();
    await page.getByRole('navigation',{name:'Navigation NovaStudio'}).getByRole('button',{name:'NovaStudio AI',exact:true}).click();
  };
  await openAssistant();
  const assistant=page.getByRole('dialog',{name:'NovaStudio AI'});
  await assistant.getByRole('button',{name:/Sans site : saisie rapide/}).click();
  const client=assistant.getByPlaceholder(/Le Mas des Oliviers/);
  await expect(client).toHaveValue('');
  await expect(assistant.getByText('Appliquer à la visite en cours')).toHaveCount(0);
  await client.fill('Essai annulé');
  await assistant.getByRole('button',{name:'Annuler'}).click();
  await expect(page.getByRole('textbox',{name:'Nom du projet'})).toHaveValue('Visite précédente');

  // Le brouillon est repris à la réouverture, à l'étape Analyse/fiche du flux 8 étapes.
  await openAssistant();
  await expect(client).toHaveValue('Essai annulé');
  await client.fill('Atelier du Canal');
  // Création uniquement en dernière étape : on traverse Skin, Panoramas, Photos, Plans, Musique.
  for(let i=0;i<6;i++)await assistant.getByRole('button',{name:/^Suivant/}).click();
  await assistant.getByRole('button',{name:'Créer la visite',exact:true}).click();
  await expect(assistant).toHaveCount(0);
  await expect(page.getByRole('textbox',{name:'Nom du projet'})).toHaveValue('Atelier du Canal');
  await expect(page.locator('.panorama canvas')).toHaveCount(0);
  await expect(page.getByRole('button',{name:/Reprendre « Visite précédente »/})).toBeVisible();
});

test('NovaStudio AI : visite créée avec 2 panoramas importés ouvre le premier panorama',async({page,context})=>{
  test.setTimeout(120_000);
  await context.route(supabase+'/**',route=>route.abort());
  await page.goto('/');
  await closePreparation(page);
  await page.getByRole('button',{name:'Ouvrir le menu de navigation'}).click();
  await page.getByRole('navigation',{name:'Navigation NovaStudio'}).getByRole('button',{name:'NovaStudio AI',exact:true}).click();
  const assistant=page.getByRole('dialog',{name:'NovaStudio AI'});
  await assistant.getByRole('button',{name:/Sans site : saisie rapide/}).click();
  await assistant.getByPlaceholder(/Le Mas des Oliviers/).fill('Cadence test');
  await assistant.getByRole('button',{name:/Préparer la visite/}).click();
  // Analyse → Skin → Panoramas
  for(let i=0;i<2;i++)await assistant.getByRole('button',{name:/^Suivant/}).click();
  const data=Buffer.from((await panorama(page)).split(',')[1],'base64');
  await assistant.locator('input[type="file"][multiple]').first().setInputFiles(
    ['Entrée','Salon'].map(name=>({name:name+'.jpg',mimeType:'image/jpeg',buffer:data})),
  );
  await expect(assistant.getByLabel('Nom du panorama')).toHaveCount(2);
  // Panoramas → Photos → Plans → Musique → Récapitulatif
  for(let i=0;i<4;i++)await assistant.getByRole('button',{name:/^Suivant/}).click();
  await assistant.getByRole('button',{name:'Créer la visite',exact:true}).click();
  await expect(assistant).toHaveCount(0,{timeout:30_000});
  // Le premier panorama est ouvert, pas l'écran d'accueil « Importer les panoramas ».
  await expect(page.locator('.panorama canvas').first()).toBeVisible();
  await expect(page.getByRole('button',{name:'Importer les panoramas',exact:true})).toHaveCount(0);
  await expect(page.getByText(/2 panoramas/)).toBeVisible();
  await page.reload();
  await expect(page.locator('.panorama canvas').first()).toBeVisible();
});

test('NovaStudio AI conserve le logo dans les trois états et applique les boutons sans importer le catalogue',async({page,context})=>{
  await context.route(supabase+'/**',route=>route.abort());
  await page.goto('/');
  await closePreparation(page);
  await page.getByRole('button',{name:'Ouvrir le menu de navigation'}).click();
  await page.getByRole('navigation',{name:'Navigation NovaStudio'}).getByRole('button',{name:'NovaStudio AI',exact:true}).click();
  const assistant=page.getByRole('dialog',{name:'NovaStudio AI'});
  await assistant.getByRole('button',{name:/Sans site : saisie rapide/}).click();
  await assistant.getByPlaceholder(/Le Mas des Oliviers/).fill('Identité du client');
  const logo=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><path fill="#380608" d="M0 0h75v100H0z"/><path fill="#f4d69a" d="M75 0h25v100H75z"/></svg>');
  await assistant.locator('input[accept*="image/svg+xml"]').first().setInputFiles({name:'logo-client.svg',mimeType:'image/svg+xml',buffer:logo});
  await expect(assistant.getByText('Couleurs du logo :', {exact:false})).toContainText('#380608');
  await assistant.getByRole('button',{name:'Continuer avec ce logo'}).click();
  await assistant.getByRole('button',{name:/^Suivant/}).click(); // étape Skin
  await assistant.getByRole('button',{name:'Icônes & boutons',exact:true}).click();
  await expect(assistant.getByText(/Palette des boutons issue du logo client/)).toContainText('#f4d69a');
  const sample=assistant.locator('.nv-ai-icon-card img').first();
  const formats=[];
  for(const name of ['Normal','Survol','Pressé']){
    await assistant.locator('.nv-ai-state-switcher').getByRole('button',{name:new RegExp(name)}).click();
    formats.push(decodeURIComponent(await sample.getAttribute('src')||''));
  }
  expect(formats[0]).toContain('fill="#380608"');
  expect(new Set(formats).size).toBe(3);
  await assistant.getByRole('button',{name:'Introduction',exact:true}).click();
  await expect(assistant.getByRole('button',{name:'Ouverture iris',exact:true})).toHaveAttribute('aria-pressed','true');
  await assistant.getByText('Prompt iris NovaTour à réutiliser').click();
  const vercel=assistant.getByLabel('Lien Vercel de l’intro', {exact:false});
  await vercel.fill('https://intro-test.vercel.app/');
  await expect(assistant.getByLabel('Prompt à copier dans le chat')).toHaveValue(/Lien Vercel : https:\/\/intro-test\.vercel\.app\//);
  await assistant.getByRole('button',{name:'Utiliser l’intro Vercel'}).click();
  await expect(assistant.getByRole('link',{name:'Ouvrir l’introduction Vercel'})).toHaveAttribute('href','https://intro-test.vercel.app/');
  await expect(assistant.getByRole('button',{name:'Ouverture iris',exact:true})).toHaveCount(0);
  await vercel.fill('http://intro-test.vercel.app/');
  await assistant.getByRole('button',{name:'Interface & menus',exact:true}).click();
  const sector=assistant.getByLabel('Secteur de la visite');
  const menuTitles=assistant.locator('.nv-ai-proposal-input');
  const barPreview=assistant.locator('.nv-ai-five-preview');
  await expect(barPreview.locator('.nv-ai-simulated-btn')).toHaveCount(5);
  await expect(assistant.getByText('5 boutons actifs',{exact:false})).toBeVisible();
  expect(await menuTitles.evaluateAll(elements=>elements.map(e=>(e as HTMLInputElement).value))).toEqual(['Services & Prestations','Photos','Panoramas','Appel','Info']);
  await assistant.getByLabel('Choix du bouton 1').selectOption('panoramas');
  await expect(assistant.getByLabel('Choix du bouton 3')).toHaveValue('services');
  await assistant.getByLabel('Choix du bouton 3').selectOption('carte');
  await expect(barPreview.getByText('Carte',{exact:true})).toBeVisible();
  await expect(barPreview.locator('.nv-ai-simulated-btn')).toHaveCount(5);
  const oldViewport=page.viewportSize()!;
  await page.setViewportSize({width:390,height:844});
  expect(await barPreview.evaluate(el=>Array.from(el.children).every(child=>{
    const rect=child.getBoundingClientRect();
    return rect.left>=0&&rect.right<=innerWidth;
  }))).toBe(true);
  await page.setViewportSize(oldViewport);

  await sector.selectOption('hebergement');
  expect(await menuTitles.evaluateAll(elements=>elements.map(e=>(e as HTMLInputElement).value))).toEqual(['Réservation','Photos','Panoramas','Appel','Info']);
  await expect(assistant.getByLabel('Lien de réservation',{exact:true})).toBeVisible();
  await sector.selectOption('restaurant');
  expect(await menuTitles.evaluateAll(elements=>elements.map(e=>(e as HTMLInputElement).value))).toEqual(['Carte','Photos','Panoramas','Appel','Info']);
  await assistant.getByLabel('Lien de la carte').fill('https://example.com/carte.pdf');
  await assistant.getByLabel('Numéro pour le bouton Appel').fill('04 68 00 00 00');
  await assistant.getByLabel('Choix du bouton 2').selectOption('siteweb');
  await assistant.getByLabel('Adresse du site internet',{exact:true}).fill('https://example.com/');
  await assistant.getByLabel('Libellé du bouton 2').fill('Notre site');
  await expect(barPreview.getByText('Notre site',{exact:true})).toBeVisible();

  for(let i=0;i<5;i++)await assistant.getByRole('button',{name:/^Suivant/}).click(); // jusqu'au récapitulatif final
  await assistant.getByRole('button',{name:'Créer la visite',exact:true}).click();
  await expect(assistant.getByRole('alert')).toContainText('Colle le lien HTTPS');
  await assistant.getByRole('button',{name:'Utiliser l’iris NovaTour'}).click();
  await expect(assistant.getByRole('button',{name:'Ouverture iris',exact:true})).toHaveAttribute('aria-pressed','true');
  await assistant.getByRole('button',{name:'Interface & menus',exact:true}).click();
  for(let i=0;i<5;i++)await assistant.getByRole('button',{name:/^Suivant/}).click();
  await assistant.getByRole('button',{name:'Créer la visite',exact:true}).click();
  await expect(assistant).toHaveCount(0);
  const panoramaFile=page.waitForEvent('filechooser');
  await page.getByRole('button',{name:'Importer les panoramas',exact:true}).click();
  const chooser=await panoramaFile;
  await expect(page.getByRole('button',{name:'Fermer la préparation'})).toHaveCount(0);
  const buffer=Buffer.from((await panorama(page)).split(',')[1],'base64');
  await chooser.setFiles([{name:'Entrée.jpg',mimeType:'image/jpeg',buffer}]);
  await expect(page.locator('.panorama canvas').first()).toBeVisible();
  const bar=page.getByRole('navigation',{name:'Barre interactive de la visite'});
  for(const name of ['Carte','Notre site','Panoramas','Appeler','Informations'])await expect(bar.getByRole('button',{name,exact:true})).toBeVisible();
  await expect(bar.locator('img[src^="data:image/png"]').first()).toBeVisible();
});

test('charge le panorama voisin avant une vidéo lente dans la scène de départ',async({page,context})=>{
  await page.goto('/visitor.html');
  const image=await panorama(page);
  const jpeg=Buffer.from(image.split(',')[1],'base64');
  const requested:string[]=[];
  let releaseVideo=()=>{};
  const videoGate=new Promise<void>(resolve=>{releaseVideo=resolve;});
  const snapshot:StudioProject={...newProject(),bottomBar:[],name:'Visite avec médias différés',transitionMs:0,scenes:[
    {id:'a',name:'Accueil test',dataUrl:'nvmedia:first.jpg',hotspots:[
      {id:'next',type:'navigation',text:'',title:'Vers le salon',target:'b',yaw:0,pitch:0},
      {id:'slow-video',type:'video',text:'',title:'Vidéo lourde',target:'',yaw:.3,pitch:.1,videoDataUrl:'nvmedia:slow.mp4'},
    ]},
    {id:'b',name:'Salon test',dataUrl:'nvmedia:near.jpg',arrivalYaw:.5,hotspots:[
      {id:'back',type:'navigation',text:'',title:'Retour',target:'a',yaw:.5,pitch:0,sphere:true},
      {id:'poster-near',type:'image',text:'',title:'Affiche',target:'',yaw:.6,pitch:.1,imageDataUrl:'nvmedia:near-poster.jpg',imageBounce:false},
    ]},
    {id:'c',name:'Scène distante',dataUrl:'nvmedia:far.jpg',hotspots:[]},
  ]};
  const headers={'access-control-allow-origin':'*'};
  await context.route(supabase+'/rest/v1/rpc/nvstudio_get_share',route=>route.fulfill({
    json:{status:'ok',permanent:true,snapshot},headers,
  }));
  await context.route(supabase+'/storage/v1/object/**',async route=>{
    const file=new URL(route.request().url()).pathname.split('/').at(-1)!;
    requested.push(file);
    if(file==='slow.mp4'){
      await videoGate;
      await route.fulfill({status:404,json:{message:'Test terminé'},headers});
      return;
    }
    await route.fulfill({body:jpeg,contentType:'image/jpeg',headers});
  });
  try{
    const opening=Date.now();
    await page.goto('/share.html?t='+shareToken);
    await expect(page.getByText('Accueil test',{exact:true})).toBeVisible();
    const firstUsableMs=Date.now()-opening;
    await expect.poll(()=>requested.includes('slow.mp4')&&requested.includes('near.jpg')).toBe(true);
    expect(requested[0]).toBe('first.jpg');
    expect(requested).not.toContain('far.jpg');
    const clicked=Date.now();
    await page.locator('#psv-marker-next').click();
    await expect(page.locator('#psv-marker-back')).toBeVisible();
    const nextUsableMs=Date.now()-clicked;
    await expect.poll(()=>requested.includes('near-poster.jpg')).toBe(true);
    console.log('Fixture 360° · ouverture '+firstUsableMs+' ms · deuxième scène '+nextUsableMs+' ms');
  }finally{releaseVideo();}
});

for(const venue of [{name:'Mioza',path:'mioza-infos',cls:'.nv-mioza-info-controls',title:'Le Mioza'},{name:'Gaia',path:'gaia-infos',cls:'.nv-gaia-info-controls',title:'Le Gaia'}])
test(venue.name+' : le son et les langues passent dans la fenêtre Informations, sans bouton Paramètres',async({page,context})=>{
  await page.goto('/visitor.html');
  const image=await panorama(page);
  const infoUrl='https://novavisio-studio.vercel.app/'+venue.path+'/';
  const snapshot:StudioProject={...newProject(),name:venue.title,languages:['fr','en','es'],
    bottomBar:[{id:'info',title:'Informations',type:'lien',target:'',text:'',url:infoUrl,gallery:[]}],
    scenes:[{id:'a',name:'Entrée',dataUrl:image,hotspots:[]}],
  };
  await context.route(supabase+'/rest/v1/rpc/nvstudio_get_share',route=>route.fulfill({
    json:{status:'ok',permanent:true,snapshot},headers:{'access-control-allow-origin':'*'},
  }));
  await context.route(infoUrl+'**',route=>route.fulfill({status:200,contentType:'text/html',body:'<!doctype html><title>'+venue.name+'</title><body style="background:#fbf3ec;font:20px Georgia;padding:90px 20px">'+venue.name+' · page informations</body>'}));
  await page.goto('/share.html?t='+shareToken);
  const choice=page.getByRole('button',{name:'Avec le son',exact:true});
  if(await choice.isVisible())await choice.click();
  await page.getByRole('navigation',{name:'Navigation de la visite'}).getByRole('button',{name:'Informations',exact:true}).click();
  const controls=page.locator(venue.cls);
  await expect(controls).toBeVisible();
  await expect(controls.locator('.nv-inaya-info-flag-button')).toHaveCount(3);
  await expect(page.locator('.nv-visitor-settings')).toHaveCount(0);
  await controls.getByRole('button',{name:'English',exact:true}).click();
  await expect(controls.getByRole('button',{name:'English',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('.embed-shell iframe,.tour-dialog iframe').first()).toHaveAttribute('src',/lang=en/);
  await page.screenshot({path:process.env.MIOZA_SHOT||'test-results/mioza-info.png'});
});

test('un lien vidéo peut démarrer et mettre en pause la musique jusqu’à la fermeture',async({page,context})=>{
  await page.goto('/visitor.html');
  const image=await panorama(page);
  // Piste PCM de deux secondes, en boucle, indépendante de la vidéo.
  const tone=Buffer.alloc(44+32000);
  tone.write('RIFF',0);tone.writeUInt32LE(tone.length-8,4);tone.write('WAVEfmt ',8);
  tone.writeUInt32LE(16,16);tone.writeUInt16LE(1,20);tone.writeUInt16LE(1,22);
  tone.writeUInt32LE(8000,24);tone.writeUInt32LE(16000,28);tone.writeUInt16LE(2,32);tone.writeUInt16LE(16,34);
  tone.write('data',36);tone.writeUInt32LE(32000,40);
  for(let i=0;i<16000;i++)tone.writeInt16LE(Math.round(600*Math.sin(i/8)),44+2*i);
  const snapshot:StudioProject={...newProject(),name:'Lecture du lien',bottomBar:[],
    scenes:[{id:'a',name:'Entrée',dataUrl:image,audioEnabled:true,audioLoop:true,
      audioDataUrl:'data:audio/wav;base64,'+tone.toString('base64'),hotspots:[
        {id:'link-video',title:'Présentation',type:'lien',target:'',text:'',yaw:0,pitch:0,linkMode:'embed',
          url:new URL('/au-bureau-montage/au-bureau.mp4',page.url()).href,linkAutoplay:true,linkMuteMusic:true},
      ]}],
  };
  await context.route(supabase+'/rest/v1/rpc/nvstudio_get_share',route=>route.fulfill({
    json:{status:'ok',permanent:true,snapshot},headers:{'access-control-allow-origin':'*'},
  }));
  // Le Chromium de Playwright (CI) ne lit pas le H.264 du montage : on sert un WebM léger à la même adresse.
  const webm=readFileSync(new URL('./fixtures/tiny.webm',import.meta.url));
  await context.route('**/au-bureau-montage/au-bureau.mp4',route=>route.fulfill({status:200,body:webm,contentType:'video/webm'}));
  await page.goto('/share.html?t='+shareToken);
  await page.getByRole('button',{name:'Avec le son',exact:true}).click();
  const music=page.locator('.nv-audio-layer audio');
  await expect.poll(()=>music.evaluate((a:HTMLAudioElement)=>a.paused)).toBe(false);
  await page.locator('#psv-marker-link-video').click();
  const video=page.locator('.nv-embedded-page video');
  await expect(video).toBeVisible();
  await expect.poll(()=>video.evaluate((v:HTMLVideoElement)=>v.paused)).toBe(false);
  await expect.poll(()=>music.evaluate((a:HTMLAudioElement)=>a.paused)).toBe(true);
  await video.evaluate((v:HTMLVideoElement)=>{v.pause();});
  await expect.poll(()=>music.evaluate((a:HTMLAudioElement)=>a.paused)).toBe(true);
  await page.locator('.tour-dialog header button').click();
  await expect(video).toHaveCount(0);
  await expect.poll(()=>music.evaluate((a:HTMLAudioElement)=>a.paused)).toBe(false);
});

test('Carte dans la barre : ouvre le menu, conserve ses couleurs propres et respecte les autres boutons',async({page,context})=>{
  await context.route(supabase+'/**',route=>route.abort());
  await page.goto('/');
  await closePreparation(page);
  await importPanoramas(page,await panorama(page));

  const bar=page.getByRole('navigation',{name:'Barre interactive de la visite'});
  // Sur téléphone, le bandeau d’accueil recouvre la barre du bas tant qu’on ne l’a pas fermé.
  const welcome=page.getByRole('status',{name:'Depuis ta dernière visite'});
  if(await welcome.isVisible())await welcome.getByRole('button',{name:'OK',exact:true}).click();
  const carte=bar.getByRole('button',{name:'Carte',exact:true});
  const photo=bar.getByRole('button',{name:'Photos',exact:true});
  const getColor=(button:typeof carte)=>button.locator('.visitor-bar-icon svg').evaluate(svg=>getComputedStyle(svg).stroke);
  const photoBefore=await getColor(photo);
  await carte.click();
  const panel=page.locator('#nv-bar-button-settings');
  const menuAction=panel.getByRole('button',{name:'Carte',exact:true});
  await expect(menuAction).toHaveAttribute('aria-pressed','true');
  await expect(carte.locator('svg.lucide-utensils')).toBeVisible();

  for(const [label,color] of [['Fourchette et couteau','#4ac3fe'],['Fond du bouton','#143546'],['Contour du bouton','#fdc455']]){
    const picker=panel.getByLabel(label,{exact:true});
    await picker.fill(color);
    await expect(picker).toHaveValue(color);
  }
  await expect.poll(()=>getColor(carte)).toBe('rgb(74, 195, 254)');
  expect(await getColor(photo)).toBe(photoBefore);
  expect(await carte.evaluate(el=>getComputedStyle(el).getPropertyValue('--nv-button-outline'))).toBe('#fdc455');
  expect(await carte.evaluate(el=>getComputedStyle(el).getPropertyValue('--nv-button-bg'))).toBe('#143546');
  await panel.getByRole('textbox',{name:'Ou page web intégrée'}).fill('');
  await panel.getByRole('textbox',{name:'Texte',exact:true}).fill('Pâtes du jour');
  await page.keyboard.press('Control+s');
  await expect(page.getByRole('status').filter({hasText:'Sauvegardé localement'})).toBeVisible();
  await page.reload();
  await expect.poll(()=>getColor(carte)).toBe('rgb(74, 195, 254)');
  await page.getByRole('button',{name:'Aperçu',exact:true}).press('Enter');
  await expect(carte).toHaveCSS('border-top-color','rgb(253, 196, 85)');
  // Sur téléphone, les réglages s’ouvrent en plein écran après le rechargement : on les ferme comme un utilisateur.
  const closeSettings=page.getByRole('button',{name:'Fermer les réglages',exact:true});
  if(await closeSettings.isVisible())await closeSettings.click();
  if(await welcome.isVisible())await welcome.getByRole('button',{name:'OK',exact:true}).click();
  await carte.click();
  await expect(page.getByText('Pâtes du jour',{exact:true})).toBeVisible();
});

test('prévisualise le brouillon aux dimensions tablette et mobile sans modifier le projet',async({page,context})=>{
  test.skip(test.info().project.name!=='Chromium','Vérifie les points de rupture depuis un ordinateur');
  await context.route(supabase+'/**',route=>route.abort());
  await page.goto('/');
  await closePreparation(page);
  await importPanoramas(page,await panorama(page));
  const projectName=await page.getByRole('textbox',{name:'Nom du projet'}).inputValue();
  const mobile=page.getByRole('button',{name:'Aperçu Mobile',exact:true});
  await mobile.click();
  await expect(mobile).toHaveAttribute('aria-pressed','true');
  const visitor=page.frameLocator('iframe[title^="Visite 360° ·"]');
  await expect(visitor.locator('.tour-app canvas').first()).toBeVisible();
  expect(await visitor.locator('html').evaluate(el=>[el.ownerDocument.defaultView?.innerWidth,el.ownerDocument.defaultView?.innerHeight])).toEqual([390,844]);
  expect(await visitor.locator('.nv-visitor-settings').evaluate(el=>el.getBoundingClientRect().top)).toBeLessThan(80);
  const tablet=page.getByRole('button',{name:'Aperçu Tablette',exact:true});
  await tablet.click();
  await expect(tablet).toHaveAttribute('aria-pressed','true');
  expect(await visitor.locator('html').evaluate(el=>[el.ownerDocument.defaultView?.innerWidth,el.ownerDocument.defaultView?.innerHeight])).toEqual([820,1180]);
  expect(await visitor.locator('.nv-visitor-settings').evaluate(el=>el.getBoundingClientRect().top)).toBeGreaterThan(1000);
  await page.getByRole('button',{name:'Aperçu Ordinateur',exact:true}).click();
  await expect(page.locator('iframe[title^="Visite 360° ·"]')).toHaveCount(0);
  await expect(page.locator('.panorama canvas').first()).toBeVisible();
  await page.getByRole('button',{name:'Éditer',exact:true}).click();
  await expect(page.getByRole('button',{name:'Éditer',exact:true})).toHaveAttribute('aria-pressed','true');
  const title=page.getByRole('textbox',{name:'Nom du projet'});
  await expect(title).toHaveValue(projectName);

  // L'exception G.T. Auto ne doit pas retomber à droite sur une tablette de 820 px.
  await title.fill('Garage GT Auto Service Narbonne');
  await tablet.click();
  const settings=visitor.locator('.nv-visitor-settings');
  await expect(settings).toBeVisible();
  expect(await settings.evaluate(el=>[el.getBoundingClientRect().left,el.getBoundingClientRect().top])).toEqual([14,14]);
  await settings.getByRole('button').first().click();
  await expect(settings.getByRole('dialog')).toBeVisible();
});

test('anime le changement de taille entre ordinateur, tablette et mobile',async({page,context})=>{
  test.skip(test.info().project.name!=='Chromium','Vérifie les transitions de vue prises en charge par Chromium');
  await context.route(supabase+'/**',route=>route.abort());
  await page.goto('/');
  await closePreparation(page);
  await importPanoramas(page,await panorama(page));
  const desktop=page.getByRole('button',{name:'Aperçu Ordinateur',exact:true});
  await desktop.click();
  const visitor=page.frameLocator('iframe[title^="Visite 360° ·"]');
  for(const [label,expected,duration] of [
    ['Tablette',[820,1180],860],['Mobile',[390,844],560],
    ['Tablette',[820,1180],560],['Ordinateur',null,860],
  ] as const){
    const button=page.getByRole('button',{name:'Aperçu '+label,exact:true});
    const animationDuration=await button.evaluate((el:HTMLButtonElement)=>new Promise<number|null>(resolve=>{
      let frames=0;
      const observe=()=>{
        // Only the shared frame’s generated geometry animation counts.
        const effect=document.getAnimations().find(a=>(a as CSSAnimation).animationName?.includes('nv-device-shape'));
        if(effect)return resolve(Number(effect.effect?.getTiming().duration));
        if(++frames>100)return resolve(null);
        requestAnimationFrame(observe);
      };
      el.click();
      requestAnimationFrame(observe);
    }));
    expect(animationDuration,label).toBe(duration);
    await expect(button).toHaveAttribute('aria-pressed','true');
    if(expected){
      await expect(visitor.locator('.tour-app canvas').first()).toBeVisible();
      await expect.poll(()=>visitor.locator('html').evaluate(el=>[
        el.ownerDocument.defaultView?.innerWidth,el.ownerDocument.defaultView?.innerHeight,
      ])).toEqual(expected);
    }else{
      await expect(page.locator('iframe[title^="Visite 360° ·"]')).toHaveCount(0);
    }
    await expect.poll(()=>page.evaluate(()=>document.getAnimations().some(a=>
      (a as CSSAnimation).animationName?.includes('nv-device-shape')))).toBe(false);
  }
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.getByRole('button',{name:'Aperçu Mobile',exact:true}).click();
  await expect(visitor.locator('.tour-app canvas').first()).toBeVisible();
  expect(await page.evaluate(()=>document.getAnimations().some(a=>(a as CSSAnimation).animationName?.includes('nv-device-shape')))).toBe(false);
});

test('personnalise le burger et le panneau via le bouton Paramètres de la scène',async({page,context})=>{
  test.skip(test.info().project.name!=='Chromium','Vérifie les trois rendus depuis le Studio sur ordinateur');
  await context.route(supabase+'/**',route=>route.abort());
  await page.goto('/');
  await closePreparation(page);
  await importPanoramas(page,await panorama(page));
  await page.locator('.nv-welcome').getByRole('button',{name:'OK',exact:true}).click();

  // Le panneau Paramètres autonome reste personnalisable sur une visite sans point Infos.
  await page.locator('.visitor-bottom-bar').getByRole('button',{name:'Informations',exact:true}).click();
  await page.getByRole('button',{name:'Supprimer ce bouton',exact:true}).click();
  await page.getByRole('button',{name:'Fermer les réglages',exact:true}).click();
  const settings=page.locator('.view-area .nv-visitor-settings-btn');
  await settings.click();
  const chooser=page.getByLabel('Icône du bouton Paramètres');
  await chooser.selectOption('burger');
  await expect(settings.locator('svg circle')).toHaveAttribute('fill','#380608');
  const controls=page.locator('.nv-burger-control');
  const visibleOption=controls.getByRole('checkbox',{name:'Afficher le bouton Paramètres dans la visite'});
  await expect(visibleOption).toBeChecked();
  await visibleOption.uncheck();
  await expect(visibleOption).not.toBeChecked();
  await visibleOption.check();
  await controls.getByLabel(/Fond du menu burger/).fill('#103c4a');
  await controls.getByLabel(/Traits et contour du menu burger/).fill('#f8e179');
  await controls.getByLabel(/Fond du panneau/).fill('#f0ead4');
  await expect(settings.locator('svg circle')).toHaveAttribute('fill','#103c4a');
  await expect(settings.locator('svg path')).toHaveAttribute('stroke','#f8e179');

  const assertPanel=async(panel:import('@playwright/test').Locator)=>{
    await expect(panel).toBeVisible();
    await expect(panel).toHaveCSS('background-color','rgb(240, 234, 212)');
    await expect(panel.locator('.nv-vs-heading')).toHaveCSS('color','rgb(0, 0, 0)');
    await expect(panel.locator('.nv-vs-row button').first()).toHaveCSS('background-color','rgb(244, 214, 154)');
  };
  await page.getByRole('button',{name:'Fermer les réglages',exact:true}).click();
  await page.getByRole('button',{name:'Aperçu',exact:true}).click();
  await settings.click();
  await assertPanel(page.locator('.view-area .nv-visitor-settings-panel'));
  for(const device of ['Tablette','Mobile']){
    await page.getByRole('button',{name:'Aperçu '+device,exact:true}).click();
    const frame=page.frameLocator('iframe[title^="Visite 360° ·"]');
    const burger=frame.locator('.nv-visitor-settings-btn');
    await expect(burger.locator('svg circle')).toHaveAttribute('fill','#103c4a');
    await expect(burger.locator('svg path')).toHaveAttribute('stroke','#f8e179');
    if(!await frame.locator('.nv-visitor-settings-panel').isVisible())await burger.click();
    await assertPanel(frame.locator('.nv-visitor-settings-panel'));
  }

  await page.getByRole('button',{name:'Éditer',exact:true}).click();
  if(!await chooser.isVisible())await settings.click();
  await chooser.selectOption('existing');
  await expect(settings.locator('.nv-settings-burger-glyph')).toHaveCount(0);
  await chooser.selectOption('burger');
  await expect(settings.locator('svg circle')).toHaveAttribute('fill','#103c4a');

  const follow=page.getByRole('checkbox',{name:'Reprendre les couleurs de la barre'});
  await follow.check();
  await expect(settings.locator('svg circle')).toHaveAttribute('fill','#5d131a');
  await expect(settings.locator('svg path')).toHaveAttribute('stroke','#f4d69a');
  await page.getByRole('button',{name:'Fermer les réglages',exact:true}).click();
  await page.getByRole('button',{name:'Aperçu',exact:true}).click();
  await settings.click();
  const linkedPanel=page.locator('.view-area .nv-visitor-settings-panel');
  await expect(linkedPanel).toHaveCSS('background-color','rgb(194, 197, 198)');
  await expect(linkedPanel.locator('.nv-vs-row button').first()).toHaveCSS('background-color','rgb(93, 19, 26)');
  await page.getByRole('button',{name:'Aperçu Mobile',exact:true}).click();
  const mobileFrame=page.frameLocator('iframe[title^="Visite 360° ·"]');
  const mobileBurger=mobileFrame.locator('.nv-visitor-settings-btn');
  await expect(mobileBurger.locator('svg circle')).toHaveAttribute('fill','#5d131a');
  await mobileBurger.click();
  await expect(mobileFrame.locator('.nv-visitor-settings-panel')).toHaveCSS('background-color','rgb(194, 197, 198)');
});

test('le fichier HTML NovaVisio affiche le burger G.T Auto à gauche et suit sa publication',async({page,context})=>{
  test.skip(test.info().project.name!=='Chromium','Vérifie le placement bureau du lecteur public');
  await page.goto('/visitor.html');
  const dataUrl=await panorama(page);
  let snapshot:StudioProject={...newProject(),name:'Garage GT auto service Narbonne',barStyle:{
    ...newProject().barStyle,background:'#c2c5c6',button:'#242424',buttonOutline:'#ff0000',icon:'#ffffff',
  },settingsBurger:{enabled:true,background:'#380608',ink:'#f4d69a',followBar:true},scenes:[
    {id:'garage',name:'Extérieur',dataUrl,hotspots:[]},
  ]};
  // Le fichier HTML importé dans NovaTour pointe vers le lecteur /share.html.
  const shareUrl=new URL('/share.html?t='+shareToken,page.url()).href;
  const html=`<!doctype html><iframe id="nv-visit" src="${shareUrl}" style="position:fixed;inset:0;width:100%;height:100%;border:0"></iframe>`;
  await context.route('**/gt-auto-novatour.html',route=>route.fulfill({contentType:'text/html',body:html}));
  await context.route(supabase+'/rest/v1/rpc/nvstudio_get_share',route=>route.fulfill({
    json:{status:'ok',permanent:true,snapshot},headers:{'access-control-allow-origin':'*'},
  }));
  await page.goto('/gt-auto-novatour.html');
  const frame=page.frameLocator('#nv-visit');
  const menu=frame.locator('.nv-visitor-settings');
  const button=menu.locator('button.nv-visitor-settings-btn');
  await expect(button).toBeVisible();
  expect(await menu.evaluate(el=>[el.getBoundingClientRect().left,el.getBoundingClientRect().top])).toEqual([14,14]);
  await expect(button.locator('circle')).toHaveAttribute('fill','#242424');
  await button.click();
  await expect(menu.getByRole('dialog')).toHaveCSS('background-color','rgb(194, 197, 198)');

  // Le fichier HTML reste le même ; seule la version publiée de sa visite change.
  snapshot={...snapshot,barStyle:{...snapshot.barStyle,button:'#143c40'}};
  await page.reload();
  await expect(button.locator('circle')).toHaveAttribute('fill','#143c40');
  expect(await menu.evaluate(el=>[el.getBoundingClientRect().left,el.getBoundingClientRect().top])).toEqual([14,14]);
});

const infoFixture=readFileSync('public/inaya-b-infos-prestige/index.html','utf8').replace('<script src="labels.js"></script>',()=>'<script>'+readFileSync('public/inaya-b-infos-prestige/labels.js','utf8')+'</script>');
for (const viewport of [{width:1280,height:800},{width:390,height:844}]) {
test('Inaya : son et langue dans Infos, sans bouton Paramètres séparé ('+viewport.width+' px)',async({page,context})=>{
  await page.setViewportSize(viewport);
  await page.goto('/visitor.html');
  const dataUrl=await panorama(page);
  const local=new URL('/inaya-b-infos-prestige/',page.url()).origin;
  const inaya='https://novavisio-studio.vercel.app/inaya-b-infos-prestige/';
  let url=inaya;
  const tone=Buffer.alloc(44+32000);
  tone.write('RIFF',0);tone.writeUInt32LE(tone.length-8,4);tone.write('WAVEfmt ',8);
  tone.writeUInt32LE(16,16);tone.writeUInt16LE(1,20);tone.writeUInt16LE(1,22);
  tone.writeUInt32LE(8000,24);tone.writeUInt32LE(16000,28);tone.writeUInt16LE(2,32);tone.writeUInt16LE(16,34);
  tone.write('data',36);tone.writeUInt32LE(32000,40);
  for(let i=0;i<16000;i++)tone.writeInt16LE(Math.round(600*Math.sin(i/8)),44+2*i);
  await context.route(new RegExp('^'+inaya),route=>route.fulfill({
    contentType:'text/html; charset=utf-8',body:infoFixture.replace('<head>','<head><base href="'+local+'/inaya-b-infos-prestige/">'),
  }));
  await context.route('https://www.google.com/maps**',r=>r.abort());
  await context.route(supabase+'/rest/v1/rpc/nvstudio_get_share',route=>{
    const snapshot:StudioProject={...newProject(),name:'Inaya.B',languages:['fr','en','it'],
      scenes:[{id:'a',name:'Entrée',dataUrl,hotspots:[],audioEnabled:true,audioLoop:true,audioDataUrl:'data:audio/wav;base64,'+tone.toString('base64')}],
      bottomBar:[{id:'info',type:'information',title:'Infos',titleTranslations:{en:'Info'},target:'',text:'',url,linkMode:'embed'}]};
    return route.fulfill({json:{status:'ok',permanent:true,snapshot},headers:{'access-control-allow-origin':'*'}});
  });
  await page.goto('/share.html?t='+shareToken);
  await page.getByRole('button',{name:'Avec le son',exact:true}).click();
  const music=page.locator('.nv-audio-layer audio');
  await expect.poll(()=>music.evaluate((a:HTMLAudioElement)=>a.paused)).toBe(false);
  await expect(page.locator('.nv-visitor-settings-btn')).toHaveCount(0);
  await page.getByRole('button',{name:'Infos',exact:true}).click();
  const panel=page.locator('.nv-inaya-info-controls');
  const toggle=panel.getByRole('button',{name:'Son',exact:true});
  await expect(toggle).toHaveAttribute('aria-pressed','true');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed','false');
  await expect.poll(()=>music.evaluate((a:HTMLAudioElement)=>a.paused)).toBe(true);
  await toggle.click();
  await expect.poll(()=>music.evaluate((a:HTMLAudioElement)=>a.paused)).toBe(false);
  const close=page.locator('.tour-dialog header button');
  const closeBox=(await close.boundingBox())!, panelBox=(await panel.boundingBox())!;
  expect(panelBox.y).toBeGreaterThanOrEqual(closeBox.y+closeBox.height);
  await expect(panel.getByRole('button',{name:'Français',exact:true})).toHaveAttribute('aria-pressed','true');
  await panel.getByRole('button',{name:'English',exact:true}).click();
  await expect(panel.getByRole('button',{name:'English',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('.nv-embedded-page iframe')).toHaveAttribute('src',/lang=en/);
  await expect(page.frameLocator('.nv-embedded-page iframe').getByText('Opening hours',{exact:true})).toBeAttached();
  await expect(panel.locator('.nv-inaya-info-flags button')).toHaveCount(3);
  const box=await panel.boundingBox();
  expect(box&&box.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  await page.locator('.tour-dialog header button').click();
  await expect(page.getByRole('button',{name:'Info',exact:true})).toBeVisible();

  url='https://example.com/other-info/';
  await page.reload();
  await expect(page.locator('.nv-visitor-settings-btn')).toHaveCount(0);
});
}

for (const viewport of [{width:1280,height:800},{width:375,height:812}]) {
  test('Au Bureau : son et six langues dans Informations ('+viewport.width+' px)',async({page,context})=>{
    await page.setViewportSize(viewport);
    await page.goto('/visitor.html');
    const dataUrl=await panorama(page);
    const tone=Buffer.alloc(44+32000);
    tone.write('RIFF',0);tone.writeUInt32LE(tone.length-8,4);tone.write('WAVEfmt ',8);
    tone.writeUInt32LE(16,16);tone.writeUInt16LE(1,20);tone.writeUInt16LE(1,22);
    tone.writeUInt32LE(8000,24);tone.writeUInt32LE(16000,28);tone.writeUInt16LE(2,32);tone.writeUInt16LE(16,34);
    tone.write('data',36);tone.writeUInt32LE(32000,40);
    for(let i=0;i<16000;i++)tone.writeInt16LE(Math.round(600*Math.sin(i/8)),44+2*i);
    await context.route('https://aubureaunarbonnepointinfo.vercel.app/assets/**',r=>r.abort());
    await context.route(supabase+'/rest/v1/rpc/nvstudio_get_share',route=>{
      const snapshot:StudioProject={...newProject(),name:'Au Bureau Narbonne',languages:['fr','en','es','de','nl','it'],
        scenes:[{id:'a',name:'Entrée',dataUrl,hotspots:[],audioEnabled:true,audioLoop:true,audioDataUrl:'data:audio/wav;base64,'+tone.toString('base64')}],
        bottomBar:[{id:'info',type:'lien',title:'Informations',target:'',text:'',url:'https://aubureaunarbonnepointinfo.vercel.app/'}]};
      return route.fulfill({json:{status:'ok',permanent:true,snapshot},headers:{'access-control-allow-origin':'*'}});
    });
    await page.goto('/share.html?t='+shareToken);
    await page.getByRole('button',{name:'Avec le son',exact:true}).click();
    const music=page.locator('.nv-audio-layer audio');
    await expect.poll(()=>music.evaluate((a:HTMLAudioElement)=>a.paused)).toBe(false);
    await expect(page.locator('.nv-visitor-settings-btn')).toHaveCount(0);
    await page.getByRole('button',{name:'Informations',exact:true}).click();
    const panel=page.locator('.nv-bureau-info-controls');
    const speaker=panel.getByRole('button',{name:'Son',exact:true});
    const close=page.locator('.tour-dialog header button');
    await expect(speaker).toBeVisible();
    const [speakerBox,closeBox]=await Promise.all([speaker.boundingBox(),close.boundingBox()]);
    expect(speakerBox!.x).toBeGreaterThan(closeBox!.x+closeBox!.width);
    const flagRow=(await panel.locator('.nv-inaya-info-flags').boundingBox())!;
    expect(Math.abs(flagRow.y+flagRow.height/2-speakerBox!.y-speakerBox!.height/2)).toBeLessThan(1);
    expect(speakerBox!.x).toBeGreaterThanOrEqual(flagRow.x+flagRow.width);
    expect(Math.abs(flagRow.x+flagRow.width/2-viewport.width/2)).toBeLessThan(3);
    await speaker.click();
    await expect.poll(()=>music.evaluate((a:HTMLAudioElement)=>a.paused)).toBe(true);
    await speaker.click();
    await expect.poll(()=>music.evaluate((a:HTMLAudioElement)=>a.paused)).toBe(false);
    const flags=panel.locator('.nv-inaya-info-flags button');
    await expect(flags).toHaveCount(6);
    expect(await flags.last().evaluate(el=>el.getBoundingClientRect().right<=el.parentElement!.getBoundingClientRect().right+1)).toBe(true);
    const frame=page.frameLocator('.nv-embedded-page iframe');
    for (const [code,hours] of [['fr','Horaires'],['en','Opening hours'],['es','Horario'],['de','Öffnungszeiten'],['nl','Openingstijden'],['it','Orari']]) {
      const flag=panel.locator('button[lang="'+code+'"]');
      await flag.click();
      await expect(flag).toHaveAttribute('aria-pressed','true');
      await expect(frame.locator('[data-i18n="hours"]')).toHaveText(hours);
      await expect(frame.locator('.d')).toHaveCount(7);
    }
    await close.click();
    await expect(panel).toHaveCount(0);
  });
}

for (const viewport of [{width:1280,height:800},{width:320,height:740}]) {
  test('GT Auto : son et quatre langues dans Informations ('+viewport.width+' px)',async({page,context})=>{
    await page.setViewportSize(viewport);
    await page.goto('/visitor.html');
    const dataUrl=await panorama(page);
    const tone=Buffer.alloc(44+32000);
    tone.write('RIFF',0);tone.writeUInt32LE(tone.length-8,4);tone.write('WAVEfmt ',8);
    tone.writeUInt32LE(16,16);tone.writeUInt16LE(1,20);tone.writeUInt16LE(1,22);
    tone.writeUInt32LE(8000,24);tone.writeUInt32LE(16000,28);tone.writeUInt16LE(2,32);tone.writeUInt16LE(16,34);
    tone.write('data',36);tone.writeUInt32LE(32000,40);
    for(let i=0;i<16000;i++)tone.writeInt16LE(Math.round(600*Math.sin(i/8)),44+2*i);
    await context.route(supabase+'/rest/v1/rpc/nvstudio_get_share',route=>{
      const snapshot:StudioProject={...newProject(),name:'Garage GT auto service Narbonne',languages:['fr','en','es','de'],
        scenes:[{id:'a',name:'Entrée',dataUrl,hotspots:[],audioEnabled:true,audioLoop:true,audioDataUrl:'data:audio/wav;base64,'+tone.toString('base64')}],
        bottomBar:[{id:'info',type:'information',title:'Informations',target:'',text:'',url:'https://novavisio-studio.vercel.app/gt-auto-service-info/'}]};
      return route.fulfill({json:{status:'ok',permanent:true,snapshot},headers:{'access-control-allow-origin':'*'}});
    });
    await page.goto('/share.html?t='+shareToken);
    await page.getByRole('button',{name:'Avec le son',exact:true}).click();
    const music=page.locator('.nv-audio-layer audio');
    await expect.poll(()=>music.evaluate((a:HTMLAudioElement)=>a.paused)).toBe(false);
    await expect(page.locator('.nv-visitor-settings-btn')).toHaveCount(0);
    await page.getByRole('button',{name:'Informations',exact:true}).click();
    const panel=page.locator('.nv-gt-info-controls');
    const speaker=panel.getByRole('button',{name:'Son',exact:true});
    const close=page.locator('.tour-dialog header button');
    await expect(speaker).toBeVisible();
    const [speakerBox,closeBox]=await Promise.all([speaker.boundingBox(),close.boundingBox()]);
    expect(speakerBox!.x).toBeGreaterThan(closeBox!.x+closeBox!.width);
    const flagRow=(await panel.locator('.nv-inaya-info-flags').boundingBox())!;
    expect(Math.abs(flagRow.y+flagRow.height/2-speakerBox!.y-speakerBox!.height/2)).toBeLessThan(1);
    expect(speakerBox!.x).toBeGreaterThanOrEqual(flagRow.x+flagRow.width);
    expect(Math.abs(flagRow.x+flagRow.width/2-viewport.width/2)).toBeLessThan(3);
    await speaker.click();
    await expect.poll(()=>music.evaluate((a:HTMLAudioElement)=>a.paused)).toBe(true);
    await speaker.click();
    await expect.poll(()=>music.evaluate((a:HTMLAudioElement)=>a.paused)).toBe(false);
    const flags=panel.locator('.nv-inaya-info-flags button');
    await expect(flags).toHaveCount(4);
    expect(await flags.last().evaluate(el=>el.getBoundingClientRect().right<=el.parentElement!.getBoundingClientRect().right+1)).toBe(true);
    const frame=page.frameLocator('.nv-embedded-page iframe');
    for (const [code,hours] of [['fr','Horaires'],['en','Opening hours'],['es','Horario'],['de','Öffnungszeiten']]) {
      const flag=panel.locator('button[lang="'+code+'"]');
      await flag.click();
      await expect(flag).toHaveAttribute('aria-pressed','true');
      await expect(frame.locator('dt[data-i="u20"]')).toHaveText(hours);
      await expect(frame.locator('.nv-langbar')).toHaveCount(0);
    }
    await close.click();
    await expect(panel).toHaveCount(0);
  });
}

for(const viewport of [{width:1280,height:720},{width:320,height:740}]){
  test('GT Auto : nouveau panneau recyclage ('+viewport.width+' px)',async({page})=>{
    await page.setViewportSize(viewport);
    await page.goto('/gt-auto-service-recyclage/?lang=de');
    await expect(page.locator('html')).toHaveAttribute('lang','de');
    await expect(page.locator('.waste-list li')).toHaveCount(7);
    await expect.poll(()=>page.locator('.waste-photo,.cycle,.logo').evaluateAll(imgs=>imgs.every(x=>(x as HTMLImageElement).naturalWidth>0))).toBe(true);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
    if(viewport.width<768) await page.locator('.waste-list li').last().scrollIntoViewIfNeeded();
    await expect(page.locator('.waste-list li').last()).toBeInViewport();
  });
}

for(const viewport of [{width:1280,height:800},{width:375,height:740}]){
  test('GT Auto : une langue pour la visite, Photos et Recyclage ('+viewport.width+' px)', async({page,context})=>{
    await page.setViewportSize(viewport);
    await page.goto('/visitor.html');
    const dataUrl=await panorama(page);
    const base='https://novavisio-studio.vercel.app/gt-auto-service-';
    const item=(id:string,title:string,type:'information'|'lien'|'gallery',url='')=>({id,title,type,url,text:'',target:''});
    await context.route(supabase+'/rest/v1/rpc/nvstudio_get_share',route=>{
      const snapshot:StudioProject={...newProject(),name:'Garage GT Auto Service Narbonne',languages:['fr','en','es','de'],sphereLabels:true,
        scenes:[{id:'a',name:'Rue',dataUrl,hotspots:[{id:'recycle',type:'lien',title:'Ouvrir un lien',text:'',target:'',yaw:0,pitch:0,url:base+'recyclage/'}]},
          {id:'b',name:'Coin recyclage',dataUrl,hotspots:[]}],
        bottomBar:[item('map','Carte','information','https://www.google.com/maps/place/GT+Auto+Service/'),item('photo','Photos','lien',base+'galerie/'),
          item('spaces','Espaces','gallery'),item('call','Appeler','lien','tel:+33468424196'),item('info','Informations','information',base+'info/')]};
      return route.fulfill({json:{status:'ok',permanent:true,snapshot},headers:{'access-control-allow-origin':'*'}});
    });
    await page.goto('/share.html?t='+shareToken);
    await expect(page.locator('.tour-app')).toBeVisible();
    const optionalSound=page.getByRole('button',{name:'Sans le son',exact:true});if(await optionalSound.isVisible())await optionalSound.click();
    const nav=page.locator('.tour-bottom-bar'),modal=page.locator('.tour-dialog'),f=page.frameLocator('.nv-embedded-page iframe');
    let current='Informations';
    for(const [code,info,call,spaces,street,photos,recycling] of [
      ['en','Information','Call','Spaces','Street','Photos','Recycling'],
      ['es','Información','Llamar','Espacios','Calle','Fotos','Reciclaje'],
      ['de','Informationen','Anrufen','Bereiche','Straße','Fotos','Recycling'],
      ['fr','Informations','Appeler','Espaces','Rue','Photos','Recyclage'],
    ]){
      await nav.getByRole('button',{name:current,exact:true}).click();
      await modal.locator('.nv-gt-info-controls button[lang="'+code+'"]').click();
      await expect(modal.locator('h2')).toHaveText(info);
      await expect(f.locator('html')).toHaveAttribute('lang',code);
      await expect(f.locator('#burger')).not.toBeVisible();
      await expect(f.locator('#menu')).toBeVisible();
      await expect(page.locator('.tour-app')).toHaveAttribute('lang',code);
      await modal.locator('header button').click();
      await expect(nav.getByRole('button',{name:call,exact:true})).toBeVisible();
      await nav.getByRole('button',{name:spaces,exact:true}).click();
      await expect(page.locator('.nv-gallery-card').getByText(street,{exact:true})).toBeVisible();
      await page.locator('.nv-gallery-close').click();
      await nav.getByRole('button',{name:photos,exact:true}).click();
      await expect(f.locator('html')).toHaveAttribute('lang',code);
      await modal.locator('header button').click();
      const marker=page.locator('#psv-marker-recycle');await expect(marker).toBeVisible();
      await marker.click();
      await expect(modal.locator('h2')).toHaveText(recycling);
      await expect(f.locator('html')).toHaveAttribute('lang',code);
      await expect(f.locator('.waste-list li')).toHaveCount(7);
      await modal.locator('header button').click();
      current=info;
    }
  });
}

for(const viewport of [{width:1440,height:900},{width:320,height:740}]){
  test('Figurotta : réglages dans Infos et drapeaux dégagés ('+viewport.width+' px)', async({page,context})=>{
    await page.setViewportSize(viewport);
    await page.goto('/visitor.html');
    const dataUrl=await panorama(page);
    await context.route(supabase+'/rest/v1/rpc/nvstudio_get_share',route=>{
      const snapshot:StudioProject={...newProject(),name:'Figurotta',languages:['fr','es','de','en','nl'],
        scenes:[{id:'a',name:'Entrée',dataUrl,hotspots:[]}],
        bottomBar:[{id:'info',type:'lien',title:'Informations',text:'',target:'',url:'https://novavisio-studio.vercel.app/campingfigurotta-infos/'}]};
      return route.fulfill({json:{status:'ok',permanent:true,snapshot},headers:{'access-control-allow-origin':'*'}});
    });
    await page.goto('/share.html?t='+shareToken);
    await expect(page.locator('.tour-bottom-bar .tour-bar-button')).toBeVisible();
    await expect(page.locator('.nv-visitor-settings-btn')).toHaveCount(0);
    await page.locator('.tour-bar-button').click();
    const settings=page.locator('.nv-figurotta-info-controls');
    const frame=page.frameLocator('.nv-embedded-page iframe');
    const sound=settings.locator('.nv-inaya-info-sound');
    await expect(sound).toBeVisible();
    await sound.click();await expect(sound).toHaveAttribute('aria-pressed','true');
    await sound.click();await expect(sound).toHaveAttribute('aria-pressed','false');
    for(const lang of ['en','es','de','nl','fr']){
      const flag=settings.locator('button[lang="'+lang+'"]');
      await flag.click();await expect(flag).toHaveAttribute('aria-pressed','true');
      await expect(frame.locator('html')).toHaveAttribute('lang',lang);
      await expect(frame.locator('.top .lang')).not.toBeVisible();
    }
    const bar=await settings.boundingBox(), close=await page.locator('.tour-dialog header button').boundingBox();
    const flagBox=await settings.locator('.nv-inaya-info-flags').boundingBox();
    expect(bar!.y).toBeGreaterThanOrEqual(close!.y+close!.height);
    expect(Math.abs(flagBox!.x+flagBox!.width/2-viewport.width/2)).toBeLessThan(3);
    if(viewport.width>900){
      const offset=await frame.locator('.hero').evaluate(el=>Math.abs(el.querySelector('.hl')!.getBoundingClientRect().top-el.querySelector('.gal .g0')!.getBoundingClientRect().top));
      expect(offset).toBeLessThan(2);
    }
    await page.goto('/campingfigurotta-infos/?visite&lang=fr');
    const ownFlags=page.locator('.top .lang');
    await expect(ownFlags).toBeVisible();
    const own=await ownFlags.boundingBox();
    expect(Math.abs(own!.x+own!.width/2-viewport.width/2)).toBeLessThan(3);
    await ownFlags.locator('button[data-l="nl"]').click();
    await expect(page.locator('html')).toHaveAttribute('lang','nl');
  });
}

test('Infos natif : six drapeaux et langue partagée, visibilité Paramètres par projet',async({page,context})=>{
  await page.setViewportSize({width:320,height:740});
  await page.goto('/visitor.html');
  const dataUrl=await panorama(page);
  let visible:boolean|undefined;
  await context.route(supabase+'/rest/v1/rpc/nvstudio_get_share',route=>{
    const snapshot:StudioProject={...newProject(),name:'Test Informations',settingsButtonVisible:visible,
      scenes:[{id:'a',name:'Entrée',dataUrl,hotspots:[]}],
      bottomBar:[{id:'i',type:'information',title:'Informations',titleTranslations:{en:'About'},target:'',url:'',text:'Texte français',translations:{en:'English text'}}]};
    return route.fulfill({json:{status:'ok',permanent:true,snapshot},headers:{'access-control-allow-origin':'*'}});
  });
  const url='/share.html?t='+shareToken;
  await page.goto(url);
  await page.getByRole('button',{name:'Informations',exact:true}).click();
  const panel=page.locator('.nv-centered-info-controls');
  const flags=panel.locator('.nv-inaya-info-flags');
  await expect(flags.locator('button')).toHaveCount(6);
  expect(await flags.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
  await expect(page.locator('.nv-visitor-settings-btn')).toHaveCount(0);
  await flags.getByRole('button',{name:'English'}).click();
  await expect(page.locator('.tour-dialog h2')).toHaveText('About');
  await expect(page.locator('.tour-dialog-text')).toHaveText('English text');
  await page.getByRole('button',{name:'Close',exact:true}).click();
  await expect(page.getByRole('button',{name:'About',exact:true})).toBeVisible();
  visible=true;
  await page.reload();
  await expect(page.locator('.nv-visitor-settings-btn')).toBeVisible();
  await page.locator('.nv-visitor-settings-btn').click();
  await expect(page.locator('.tour-dialog h2')).toHaveText('About');
  await expect(page.locator('.nv-visitor-settings-panel')).toHaveCount(0);
  visible=false;
  await page.reload();
  await expect(page.getByRole('button',{name:'About',exact:true})).toBeVisible();
  await expect(page.locator('.nv-visitor-settings-btn')).toHaveCount(0);
});


test('la grille publique des panoramas aligne les vignettes et titres courts ou longs',async({page,context})=>{
  await page.goto('/visitor.html');
  const dataUrl=await panorama(page);
  const names=['Entrée','Comptoir','Boutique · Grande vitrine de bijoux','Miroir','Couloir','Espace central'];
  const snapshot:StudioProject={...newProject(),name:'Galerie de test',preparationComplete:true,introEnabled:false,
    scenes:names.map((name,i)=>({id:String(i),name,dataUrl,hotspots:[]})),
    bottomBar:[{id:'pano-gallery',type:'gallery',title:'Panoramas',target:'',text:'',url:''}]};
  await context.route(supabase+'/rest/v1/rpc/nvstudio_get_share',route=>route.fulfill({
    json:{status:'ok',permanent:true,snapshot},headers:{'access-control-allow-origin':'*'},
  }));
  await page.goto('/share.html?t='+shareToken);
  for(const [width,columns] of [[1440,4],[390,2]]){
    await page.setViewportSize({width,height:900});
    await page.getByRole('button',{name:'Panoramas',exact:true}).click();
    const cards=page.locator('.nv-gallery-card');
    await expect(cards).toHaveCount(names.length);
    await expect(page.locator('.nv-gallery-grid')).toHaveCSS('grid-template-columns',new RegExp('^([\\d.]+px ){'+(columns-1)+'}[\\d.]+px$'));
    const sizes=await cards.evaluateAll(els=>els.map(el=>({
      height:(el as HTMLElement).offsetHeight,thumb:(el.querySelector('.nv-gallery-thumb') as HTMLElement).offsetHeight,
    })));
    expect(Math.max(...sizes.map(s=>s.height))-Math.min(...sizes.map(s=>s.height))).toBeLessThanOrEqual(1);
    expect(Math.max(...sizes.map(s=>s.thumb))-Math.min(...sizes.map(s=>s.thumb))).toBeLessThanOrEqual(1);
    await cards.last().click();
    await expect(page.locator('.nv-gallery-card')).toHaveCount(0);
  }
});

test('lecteur progressif : ouvre et navigue sur les aperçus même si les originaux attendent',async({page,context})=>{
  await page.goto('/visitor.html');
  const body=Buffer.from((await panorama(page)).split(',')[1],'base64');
  const headers={'access-control-allow-origin':'*'};
  const calls:string[]=[];
  let releaseHD=()=>{};
  const gate=new Promise<void>(resolve=>{releaseHD=resolve;});
  const scenes:StudioProject['scenes']=[
    {id:'a',name:'Accueil léger',dataUrl:'nvmedia:a-full.jpg',dayPreviewDataUrl:'nvmedia:a-preview.jpg',hotspots:[
      {id:'go',type:'navigation',yaw:0,pitch:0,text:'',title:'Vers le salon',target:'b',sphere:true}
    ]},
    {id:'b',name:'Salon léger',dataUrl:'nvmedia:b-full.jpg',dayPreviewDataUrl:'nvmedia:b-preview.jpg',hotspots:[
      {id:'back',type:'navigation',yaw:0,pitch:0,text:'',title:'Retour',target:'a',sphere:true}
    ]},
    {id:'c',name:'Petit voisin',dataUrl:'nvmedia:c-full.jpg',dayPreviewDataUrl:'nvmedia:c-preview.jpg',hotspots:[]},
    {id:'d',name:'Pièce éloignée',dataUrl:'nvmedia:d-full.jpg',dayPreviewDataUrl:'nvmedia:d-preview.jpg',hotspots:[]},
  ];
  await context.route(supabase+'/rest/v1/rpc/nvstudio_get_share',r=>r.fulfill({headers,json:{status:'ok',permanent:true,snapshot:{...newProject(),name:'Test progressif',scenes,transitionMs:0}}}));
  await context.route(supabase+'/storage/v1/object/**',async r=>{
    const f=new URL(r.request().url()).pathname.split('/').at(-1)!;
    calls.push(f);
    if(f.endsWith('-full.jpg'))await gate;
    // The first stale full download is corrupt: it must not disturb another displayed destination.
    await r.fulfill({headers,contentType:'image/jpeg',body:f==='a-full.jpg'?Buffer.from('bad'):body});
  });
  try {
    await page.goto('/share.html?t='+shareToken);
    const go=page.locator('#psv-marker-go');
    await expect(go).toBeVisible();
    await expect.poll(()=>calls.includes('a-full.jpg')&&calls.includes('b-preview.jpg')).toBe(true);
    expect(calls[0]).toBe('a-preview.jpg');
    expect(calls).not.toContain('b-full.jpg');
    expect(calls).not.toContain('c-full.jpg');
    expect(calls).not.toContain('c-preview.jpg'); // no relationship to A and not adjacent in its ordering
    await go.click();
    await expect(page.locator('#psv-marker-back')).toBeVisible();
    await expect.poll(()=>calls.includes('b-full.jpg')&&calls.includes('c-preview.jpg')).toBe(true);
    expect(calls).not.toContain('d-preview.jpg');
    releaseHD();
    await expect(page.locator('#psv-marker-back')).toBeVisible();
    await expect(page.getByText('The panorama cannot be loaded')).toHaveCount(0);
  }finally{releaseHD();}
});

test('lecteur progressif : l’original reste accessible lorsque l’aperçu manque',async({page,context})=>{
  await page.goto('/visitor.html');
  const body=Buffer.from((await panorama(page)).split(',')[1],'base64');
  const headers={'access-control-allow-origin':'*'};
  const calls:string[]=[];
  await context.route(supabase+'/rest/v1/rpc/nvstudio_get_share',r=>r.fulfill({headers,json:{status:'ok',permanent:true,snapshot:{...newProject(),scenes:[
    {id:'a',name:'Original de secours',dataUrl:'nvmedia:real.jpg',dayPreviewDataUrl:'nvmedia:missing.jpg',hotspots:[]}
  ]}}}));
  await context.route(supabase+'/storage/v1/object/**',r=>{
    const f=new URL(r.request().url()).pathname.split('/').at(-1)!;calls.push(f);
    return f==='missing.jpg'?r.fulfill({headers,status:404,json:{message:'not found'}}):r.fulfill({headers,contentType:'image/jpeg',body});
  });
  await page.goto('/share.html?t='+shareToken);
  await expect(page.getByText('Original de secours',{exact:true})).toBeVisible();
  expect(calls.slice(0,2)).toEqual(['missing.jpg','real.jpg']);
});
