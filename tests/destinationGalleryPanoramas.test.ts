import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';

/**
 * Fenêtre « Choisir une destination / Galerie 360° » (réglage de la destination
 * d'une flèche/sphère) : demande de Sylvain du 2026-12-16, photo de son écran
 * sur le projet Figurotta (148 panoramas) à l'appui — la colonne de gauche
 * montrait les ESPACES du projet (« Ou rejoindre un espace existant », chaque
 * entrée ouvrant « le premier panorama, sans duplication ») et repoussait la
 * liste des panoramas hors de vue. La colonne liste désormais LES PANORAMAS,
 * tout simplement : clic sur un panorama → aperçu central → réglage de la vue
 * d'arrivée → « Valider la direction » (flux existant inchangé).
 * Le regroupement par espaces reste utilisé AILLEURS dans l'éditeur
 * (sélecteurs « Espace de destination » de l'inspecteur) : il ne disparaît
 * que de cette fenêtre.
 */
const main=readFileSync(new URL('../src/main.tsx',import.meta.url),'utf8');
const css=readFileSync(new URL('../src/style.css',import.meta.url),'utf8');

const pickerStart=main.indexOf('id="nv-classic-destination-picker"');
const pickerEnd=main.indexOf('<main className="editor">',pickerStart);
const picker=main.slice(pickerStart,pickerEnd);

describe('galerie de destination : la colonne de gauche liste les panoramas, pas les espaces',()=>{
  it('la fenêtre de choix de destination est bien localisée',()=>{
    expect(pickerStart).toBeGreaterThan(0);
    expect(pickerEnd).toBeGreaterThan(pickerStart);
    expect(picker).toContain('Galerie 360°');
  });

  it('plus aucune entrée « espace » dans la fenêtre',()=>{
    expect(picker).not.toContain('Ou rejoindre un espace existant');
    expect(picker).not.toContain('Ouvrir le premier panorama, sans duplication');
    expect(picker).not.toContain('nv-destination-space-choices');
    expect(picker).not.toContain('setNavigationSpace');
  });

  it('la colonne porte l’intitulé panoramas et la liste des panoramas du projet',()=>{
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
  });

  it('les autres usages des espaces dans l’éditeur sont préservés',()=>{
    // La fonction et les sélecteurs « Espace de destination » de l'inspecteur restent en place.
    expect(main).toContain('function setNavigationSpace(spaceId:string)');
    expect(main).toContain('aria-label="Espace de destination"');
    expect(main).toContain('setNavigationSpace(e.target.value)');
  });
});
