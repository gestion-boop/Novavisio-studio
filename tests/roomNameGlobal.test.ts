import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {roomNameGlobalPatch,roomNameGlobalState,roomNameVisible} from '../src/storage';

/**
 * Demande de Sylvain (2026-12-14) :
 * 1. « Tout masquer » pour le rectangle avec le nom de la pièce : un contrôle global dans la section
 *    du panorama qui masque les deux contextes (visite immersive + casque) sur tous les panoramas,
 *    sans effacer les réglages par panorama et par dossier, avec retour en arrière par le même contrôle.
 * 2. Couleurs des champs de la fenêtre « Nom du panorama » en mode jour : les champs texte écrits
 *    sans attribut type (nom de la scène, noms traduits…) échappaient à la règle blanc/bleu du panneau
 *    (elle ne visait que input[type=text] et consorts) et restaient bleu nuit (#122333) en plein jour.
 */
const read=(name:string)=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8');

const scene=(id:string,extra:Record<string,unknown>={})=>({id,...extra});
const baseProject=(over:Record<string,unknown>={})=>({
  spaces:[{id:'s1',name:'Dossier',sceneIds:['a','b']}],
  ...over
}) as never;

describe('tout masquer : état et bascule globale',()=>{
  it('état : off sans drapeau, on avec les deux, partial avec un seul',()=>{
    expect(roomNameGlobalState({})).toBe('off');
    expect(roomNameGlobalState({hideRoomNames:true,hideRoomNamesVr:true})).toBe('on');
    expect(roomNameGlobalState({hideRoomNames:true})).toBe('partial');
    expect(roomNameGlobalState({hideRoomNamesVr:true})).toBe('partial');
  });
  it('bascule : off → les deux drapeaux posés ; partial → les deux posés ; on → les deux retirés',()=>{
    expect(roomNameGlobalPatch({})).toEqual({hideRoomNames:true,hideRoomNamesVr:true});
    expect(roomNameGlobalPatch({hideRoomNames:true})).toEqual({hideRoomNames:true,hideRoomNamesVr:true});
    expect(roomNameGlobalPatch({hideRoomNames:true,hideRoomNamesVr:true})).toEqual({hideRoomNames:undefined,hideRoomNamesVr:undefined});
  });
  it('appliqué au projet, le patch masque le nom de TOUS les panoramas dans les DEUX contextes',()=>{
    const patch=roomNameGlobalPatch({});
    const p=baseProject({...patch});
    // Même un panorama qui impose « afficher » et un dossier qui affiche sont masqués.
    const forced=scene('a',{showRoomName:true,showRoomNameVr:true});
    const plain=scene('b');
    for(const sc of [forced,plain]){
      expect(roomNameVisible(p,sc as never,'visit')).toBe(false);
      expect(roomNameVisible(p,sc as never,'vr')).toBe(false);
    }
  });
  it('un seul drapeau ne masque que son contexte (partial honnête)',()=>{
    const p=baseProject({hideRoomNames:true});
    const sc=scene('a');
    expect(roomNameVisible(p,sc as never,'visit')).toBe(false);
    expect(roomNameVisible(p,sc as never,'vr')).toBe(true);
  });
  it('retour en arrière : retirer le patch rend exactement les réglages individuels d’avant',()=>{
    const before=baseProject({});
    const scOff=scene('a',{showRoomName:false});
    const scOn=scene('b',{showRoomName:true,showRoomNameVr:false});
    expect(roomNameVisible(before,scOff as never,'visit')).toBe(false);
    expect(roomNameVisible(before,scOn as never,'visit')).toBe(true);
    expect(roomNameVisible(before,scOn as never,'vr')).toBe(false);
    const masked=baseProject({...roomNameGlobalPatch({})});
    expect(roomNameVisible(masked,scOn as never,'visit')).toBe(false);
    const restored=baseProject({...roomNameGlobalPatch({hideRoomNames:true,hideRoomNamesVr:true})});
    expect(roomNameVisible(restored,scOff as never,'visit')).toBe(false);
    expect(roomNameVisible(restored,scOn as never,'visit')).toBe(true);
    expect(roomNameVisible(restored,scOn as never,'vr')).toBe(false);
  });
});

