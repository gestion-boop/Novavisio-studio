import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';

/**
 * Lot « panneaux » (retours de Sylvain, 2026-12-14 au soir, captures du
 * projet Inaya.b) :
 *
 * 1. Fenêtre « Lien public » rognée en haut : la barre du haut de
 *    l'éditeur est à z-index 200, le fond générique .overlay à 100 —
 *    la fenêtre, centrée et haute (jusqu'à 92dvh), glissait sous la
 *    barre et son bandeau (titre + croix) était coupé. La fenêtre
 *    Partager (public ET privé) passe au niveau des autres fenêtres
 *    de l'éditeur (100010), avec le centrage sûr qui garde son haut
 *    toujours atteignable. « Mes projets Cloud » (z-index 300) n'avait
 *    pas le défaut et ne change pas.
 *
 * 2. Panneau de réglages de droite foncé en mode jour : plusieurs
 *    cartes de l'inspecteur de point gardaient un fond bleu pétrole
 *    codé en dur (.nv-more, .nv-navigation-edit-card, .icon-state,
 *    .icon-set-picker, en-tête d'inspecteur) alors que l'interface
 *    est en mode jour. En mode jour, elles suivent les variables du
 *    thème de l'éditeur (carte claire, textes lisibles) ; en mode
 *    nuit, les règles d'origine restent seules en vigueur.
 */
const read=(name:string)=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8');

describe('fenêtre Lien public / Lien privé : bandeau toujours visible',()=>{
  it('le fond Partager passe au-dessus de la barre du haut de l’éditeur',()=>{
    const css=read('cloudCards.css');
    expect(css).toContain('.overlay.nv-share-overlay{overflow-y:auto;z-index:100010}');
  });

  it('la barre du haut reste sous ce niveau (z-index 200)',()=>{
    const css=read('style.css');
    expect(css).toContain('.nv-studio-pro .topbar.nv-topbar-v3{');
    expect(css).toContain('z-index:200');
  });

  it('le centrage sûr de la fenêtre Partager est conservé (haut atteignable)',()=>{
    const css=read('cloudCards.css');
    expect(css).toContain('.overlay.nv-share-overlay>.modal{margin:auto;flex:none}');
    expect(css).toContain('.overlay>.modal.cloud-panel.share-panel.nv-share-cloud{');
    expect(css).toContain('max-height:min(92dvh,930px)');
  });

  it('le panneau Lien public utilise le fond Partager relevé',()=>{
    const panel=read('SharePanel.tsx');
    expect(panel).toContain('className="overlay nv-share-overlay"');
  });

  it('le panneau Lien privé partage le même fond relevé et le même calage',()=>{
    const panel=read('PrivatePanel.tsx');
    expect(panel).toContain('className="overlay nv-share-overlay"');
    expect(panel).toContain('nv-share-cloud nv-private-cloud');
  });

  it('« Mes projets Cloud », déjà au-dessus de la barre, ne change pas',()=>{
    const css=read('style.css');
    expect(css).toContain('.nv-cloud-overlay{z-index:300}');
  });
});

