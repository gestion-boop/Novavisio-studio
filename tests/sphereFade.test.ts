import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {createSphereFade} from '../src/sphereFade';

/**
 * Fondu des sphères pendant une transition enchaînée (demande de Sylvain, 2026-12-16) :
 * pendant le fondu entre deux panoramas, les bulles de la scène sortante restaient affichées
 * à pleine opacité sur le mélange des deux images, puis se « repositionnaient » d'un coup à
 * la fin. La couche des sphères fond désormais avec l'image sortante (même durée, même
 * courbe inOutCubic que le visualiseur) et réapparaît en douceur après la validation.
 */
describe('createSphereFade : machine à états du fondu des sphères',()=>{
  it('au repos, la couche est pleinement visible et immobile',()=>{
    const fade=createSphereFade();
    expect(fade.opacity(0)).toBe(1);
    expect(fade.opacity(5000)).toBe(1);
    expect(fade.animating).toBe(false);
  });

  it('un chargement de panorama sans armement ne déclenche aucun fondu',()=>{
    const fade=createSphereFade();
    fade.panoramaLoaded(1000);
    expect(fade.opacity(1000)).toBe(1);
    expect(fade.opacity(2000)).toBe(1);
    expect(fade.animating).toBe(false);
  });

  it('armé puis chargé : fondu sortant sur la durée demandée, courbe inOutCubic',()=>{
    const fade=createSphereFade();
    fade.prepare(600);
    fade.panoramaLoaded(1000);
    expect(fade.opacity(1000)).toBe(1);
    expect(fade.opacity(1150)).toBeCloseTo(1-0.0625,5);   // inOutCubic(0,25) = 0,0625
    expect(fade.opacity(1300)).toBeCloseTo(0.5,5);
    expect(fade.animating).toBe(true);
    expect(fade.opacity(1600)).toBe(0);
    expect(fade.animating).toBe(false);
    expect(fade.opacity(2000)).toBe(0);                    // reste fondu tant que la validation n'a pas eu lieu
  });

  it('prepare(0) n’arme rien (transition instantanée)',()=>{
    const fade=createSphereFade();
    fade.prepare(0);
    fade.panoramaLoaded(1000);
    expect(fade.opacity(1600)).toBe(1);
  });

  it('réapparition après validation : rampe douce bornée (120 à 280 ms)',()=>{
    const fade=createSphereFade();
    fade.prepare(600);
    fade.panoramaLoaded(1000);
    expect(fade.opacity(1600)).toBe(0);
    fade.reveal(1600);                                     // durée de réapparition pour 600 ms : 210 ms
    expect(fade.opacity(1600)).toBe(0);
    expect(fade.opacity(1705)).toBeCloseTo(0.5,5);
    expect(fade.opacity(1810)).toBe(1);
    expect(fade.animating).toBe(false);
  });

  it('annulation en cours de fondu sortant : retour en douceur à pleine visibilité',()=>{
    const fade=createSphereFade();
    fade.prepare(600);
    fade.panoramaLoaded(1000);
    expect(fade.opacity(1300)).toBeCloseTo(0.5,5);
    fade.cancel(1300);
    expect(fade.opacity(1300)).toBeCloseTo(0.5,5);
    expect(fade.opacity(1510)).toBe(1);
  });

  it('filet de sécurité : une couche restée fondue se réaffiche seule après 1,2 s',()=>{
    const fade=createSphereFade();
    fade.prepare(600);
    fade.panoramaLoaded(1000);
    expect(fade.opacity(1600)).toBe(0);
    expect(fade.opacity(2700)).toBe(0);                    // 1,1 s après la fin du fondu : encore fondu
    expect(fade.opacity(2900)).toBe(0);                    // le délai est passé, la rampe démarre
    expect(fade.opacity(3110)).toBe(1);                    // et se termine (210 ms)
  });

  it('filet de sécurité : un changement de marqueurs pendant le fondu déclenche la réapparition',()=>{
    const fade=createSphereFade();
    fade.prepare(600);
    fade.panoramaLoaded(1000);
    expect(fade.opacity(1600)).toBe(0);
    fade.markersChanged(2000);
    expect(fade.opacity(2210)).toBe(1);
  });

  it('un second armement remplace le premier (navigations rapides enchaînées)',()=>{
    const fade=createSphereFade();
    fade.prepare(600);
    fade.prepare(300);
    fade.panoramaLoaded(1000);
    expect(fade.opacity(1300)).toBe(0);                    // fondu de 300 ms, pas 600
    fade.reveal(1300);
    expect(fade.opacity(1300+120)).toBe(1);                // réapparition plancher : 120 ms
  });
});

const read=(name:string)=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8');

describe('câblage du fondu des sphères (gardes de code source)',()=>{
  it('la couche 3D multiplie l’opacité de chaque sphère par l’opacité de transition',()=>{
    const layer=read('sphereLayer.ts');
    expect(layer).toContain('createSphereFade()');
    expect(layer).toContain('*layerOpacity');
    expect(layer).toContain("addEventListener('panorama-loaded'");
    expect(layer).toContain('prepareCrossfade');
    expect(layer).toContain('revealSpheres');
    expect(layer).toContain('cancelCrossfade');
  });

  it('le moteur de transition arme, révèle et annule le fondu des sphères',()=>{
    const transition=read('sceneTransition.ts');
    expect(transition).toContain('spheres?.prepare?.(duration)');
    expect(transition).toContain('spheres?.reveal?.()');
    expect(transition).toContain('spheres?.cancel?.()');
  });

  it('visite publiée et éditeur branchent tous deux les crochets sur la couche',()=>{
    for(const file of ['tour.tsx','EditorPanorama.tsx']){
      const source=read(file);
      expect(source).toContain('prepareCrossfade');
      expect(source).toContain('revealSpheres');
      expect(source).toContain('sphereLayer.detach()');
    }
  });
});