describe('réglage individuel inchangé sans masquage global (régression)',()=>{
  it('chaque contexte reste indépendant par panorama',()=>{
    const p=baseProject({});
    expect(roomNameVisible(p,scene('a',{showRoomName:false}) as never,'visit')).toBe(false);
    expect(roomNameVisible(p,scene('a',{showRoomName:false}) as never,'vr')).toBe(true);
    expect(roomNameVisible(p,scene('a',{showRoomNameVr:false}) as never,'visit')).toBe(true);
    expect(roomNameVisible(p,scene('a',{showRoomNameVr:false}) as never,'vr')).toBe(false);
    expect(roomNameVisible(p,scene('a',{showRoomName:true}) as never,'visit')).toBe(true);
  });
  it('« selon le dossier » suit toujours le dossier, sinon affiché',()=>{
    const hiding=baseProject({spaces:[{id:'s1',name:'Dossier',sceneIds:['a'],showRoomName:false}]});
    expect(roomNameVisible(hiding,scene('a') as never,'visit')).toBe(false);
    expect(roomNameVisible(baseProject({}),scene('a') as never,'visit')).toBe(true);
    // Le réglage propre du panorama prime toujours sur le dossier.
    expect(roomNameVisible(hiding,scene('a',{showRoomName:true}) as never,'visit')).toBe(true);
  });
});

describe('branchement de l’interface',()=>{
  it('la section du panorama expose le contrôle « Tout masquer » et son retour',()=>{
    const src=read('RoomNameOptions.tsx');
    expect(src).toContain('Tout masquer (visite immersive et casque)');
    expect(src).toContain('Pour toute la visite');
    expect(src).toContain('onGlobalToggle');
    // Le bloc global reste optionnel : sans les props, la section historique est inchangée.
    expect(src).toContain('globalState?: RoomNameGlobalState');
  });
  it('les deux sections « Nom du panorama » (panneau latéral et tiroir plein écran) sont branchées sur le projet',()=>{
    const main=read('main.tsx');
    expect(main.match(/onGlobalToggle=\{\(\)=>setProject\(p=>\(\{\.\.\.p,\.\.\.roomNameGlobalPatch\(p\)\}\)\)\}/g)).toHaveLength(2);
    expect(main).toContain('roomNameGlobalState(project)');
  });
});

describe('couleurs des champs en mode jour (panneau latéral et fenêtres)',()=>{
  it('la règle blanc/bleu du panneau couvre enfin les champs texte sans attribut type',()=>{
    const css=read('novastudioWhiteBlue.css');
    expect(css).toMatch(/\.right\.panel \.properties :is\(input:not\(\[type\]\),input\[type=text\][^)]*\)\{\s*background:var\(--nv-editor-surface/);
  });
  it('même omission corrigée dans les fenêtres (modal) et l’annuaire agence',()=>{
    const css=read('novastudioWhiteBlue.css');
    expect(css).toMatch(/>\.modal :is\(input:not\(\[type\]\),input\[type=text\]/);
    expect(css).toMatch(/\.nv-directory-shell :is\(input:not\(\[type\]\),input\[type=text\]/);
  });
  it('les champs concernés existent bien sans attribut type (nom de la scène, traductions, titre d’info)',()=>{
    const main=read('main.tsx');
    expect(main).toMatch(/<input value=\{active\.name\}/);
    const translations=read('TranslationFields.tsx');
    expect(translations).toMatch(/<input value=\{value\}/);
  });
  it('le mode nuit n’est pas touché : ses variables restent sombres',()=>{
    const css=read('editorTheme.css');
    expect(css).toMatch(/:root\[data-nv-editor-theme="night"\]\{\s*--nv-editor-surface:#15232b/);
    expect(css).toMatch(/:root\{\s*--nv-editor-surface:#fff/);
  });
});
