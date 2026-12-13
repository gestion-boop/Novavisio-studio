import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';

/**
 * L'inspecteur de point (édition d'une sphère) et la fenêtre d'édition d'un
 * panorama doivent suivre le thème jour/nuit de l'éditeur via les variables
 * --nv-editor-* (définies dans editorTheme.css). Avant ce garde-fou, leurs
 * fonds bleu nuit étaient codés en dur et restaient bleus en mode jour.
 */
const read=(name:string)=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8');

describe('édition des points : fond accordé au thème jour/nuit',()=>{
  it('le champ de nom du point n’a plus de fond bleu nuit codé en dur',()=>{
    const css=read('pointNameField.css');
    expect(css).not.toContain('#0c202c');
    expect(css).not.toContain('#102b39');
    expect(css).toContain('var(--nv-editor-surface');
    expect(css).toContain('var(--nv-editor-ink');
  });
  it('la fenêtre d’édition d’un panorama suit le thème (seul l’aperçu 360 reste sombre)',()=>{
    const css=read('panoramaPreviewEditor.css');
    expect(css).not.toMatch(/\.nv-panorama-preview-editor\{[^}]*background:#102b39/);
    expect(css).toContain('var(--nv-editor-surface');
    expect(css).toContain('.nv-panorama-preview-editor-view');
  });
  it('l’en-tête de l’inspecteur de point suit le thème',()=>{
    const css=read('creation.css');
    expect(css).not.toMatch(/\.nv-qe\{[^}]*background:#112c38/);
    expect(css).not.toMatch(/\.nv-qe-switch\{[^}]*background:#0e2631/);
    expect(css).toContain('var(--nv-editor-card');
  });
  it('les onglets du point suivent le thème',()=>{
    const css=read('webDesktopTools.css');
    expect(css).not.toMatch(/\.nv-point-tabs button\{[^}]*color:#b9d1da/);
    expect(css).toContain('var(--nv-editor-secondary');
  });
});
