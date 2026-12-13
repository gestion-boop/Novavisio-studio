import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';

/**
 * Pilule du bas flottante (demande de Sylvain, 2026-12-13 au soir) : le grand
 * rectangle pleine largeur qui portait la pilule (Naviguer, Info, Lien, Auto,
 * Photo, Vidéo, Outils) doit disparaître pour que le panorama soit plein.
 * La pilule elle-même (.nv-dock-row : fond blanc, icônes, libellés) ne change
 * pas ; seul le conteneur (.toolbar.nv-dock) sort du flux et devient
 * transparent, en jour comme en nuit.
 *
 * Les règles vivent dans novastudioWhiteBlue.css, importée après style.css
 * et creation.css, pour gagner la cascade sur le fond pleine largeur du dock
 * (creation.css) et sur le liseré rectangulaire ::after (webDesktopTools.css).
 */
const read=(name:string)=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8');

describe('pilule du bas flottante : plus de bande pleine largeur',()=>{
  const css=read('novastudioWhiteBlue.css');

  it('le dock sort du flux et devient transparent, l’éditeur sert d’ancre',()=>{
    expect(css).toMatch(/\.nv-studio-pro \.editor\{position:relative\}/);
    const dock=css.match(/\.nv-studio-pro \.toolbar\.nv-dock\.nv-dock-creation-only\{([^}]*)\}/);
    expect(dock).not.toBeNull();
    expect(dock![1]).toContain('position:absolute');
    expect(dock![1]).toContain('bottom:0');
    expect(dock![1]).toContain('background:transparent');
    expect(dock![1]).toContain('border-top:0');
  });

  it('les clics traversent la zone vide du dock, la pilule reste cliquable',()=>{
    expect(css).toMatch(/\.nv-studio-pro \.toolbar\.nv-dock\.nv-dock-creation-only\{[^}]*pointer-events:none/);
    expect(css).toMatch(/\.nv-studio-pro \.toolbar\.nv-dock \.nv-dock-row\{pointer-events:auto\}/);
  });

  it('le liseré rectangulaire de l’ancienne bande est supprimé',()=>{
    expect(css).toMatch(/\.nv-studio-pro \.toolbar\.nv-dock\.nv-dock-creation-only::after\{display:none\}/);
  });

  it('la pilule elle-même n’est pas retouchée par cette couche',()=>{
    // Aucune règle de fond/rayon sur .nv-dock-row dans le bloc « flottante » :
    // la pilule garde le fond blanc posé par style.css, jour comme nuit.
    const section=css.slice(css.indexOf('Pilule du bas flottante'));
    expect(section).not.toMatch(/\.nv-dock-row\{[^}]*background/);
    expect(section).not.toMatch(/\.nv-dock-row\{[^}]*border-radius/);
  });

  it('barre visiteur et bandeau de pose se placent au-dessus de la pilule, édition uniquement',()=>{
    expect(css).toMatch(/\.editor:has\(> \.toolbar\.nv-dock\) [^{]*\.visitor-bottom-bar\{bottom:118px\}/);
    expect(css).toMatch(/\.editor:has\(> \.toolbar\.nv-dock\) [^{]*\.mode-active-pill\{bottom:118px\}/);
    // Hors plein écran de la zone de vue : la barre visiteur y garde sa place habituelle.
    expect(css).toMatch(/\.view-area:not\(:fullscreen\):not\(\.nv-creation-fullscreen-fallback\) \.visitor-bottom-bar/);
  });

  it('le pied de page de statut n’est pas touché',()=>{
    const section=css.slice(css.indexOf('Pilule du bas flottante'));
    expect(section).not.toContain('.nv-app-footer');
  });
});
