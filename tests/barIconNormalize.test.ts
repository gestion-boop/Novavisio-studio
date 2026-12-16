import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {contentZoomForFill,iconFillFromPixels} from '../src/iconFit';

/**
 * Normalisation automatique des icônes PNG de la barre du bas (2026-12-16).
 *
 * Plainte de Sylvain : « des fois sur la barre du bas les icônes ne sont pas de
 * la même grosseur… les ronds, il y en a qui sont plus gros, d'autres un peu
 * plus petits. On est obligé de faire des correctifs à chaque fois. »
 * Audit (mesures sur le lecteur, boîte CSS identique de 48 px) : le dessin
 * visible allait de 48 px (icône plein cadre) à 20 px (grandes marges
 * transparentes) dans la MÊME barre — la boîte est égale, pas le dessin, car
 * rien ne normalise les marges transparentes propres à chaque fichier PNG
 * (la case « rogner les marges » est décochée par défaut et le réglage
 * manuel « Ajuster automatiquement » se fait icône par icône).
 * Correctif : au rendu (IconStateVisual, partagé visiteur + éditeur), chaque
 * PNG sans zoom propre au bouton est compensé par le zoom qui amène son
 * contenu visible à ≈ 97 % du cadre — la cible historique de l'outil manuel,
 * désormais appliquée automatiquement, au rendu seulement (les fichiers
 * sources des clients ne sont jamais modifiés).
 */
const read=(name:string)=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8');

/** Construit un tampon RGBA w×h avec un rectangle opaque [x0..x1]×[y0..y1]. */
function pixels(w:number,h:number,rect?:{x0:number;y0:number;x1:number;y1:number},alpha=255){
  const data=new Uint8ClampedArray(w*h*4);
  if(rect)for(let y=rect.y0;y<=rect.y1;y++)for(let x=rect.x0;x<=rect.x1;x++)data[(y*w+x)*4+3]=alpha;
  return data;
}

describe('iconFillFromPixels : part du cadre occupée par le contenu visible',()=>{
  it('plein cadre → 1',()=>{
    expect(iconFillFromPixels(pixels(10,10,{x0:0,y0:0,x1:9,y1:9}),10,10)).toBe(1);
  });
  it('aucun pixel visible → 1 (rien à compenser)',()=>{
    expect(iconFillFromPixels(pixels(10,10),10,10)).toBe(1);
  });
  it('contenu centré de moitié → 0.5 (cas « moyen » de l’audit)',()=>{
    // 5×5 opaque dans 10×10 : plus grande dimension 5/10.
    expect(iconFillFromPixels(pixels(10,10,{x0:2,y0:2,x1:6,y1:6}),10,10)).toBeCloseTo(0.5,5);
  });
  it('contenu large mais bas : c’est la plus grande dimension qui compte (rendu « contain »)',()=>{
    expect(iconFillFromPixels(pixels(10,10,{x0:0,y0:4,x1:9,y1:5}),10,10)).toBe(1);
    expect(iconFillFromPixels(pixels(10,10,{x0:3,y0:1,x1:6,y1:8}),10,10)).toBeCloseTo(0.8,5);
  });
  it('le seuil d’alpha ignore les pixels quasi transparents',()=>{
    expect(iconFillFromPixels(pixels(10,10,{x0:0,y0:0,x1:9,y1:9},40),10,10)).toBe(1);
    expect(iconFillFromPixels(pixels(10,10,{x0:2,y0:2,x1:6,y1:6},41),10,10)).toBeCloseTo(0.5,5);
  });
});

describe('contentZoomForFill : zoom de compensation des marges',()=>{
  it('une icône plein cadre (ou presque) n’est jamais réduite ni agrandie',()=>{
    expect(contentZoomForFill(1)).toBe(1);
    expect(contentZoomForFill(0.98)).toBe(1);
    expect(contentZoomForFill(0.97)).toBe(1);
  });
  it('les marges sont compensées vers la cible de 97 % (valeurs de l’audit)',()=>{
    expect(contentZoomForFill(0.61)).toBeCloseTo(0.97/0.61,5); // 30 px → ≈ 48 px
    expect(contentZoomForFill(0.41)).toBeCloseTo(0.97/0.41,5); // 20 px → ≈ 47 px
    expect(contentZoomForFill(0.5)).toBeCloseTo(1.94,5);
  });
  it('le zoom est borné à ×2,5 comme l’outil manuel',()=>{
    expect(contentZoomForFill(0.3)).toBe(2.5);
    expect(contentZoomForFill(0.1)).toBe(2.5);
  });
  it('les valeurs aberrantes ne produisent aucun zoom',()=>{
    expect(contentZoomForFill(0)).toBe(1);
    expect(contentZoomForFill(-1)).toBe(1);
    expect(contentZoomForFill(Number.NaN)).toBe(1);
  });
  it('à remplissage égal, le contenu affiché devient égal : fill × zoom ≈ 0.97',()=>{
    for(const fill of [0.45,0.55,0.7,0.85,0.96]){
      expect(fill*contentZoomForFill(fill)).toBeCloseTo(0.97,5);
    }
  });
});

describe('câblage du correctif',()=>{
  it('autoIconZoom (outil manuel de l’éditeur) repose sur la même mesure, formule inchangée',()=>{
    const src=read('iconFit.ts');
    expect(src).toContain('measureIconFill(dataUrl).then(fill=>Math.max(100,Math.min(250,Math.round(97/fill/5)*5)))');
  });
  it('IconStateVisual compense chaque état, seulement sans zoom propre au bouton',()=>{
    const src=read('media.tsx');
    expect(src).toContain('const normalize=zoom===1');
    expect(src).toContain('useContentZoom(main,normalize)');
    expect(src).toContain('useContentZoom(hovSrc,normalize)');
    expect(src).toContain('useContentZoom(prsSrc,normalize)');
    expect(src).toContain("transform:'scale('+z+')'");
  });
  it('la case « rogner les marges » reste le seul rognage, toujours pilotée par barIconTrim',()=>{
    const tour=read('tour.tsx');
    expect(tour).toContain('trim={project.barIconTrim===true}');
    const media=read('media.tsx');
    expect(media).toContain('useTrimmed(rawMain,trim)');
  });
});
