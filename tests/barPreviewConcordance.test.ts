import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {barUsesIconImage,defaultBarStyle,updateBarStyle,type BottomBarItem} from '../src/storage';

/**
 * Concordance de l'aperçu d'icône de barre (signalement de Sylvain, 2026-12-16 21:31).
 *
 * Sur l'écran « Icônes de la barre » (projet re-thémé en bleu clair, bouton « Carte »),
 * la grande prévisualisation du panneau « Aperçu en direct » montrait l'ancien pack
 * bordeaux/or encore affecté au bouton, alors que la mini-barre du même panneau — et la
 * visite publiée — affichaient le pictogramme intégré aux couleurs actuelles de la barre.
 *
 * Cause racine : tous les rendus réels (visiteur tour.tsx, mini-barre de StudioPreview,
 * rangée des boutons à personnaliser de main.tsx, SetupBarPreview) décident via
 * barUsesIconImage(barStyle, item) ; seule la grande prévisualisation de StudioPreview
 * affichait toujours l'image affectée (pack), sans consulter cette règle. Quand la barre
 * est passée en pictogrammes intégrés (toute couleur de barre choisie manuellement pose
 * useBarGlyphs via updateBarStyle), l'image affectée n'est plus rendue nulle part —
 * sauf dans cette prévisualisation, d'où le disque bordeaux fantôme.
 *
 * Correctif : StudioPreview.barPreview applique la même règle — image du pack seulement
 * si barUsesIconImage le dit, sinon disque aux couleurs courantes de la barre portant le
 * pictogramme intégré (mêmes couleurs pour les trois états, comme chez le visiteur).
 */
const readSrc=(name:string)=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8');

const carteItem:BottomBarItem={
  id:'carte',title:'Carte',type:'lien',target:'',text:'',url:'',
  builtinIcon:'carte',iconId:'ancien-pack-bordeaux',hoverIconId:'ancien-pack-bordeaux-survol',pressedIconId:'ancien-pack-bordeaux-presse',
} as BottomBarItem;

describe('règle de rendu partagée (cas de Sylvain)',()=>{
  it('barre re-thémée manuellement : le pack affecté n’est plus rendu, le pictogramme intégré l’est',()=>{
    // Le bouton garde un ancien pack bordeaux/or affecté ; re-thémer la barre doit le masquer.
    const rethemed=updateBarStyle(defaultBarStyle(),{button:'#bcd8f6',icon:'#224a95'});
    expect(rethemed.useBarGlyphs).toBe(true);
    expect(barUsesIconImage(rethemed,carteItem)).toBe(false);
  });
  it('barre en mode images (pack) : l’image affectée est bien le rendu réel',()=>{
    const packStyle={...defaultBarStyle(),useBarGlyphs:false};
    expect(barUsesIconImage(packStyle,carteItem)).toBe(true);
  });
  it('palette logo : pictogramme intégré pour les boutons qui en ont un, image pour les icônes personnalisées sans pictogramme',()=>{
    const logoStyle={...defaultBarStyle(),useBarGlyphs:true,logoPalette:true};
    expect(barUsesIconImage(logoStyle,carteItem)).toBe(false);
    const customOnly={...carteItem,builtinIcon:undefined,useCustomIcon:true} as BottomBarItem;
    expect(barUsesIconImage(logoStyle,customOnly)).toBe(true);
  });
});

describe('StudioPreview : la grande prévisualisation suit la même règle',()=>{
  const src=readSrc('StudioPreview.tsx');
  it('la branche du bouton sélectionné passe par barPreview',()=>{
    expect(src).toContain('{barPreview(selectedBar)}');
    expect(src).not.toContain('pack([selectedBar.iconId');
  });
  it('barPreview consulte barUsesIconImage avant de montrer l’image affectée',()=>{
    const start=src.indexOf('const barPreview=');
    expect(start).toBeGreaterThan(-1);
    const body=src.slice(start,src.indexOf('};',start));
    expect(body).toContain('barUsesIconImage(project.barStyle,item)');
    expect(body.indexOf('barUsesIconImage')).toBeLessThan(body.indexOf('pack('));
  });
  it('en mode pictogrammes, l’aperçu est un disque aux couleurs courantes de la barre',()=>{
    const start=src.indexOf('const barPreview=');
    const body=src.slice(start,src.indexOf('};',start));
    expect(body).toContain('project.barStyle.button');
    expect(body).toContain('project.barStyle.icon');
    expect(body).toContain('project.barStyle.buttonOutline');
    expect(body).toContain('BarGlyph');
  });
  it('la mini-barre du même panneau applique déjà la même règle (source unique)',()=>{
    expect(src).toContain('barUsesIconImage(project.barStyle,item)&&project.icons.find');
  });
});

