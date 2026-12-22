import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {isPreviewJump,isPreviewSelect} from '../src/devicePreview';

/**
 * Lot P1 (test-muse) — édition dans l'aperçu bureau :
 * 1) le clic sur un point existant de l'aperçu le sélectionne pour édition
 *    (protocole DEVICE_PREVIEW_SELECT, iframe → parent) ;
 * 2) le bouton « Aller à la destination » de la vague déclenche le saut réel
 *    dans l'aperçu (protocole DEVICE_PREVIEW_JUMP, parent → iframe), qui suit
 *    la même mécanique que le clic visiteur sur la sphère (vue d'arrivée) ;
 * 3) l'écran Partager/Publier est unique (plus de bascule « Ancienne fenêtre »
 *    ni de second chemin shareLegacy dans main.tsx) ;
 * 4) la barre ne s'édite que depuis le panneau « Barre et icônes » (la vague
 *    de l'aperçu renvoie vers lui, les anciens écrans séparés ont disparu).
 */
const read=(name:string)=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8');

describe('lot P1 : protocoles d’édition dans l’aperçu',()=>{
  it('isPreviewSelect accepte une sélection de point et rejette le reste',()=>{
    expect(isPreviewSelect({sceneId:'PAN001',hotspotId:'PT1',night:false})).toBe(true);
    expect(isPreviewSelect({sceneId:'PAN001',hotspotId:'PT1',spaceId:null,night:true})).toBe(true);
    expect(isPreviewSelect({sceneId:'PAN001'})).toBe(false);
    expect(isPreviewSelect({hotspotId:'PT1',night:false})).toBe(false);
    expect(isPreviewSelect(null)).toBe(false);
    expect(isPreviewSelect('select')).toBe(false);
  });

  it('isPreviewJump accepte un saut de sphère et rejette le reste',()=>{
    expect(isPreviewJump({fromSceneId:'PAN001',hotspotId:'PT1'})).toBe(true);
    expect(isPreviewJump({})).toBe(false);
    expect(isPreviewJump({fromSceneId:42,hotspotId:'PT1'})).toBe(false);
    expect(isPreviewJump(null)).toBe(false);
  });

  it('tour.tsx branche la sélection sur le clic du marqueur, visiteur inchangé hors aperçu studio',()=>{
    const tour=read('tour.tsx');
    expect(tour).toContain('onSelectHotspot');
    // La sélection n'est câblée que dans l'aperçu studio (visitor.tsx), jamais
    // sur le lien public : le comportement visiteur reste celui d'origine.
    const visitor=read('visitor.tsx');
    expect(visitor).toContain('onPreviewSelect');
    expect(visitor).toContain('pointSelect');
  });

  it('la vague propose le mode édition / test et la galerie de destinations',()=>{
    const wave=read('PreviewQuickSettings.tsx');
    expect(wave).toContain('Éditer les points');
    expect(wave).toContain('Tester la visite');
    expect(wave).toContain('PreviewDestinationGallery');
    expect(wave).toContain('Aller à la destination');
    // La barre ne s'édite plus depuis la vague : simple lien vers le panneau canonique.
    expect(wave).toContain('Ouvrir le panneau Barre et icônes');
    expect(wave).not.toContain('BarStyle');
  });

  it('l’écran de partage est unique : plus de bascule ni de chemin legacy',()=>{
    const share=read('ShareScreen.tsx');
    expect(share).not.toContain('Ancienne fenêtre');
    expect(share).not.toContain('onShowLegacy');
    const main=read('main.tsx');
    expect(main).not.toContain('shareLegacy');
    expect(main).not.toContain('<SharePanel');
  });

  it('la barre ne s’édite que depuis le panneau fusionné',()=>{
    const main=read('main.tsx');
    expect(main).not.toContain('Écrans séparés');
    expect(main).not.toContain('barSections');
    expect(main).toContain('colorsFull={barColorsFullBlock}');
    expect(main).toContain('uniform={barUniformBlock}');
  });

  it('la fiche de la visite est atteignable depuis l’en-tête',()=>{
    const main=read('main.tsx');
    expect(main).toContain('Fiche de la visite');
  });
});
