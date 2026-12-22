import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';

/**
 * Barre d'ÉDITION du bas de l'éditeur : logos ronds (demande de Sylvain,
 * 2026-12-14 23:31, précisée après une première confusion : c'est la pilule
 * blanche de l'éditeur — Navigation, Information, Lien, Auto, Photo, Vidéo,
 * Outils — PAS la barre visiteur des visites, qui est une donnée de projet
 * et ne change pas). Libellés unifiés le 2026-12-20 (étape 4 « Points ») :
 * Navigation · Information · Lien · Photo · Vidéo partout dans le module.
 *
 * Chaque outil devient un logo rond : l'icône est contenue dans un cercle
 * (border-radius:50%) avec son fond teinté propre, le libellé reste affiché
 * en dessous, l'outil actif reste visible (bouton en dégradé pétrole, rond
 * en blanc translucide). Mêmes 7 outils, même ordre, mêmes clics.
 *
 * Le rayon de l'icône du dock est posé à deux endroits qui gagnent la
 * cascade selon la largeur : style.css (bloc blanc/bleu de la barre du bas)
 * et webDesktopTools.css (bureau ≥ 821 px, spécificité supérieure). Les
 * deux doivent rester à 50 %. La règle partagée avec les onglets d'outils
 * du panneau de droite (.nv-tool-tab-icon, coins à 9 px) n'est pas touchée.
 */
const read=(name:string)=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8');

describe('barre d’édition du bas : des logos ronds',()=>{
  it('les 7 outils sont toujours là, dans le même ordre, icône + libellé',()=>{
    const bar=read('CreationToolbar.tsx');
    const order=[
      bar.indexOf("render('navigation')"),
      bar.indexOf("render('information')"),
      bar.indexOf("render('lien')"),
      bar.indexOf('nv-dock-auto'),
      bar.indexOf("render('image')"),
      bar.indexOf("render('video')"),
      bar.indexOf('{onTools&&<button'),
    ];
    for(const i of order)expect(i).toBeGreaterThan(-1);
    expect(order).toEqual([...order].sort((a,b)=>a-b));
    for(const label of ['Navigation','Information','Lien','Auto','Photo','Vidéo','Outils'])
      expect(bar).toContain(label);
    // Chaque outil garde son conteneur d'icône et son libellé texte dessous.
    expect(bar).toContain('<span className="nv-dock-icon">');
    expect(bar).toContain('<span className="nv-dock-label">');
  });

  it('l’icône du dock est un cercle dans le bloc blanc/bleu (style.css)',()=>{
    const css=read('style.css');
    const rule=css.match(/\.nv-studio-pro \.nv-dock-row \.nv-dock-icon\{([^}]*)\}/);
    expect(rule).not.toBeNull();
    expect(rule![1]).toContain('border-radius:50%');
    expect(css).not.toMatch(/\.nv-dock-row \.nv-dock-icon\{[^}]*border-radius:12px/);
  });

  it('l’icône du dock est aussi un cercle sur bureau ≥ 821 px (webDesktopTools.css)',()=>{
    const css=read('webDesktopTools.css');
    const rule=css.match(/\.nv-dock\.nv-dock-creation-only \.nv-dock-row \.nv-dock-icon\{([^}]*)\}/);
    expect(rule).not.toBeNull();
    expect(rule![1]).toContain('border-radius:50%');
    expect(css).not.toMatch(/\.nv-dock-icon\{[^}]*border-radius:9px/);
  });

  it('l’état actif reste clairement visible sur le bouton',()=>{
    const css=read('style.css');
    expect(css).toContain('.nv-studio-pro .nv-dock-row .nv-dock-btn.is-active{background:linear-gradient(135deg,#0a2e37,#0e7d8c)');
    expect(css).toContain('.nv-studio-pro .nv-dock-row .nv-dock-btn.is-active .nv-dock-icon{background:rgba(255,255,255,.18)');
  });

  it('la pilule blanche elle-même ne change pas',()=>{
    const css=read('style.css');
    expect(css).toContain('.nv-studio-pro .nv-dock-row{background:rgba(255,255,255,.97);border:1px solid #d8e2e4;border-radius:999px');
  });

  it('les onglets d’outils du panneau de droite gardent leurs coins d’origine',()=>{
    // Règle partagée style.css : les .nv-tool-tab-icon du panneau latéral
    // restent à 9 px — seul le dock du bas passe en rond.
    const css=read('style.css');
    expect(css).toContain('.nv-studio-pro .nv-dock-row .nv-dock-icon,.nv-tool-tab-icon{width:32px;height:32px;display:grid;place-items:center;flex:none;border-radius:9px');
  });
});
