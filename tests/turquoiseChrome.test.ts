import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';

/**
 * Surfaces restantes noir/bleu pétrole dans les fenêtres de l'éditeur
 * (demande de Sylvain, 2026-12-13 21:23, capture de l'annuaire
 * « Agence immobilière » à l'appui) : « tout ce qui est noir ou bleu
 * pétrole, mets le bleu turquoise, et ça sur toutes les fenêtres qui en
 * auront besoin ». Ces blocs de réglages passent donc au turquoise de la
 * charte Novastudio IA (dégradé #0d4a57 → #0e7d8c, texte blanc), en mode
 * jour comme en mode nuit : ce sont des fenêtres d'interface, pas la
 * scène 360. Le rendu visiteur et les skins ne sont pas touchés.
 */
const read=(name:string)=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8');

describe('turquoise : annuaire Agence immobilière',()=>{
  it('le bloc agence et les cartes agents ne sont plus bleu nuit',()=>{
    const css=read('creation.css');
    expect(css).not.toContain('background:#132532');
    expect(css).not.toMatch(/\.nv-visit-agency-agents li\{[^}]*background:#10202a/);
    expect(css).toMatch(/\.nv-visit-agency\{[^}]*linear-gradient\(135deg,#0d4a57,#0e7d8c\)/);
    expect(css).toMatch(/\.nv-visit-agency\{[^}]*color:#fff/);
    expect(css).toMatch(/\.nv-visit-agency-agents li\{[^}]*color:#fff/);
  });
  it('les lignes de l’annuaire et les barres d’actions associées sont turquoise',()=>{
    const css=read('creation.css');
    expect(css).toMatch(/\.nv-agents-pick:not\(#nv-x\)\{[^}]*background:#0e7d8c/);
    expect(css).toMatch(/\.nv-agents-msg\{[^}]*background:#0e7d8c/);
    for(const sel of ['.nv-interior-actions button','.nv-mask-actions button','.nv-grade-actions button']){
      expect(css).toContain(sel+'{');
      expect(css).not.toMatch(new RegExp(sel.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\{[^}]*background:#15303e'));
    }
  });
});

describe('turquoise : panneaux et fenêtres de réglages',()=>{
  it('le bloc « Plus d’options » et le panneau d’uniformisation de la barre sont turquoise',()=>{
    const css=read('creation.css');
    expect(css).not.toMatch(/\.nv-more\{[^}]*background:#0e2530/);
    expect(css).toMatch(/\.nv-more\{[^}]*linear-gradient\(135deg,#0d4a57,#0e7d8c\)/);
    expect(css).not.toMatch(/\.nv-bar-uniform\{[^}]*background:#0f2a33/);
    expect(css).toMatch(/\.nv-bar-uniform\{[^}]*linear-gradient\(135deg,#0d4a57,#0e7d8c\)/);
  });
  it('la liste du panneau Cloud (variante liste) est turquoise',()=>{
    const css=read('creation.css');
    expect(css).not.toMatch(/\.nv-cloud2-item\{[^}]*background:#162e3d/);
    expect(css).toMatch(/\.nv-cloud2-item\{[^}]*background:#0e7d8c/);
    expect(css).not.toMatch(/\.nv-cloud2-menu\{[^}]*background:#132c3d/);
    expect(css).not.toMatch(/\.nv-cloud2-settings\{[^}]*background:#102635/);
    expect(css).toMatch(/\.nv-cloud2-chip\{[^}]*background:#0d4a57/);
  });
  it('les réglages audio de scène et la zone de dépôt photo sont turquoise',()=>{
    const css=read('media.css');
    expect(css).not.toMatch(/\.scene-audio-settings\{[^}]*background:#1a3140/);
    expect(css).toMatch(/\.scene-audio-settings\{[^}]*linear-gradient\(135deg,#0d4a57,#0e7d8c\)/);
    expect(css).not.toMatch(/\.photo-upload-dropzone\{[^}]*background:#16404a/);
    expect(css).toMatch(/\.photo-upload-dropzone\{[^}]*background:#0e7d8c/);
  });
  it('les sections repliables de préparation sont turquoise',()=>{
    const css=read('preparation.css');
    expect(css).not.toMatch(/\.nv-inspector-section\{[^}]*background:#122c3a/);
    expect(css).toMatch(/\.nv-inspector-section\{[^}]*linear-gradient\(160deg,#0d4a57,#0e7d8c\)/);
  });
  it('la fenêtre NovaGen et la carte d’édition de navigation sont turquoise',()=>{
    const css=read('workflow.css');
    expect(css).not.toMatch(/\.nv-novagen-videos\{[^}]*background:#112d3b/);
    expect(css).toMatch(/\.nv-novagen-videos\{[^}]*linear-gradient\(135deg,#0d4a57,#0e7d8c\)/);
    expect(css).not.toMatch(/\.nv-navigation-edit-card\{[^}]*background:#163e49/);
    expect(css).toMatch(/\.nv-navigation-edit-card\{[^}]*linear-gradient\(135deg,#0d4a57,#0e7d8c\)/);
  });
  it('les vignettes de plans de la fenêtre des plans sont turquoise (le canevas reste une scène)',()=>{
    const css=read('floorPlan.css');
    expect(css).not.toMatch(/\.nv-plans-strip>button\{[^}]*background:#193343/);
    expect(css).toMatch(/\.nv-plans-strip>button\{[^}]*background:#0e7d8c/);
    expect(css).toMatch(/\.nv-plan-selected-view\{[^}]*background:#071a25/);
  });
  it('la boîte de configuration des sphères garde son encre propre dans un bloc turquoise',()=>{
    const css=read('style.css');
    expect(css).toMatch(/\.nv-close-config-box\{[^}]*color:var\(--nv-editor-ink/);
  });
});
