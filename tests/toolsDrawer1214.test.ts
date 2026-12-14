import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';

/**
 * Effet « tiroir » du panneau Outils (demandé par Sylvain le 2026-12-14) :
 * le panneau « Tous les outils » doit descendre vers le bas comme un tiroir
 * à l'ouverture et remonter à la fermeture, dans ses deux formes :
 * 1. Le rideau du mode plein écran (.nv-tools-curtain) : son contenu glisse
 *    en translateY, synchronisé avec la transition de hauteur existante.
 * 2. La fenêtre plein écran de l'éditeur (dialog.nv-pilot-tools) : animation
 *    d'entrée en descente, et fermeture animée via la classe .is-closing
 *    posée par l'effet React le temps que la fenêtre remonte.
 * Le contenu, la position finale et les couleurs ne changent pas ; les
 * préférences de mouvement réduit coupent l'effet des deux côtés.
 */
const read=(name:string)=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8');

describe('tiroir des outils 2026-12-14 : rideau du mode plein écran',()=>{
  it('le contenu du rideau part remonté et glisse à l’ouverture',()=>{
    const css=read('style.css');
    expect(css).toMatch(/\.nv-tools-curtain>\.nv-tools-curtain-inner\{[^}]*transform:translateY\(-100%\)[^}]*transition:transform \.38s cubic-bezier\(\.2,\.75,\.2,1\)/);
    expect(css).toMatch(/\.nv-tools-curtain\.is-open>\.nv-tools-curtain-inner\{transform:translateY\(0\)\}/);
  });
  it('le glissement utilise la même durée que la transition de hauteur du rideau',()=>{
    const css=read('style.css');
    expect(css).toMatch(/\.nv-tools-curtain\{[^}]*transition:height \.38s cubic-bezier\(\.2,\.75,\.2,1\)/);
  });
  it('mouvement réduit : pas de glissement du contenu',()=>{
    const css=read('style.css');
    expect(css).toMatch(/@media\(prefers-reduced-motion:reduce\)\{\.nv-tools-curtain>\.nv-tools-curtain-inner\{transition:none;transform:none\}\}/);
  });
});

describe('tiroir des outils 2026-12-14 : fenêtre plein écran de l’éditeur',()=>{
  it('la fenêtre descend depuis le haut à l’ouverture',()=>{
    const css=read('webDesktopTools.css');
    expect(css).toMatch(/dialog\.nv-pilot-tools\[open\]\{animation:nv-tools-drawer-in \.38s cubic-bezier\(\.2,\.75,\.2,1\)\}/);
    expect(css).toMatch(/@keyframes nv-tools-drawer-in\{from\{translate:0 -100%\}to\{translate:0 0\}\}/);
  });
  it('la fermeture remonte la fenêtre (classe .is-closing)',()=>{
    const css=read('webDesktopTools.css');
    expect(css).toMatch(/dialog\.nv-pilot-tools\.is-closing\{animation:nv-tools-drawer-out \.3s[^}]*forwards\}/);
    expect(css).toMatch(/@keyframes nv-tools-drawer-out\{from\{translate:0 0\}to\{translate:0 -100%\}\}/);
  });
  it('mouvement réduit : aucune animation d’entrée ni de sortie',()=>{
    const css=read('webDesktopTools.css');
    expect(css).toMatch(/@media\(prefers-reduced-motion:reduce\)\{\s*dialog\.nv-pilot-tools\[open\],dialog\.nv-pilot-tools\.is-closing,[^}]*\{animation:none\}/);
  });
  it('l’éditeur pose .is-closing et ne ferme la fenêtre qu’après l’animation',()=>{
    const tsx=read('main.tsx');
    expect(tsx).toContain("dialog.classList.add('is-closing')");
    expect(tsx).toMatch(/setTimeout\(\(\)=>\{dialog\.classList\.remove\('is-closing'\);if\(dialog\.open\)dialog\.close\(\);\},\s*320\)/);
    expect(tsx).toMatch(/matchMedia\('\(prefers-reduced-motion: reduce\)'\)\.matches\)\{dialog\.close\(\);return;\}/);
  });
});
