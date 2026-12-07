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
  const client=assistant.getByPlaceholder(/Le Mas des Oliviers/);
  await expect(client).toHaveValue('');
  await expect(assistant.getByText('Appliquer à la visite en cours')).toHaveCount(0);
  await client.fill('Essai annulé');
  await assistant.getByRole('button',{name:'Annuler'}).click();
  await expect(page.getByRole('textbox',{name:'Nom du projet'})).toHaveValue('Visite précédente');

  await openAssistant();
  await expect(client).toHaveValue('');
  await client.fill('Atelier du Canal');
  await assistant.getByRole('button',{name:/Interface & Menus automatiques/}).click();
  await assistant.getByRole('button',{name:'Créer la nouvelle visite',exact:true}).click();
  await expect(assistant).toHaveCount(0);
  await expect(page.getByRole('textbox',{name:'Nom du projet'})).toHaveValue('Atelier du Canal');
  await expect(page.locator('.panorama canvas')).toHaveCount(0);
  await expect(page.getByRole('button',{name:/Reprendre « Visite précédente »/})).toBeVisible();
});

test('NovaStudio AI conserve le logo dans les trois états et applique les boutons sans importer le catalogue',async({page,context})=>{
  await context.route(supabase+'/**',route=>route.abort());
  await page.goto('/');
  await closePreparation(page);
  await page.getByRole('button',{name:'Ouvrir le menu de navigation'}).click();
  await page.getByRole('navigation',{name:'Navigation NovaStudio'}).getByRole('button',{name:'NovaStudio AI',exact:true}).click();
  const assistant=page.getByRole('dialog',{name:'NovaStudio AI'});
  await assistant.getByPlaceholder(/Le Mas des Oliviers/).fill('Identité du client');
  const logo=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><path fill="#380608" d="M0 0h75v100H0z"/><path fill="#f4d69a" d="M75 0h25v100H75z"/></svg>');
  await assistant.locator('input[accept*="image/svg+xml"]').setInputFiles({name:'logo-client.svg',mimeType:'image/svg+xml',buffer:logo});
  await expect(assistant.getByText('Couleurs du logo :', {exact:false})).toContainText('#380608');
  await assistant.getByRole('button',{name:/Icônes & Boutons/}).click();
  await expect(assistant.getByText(/Palette des boutons issue du logo client/)).toContainText('#f4d69a');
  const sample=assistant.locator('.nv-ai-icon-card img').first();
  const formats=[];
  for(const name of ['Normal','Survol','Pressé']){
    await assistant.locator('.nv-ai-state-switcher').getByRole('button',{name:new RegExp(name)}).click();
    formats.push(decodeURIComponent(await sample.getAttribute('src')||''));
  }
  expect(formats[0]).toContain('fill="#380608"');
  expect(new Set(formats).size).toBe(3);
  await assistant.getByRole('button',{name:/Interface & Menus automatiques/}).click();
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
  await expect(assistant.getByLabel('Lien de réservation')).toBeVisible();
  await sector.selectOption('restaurant');
  expect(await menuTitles.evaluateAll(elements=>elements.map(e=>(e as HTMLInputElement).value))).toEqual(['Carte','Photos','Panoramas','Appel','Info']);
  await assistant.getByLabel('Lien de la carte').fill('https://example.com/carte.pdf');
  await assistant.getByLabel('Numéro pour le bouton Appel').fill('04 68 00 00 00');
  await assistant.getByLabel('Choix du bouton 2').selectOption('siteweb');
  await assistant.getByLabel('Adresse du site internet',{exact:true}).fill('https://example.com/');
  await assistant.getByLabel('Libellé du bouton 2').fill('Notre site');
  await expect(barPreview.getByText('Notre site',{exact:true})).toBeVisible();

  await assistant.getByRole('button',{name:'Créer la nouvelle visite',exact:true}).click();
  await expect(assistant).toHaveCount(0);
  const panoramaFile=page.waitForEvent('filechooser');
  await page.getByRole('button',{name:'Importer les panoramas',exact:true}).click();
  const chooser=await panoramaFile;
  await expect(page.getByRole('button',{name:'Fermer la préparation'})).toHaveCount(0);
  const data=Buffer.from((await panorama(page)).split(',')[1],'base64');
  await chooser.setFiles([{name:'Entrée.jpg',mimeType:'image/jpeg',buffer:data}]);
  await expect(page.locator('.panorama canvas').first()).toBeVisible();
  const bar=page.getByRole('navigation',{name:'Barre interactive de la visite'});
  for(const name of ['Carte','Notre site','Panoramas','Appel','Info'])await expect(bar.getByRole('button',{name,exact:true})).toBeVisible();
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
  await panel.getByRole('textbox',{name:'Texte',exact:true}).fill('Pâtes du jour');
  await page.keyboard.press('Control+s');
  await expect(page.getByRole('status').filter({hasText:'Sauvegardé localement'})).toBeVisible();
  await page.reload();
  await expect.poll(()=>getColor(carte)).toBe('rgb(74, 195, 254)');
  await page.getByRole('button',{name:'Aperçu',exact:true}).press('Enter');
  await expect(carte).toHaveCSS('border-top-color','rgb(253, 196, 85)');
  await carte.click();
  await expect(page.getByText('Pâtes du jour',{exact:true})).toBeVisible();
});
