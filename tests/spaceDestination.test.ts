import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {spaceEntrySceneId,resolveNavigationTarget,withResolvedSpaceTargets,stripExcluded,projectForSpaceExport} from '../src/spaces';
import {newProject,validateProject} from '../src/storage';

/**
 * Destinations « Espace » des points de navigation (décision de Sylvain du
 * 2026-12-17, maquettes validées) : un point peut viser un espace du projet ;
 * le visiteur arrive alors sur le PANORAMA D'ENTRÉE de cet espace, que
 * l'utilisateur définit par espace (à défaut, le premier panorama de
 * l'espace). Ces tests couvrent la résolution, les garde-fous et les
 * surfaces de l'éditeur (inspecteur, galerie, gestion d'espace, visiteur).
 */
const img='data:image/jpeg;base64,AAAA';
const scene=(id:string,extra:Record<string,unknown>={})=>({id,name:id,dataUrl:img,hotspots:[],...extra});
const project=(over:Record<string,unknown>={})=>({
  version:1,name:'Test',languages:['fr'],icons:[],audioTracks:[],bottomBar:[],
  scenes:[scene('a'),scene('b'),scene('c'),scene('d'),scene('e'),scene('x',{excluded:true})],
  spaces:[
    {id:'s1',name:'Maison',sceneIds:['x','a','b']},
    {id:'s2',name:'Jardin',sceneIds:['c','d'],entrySceneId:'d'},
    {id:'s3',name:'Vide',sceneIds:[]}
  ],
  ...over
}) as never;
const nav=(extra:Record<string,unknown>)=>({id:'h',type:'navigation',title:'',text:'',target:'',yaw:0,pitch:0,...extra}) as never;

describe('panorama d’entrée d’un espace',()=>{
  it('par défaut : le premier panorama de l’espace, panoramas décochés ignorés',()=>{
    const p=project();
    expect(spaceEntrySceneId(p,(p as any).spaces[0])).toBe('a'); // 'x' est décoché
  });
  it('le panorama d’entrée choisi par l’utilisateur gagne',()=>{
    const p=project();
    expect(spaceEntrySceneId(p,(p as any).spaces[1])).toBe('d');
  });
  it('entrée choisie hors de l’espace ou décochée : repli sur le premier panorama',()=>{
    const p=project({spaces:[
      {id:'s1',name:'Maison',sceneIds:['a','b'],entrySceneId:'c'},
      {id:'s2',name:'Jardin',sceneIds:['x','c'],entrySceneId:'x'}
    ]});
    expect(spaceEntrySceneId(p,(p as any).spaces[0])).toBe('a');
    expect(spaceEntrySceneId(p,(p as any).spaces[1])).toBe('c');
  });
  it('espace sans panorama : pas d’entrée',()=>{
    const p=project();
    expect(spaceEntrySceneId(p,(p as any).spaces[2])).toBeUndefined();
  });
});

describe('résolution de la destination d’un point',()=>{
  it('destination espace → panorama d’entrée de l’espace',()=>{
    const p=project();
    expect(resolveNavigationTarget(p,nav({target:'c',targetSpaceId:'s2'}))).toBe('d');
    expect(resolveNavigationTarget(p,nav({target:'x',targetSpaceId:'s1'}))).toBe('a');
  });
  it('destination panorama : inchangée',()=>{
    const p=project();
    expect(resolveNavigationTarget(p,nav({target:'c'}))).toBe('c');
  });
  it('espace supprimé : repli propre sur le panorama enregistré',()=>{
    const p=project();
    expect(resolveNavigationTarget(p,nav({target:'c',targetSpaceId:'disparu'}))).toBe('c');
  });
  it('espace vide et aucun repli : point ignoré (undefined), jamais d’erreur',()=>{
    const p=project();
    expect(resolveNavigationTarget(p,nav({target:'',targetSpaceId:'s3'}))).toBeUndefined();
    expect(resolveNavigationTarget(p,nav({target:'zzz',targetSpaceId:'s3'}))).toBeUndefined();
  });
  it('un point qui n’est pas une navigation n’a pas de destination',()=>{
    const p=project();
    expect(resolveNavigationTarget(p,nav({type:'information',target:'c'}))).toBeUndefined();
  });
});

describe('matérialisation des destinations espace (withResolvedSpaceTargets)',()=>{
  it('repointe target sur l’entrée courante de l’espace',()=>{
    const p=project({scenes:[scene('e',{hotspots:[nav({target:'c',targetSpaceId:'s2'})]}),scene('c'),scene('d')]});
    const out=withResolvedSpaceTargets(p) as any;
    expect(out.scenes[0].hotspots[0].target).toBe('d');
    expect(out.scenes[0].hotspots[0].targetSpaceId).toBe('s2');
  });
  it('rien à changer : même référence renvoyée (pas de re-rendu inutile)',()=>{
    const p=project({scenes:[scene('e',{hotspots:[nav({target:'d',targetSpaceId:'s2'})]}),scene('c'),scene('d')]});
    expect(withResolvedSpaceTargets(p)).toBe(p);
  });
});

