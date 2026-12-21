import {expect,test} from '@playwright/test';
import {newProject,type StudioProject} from '../src/storage';

test('Icône du lien : changement sur le point provisoire et sauvegarde',async({page,context})=>{
  test.setTimeout(80000);
  await context.route('https://novastudioe2e.supabase.co/**',route=>route.abort());
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.setViewportSize({width:1280,height:840});
  await page.goto('/visitor.html');
  const media=await page.evaluate(()=>{
    const canvas=document.createElement('canvas');canvas.width=768;canvas.height=384;
    const c=canvas.getContext('2d')!;c.fillStyle='#267656';c.fillRect(0,0,768,384);
    c.fillStyle='#eed3ad';c.fillRect(20,250,740,130);return canvas.toDataURL('image/jpeg');
  });
  const project={...newProject(),name:'Icône du lien en aperçu',introEnabled:false,preparationComplete:true,vrEnabled:false,bottomBar:[],
    scenes:[{id:'p1',name:'Entrée',dataUrl:media,hotspots:[]},{id:'p2',name:'Salon',dataUrl:media,hotspots:[]}]};
  await page.evaluate(async snapshot=>{
    const db=await new Promise<IDBDatabase>((ok,fail)=>{
      const req=indexedDB.open('novavisio-studio-v1',1);req.onupgradeneeded=()=>req.result.createObjectStore('projects');req.onerror=fail;req.onsuccess=()=>ok(req.result);
    });
    try{await new Promise<void>((ok,fail)=>{
      const tx=db.transaction('projects','readwrite');tx.objectStore('projects').put(snapshot,'current');tx.oncomplete=()=>ok();tx.onerror=fail;
    });}finally{db.close();}
  },project);
  await page.goto('/');
  await expect(page.getByRole('textbox',{name:'Nom du projet'})).toHaveValue(project.name,{timeout:20000});
  const welcome=page.getByRole('status',{name:'Depuis ta dernière visite'});
  if(await welcome.isVisible())await welcome.getByRole('button',{name:'OK',exact:true}).press('Enter');
  await page.getByRole('button',{name:'Aperçu',exact:true}).press('Enter');
  const frame=page.frameLocator('iframe[title="Visite 360° · Ordinateur"]');
  await expect(page.getByRole("button",{name:"Enregistrer la vue de cible"})).toBeEnabled({timeout:20000});
  await page.getByRole('group',{name:'Outils d’aperçu'}).getByRole('button',{name:'Ajouter un lien'}).click();
  const panel=page.getByRole('complementary',{name:'Ajouter un lien'});
  const pano=frame.locator('.tour-panorama[data-studio-pick=true]');
  await expect(pano).toBeVisible({timeout:15000});
  const box=(await pano.boundingBox())!;
  await page.mouse.click(box.x+box.width*.50,box.y+box.height*.42);
  const marker=frame.locator('[id*="nv-preview-link-anchor:"]');
  await expect(marker).toBeVisible();
  const icons=panel.getByRole('group',{name:'Pictogrammes du lien'});
  await icons.getByRole('button',{name:'Icône photo',exact:true}).click();
  const markerIcon=marker.locator('img').first();
  await expect(markerIcon).toHaveAttribute('src',/^data:image\/png/);
  const first=(await markerIcon.getAttribute('src'))!;
  await icons.getByRole('button',{name:'Icône clé',exact:true}).click();
  await expect(icons.getByRole('button',{name:'Icône clé',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(markerIcon).not.toHaveAttribute('src',first);
  await panel.getByLabel('Adresse du lien').fill('https://example.test/arrivee/');
  await panel.getByRole('button',{name:'Ajouter le lien',exact:true}).click();
  await expect(marker).toHaveCount(0);
  await panel.getByRole('button',{name:'Enregistrer le brouillon'}).click();
  await expect(panel.getByRole('status')).toContainText('Aucune visite republiée');
  const draft=await page.evaluate(()=>new Promise<StudioProject>((resolve,reject)=>{
    const db=indexedDB.open('novavisio-studio-v1',1);db.onerror=()=>reject(db.error);
    db.onsuccess=()=>{const req=db.result.transaction('projects').objectStore('projects').get('current');req.onerror=()=>reject(req.error);req.onsuccess=()=>{resolve(req.result);db.result.close();};};
  }));
  expect(draft.scenes[0].hotspots).toHaveLength(1);
  expect(draft.scenes[0].hotspots[0]).toMatchObject({type:'lien',url:'https://example.test/arrivee/',iconId:'nv-point-mono-v1-key-normal',hoverIconId:'nv-point-mono-v1-key-hover',pressedIconId:'nv-point-mono-v1-key-pressed'});
  expect(draft.icons.map(icon=>icon.id)).not.toContain('nv-point-mono-v1-photo-normal');
  expect(draft.scenes[1].hotspots).toHaveLength(0);
});
