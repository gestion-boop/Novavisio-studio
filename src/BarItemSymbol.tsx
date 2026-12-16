import {barUsesIconImage,type BarStyle,type BottomBarItem,type CustomIcon} from './storage';
import {BarGlyph} from './EditorPanorama';

/**
 * Vignette d'un bouton de barre — source de vérité UNIQUE pour toutes les
 * surfaces qui REPRÉSENTENT le bouton sans être la barre elle-même (liste
 * « Boutons et actions », en-tête du bouton sélectionné, liste rapide plein
 * écran, aperçu de barre des skins enregistrés…). Elle affiche exactement ce
 * que la barre rend, via la même règle partagée `barUsesIconImage` :
 *  - la barre dessine l'image du pack affecté → l'image (état normal) ;
 *  - la barre dessine les pictogrammes intégrés → le pictogramme du bouton,
 *    que le parent teinte aux couleurs courantes de la barre (fond et couleur
 *    posés par son conteneur, comme dans la barre).
 * Le parent garde la main sur le conteneur (taille, forme, fond) ; ce
 * composant ne rend que le contenu, comme les expressions qu'il remplace.
 */
export function BarItemSymbol({style,item,icons}:{
  style:BarStyle;
  item:BottomBarItem;
  icons:CustomIcon[];
}){
  const icon=barUsesIconImage(style,item)&&icons.find(i=>i.id===item.iconId);
  return icon?<img src={icon.dataUrl} alt=""/>:<BarGlyph name={item.builtinIcon??'info'}/>;
}