describe('les autres rendus réels partagent la même source de vérité',()=>{
  it('le visiteur (tour.tsx) décide via barUsesIconImage',()=>{
    expect(readSrc('tour.tsx')).toContain('barUsesIconImage(theme,item)');
  });
  it('l’aperçu de configuration (SetupBarPreview) décide via barUsesIconImage',()=>{
    expect(readSrc('SetupBarPreview.tsx')).toContain('barUsesIconImage(theme,item)');
  });
});

/**
 * Correctif n°2 (signalements de Sylvain, 2026-12-16 22:18 et 22:19).
 *
 * 22:18 — Sur « Boutons et actions » (même projet re-thémé bleu clair), la LISTE
 * des boutons montrait des vignettes hétérogènes : l'image affectée à chaque
 * bouton (ancien pack bordeaux/or pour Photos, Espaces, Appeler ; pack bleu
 * pour Carte et Informations), alors que la mini-barre du même écran rendait
 * les pictogrammes bleus. Cause : la vignette de la liste (main.tsx,
 * bar-item-symbol), l'en-tête du bouton sélectionné (nv-qe-symbol), la liste
 * rapide plein écran (nv-quick-point-list, repli texte « ◉ ») et l'aperçu de
 * barre des cartes de skins (SkinLibrary, repli « ✦ ») affichaient l'image
 * affectée sans jamais consulter barUsesIconImage. Correctif : un seul
 * composant de vignette, BarItemSymbol, fondé sur la règle partagée.
 *
 * 22:19 — Dans « Icônes de la barre », le pack créé depuis le pictogramme
 * « Site web » et appliqué au bouton « Carte » (createLibraryIconSet pose
 * l'image ET useCustomIcon:true) ne prenait effet nulle part : la règle de
 * rendu opposait un veto permanent aux boutons à pictogramme dès qu'une
 * palette logo était active (logoPalette). En thème manuel, la même
 * application fonctionnait. Correctif : la règle ne connaît plus ce veto —
 * le retour aux pictogrammes d'une palette logo se joue à l'application de
 * la palette (applyLogoBarPaletteToProject retire useCustomIcon des boutons
 * à pictogramme, images conservées), donc un pack appliqué explicitement
 * après coup s'affiche immédiatement et partout.
 */
describe('correctif n°2 — les listes de boutons suivent la même règle',()=>{
  it('BarItemSymbol est la vignette partagée et consulte barUsesIconImage',()=>{
    const src=readSrc('BarItemSymbol.tsx');
    expect(src).toContain('barUsesIconImage(style,item)');
    expect(src).toContain('<BarGlyph');
  });
  it('la liste « Boutons et actions » et l’en-tête du bouton passent par BarItemSymbol',()=>{
    const main=readSrc('main.tsx');
    expect(main).toContain('<span className="bar-item-symbol"><BarItemSymbol');
    expect(main).toContain('<span className="nv-qe-symbol"><BarItemSymbol');
    expect(main).not.toContain('bar-item-symbol">{project.icons.find');
    expect(main).not.toContain('nv-qe-symbol">{project.icons.find');
  });
  it('la liste rapide plein écran passe par BarItemSymbol (plus de repli texte « ◉ »)',()=>{
    const main=readSrc('main.tsx');
    expect(main).toContain('nv-quick-point-list');
    expect(main).not.toContain(":'◉'}</span>");
  });
  it('l’aperçu de barre des skins passe par BarItemSymbol, avec le style propre au skin',()=>{
    const src=readSrc('SkinLibrary.tsx');
    expect(src).toContain('<BarItemSymbol style={skin.appearance.barStyle} item={item} icons={skin.appearance.icons}/>');
    expect(src).not.toContain(":'✦'}");
  });
});

describe('correctif n°2 — un pack appliqué explicitement prend effet partout',()=>{
  const logoStyle={...defaultBarStyle(),useBarGlyphs:true,logoPalette:true};
  it('bouton « Carte » : le pack appliqué (useCustomIcon) s’affiche même sous palette logo',()=>{
    expect(barUsesIconImage(logoStyle,{...carteItem,useCustomIcon:true})).toBe(true);
  });
  it('bouton « Appeler » : même exigence, autre pictogramme d’origine',()=>{
    const appeler={...carteItem,id:'appeler',title:'Appeler',builtinIcon:'phone',useCustomIcon:true} as BottomBarItem;
    expect(barUsesIconImage(logoStyle,appeler)).toBe(true);
  });
  it('sans application explicite, la palette logo garde ses pictogrammes recolorés',()=>{
    expect(barUsesIconImage(logoStyle,carteItem)).toBe(false);
  });
  it('les deux écrans de palette appliquent la palette au projet entier',()=>{
    expect(readSrc('main.tsx')).toContain('applyLogoBarPaletteToProject(p,style)');
    expect(readSrc('BarUniformPanel.tsx')).toContain('applyLogoBarPaletteToProject(p,style)');
  });
});