describe('exports et panoramas décochés',()=>{
  it('stripExcluded : l’entrée décochée repointe la flèche sur le panorama restant',()=>{
    const p=project({
      scenes:[scene('a',{excluded:true}),scene('b'),scene('e',{hotspots:[nav({target:'a',targetSpaceId:'s1'})]})],
      spaces:[{id:'s1',name:'Maison',sceneIds:['a','b']}]
    });
    const out=stripExcluded(p) as any;
    const h=out.scenes.find((s:any)=>s.id==='e').hotspots[0];
    expect(h.target).toBe('b');
    expect(h.targetSpaceId).toBe('s1');
  });
  it('stripExcluded : espace vidé par les décochés → la flèche disparaît',()=>{
    const p=project({
      scenes:[scene('a',{excluded:true}),scene('e',{hotspots:[nav({target:'a',targetSpaceId:'s1'})]})],
      spaces:[{id:'s1',name:'Maison',sceneIds:['a']}]
    });
    const out=stripExcluded(p) as any;
    expect(out.scenes.find((s:any)=>s.id==='e').hotspots).toEqual([]);
  });
  it('visite autonome d’un espace : la destination espace est résolue et l’espace ne fuit pas',()=>{
    const p=project({
      scenes:[scene('c',{hotspots:[nav({target:'c',targetSpaceId:'s2'})]}),scene('d')],
      spaces:[{id:'s2',name:'Jardin',sceneIds:['c','d'],entrySceneId:'d'}]
    });
    const out=projectForSpaceExport(p,(p as any).spaces[0]) as any;
    expect(out.spaces).toEqual([]);
    expect(out.scenes[0].hotspots[0].target).toBe('d');
    expect(out.scenes[0].hotspots[0].targetSpaceId).toBeUndefined();
  });
});

describe('validation du projet',()=>{
  it('entrySceneId texte accepté, absent accepté',()=>{
    expect(()=>validateProject({...newProject(),spaces:[{id:'s',name:'S',sceneIds:[],entrySceneId:'abc'}]})).not.toThrow();
    expect(()=>validateProject({...newProject(),spaces:[{id:'s',name:'S',sceneIds:[]}]})).not.toThrow();
  });
  it('entrySceneId non texte refusé',()=>{
    expect(()=>validateProject({...newProject(),spaces:[{id:'s',name:'S',sceneIds:[],entrySceneId:42 as never}]})).toThrow();
  });
});

const main=readFileSync(new URL('../src/main.tsx',import.meta.url),'utf8');
const tour=readFileSync(new URL('../src/tour.tsx',import.meta.url),'utf8');

describe('surfaces de l’éditeur',()=>{
  it('inspecteur : deux boutons Panorama et Espace, tous les autres boutons conservés',()=>{
    const start=main.indexOf('function navigationEditor()');
    const end=main.indexOf('function frameLoupe',start);
    const editor=main.slice(start,end);
    expect(start).toBeGreaterThan(0);
    expect(editor).toContain("openDestination('panorama')");
    expect(editor).toContain("openDestination('space')");
    expect(editor).toContain('<span>Panorama</span>');
    expect(editor).toContain('<span>Espace</span>');
    expect(editor).not.toContain('<span>Destination</span>');
    // Boutons existants préservés (la maquette avait fait sauter « Tester » par erreur).
    expect(editor).toContain('<span>Tester</span>');
    expect(editor).toContain('Créer le retour');
    expect(editor).toContain('<span>Vue d’arrivée</span>');
    expect(editor).toContain('<span>Icône</span>');
    expect(editor).toContain('Sphère');
    expect(editor).toContain('<span>Supprimer</span>');
    // L'en-tête nomme l'espace quand la destination est un espace.
    expect(editor).toContain('→ espace « ');
  });

  it('gestion d’espace : contrôle « panorama d’entrée » visible et action de désignation',()=>{
    expect(main).toContain('function setSpaceEntryScene(spaceId:string,sceneId:string)');
    expect(main).toContain('Définir comme entrée');
    expect(main).toContain('nv-space-entry-badge');
    expect(main).toContain('★ Panorama d’entrée');
    expect(main).toContain('setSpaceEntryScene(currentSpace.id,scene.id)');
  });

  it('validation espace de la galerie : destination espace + vue d’arrivée de l’entrée',()=>{
    expect(main).toContain('function confirmClassicSpaceDestination()');
    expect(main).toContain('setNavigationDestination(entryId,space.id)');
    expect(main).toContain('spaceId:space.id');
  });

  it('côté visiteur : la visite résout les destinations espace avant affichage',()=>{
    expect(tour).toContain('withResolvedSpaceTargets');
  });
});
