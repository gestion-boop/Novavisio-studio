import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';

/**
 * Nom du projet dans la barre du haut de l'éditeur (demande de Sylvain,
 * 2026-12-14, capture à l'appui) : la pilule du nom, en haut à gauche,
 * était figée à 208 px et le nom était tronqué (« Will's Hotel
 * Narbon... »). Le champ grandit maintenant de façon flexible dans la
 * zone de gauche (jusqu'à 560 px), avec un texte un peu plus grand,
 * sans toucher aux groupes d'icônes du centre et de droite.
 */
const read=(name:string)=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8');

describe('barre du haut : le nom du projet tient en entier',()=>{
  it('le champ du nom existe toujours, avec son libellé accessible',()=>{
    const main=read('main.tsx');
    expect(main).toContain('className="nv-v3-name"');
    expect(main).toContain('aria-label="Nom du projet"');
  });

  it('l’ancien plafond de 208 px a disparu',()=>{
    const css=read('style.css');
    expect(css).not.toContain('flex:0 1 208px');
  });

  it('le champ grandit de façon flexible dans la zone de gauche',()=>{
    const css=read('style.css');
    expect(css).toContain('.nv-topbar-v3 .nv-v3-name{display:flex;align-items:center;gap:8px;flex:1 1 380px;min-width:180px;max-width:min(560px,100%)');
  });

  it('le texte du nom est plus grand (16 px, gras)',()=>{
    const css=read('style.css');
    expect(css).toContain('.nv-topbar-v3 .nv-v3-name input{flex:1;min-width:0;width:100%;background:transparent;border:0;outline:0;color:#e6f6f8;font:700 16px/1 system-ui,sans-serif');
  });

  it('sur petit écran, le champ peut toujours rétrécir',()=>{
    const css=read('style.css');
    expect(css).toContain('.nv-topbar-v3 .nv-v3-name{min-width:80px}');
    expect(css).toContain('.nv-topbar-v3 .nv-v3-name{flex:1 1 0;min-width:0;max-width:none;width:auto}');
  });

  it('la barre garde ses trois zones (gauche, centre, droite)',()=>{
    const css=read('style.css');
    expect(css).toContain('grid-template-columns:minmax(0,1fr) auto minmax(0,1fr)');
    const main=read('main.tsx');
    expect(main).toContain('className="nv-v3-center"');
    expect(main).toContain('className="nv-v3-right"');
  });
});
