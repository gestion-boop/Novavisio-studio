import {describe,expect,it} from 'vitest';
import {projectForSpaceExport,sceneForSpaceDisplay,stripExcluded} from '../src/spaces';
import {roomNameVisible} from '../src/storage';

const img='data:image/jpeg;base64,AAAA';
const scene=(id:string,extra:Record<string,unknown>={})=>({id,name:id,dataUrl:img,hotspots:[],...extra});
const project=(over:Record<string,unknown>={})=>({
  version:1,name:'Camping',languages:['fr'],icons:[],audioTracks:[],bottomBar:[],
  scenes:[
    scene('a',{nightSourceSceneId:'night',hotspots:[{id:'h1',type:'navigation',target:'b'},{id:'h2',type:'navigation',target:'c'}]}),
    scene('b'),scene('c'),scene('night',{excluded:true}),scene('d')
  ],
  spaces:[{id:'s1',name:'Kota',sceneIds:['a','b']},{id:'s2',name:'Autre',sceneIds:['c','d']}],
  ...over
}) as never;

describe('export d’un espace',()=>{
  it('ne contient que les panoramas de l’espace',()=>{
    const p=project();
    const out=projectForSpaceExport(p,(p as any).spaces[0],true);
    expect(out.scenes.map(s=>s.id)).toEqual(['a','b']);
    expect(out.spaces).toEqual([]);
  });
  it('retire les flèches qui mènent vers un autre espace',()=>{
    const p=project();
    const out=projectForSpaceExport(p,(p as any).spaces[0],true);
    expect(out.scenes[0].hotspots.map(h=>h.target)).toEqual(['b']);
  });
  it('garde le mode nuit même si le panorama de nuit est décoché',()=>{
    const p=project();
    const out=projectForSpaceExport(p,(p as any).spaces[0],true);
    expect(out.scenes[0].nightDataUrl).toBe(img);
    expect(out.scenes[0].nightSourceSceneId).toBeUndefined();
  });
  it('garde le mode nuit dans l’export du projet complet',()=>{
    const out=projectForSpaceExport(project(),null,true);
    expect(out.scenes.find(s=>s.id==='a')?.nightDataUrl).toBe(img);
    expect(out.scenes.some(s=>s.id==='night')).toBe(false);
  });
  it('reporte le réglage « nom de la pièce » de l’espace, sauf réglage propre au panorama',()=>{
    const p=project({
      scenes:[scene('a'),scene('b',{showRoomName:true}),scene('c')],
      spaces:[{id:'s1',name:'Kota',sceneIds:['a','b'],showRoomName:false}]
    });
    const out=projectForSpaceExport(p,(p as any).spaces[0],true);
    expect(roomNameVisible(out,out.scenes[0])).toBe(false);
    expect(roomNameVisible(out,out.scenes[1])).toBe(true);
  });
  it('vide les boutons de la barre qui pointent vers un autre espace',()=>{
    const p=project({bottomBar:[{id:'x',title:'Aller',type:'navigation',target:'c'},{id:'y',title:'Ici',type:'navigation',target:'b'}]});
    const out=projectForSpaceExport(p,(p as any).spaces[0],true);
    expect(out.bottomBar.map(b=>b.target)).toEqual(['','b']);
  });
});

describe('panoramas décochés',()=>{
  it('chaque espace garde son propre lien de bouton, sans changer les autres espaces',()=>{
    const p=project({bottomBar:[{id:'g',type:'lien',title:'Galerie',url:'https://commun.test/'}],
      spaces:[{id:'s1',name:'Kota',sceneIds:['a','b'],barUrls:{g:'https://kota.test/'}},{id:'s2',name:'Autre',sceneIds:['c','d']}]});
    const sp=(p as any).spaces;
    expect(projectForSpaceExport(p,sp[0],true).bottomBar[0].url).toBe('https://kota.test/');
    expect(projectForSpaceExport(p,sp[1],true).bottomBar[0].url).toBe('https://commun.test/');
    expect((p as any).bottomBar[0].url).toBe('https://commun.test/');
  });
  it('stripExcluded retire le panorama mais copie sa photo de nuit',()=>{
    const out=stripExcluded(project());
    expect(out.scenes.some(s=>s.id==='night')).toBe(false);
    expect(out.scenes.find(s=>s.id==='a')?.nightDataUrl).toBe(img);
  });
  it('recopie les photos de la bibliothèque dans le bouton Photos avant de la retirer (galerie non vide sur le lien public)',()=>{
    const lib=[{id:'m1',kind:'photo',name:'Salon',provider:'local',url:'',data:img},{id:'m2',kind:'photo',name:'Cuisine',provider:'local',url:'',data:img}];
    const p=project({mediaLibrary:lib,bottomBar:[{id:'ph',title:'Photos',type:'photos',target:'',photos:[]}]});
    const whole=projectForSpaceExport(p,null,true);
    expect(whole.mediaLibrary).toBeUndefined();
    expect(whole.bottomBar[0].photos?.map(m=>m.id)).toEqual(['m1','m2']);
    const space=projectForSpaceExport(p,(p as any).spaces[0],true);
    expect(space.bottomBar[0].photos?.map(m=>m.id)).toEqual(['m1','m2']);
  });
  it('ne touche pas un bouton Photos qui a déjà ses propres photos',()=>{
    const own=[{id:'own',kind:'photo',name:'A',provider:'local',url:'',data:img}];
    const p=project({mediaLibrary:[{id:'m1',kind:'photo',name:'B',provider:'local',url:'',data:img}],bottomBar:[{id:'ph',title:'Photos',type:'photos',target:'',photos:own}]});
    expect(projectForSpaceExport(p,null,true).bottomBar[0].photos?.map(m=>m.id)).toEqual(['own']);
  });
});

describe('espace affiché dans l’éditeur',()=>{
  it('isole la navigation de l’espace sans supprimer de sphères ni masquer les infos',()=>{
    const p=project({
      scenes:[
        scene('a',{hotspots:[
          {id:'in',type:'navigation',target:'b',sphere:true},
          {id:'out',type:'navigation',target:'c',sphere:true},
          {id:'other-space',type:'navigation',target:'b',targetSpaceId:'s2'},
          {id:'info',type:'information'},{id:'draft',type:'navigation',target:''}
        ]}),scene('b'),scene('c')
      ],
      spaces:[{id:'s1',name:'Tipi',sceneIds:['a','b']},{id:'s2',name:'Cabane',sceneIds:['b','c']}]
    });
    const main=p as import('../src/storage').StudioProject;
    const source=main.scenes[0];
    const visible=sceneForSpaceDisplay(main,source,main.spaces![0],false);
    expect(visible.hotspots.map(h=>h.id)).toEqual(['in','info','draft']);
    expect(sceneForSpaceDisplay(main,source,null,false)).toBe(source);
    expect(source.hotspots).toHaveLength(5);
  });
  it('garde le panorama décoché disponible en édition, pas dans l’aperçu',()=>{
    const p=project({scenes:[scene('a',{hotspots:[{id:'jump',type:'navigation',target:'b'}]}),scene('b',{excluded:true})]}) as import('../src/storage').StudioProject;
    expect(sceneForSpaceDisplay(p,p.scenes[0],p.spaces![0],false).hotspots).toHaveLength(1);
    expect(sceneForSpaceDisplay(p,p.scenes[0],p.spaces![0],true).hotspots).toHaveLength(0);
  });
});
