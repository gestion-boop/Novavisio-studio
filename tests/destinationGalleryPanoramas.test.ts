import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';

/**
 * Fenêtre « Choisir une destination / Galerie 360° » (réglage de la destination
 * d'une flèche/sphère).
 * Décision du 2026-12-16 (photo de l'écran Figurotta, 148 panoramas) : la
 * colonne de gauche liste LES PANORAMAS, pas les espaces mélangés dedans
 * (« Ou rejoindre un espace existant » repoussait la liste hors de vue).
 * Décision du 2026-12-17 (Sylvain, maquettes validées) : les destinations
 * « espace » reviennent, mais dans un ONGLET SÉPARÉ « Espace » à côté de
 * l'onglet « Panorama ». L'onglet Panorama garde le comportement du 16/12 à
 * l'identique ; l'onglet Espace liste les espaces (nom, vignette du panorama
 * d'entrée, nombre de panoramas) et la vue centrale montre le panorama
 * d'entrée de l'espace choisi pour régler la vue d'arrivée.
 */
const main=readFileSync(new URL('../src/main.tsx',import.meta.url),'utf8');
const css=readFileSync(new URL('../src/style.css',import.meta.url),'utf8');

const pickerStart=main.indexOf('id="nv-classic-destination-picker"');
const pickerEnd=main.indexOf('<main className="editor">',pickerStart);
const picker=main.slice(pickerStart,pickerEnd);

describe('galerie de destination : onglets Panorama et Espace séparés',()=>{
  it('la fenêtre de choix de destination est bien localisée',()=>{
    expect(pickerStart).toBeGreaterThan(0);
    expect(pickerEnd).toBeGreaterThan(pickerStart);
    expect(picker).toContain('Galerie 360°');
  });

  it('deux onglets distincts en haut de la fenêtre',()=>{
    expect(picker).toContain('role="tablist"');
    expect(picker).toContain("switchClassicDestinationTab('panorama')");
    expect(picker).toContain("switchClassicDestinationTab('space')");
    expect(picker).toContain('>Panorama</button>');
    expect(picker).toContain('>Espace</button>');
  });

  it('les espaces ne sont plus jamais mélangés à la liste des panoramas',()=>{
    expect(picker).not.toContain('Ou rejoindre un espace existant');
    expect(picker).not.toContain('Ouvrir le premier panorama, sans duplication');
    expect(picker).not.toContain('nv-destination-space-choices');
    // La liste des panoramas n'apparaît que sous l'onglet Panorama…
    expect(picker).toContain("classicDestinationTab==='panorama'&&visibleScenes.filter");
    // …et les lignes d'espaces vivent dans la branche de l'onglet Espace.
    expect(picker).toContain("classicDestinationTab==='space'?");
    expect(picker).toContain('data-destination-space');
    expect(picker).toContain('Choisir l’espace de destination');
  });

  it('l’onglet Espace montre le panorama d’entrée au centre et valide la destination espace',()=>{
    expect(picker).toContain('Panorama d’entrée : ');
    expect(picker).toContain('confirmClassicSpaceDestination');
    expect(picker).toContain('✓ Valider la direction');
  });

  it('la colonne panorama porte l’intitulé panoramas et la liste des panoramas du projet',()=>{
    expect(picker).toContain('Choisir le panorama de destination');
    // Une ligne par panorama visible (vignette + nom), repérée par data-destination-scene.
    expect(picker).toContain('data-destination-scene');
    expect(picker).toContain('visibleScenes');
    // La recherche reste en place et filtre sur les noms de panoramas.
    expect(picker).toContain('Rechercher un panorama');
    expect(picker).toContain('classicDestinationSearch');
    expect(picker).toContain('sc.name.toLocaleLowerCase');
  });

  it('le clic sur un panorama enchaîne sur le flux existant inchangé',()=>{
    // Sélection → aperçu central 360° → viseur → validation de la direction.
    expect(picker).toContain('setClassicDestinationPreviewId(sc.id)');
    expect(picker).toContain('FullscreenGalleryHoverPreview');
    expect(picker).toContain('✓ Valider la direction');
    expect(picker).toContain('setNavigationDestination(sc.id)');
    // Bandeau d'avertissement quand la flèche n'a pas encore de destination.
    expect(picker).toContain('Cette flèche n’a pas encore de panorama de destination.');
    // Colonne de droite : panorama de départ, inchangée.
    expect(picker).toContain('PANORAMA DE DÉPART');
  });

  it('la liste reste déroulante pour les gros projets (148 panoramas)',()=>{
    expect(css).toContain('.nv-classic-destination-list{flex:1;min-height:0;display:flex;flex-direction:column;gap:8px;overflow-y:auto');
    expect(css).toContain('.nv-classic-destination-list-title{');
    expect(css).toContain('.nv-classic-destination-tabs{');
  });

  it('les autres usages des espaces dans l’éditeur sont préservés',()=>{
    // La fonction et les sélecteurs « Espace de destination » de l'inspecteur restent en place.
    expect(main).toContain('function setNavigationSpace(spaceId:string)');
    expect(main).toContain('aria-label="Espace de destination"');
    expect(main).toContain('setNavigationSpace(e.target.value)');
  });
});
