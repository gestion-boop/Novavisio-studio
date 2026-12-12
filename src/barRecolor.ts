import {updateBarStyle,type BarStyle,type StudioProject} from './storage';

export type BarIconColors=Partial<Pick<BarStyle,'button'|'buttonOutline'|'icon'>>;

const HEX=/^#[0-9a-f]{6}$/i;

/**
 * Change la couleur des icônes de TOUTE la barre du bas d'un coup (fond, contour, pictogramme).
 * Les boutons dessinés par une image de pack (`useCustomIcon`) ignorent les couleurs de la barre :
 * on les repasse sur les pictogrammes intégrés, sinon le réglage n'aurait aucun effet visible.
 * Les images restent dans la bibliothèque : `restoreBarImages` rétablit l'apparence d'origine.
 */
export function recolorBarIcons(project:StudioProject,colors:BarIconColors):StudioProject{
  const patch:BarIconColors={};
  for(const key of ['button','buttonOutline','icon'] as const){
    const value=colors[key];
    if(value!==undefined&&HEX.test(value))patch[key]=value;
  }
  return {
    ...project,
    barStyle:updateBarStyle(project.barStyle,{...patch,useBarGlyphs:true}),
    bottomBar:project.bottomBar.map(b=>b.useCustomIcon?{...b,useCustomIcon:false}:b),
  };
}

/** Rétablit les images du pack importé (couleurs d'origine) sur toute la barre. */
export function restoreBarImages(project:StudioProject):StudioProject{
  return {...project,barStyle:{...project.barStyle,useBarGlyphs:false}};
}
