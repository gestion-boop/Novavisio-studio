import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';

/**
 * Lot P3-A (test-muse) — structure CSS de la barre visiteur :
 * la définition de base de .visitor-bottom-bar, autrefois empilée en quatre
 * blocs dans style.css (v0.2 sombre, capsule, V0.4 variables), est unifiée
 * en deux blocs documentés (géométrie puis présentation), valeurs résolues
 * de l'ancienne cascade — rendu strictement inchangé. Le bloc géométrie
 * reste AVANT le @media(max-width:780px) mobile pour que ses valeurs
 * continuent de gagner sur mobile, comme avant.
 * Les fichiers morts (PointsPanel, SetupBarPreview, SharePanel) ne sont
 * importés par aucun point d'entrée : ils sont listés pour suppression
 * (passage avec suppression, push-files ne supprime pas).
 */
const read=(name:string)=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8');

describe('lot P3-A : base .visitor-bottom-bar unifiée dans style.css',()=>{
  const css=read('style.css');
  it('exactement deux blocs de base .visitor-bottom-bar {',()=>{
    const blocks=css.match(/^\.visitor-bottom-bar \{/gm)??[];
    expect(blocks).toHaveLength(2);
  });
  it('l’ancien fond sombre v0.2 de la barre a disparu',()=>{
    expect(css).not.toContain('background:rgba(11,24,38,.87)');
  });
  it('les valeurs résolues V0.4 sont présentes une seule fois chacune',()=>{
    expect(css.split('border-radius:var(--nv-bar-roundness,60px)')).toHaveLength(2);
    expect(css.split('border-color:var(--nv-bar-outline,#305090)')).toHaveLength(2);
  });
  it('le bloc géométrie précède le bloc mobile qui le surcharge',()=>{
    const geo=css.indexOf('P3-A base (géométrie)');
    const mobile=css.indexOf('bottom:14px');
    expect(geo).toBeGreaterThan(-1);
    expect(mobile).toBeGreaterThan(geo);
  });
});

describe('lot P3-A : fichiers morts sans aucun import',()=>{
  const entries=['main.tsx','tour.tsx','share.tsx','ShareScreen.tsx','StudioPreview.tsx'];
  for(const dead of ['PointsPanel','SetupBarPreview','SharePanel']){
    it(`${dead} n’est importé par aucun point d’entrée`,()=>{
      for(const entry of entries){
        const src=read(entry);
        expect(src).not.toMatch(new RegExp(`from '\\./${dead}'`));
        expect(src).not.toMatch(new RegExp(`import\\(['"]\\./${dead}['"]\\)`));
      }
    });
  }
});
