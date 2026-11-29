import {renderGeneralIcon,DEFAULT_GENERAL_ICON} from './generalIconDesign';
import {uid,type CustomIcon,type StudioProject} from './storage';

export type StandardTheme={button:string;buttonOutline:string;icon:string};
const HEX=/^#[0-9a-f]{6}$/i;

/** Pictogramme de la bibliothèque générale utilisé pour chaque type de point. */
export const STANDARD_MOTIFS:Record<string,string>={navigation:'Avancer',image:'Photo',video:'Vidéo',information:'Information',lien:'Site web'};

/**
 * Standardise la visite sur la bibliothèque générale, sans IA ni image importée :
 * - barre du bas : pictogrammes intégrés (couleurs de la barre), plus d'image de pack ;
 * - points (flèches, photo, vidéo, info, lien) : icône de la bibliothèque aux couleurs de la barre, même taille par type ;
 * - croix, son, Paramètres : reprennent automatiquement les couleurs de la barre.
 * Les sphères gardent leur rendu 3D. Renvoie le projet modifié et le nombre de points changés.
 */
export async function standardizeProjectIcons(project:StudioProject,theme:StandardTheme):Promise<{project:StudioProject;points:number}>{
  const colors={
    background:HEX.test(theme.button)?theme.button:DEFAULT_GENERAL_ICON.background,
    outline:HEX.test(theme.buttonOutline)?theme.buttonOutline:DEFAULT_GENERAL_ICON.outline,
    foreground:HEX.test(theme.icon)?theme.icon:DEFAULT_GENERAL_ICON.foreground,
  };
  const types=new Set<string>();
  for(const sc of project.scenes)for(const h of sc.hotspots)if(STANDARD_MOTIFS[h.type]&&!(h.type==='navigation'&&h.sphere))types.add(h.type);
  const added:CustomIcon[]=[];
  const sets=new Map<string,{iconId:string;hoverIconId:string;pressedIconId:string}>();
  for(const type of types){
    const motif=STANDARD_MOTIFS[type];
    const images=await renderGeneralIcon({...DEFAULT_GENERAL_ICON,...colors,motif,finish:'glossy',shape:'round'});
    const ids=[uid(),uid(),uid()];
    added.push(
      {id:ids[0],name:'Standard · '+motif+' · Normal',dataUrl:images.normal},
      {id:ids[1],name:'Standard · '+motif+' · Survol',dataUrl:images.hover},
      {id:ids[2],name:'Standard · '+motif+' · Pressé',dataUrl:images.pressed});
    sets.set(type,{iconId:ids[0],hoverIconId:ids[1],pressedIconId:ids[2]});
  }
  if(project.icons.length+added.length>150)throw Error('La bibliothèque est pleine (150 icônes maximum) : supprime des icônes inutilisées avant de standardiser.');
  let points=0;
  const scenes=project.scenes.map(sc=>({...sc,hotspots:sc.hotspots.map(h=>{
    const set=sets.get(h.type);
    if(!set||(h.type==='navigation'&&h.sphere))return h;
    points++;
    return {...h,...set};
  })}));
  const def=(type:string)=>{const s=sets.get(type);return s?{...s,iconSize:28}:undefined;};
  return {points,project:{
    ...project,
    icons:[...project.icons,...added],
    scenes,
    barStyle:{...project.barStyle,button:colors.background,buttonOutline:colors.outline,icon:colors.foreground,useBarGlyphs:true},
    bottomBar:project.bottomBar.map(b=>({...b,useCustomIcon:false})),
    ...(sets.has('navigation')?{defaultNavigationIcon:def('navigation')}:{}),
    ...(sets.has('image')?{defaultPhotoIcon:def('image')}:{}),
    ...(sets.has('video')?{defaultVideoIcon:def('video')}:{}),
    closeIconId:undefined,closeIconHoverId:undefined,closeIconPressedId:undefined,
    soundOnIconId:undefined,soundOnHoverIconId:undefined,soundOnPressedIconId:undefined,
    soundOffIconId:undefined,soundOffHoverIconId:undefined,soundOffPressedIconId:undefined,
    settingsIconId:undefined,settingsHoverIconId:undefined,settingsPressedIconId:undefined,
  }};
}
