import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';

/**
 * Audit de cohérence du 2026-12-14 (validé par Sylvain) : trois surfaces de
 * l'inspecteur échappaient encore au thème jour/nuit.
 * 1. Le bloc « Détourer / Croix de l'image agrandie » (.nv-mask-tool) avait un
 *    fond #12303d codé en dur : en mode jour, le texte encre par-dessus était
 *    illisible (contraste mesuré 1,12).
 * 2. Les sections de l'inspecteur du panneau de droite avaient le fond carte
 *    claire forcé par novastudioWhiteBlue.css, mais la couleur héritée restait
 *    le blanc de preparation.css (pensé pour le fond turquoise) : texte brut
 *    blanc sur clair en mode jour.
 * 3. La poignée de tri des boutons (.nv-sort-grip) restait bleu pétrole
 *    #14323f en jour comme en nuit.
 * Les trois passent par les variables --nv-editor-* (editorTheme.css).
 */
const read=(name:string)=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8');

describe('cohérence 2026-12-14 : bloc Détourer accordé au thème',()=>{
  it('le bloc .nv-mask-tool n’a plus de fond #12303d codé en dur',()=>{
    const css=read('creation.css');
    expect(css).not.toMatch(/\.nv-mask-tool\{[^}]*background:#12303d/);
    expect(css).not.toMatch(/\.nv-mask-tool\{[^}]*border:1px solid #3a6577/);
  });
  it('le bloc .nv-mask-tool utilise le fond carte et l’encre du thème',()=>{
    const css=read('creation.css');
    expect(css).toMatch(/\.nv-mask-tool\{[^}]*background:var\(--nv-editor-card/);
    expect(css).toMatch(/\.nv-mask-tool\{[^}]*color:var\(--nv-editor-ink/);
    expect(css).toMatch(/\.nv-mask-tool\{[^}]*border:1px solid var\(--nv-editor-line/);
  });
  it('le texte d’aide du bloc Détourer suit le thème (pas le gris-bleu des fonds sombres)',()=>{
    const css=read('creation.css');
    expect(css).toMatch(/\.nv-mask-tool \.hint\{[^}]*color:var\(--nv-editor-secondary/);
  });
});

describe('cohérence 2026-12-14 : sections de l’inspecteur du panneau de droite',()=>{
  it('la section force l’encre du thème en plus du fond carte',()=>{
    const css=read('novastudioWhiteBlue.css');
    expect(css).toMatch(/\.right\.panel \.nv-inspector-section\{[^}]*background:var\(--nv-editor-card[^}]*color:var\(--nv-editor-ink, #14272c\)!important/);
  });
});

describe('cohérence 2026-12-14 : barre « Projet principal » du module Plans',()=>{
  it('la barre de périmètre suit le thème (fond carte + encre)',()=>{
    const css=read('novastudioWhiteBlue.css');
    expect(css).toMatch(/\.right\.panel \.nv-module-scope\{[^}]*background:var\(--nv-editor-card[^}]*color:var\(--nv-editor-ink/);
    expect(css).toMatch(/\.right\.panel \.nv-module-scope button\{[^}]*color:var\(--nv-editor-ink/);
  });
});

describe('cohérence 2026-12-14 : fenêtre de l’annuaire des agences',()=>{
  it('la fenêtre suit le thème jour/nuit au lieu de rester sombre en permanence',()=>{
    const css=read('creation.css');
    expect(css).toMatch(/dialog\.nv-agency-directory\{[^}]*background:var\(--nv-editor-surface[^}]*color:var\(--nv-editor-ink[^}]*color-scheme:light\}/);
    expect(css).toMatch(/\[data-nv-editor-theme="night"\] dialog\.nv-agency-directory\{color-scheme:dark\}/);
  });
  it('les sous-titres des cartes agents sont en blanc franc (plus d’opacité 0,7)',()=>{
    const css=read('creation.css');
    expect(css).not.toMatch(/\.nv-agents-pick small\{opacity:\.7\}/);
    expect(css).toMatch(/\.nv-agents-pick small\{color:#fff;opacity:1\}/);
    expect(css).toMatch(/\.nv-agents-pick:not\(#nv-x\)\{[^}]*color:#fff/);
  });
});

describe('cohérence 2026-12-14 : fenêtre Partager toujours atteignable',()=>{
  it('Échap ferme la fenêtre Partager',()=>{
    const tsx=read('SharePanel.tsx');
    expect(tsx).toContain("e.key!=='Escape'");
    expect(tsx).toContain('nv-share-overlay');
  });
  it('le fond de la fenêtre Partager défile et la fenêtre se centre avec marges automatiques',()=>{
    const css=read('cloudCards.css');
    // z-index relevé le 2026-12-14 au soir (lot « panneaux ») : la fenêtre ne
    // glisse plus sous la barre du haut de l'éditeur (z-index 200).
    expect(css).toMatch(/\.overlay\.nv-share-overlay\{overflow-y:auto;z-index:100010\}/);
    expect(css).toMatch(/\.overlay\.nv-share-overlay>\.modal\{margin:auto/);
  });
});

describe('cohérence 2026-12-14 : assistant de création, titres et libellés',()=>{
  it('les étapes 4 à 8 n’affichent plus leur titre une deuxième fois dans le corps',()=>{
    const tsx=read('NovaStudioAIAssistant.tsx');
    for(const dup of ['<h3>Panoramas 360°</h3>','<h3>Photos</h3>','<h3>Plans</h3>','<h3>Musique</h3>','<h3>Récapitulatif final</h3>'])
      expect(tsx).not.toContain(dup);
  });
  it('les libellés techniques visibles ont disparu de l’assistant',()=>{
    const tsx=read('NovaStudioAIAssistant.tsx');
    expect(tsx).not.toContain('archive .zip');
    expect(tsx).not.toContain('jamais adaptées');
    expect(tsx).not.toContain('même grosseur');
    expect(tsx).toContain('fichier complet téléchargé depuis Giraffe360');
  });
  it('la description du skin Immosphera est en langage utilisateur',()=>{
    const ts=read('creationFlow.ts');
    const skins=ts.slice(ts.indexOf('CREATION_SKINS'),ts.indexOf('creationSkin ='));
    expect(skins).not.toContain('pilule crème');
    expect(skins).not.toContain('noirs glossy');
    expect(skins).not.toContain('jamais adaptées');
    expect(skins).toContain('Les couleurs d’Immosphera restent toujours les mêmes.');
  });
});

describe('cohérence 2026-12-14 : une seule source pour « modifications non enregistrées »',()=>{
  it('le panneau Cloud reçoit hasUnsavedWork, pas la comparaison brute des références',()=>{
    const tsx=read('main.tsx');
    expect(tsx).toContain('hasUnsavedChanges={hasUnsavedWork}');
    expect(tsx).not.toContain('hasUnsavedChanges={projectRef.current!==savedRef.current}');
  });
});

describe('cohérence 2026-12-14 : panneau Cloud, chargement honnête',()=>{
  it('l’état de chargement remplace le faux « 0 visite »',()=>{
    const tsx=read('CloudPanel.tsx');
    expect(tsx).toContain('Chargement de tes visites…');
    expect(tsx).toContain('setLoading(false)');
  });
  it('le compteur « Liens publics » attend les publications avant d’afficher un nombre',()=>{
    const tsx=read('CloudPanel.tsx');
    expect(tsx).toContain("publishedReady?counts.public:-1");
    expect(tsx).toContain('setPublishedReady(true)');
  });
});

describe('cohérence 2026-12-14 : poignée de tri des boutons thématisée',()=>{
  it('la poignée n’a plus le fond bleu pétrole #14323f ni le glyphe #84a9b7',()=>{
    const css=read('creation.css');
    expect(css).not.toMatch(/\.nv-sort-grip\{[^}]*background:#14323f/);
    expect(css).not.toMatch(/\.nv-sort-grip\{[^}]*color:#84a9b7/);
  });
  it('la poignée utilise carte, encre secondaire et accent du thème',()=>{
    const css=read('creation.css');
    expect(css).toMatch(/\.nv-sort-grip\{[^}]*background:var\(--nv-editor-card/);
    expect(css).toMatch(/\.nv-sort-grip\{[^}]*color:var\(--nv-editor-secondary/);
    expect(css).toMatch(/\.nv-sort-grip:hover\{[^}]*color:var\(--nv-editor-accent/);
  });
  it('la variante posée sur l’aperçu de la barre suit aussi le thème',()=>{
    const css=read('creation.css');
    expect(css).not.toMatch(/\.nv-bar-sort-item>\.nv-sort-grip\{[^}]*background:#12313edf/);
    expect(css).toMatch(/\.nv-bar-sort-item>\.nv-sort-grip\{[^}]*background:var\(--nv-editor-translucent/);
  });
});