describe('panneau de droite : les blocs de réglages suivent le thème jour/nuit',()=>{
  const day=':root:not([data-nv-editor-theme="night"]) .right.panel';

  it('la carte « Icône et position » (.nv-more) est claire en mode jour',()=>{
    const css=read('novastudioWhiteBlue.css');
    expect(css).toContain(`${day} .nv-more{background:var(--nv-editor-card,#f4f7f7);border-color:var(--nv-editor-line,#d8e2e4);color:var(--nv-editor-ink,#14272c)}`);
    expect(css).toContain(`${day} .nv-more>summary{color:var(--nv-editor-ink,#14272c)}`);
  });

  it('la carte d’édition du point de navigation est claire en mode jour',()=>{
    const css=read('novastudioWhiteBlue.css');
    expect(css).toContain(`${day} .nv-navigation-edit-card{background:var(--nv-editor-card,#f4f7f7);border-color:var(--nv-editor-line,#d8e2e4);color:var(--nv-editor-ink,#14272c)}`);
    expect(css).toContain(`${day} .nv-navigation-edit-card small{color:var(--nv-editor-secondary,#5d7076)}`);
  });

  it('les blocs d’icône personnalisée (.icon-state) sont clairs en mode jour',()=>{
    const css=read('novastudioWhiteBlue.css');
    expect(css).toContain(`${day} .icon-state{background:var(--nv-editor-card,#f4f7f7);border-color:var(--nv-editor-line,#d8e2e4)}`);
    expect(css).toContain(`${day} .icon-state-label{color:var(--nv-editor-ink,#14272c)}`);
  });

  it('le sélecteur de jeux d’icônes et l’en-tête d’inspecteur suivent aussi le jour',()=>{
    const css=read('novastudioWhiteBlue.css');
    expect(css).toContain(`${day} .icon-set-picker{background:var(--nv-editor-card,#f4f7f7);border-color:var(--nv-editor-line,#d8e2e4)}`);
    expect(css).toContain(`${day} .element-inspector-header{background:var(--nv-editor-card,#f4f7f7);border-color:var(--nv-editor-line,#d8e2e4);box-shadow:none}`);
    expect(css).toContain(`${day} .element-inspector-badge strong{color:var(--nv-editor-heading,#0a2e37)}`);
  });

  it('toutes les règles claires sont limitées au mode jour (nuit inchangée)',()=>{
    const css=read('novastudioWhiteBlue.css');
    const block=css.slice(css.indexOf('Blocs de réglages de l’inspecteur latéral'));
    expect(block.length).toBeGreaterThan(0);
    for(const line of block.split('\n').filter(l=>l.includes('{'))){
      expect(line).toContain(':root:not([data-nv-editor-theme="night"])');
    }
  });

  it('les fonds foncés d’origine restent en place pour le mode nuit',()=>{
    expect(read('creation.css')).toContain('.nv-more{border:1px solid #7fc6cf;border-radius:9px;background:linear-gradient(135deg,#0d4a57,#0e7d8c);color:#fff;overflow:hidden}');
    expect(read('workflow.css')).toContain('.nv-navigation-edit-card{display:flex;flex-direction:column;gap:10px;margin:12px 0;padding:13px;border:1px solid #7fc6cf;border-radius:9px;background:linear-gradient(135deg,#0d4a57,#0e7d8c);color:#eafcff}');
    expect(read('style.css')).toContain('.icon-state{display:flex;flex-direction:column;gap:8px;padding:10px;border:1px solid #2c4a5b;border-radius:11px;background:#142a39}');
  });

  it('les blocs de renommage (.nv-context-rename) sont clairs en mode jour',()=>{
    const css=read('novastudioWhiteBlue.css');
    expect(css).toContain(`${day} .nv-context-rename{background:var(--nv-editor-card,#f4f7f7);border-color:var(--nv-editor-line,#d8e2e4)}`);
    expect(css).toContain(`${day} .nv-context-rename>span{color:var(--nv-editor-ink,#14272c)}`);
    expect(css).toContain(`${day} .nv-context-rename>small{color:var(--nv-editor-secondary,#5d7076)}`);
    expect(read('style.css')).toContain('.nv-context-rename{display:flex;flex-direction:column;gap:6px;margin:10px 0;padding:10px;border:1px solid #365867;border-radius:10px;background:#102a35;min-width:0}');
  });

  it('le panneau lui-même reste piloté par les variables du thème',()=>{
    const theme=read('editorTheme.css');
    expect(theme).toContain('--nv-editor-surface:#fff');
    expect(theme).toContain('--nv-editor-surface:#15232b');
    const css=read('novastudioWhiteBlue.css');
    expect(css).toContain('.right.panel{background:var(--nv-editor-surface, #ffffff)!important;color:var(--nv-editor-ink, #14272c)!important;');
  });
});
