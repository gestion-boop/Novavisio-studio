import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';

/**
 * Audit complet du mode jour (demande de Sylvain, 2026-12-13) : plus aucun
 * fond bleu nuit codé en dur sur le chrome de l'éditeur — cadre principal
 * (fond derrière la pilule du bas, panneaux de gauche et de droite), fenêtre
 * Nouveautés, fenêtre des plans, sélecteur d'icône média et autres fenêtres.
 * Tout passe par les variables --nv-editor-* (editorTheme.css) : jour clair,
 * nuit sombre. Les scènes 360 et les aperçus média gardent leur fond sombre.
 */
const read=(name:string)=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8');

describe('mode jour : le cadre principal suit le thème',()=>{
  it('le fond derrière la pilule du bas (colonne éditeur) n’est plus bleu nuit',()=>{
    const css=read('style.css');
    expect(css).not.toMatch(/\.editor\{[^}]*background:#09121c/);
    expect(css).toMatch(/\.editor\{[^}]*background:var\(--nv-editor-surface/);
  });
  it('les panneaux de gauche et de droite suivent le thème',()=>{
    const css=read('style.css');
    expect(css).not.toMatch(/\.nv-studio-pro \.left\{[^}]*background:#101f2d/);
    expect(css).not.toMatch(/\.nv-studio-pro \.right\{[^}]*background:#0f1f2d/);
    expect(css).not.toMatch(/\.nv-studio-pro \.workspace\{[^}]*background:#091923/);
    expect(css).toMatch(/\.nv-studio-pro \.right\{[^}]*background:var\(--nv-editor-surface/);
  });
  it('les cartes de panoramas (gauche et galerie de droite) suivent le thème',()=>{
    const css=read('style.css');
    expect(css).not.toMatch(/\.scene\{[^}]*background:#122334/);
    expect(css).not.toContain('background:#1a3949');
    expect(css).toContain('var(--nv-editor-card');
  });
  it('le dock du bas et l’aperçu studio suivent le thème',()=>{
    const css=read('creation.css');
    expect(css).not.toMatch(/\.toolbar\.nv-dock[^{]*\{[^}]*background:#0b1c27/);
    expect(css).not.toMatch(/\.nv-studio-preview\{[^}]*background:#0a161d/);
  });
});

describe('mode jour : les fenêtres de l’éditeur suivent le thème',()=>{
  it('la fenêtre Nouveautés n’a plus de fond #102b39',()=>{
    const css=read('changelog.css');
    expect(css).not.toMatch(/\.nv-changelog\{[^}]*background:#102b39/);
    expect(css).toContain('var(--nv-editor-surface');
  });
  it('la fenêtre des plans n’a plus de fond #102b39 (les scènes du plan restent sombres)',()=>{
    const css=read('floorPlan.css');
    expect(css).not.toMatch(/\.nv-plan-dialog\{[^}]*background:#102b39/);
    expect(css).not.toMatch(/\.nv-plan-dialog button[^{]*\{[^}]*background:#1c4254/);
    expect(css).toContain('var(--nv-editor-surface');
    // L’aperçu 360 du plan et le canevas d’édition restent des scènes sombres.
    expect(css).toMatch(/\.nv-plan-selected-view\{[^}]*background:#071a25/);
  });
  it('le sélecteur d’icône média suit le thème',()=>{
    const css=read('creation.css');
    expect(css).not.toMatch(/\.nv-media-icon-selector select\{[^}]*background:#102b39/);
    expect(css).toMatch(/\.nv-media-icon-selector select\{[^}]*background:var\(--nv-editor-surface/);
  });
  it('les boîtes d’information des fenêtres (charte, intérêt, résumé, publication) suivent le thème',()=>{
    for(const [file,hex] of [['brandKitDialog.css','#0f2a35'],['interestDialog.css','#0f2a35'],['projectSummary.css','#12333f'],['publicationState.css','#0f2a35']] as const){
      const css=read(file);
      expect(css).not.toContain('background:'+hex);
      expect(css).toContain('var(--nv-editor-card');
    }
  });
  it('la bibliothèque d’icônes et l’éditeur du menu casque suivent le thème',()=>{
    const lib=read('generalIconLibrary.css');
    expect(lib).not.toContain('background:#142a37');
    expect(lib).toContain('var(--nv-editor-surface');
    const vr=read('vrMenuEditor.css');
    expect(vr).toContain('.nv-vrx-palette,.nv-vrx-card{background:var(--nv-editor-surface');
    // La coque simulée du casque garde ses variables --vr-* (scène).
    expect(vr).toContain('background:var(--vr-shell');
  });
  it('l’aperçu appareil suit le thème, son écran reste sombre',()=>{
    const css=read('devicePreview.css');
    expect(css).not.toMatch(/\.nv-device-preview\{[^}]*background:#0a1a23/);
    expect(css).toMatch(/\.nv-device-preview-shell\{[^}]*background:#071219/);
  });
});

describe('mode jour : les deux surfaces signalées par Sylvain (captures 20:03)',()=>{
  it('les boutons du menu Partager ont un fond thématé (pas le #143543 sur texte foncé)',()=>{
    const css=read('novastudioWhiteBlue.css');
    expect(css).toMatch(/\.nv-share-menu button\{[^}]*background:var\(--nv-editor-card/);
    expect(css).toMatch(/\.nv-share-menu button:hover\{[^}]*background:var\(--nv-editor-hover/);
  });
  it('la boîte de configuration des sphères (panneau Icônes) suit le thème',()=>{
    const css=read('style.css');
    expect(css).not.toMatch(/\.nv-close-config-box\{[^}]*background:#0b1c25/);
    expect(css).toMatch(/\.nv-close-config-box\{[^}]*background:var\(--nv-editor-card/);
  });
  it('les boutons .tool et .style-reset du panneau de droite suivent le thème',()=>{
    const css=read('novastudioWhiteBlue.css');
    expect(css).toMatch(/\.properties button\.tool[^{]*\{[^}]*background:var\(--nv-editor-card/);
    expect(css).toMatch(/\.properties button\.style-reset/);
  });
});
