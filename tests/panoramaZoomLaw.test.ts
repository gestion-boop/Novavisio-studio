import {describe,expect,it} from 'vitest';
import {
  PANORAMA_DEFAULT_ZOOM,PANORAMA_MAX_FOV,PANORAMA_MIN_FOV,
  panoramaZoomToFov,panoramaViewerZoomLevel,panoramaZoomFromViewerLevel,
} from '../src/panoramaLens';

// Ancienne loi (celle du lecteur, linéaire en FOV) : référence de compatibilité.
const oldLinearFov=(zoom:number)=>PANORAMA_MAX_FOV+(PANORAMA_MIN_FOV-PANORAMA_MAX_FOV)*zoom/100;
const magnification=(fovDeg:number)=>1/Math.tan(fovDeg*Math.PI/360);
const tanHalf=(fovDeg:number)=>Math.tan(fovDeg*Math.PI/360);

describe('loi de conversion du zoom des panoramas',()=>{
  it('ancres exactes : 0 → FOV max, défaut → FOV actuel, 100 → FOV min',()=>{
    expect(panoramaZoomToFov(0)).toBeCloseTo(PANORAMA_MAX_FOV,9);
    expect(panoramaZoomToFov(PANORAMA_DEFAULT_ZOOM)).toBeCloseTo(oldLinearFov(PANORAMA_DEFAULT_ZOOM),9);
    expect(panoramaZoomToFov(PANORAMA_DEFAULT_ZOOM)).toBeCloseTo(94.5,9);
    expect(panoramaZoomToFov(100)).toBeCloseTo(PANORAMA_MIN_FOV,9);
  });

  it('le niveau lecteur est inchangé aux ancres (0, défaut, 100)',()=>{
    expect(panoramaViewerZoomLevel(0)).toBeCloseTo(0,9);
    expect(panoramaViewerZoomLevel(PANORAMA_DEFAULT_ZOOM)).toBeCloseTo(PANORAMA_DEFAULT_ZOOM,9);
    expect(panoramaViewerZoomLevel(100)).toBeCloseTo(100,9);
  });

  it('monotone sur toute la course : FOV strictement décroissant, niveau lecteur strictement croissant',()=>{
    let prevFov=Infinity,prevLevel=-Infinity;
    for(let z=0;z<=100;z++){
      const fov=panoramaZoomToFov(z),level=panoramaViewerZoomLevel(z);
      expect(fov).toBeLessThan(prevFov);
      expect(level).toBeGreaterThan(prevLevel);
      prevFov=fov;prevLevel=level;
    }
  });

  it('aller-retour projet ↔ lecteur sans perte',()=>{
    for(const z of [0,5,10,25,30,50,75,90,100]){
      expect(panoramaZoomFromViewerLevel(panoramaViewerZoomLevel(z))).toBeCloseTo(z,6);
      expect(panoramaViewerZoomLevel(panoramaZoomFromViewerLevel(z))).toBeCloseTo(z,6);
    }
  });

  it('rapport de grossissement constant à chaque cran, dans chaque segment',()=>{
    const ratios:(z:number)=>number=z=>tanHalf(panoramaZoomToFov(z))/tanHalf(panoramaZoomToFov(z+1));
    const wide=ratios(0),tight=ratios(PANORAMA_DEFAULT_ZOOM);
    for(let z=0;z<PANORAMA_DEFAULT_ZOOM;z++)expect(ratios(z)).toBeCloseTo(wide,9);
    for(let z=PANORAMA_DEFAULT_ZOOM;z<100;z++)expect(ratios(z)).toBeCloseTo(tight,9);
    // Chaque cran change le grossissement d'au moins ~1,5 % : l'effet est progressif partout,
    // y compris entre les petites valeurs 5 et 10 qui semblaient inertes avec l'ancienne loi.
    expect(wide).toBeGreaterThan(1.015);
    expect(tight).toBeGreaterThan(1.015);
  });

  it('le recul de 30 à 10 est nettement visible, et 10 → 5 progresse comme 30 → 25',()=>{
    const m=(z:number)=>magnification(panoramaZoomToFov(z));
    expect(m(30)/m(10)).toBeGreaterThan(1.3);
    // Progression régulière côté large : le rapport 10→5 égale celui de 5 crans quelconques du segment.
    expect(m(10)/m(5)).toBeCloseTo(m(25)/m(20),6);
    expect(m(10)/m(5)).toBeGreaterThan(1.07);
  });

  it('compatibilité : écart de rendu borné pour les valeurs déjà enregistrées, nul aux ancres',()=>{
    for(let z=0;z<=100;z++){
      const ratio=magnification(panoramaZoomToFov(z))/magnification(oldLinearFov(z));
      expect(ratio).toBeGreaterThan(0.99);
      expect(ratio).toBeLessThan(1.10);
    }
    expect(magnification(panoramaZoomToFov(30))/magnification(oldLinearFov(30))).toBeCloseTo(1,9);
  });

  it('bornes : les valeurs hors course sont ramenées aux extrêmes',()=>{
    expect(panoramaZoomToFov(-5)).toBeCloseTo(PANORAMA_MAX_FOV,9);
    expect(panoramaZoomToFov(140)).toBeCloseTo(PANORAMA_MIN_FOV,9);
    expect(panoramaViewerZoomLevel(-5)).toBeCloseTo(0,9);
    expect(panoramaViewerZoomLevel(140)).toBeCloseTo(100,9);
    expect(panoramaZoomFromViewerLevel(-5)).toBeCloseTo(0,6);
    expect(panoramaZoomFromViewerLevel(140)).toBeCloseTo(100,6);
  });
});
