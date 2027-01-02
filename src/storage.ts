import type {PointIconPalette} from './pointIconPalette';
import {validPanoramaComparison,type PanoramaComparison} from './panoramaComparison';
import type {FlightZones} from './flightZone';
import {isDirectionArrow,type DirectionArrow} from './directionArrow';
import {isSafePdfData,type PointPdf} from './pdfMedia';
import {validLinkPlayback,type LinkPlaybackOptions} from './linkPlayback';

import type {TransitionStyle} from './transitionPrefs';

/** Logo client valide : adresse https courte, ou image intégrée bornée (logo importé réduit). */
export const CLIENT_LOGO_MAX_CHARS=98_304;
export function isValidClientLogoUrl(value:unknown):value is string{
  if(typeof value!=='string')return false;
  const url=value.trim();
  if(!url||/\s/.test(url))return false;
  if(url.length<=CLIENT_LOGO_MAX_CHARS&&/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(url))return true;
  if(url.length>2048)return false;
  try{const parsed=new URL(url);return parsed.protocol==='https:'&&!parsed.username&&!parsed.password;}catch{return false;}
}
export const VIDEO_MAX_BYTES = 250*1024*1024;
export const VIDEO360_MAX_BYTES = VIDEO_MAX_BYTES;
export type Corner = {x:number;y:number};
export type FrameCorners = {tl:Corner;tr:Corner;br:Corner;bl:Corner};
export type FrameSphericalCorners=[
  {yaw:number;pitch:number},{yaw:number;pitch:number},
  {yaw:number;pitch:number},{yaw:number;pitch:number}
];
export const defaultFrameCorners = ():FrameCorners => ({
  tl:{x:7,y:7},tr:{x:93,y:7},br:{x:93,y:93},bl:{x:7,y:93}
});
export const IMAGE_FRAME_STYLES = ['none','white','black','wood','gold','rounded'] as const;
export type ImageFrameStyle = typeof IMAGE_FRAME_STYLES[number];
export type InteractiveEffect={kind:'none'|'bounce'|'pulse'|'halo'|'shine'|'outline'|'dot';duration:number;intensity:number;color:string;fingerColor?:string;fingerMotion?:'depth'|'vertical'|'both'};
export const DEFAULT_INTERACTIVE_EFFECT:InteractiveEffect={kind:'bounce',duration:4,intensity:20,color:'#e6c17c'};
export function validInteractiveEffect(v:unknown):v is InteractiveEffect{
  if(!v||typeof v!=='object')return false;
  const e=v as InteractiveEffect;
  return ['none','bounce','pulse','halo','shine','outline','dot'].includes(e.kind)&&Number.isFinite(e.duration)&&e.duration>=1&&e.duration<=10&&Number.isFinite(e.intensity)&&e.intensity>=0&&e.intensity<=100&&typeof e.color==='string'&&/^#[0-9a-f]{6}$/i.test(e.color)&&(e.fingerColor===undefined||(typeof e.fingerColor==='string'&&/^#[0-9a-f]{6}$/i.test(e.fingerColor)))&&(e.fingerMotion===undefined||['depth','vertical','both'].includes(e.fingerMotion));
}
export type ImmersiveZoomSettings={enabled:boolean;duration:number;size:number;shadow:boolean;darken:boolean;reverse:boolean};
export const DEFAULT_IMMERSIVE_ZOOM:ImmersiveZoomSettings={enabled:false,duration:600,size:85,shadow:true,darken:false,reverse:true};
export function validImmersiveZoom(v:unknown):v is ImmersiveZoomSettings{
 if(!v||typeof v!=='object')return false;
 const s=v as ImmersiveZoomSettings;
 return typeof s.enabled==='boolean'&&Number.isFinite(s.duration)&&s.duration>=200&&s.duration<=1500&&Number.isFinite(s.size)&&s.size>=30&&s.size<=100&&typeof s.shadow==='boolean'&&typeof s.darken==='boolean'&&typeof s.reverse==='boolean';
}
export type Hotspot = LinkPlaybackOptions & {
  novaAIProvisional?:true;
  interactiveEffect?:InteractiveEffect;
  directionArrow?:DirectionArrow;
  id:string;
  type:'navigation'|'information'|'lien'|'image'|'video';
  title:string;text:string;target:string;yaw:number;pitch:number;
  /** Navigation vers un espace existant du même projet : son panorama d'entrée est résolu à l'ouverture (target garde ce panorama, matérialisé). */
  targetSpaceId?:string;
  /** Vue d'arrivée réglée à la main sur cette flèche : seule cette vue passe avant « Vue d’arrivée » du panorama. */
  arrivalCustom?:boolean;
  translations?: Partial<Record<'en'|'es'|'de'|'nl'|'it',string>>;
  /** Titre dans les autres langues. */
  titleTranslations?: Partial<Record<'en'|'es'|'de'|'nl'|'it',string>>;
  /** Style d'ouverture propre à ce point (sinon : réglage général des Paramètres). */
  openAnimation?: WindowAnimation;
  iconId?:string;hoverIconId?:string;pressedIconId?:string;iconSize?:number;/** Flèche « Sphère » : boule 3D qui tourne et montre le panorama de destination (diamètre = iconSize). */sphere?:boolean;/** Contour de la sphère : couleur (#rrggbb) et intensité 0-100. */sphereRimColor?:string;sphereThemeColor?:'button'|'buttonOutline'|'icon';sphereFillColor?:string;sphereAccentColor?:string;sphereRimIntensity?:number;/** Zoom de la sphère : 0 à 100, de quoi elle grossit et vient vers le visiteur au survol (défaut 25). */sphereZoom?:number;sphereBounce?:number;sphereRipple?:number;/** Photo hébergée ailleurs (https) : affichée en fenêtre. */imageUrl?:string;/** Vidéo à lire dans un lecteur intégré (ex. Google Drive). */videoEmbed?:string;url?:string;
  mediaDisplay?:'popup'|'inline';
  fontFamily?:string;linkMode?:'embed'|'tab';
  imageDataUrl?:string;
  /** Photo alternative du point Photo (ex. panneau ouvert) : le visiteur bascule entre les deux photos par un seul bouton en haut de la fenêtre, aux couleurs de la barre du bas. */
  altImageDataUrl?:string;altImageUrl?:string;
  /** Textes du bouton de bascule (défauts : « Ouvrir » / « Fermer »). */
  toggleOpenLabel?:string;toggleCloseLabel?:string;
  /** Document volontairement affiché au clic sur ce point Photo (lecture Web). */
  pdf?:PointPdf;
  imageBounce?:boolean;
  immersiveZoom?:ImmersiveZoomSettings;
  /** Affichage du point : jour seulement (défaut), nuit seulement, ou les deux. */
  phase?:'day'|'night'|'both';
  imageFrameStyle?:ImageFrameStyle;
  videoDataUrl?:string;videoUrl?:string;/** Volume de la vidéo en pourcentage (0 à 100, défaut 100). */videoVolume?:number;videoAutoplay?:boolean;videoLoop?:boolean;videoOpenFullscreen?:boolean;videoFrameFit?:'cover'|'contain'|'stretch';
  /** Son de la télé prioritaire : la musique de fond s'efface (fondu) pendant la vidéo agrandie, puis revient. Actif par défaut. */
  videoMasterSound?:boolean;
  /** Auréole discrète autour d'un cadre cliquable (Aperçu et visite). Actif par défaut. */
  frameHalo?:boolean;
  /** Signal visuel autour d'un média cliquable. */
  frameSignalStyle?:'gold'|'soft'|'pulse'|'none';
  frameWidth?:number;frameHeight?:number;
  frameReferenceHeight?:number;
  frameReferenceZoom?:number;
  frameCorners?:FrameCorners;
  frameSphericalCorners?:FrameSphericalCorners;
  /** Détourages : contours (yaw, pitch en radians) d'objets placés DEVANT l'écran incrusté (pancarte, poteau…) ; l'écran passe derrière. */
  frameMasks?:[number,number][][];
  /** Découpe de l'écran incrusté : contour (yaw, pitch en radians, 3 à 40 points) de la partie VISIBLE. La photo / vidéo garde ses proportions : ce qui dépasse du contour est simplement coupé. */
  frameShape?:[number,number][];
  /** Photo agrandie : décalage vertical de la croix de fermeture, en px (négatif = plus haut, jusqu'à sortir de l'image). 0 = position habituelle. */
  closeShiftY?:number;
  /** Flèche de retour : garde exactement la hauteur choisie (pas d'abaissement automatique près d'une flèche d'avancée). Posé dès que l'utilisateur la déplace. */
  pitchFixed?:boolean;
  /** Flèche « retour » créée par le studio (son nom par défaut est « Aller vers… ») : plus petite et descendue près d'une flèche d'avancée. Les anciens retours sont reconnus par leur nom « Retour vers … ». */
  isReturn?:boolean;
  fadeOnClick?:boolean;
  /** Photo incrustée : le lien Internet (url / linkMode) s'ouvre au clic, sauf si désactivé ici. */
  imageLinkOff?:boolean;
  /** Photo incrustée avec « Doigt animé » : position du bout du doigt dans le cadre (x, y en %, 0 = haut gauche, 100 = bas droite ; peut dépasser). Absent = sous la photo, au centre. */
  fingerAt?:{x:number;y:number};
  // Flèche de navigation : vue d'arrivée dans le panorama de destination, propre à CETTE flèche.
  arrivalYaw?:number;arrivalPitch?:number;arrivalZoom?:number;arrivalZoomModel?:'wide';
  /**
   * Point Information « galerie de panoramas » : si des panoramas (ou des espaces) sont choisis, le clic ouvre une galerie de
   * raccourcis vers ces panoramas, au lieu du texte. Mêmes réglages que le bouton Panoramas de la barre du bas.
   */
  gallery?:GalleryItem[];gallerySpaceIds?:string[];galleryTitle?:string;galleryBackground?:string;galleryBackgroundImage?:string;
  galleryFrameSkin?:'narbo-info'|'default';
  galleryCardTheme?:{normal:string;hover:string;pressed:string;ink?:string};
};
/** Lien vers une photo ou une vidéo hébergée hors Supabase (Google Drive, kDrive…). */
export type MediaLinkItem = {id:string;kind:'photo'|'video'|'pdf';name:string;url:string;provider:'local'|'gdrive'|'kdrive'|'web';pointArchive?:true;/** Espace d’origine du média ; absent pour les anciens imports. */spaceId?:string;/** Catégorie de la galerie photos de la visite (voir StudioProject.photoCategories) ; absent = sans catégorie. */categoryId?:string;/** Fichier importé depuis l'ordinateur (provider « local ») : données du média. */data?:string};
/** Une catégorie de la galerie photos d'une visite (créée dans la bibliothèque de la visite, propre à cette visite). */
export type PhotoCategory = {id:string;name:string};
export type CustomIcon = { id: string; name: string; dataUrl: string };
export type MusicTrack = {
  id:string; name:string; dataUrl?:string; url?:string;
  volume:number; loop:boolean;
};
export type BarStyle = {
  background: string;
  outline: string;
  button: string;
  useBarGlyphs?: boolean;
  /** Palette choisie explicitement : le fond de la pilule et les icônes intégrées suivent la charte. */
  logoPalette?: boolean;
  /** Boutons ronds de la barre visiteur en relief 3D accentué (ombre portée douce et détachée, reflet marqué en haut, dégradé plus profond dans la couleur du skin) ; absent = relief léger actuel, aucun changement visuel. Option par projet, désactivée par défaut. */
  boutonsRelief3D?: boolean;
  /** Barre visiteur du bas présentée en pilule blanche : conteneur blanc arrondi, boutons blancs/creux gardant l'aspect normal actuel (icône dans la couleur du skin, aucun médaillon doré), libellé affiché sous chaque bouton, et bouton actif/pressé rempli de la couleur du skin (icône blanche). Absent = barre actuelle inchangée. Option par projet, désactivée par défaut. */
  barrePilule?: boolean;
  /** Bouton « Plan » centré en haut de la visite (couleurs héritées de la barre sauf choix personnalisé) : un clic affiche le plan exactement comme l'affichage agrandi que la mini-carte montre au survol (même composant, même état déplié), un second clic sur ce même bouton le referme ; la mini-carte permanente n'est pas montrée quand l'option est active. Absent = aucun bouton Plan en haut, mini-carte actuelle conservée. Option par projet, désactivée par défaut. */
  planHautDroite?: boolean;
  planButtonColors?: Partial<Record<typeof PLAN_BUTTON_STATES[number],BarButtonColors>>;
  buttonOutline: string;
  icon: string;
  dayNightColor?: string;
  outlineWidth: number;
  buttonOutlineWidth: number;
  glossyOutlineWidth?:number;
  roundness: number;
  width?: number;
  height?: number;
};
export const defaultBarStyle = ():BarStyle => ({
  useBarGlyphs:false,
  background:'#ffffff', outline:'#305090',button:'#305090',
  buttonOutline:'#224a95',icon:'#ffffff',dayNightColor:'#2f72b4',
  outlineWidth:2,buttonOutlineWidth:1,roundness:60
});
/** Une couleur sélectionnée manuellement utilise les pictogrammes intégrés.
 * Les images du pack restent disponibles pour rétablir son apparence.
 */
export function updateBarStyle(style:BarStyle,update:Partial<BarStyle>):BarStyle {
  const editsButton=update.button!==undefined||update.buttonOutline!==undefined||
    update.buttonOutlineWidth!==undefined||update.icon!==undefined;
  return {...style,...update,useBarGlyphs:update.useBarGlyphs??(editsButton||style.useBarGlyphs===true)};
}

/** Une vignette de la galerie : panorama + nom affiché (vide = nom du panorama). */
export type GalleryItem = { sceneId: string; label: string };
/**
 * La barre dessine-t-elle ce bouton avec l'image de son pack affecté ?
 * Règle unique, partagée par le visiteur, la barre de l'éditeur et toutes les
 * vignettes qui représentent un bouton (listes, en-têtes, aperçus de skins) :
 *  - barre en mode images (`useBarGlyphs` faux) → toujours l'image du pack ;
 *  - barre en mode pictogrammes → le pictogramme intégré aux couleurs de la
 *    barre, SAUF les boutons explicitement passés en image (`useCustomIcon`,
 *    posé par chaque action « appliquer un pack à ce bouton »).
 * Le retour aux pictogrammes d'une palette logo se joue au moment où la
 * palette est appliquée (`applyLogoBarPaletteToProject` retire `useCustomIcon`
 * des boutons à pictogramme, images conservées) — jamais au rendu : sinon un
 * pack appliqué explicitement à un bouton resterait sans effet visible
 * (cas « Carte » du 2026-12-16 : le pack était bien enregistré sur le bouton,
 * mais chaque surface continuait d'afficher l'ancien pictogramme).
 */
export const barUsesIconImage=(style:BarStyle,item:BottomBarItem)=>
  !style.useBarGlyphs||item.useCustomIcon===true;

export const BAR_BUTTON_COLORS = [
  {key:'background', label:'Fond du bouton', field:'button', css:'--nv-button-bg'},
  {key:'ink', label:'Fourchette et couteau', field:'icon', css:'--nv-icon-color'},
  {key:'outline', label:'Contour du bouton', field:'buttonOutline', css:'--nv-button-outline'},
] as const;
export type BarButtonColors = Partial<Record<typeof BAR_BUTTON_COLORS[number]['key'],string>>;
export const PLAN_BUTTON_STATES=['normal','hover','pressed'] as const;
const isHexColor=(value:unknown):value is string=>typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value);
function validBarButtonColors(value:unknown):value is BarButtonColors{
  return !!value&&typeof value==='object'&&!Array.isArray(value)&&Object.entries(value).every(([key,color])=>BAR_BUTTON_COLORS.some(field=>field.key===key)&&isHexColor(color));
}
export const barButtonColorVars=(colors?:BarButtonColors):Record<string,string>=>Object.fromEntries(
  BAR_BUTTON_COLORS.flatMap(({key,css})=>isHexColor(colors?.[key])?[[css,colors[key]]]:[])
);
export const isRestaurantMenuButton=(item:Pick<BottomBarItem,'type'|'builtinIcon'>)=>item.type==='information'&&item.builtinIcon==='utensils';

export type BottomBarItem = LinkPlaybackOptions & {
  buttonColors?: BarButtonColors;
  useCustomIcon?: boolean;
  id: string;
  /** Zoom de l'icône dans son bouton (100–250 %) : compense les marges transparentes de l'image. */
  iconZoom?: number;
  title: string;
  titleTranslations?: Partial<Record<'en'|'es'|'de'|'nl',string>>;
  /** Style d'ouverture propre à ce bouton (sinon : réglage général des Paramètres). */
  openAnimation?: WindowAnimation;
  type: 'navigation' | 'information' | 'lien' | 'gallery' | 'photos' | 'plan';
  /** Type « photos » : galerie de photos / vidéos affichée en grand (copies des éléments choisis dans la bibliothèque Photos & Vidéos). */
  photos?: MediaLinkItem[];
  gallery?: GalleryItem[];
  galleryTitle?: string;
  /** Photo de fond du panneau d'espaces : « scene:<id> » (un panorama) ou « space:<id> » (la couverture d'un espace). */
  galleryBackground?: string;
  /** Photo importée par l'utilisateur comme fond du panneau (image compressée) : prioritaire sur galleryBackground. */
  galleryBackgroundImage?: string;
  /** Couleurs des cartes du panneau d'espaces : normal, survol, pressé (+ texte facultatif). */
  galleryFrameSkin?:'narbo-info'|'default';
  galleryCardTheme?: {normal:string;hover:string;pressed:string;ink?:string};
  gallerySpaceIds?:string[];linkMode?:'embed'|'tab';fontFamily?:string;
  target: string;
  text: string;
  url: string;
  translations?: Partial<Record<'en'|'es'|'de'|'nl'|'it',string>>;
  iconId?: string;
  hoverIconId?: string;
  pressedIconId?: string;
  iconSize?: number;
  builtinIcon?: string;
};
// Single source of truth for the size of a bottom-bar button (editor, preview and exported tour).
export const BAR_ICON_DEFAULT = 48;
/** Animations d'ouverture des fenêtres d'information (choisies par l'auteur du projet). */
export const WINDOW_ANIMATIONS = [
  {id:'fade',label:'Fondu'},
  {id:'unfold',label:'Déploiement (la fenêtre s’ouvre depuis une fine barre)'},
  {id:'slide',label:'Glissement depuis le bas'},
  {id:'zoom',label:'Zoom (grossit depuis le centre)'},
  {id:'drop',label:'Chute depuis le haut, avec rebond'},
  {id:'fly',label:'Envol : part de l’endroit cliqué, petit, et grossit en se déplaçant'},
  {id:'swing-left',label:'Zoom depuis le fond avec un virage vers la gauche'},
  {id:'swing-right',label:'Zoom depuis le fond avec un virage vers la droite'},
  {id:'rise',label:'Montée depuis le bas de l’écran'},
  {id:'soft',label:'Fondu doux (flou vers net)'},
] as const;
export type WindowAnimation = typeof WINDOW_ANIMATIONS[number]['id'];
/** One lock for the bar: its height always follows the biggest button (button + 16 px of air). */
export const barHeightFor = (items:{iconSize?:number}[]) => Math.max(56, Math.min(160, Math.max(BAR_ICON_DEFAULT, ...items.map(i=>barIconSize(i))) + 18));
export const withBarSize = <T extends {bottomBar:BottomBarItem[];barStyle:BarStyle}>(p:T,size:number):T => {
  const bottomBar=p.bottomBar.map(b=>({...b,iconSize:size}));
  return {...p,bottomBar,barStyle:{...p.barStyle,height:Math.max(56,Math.min(160,size+18))}};
};
export const barIconSize = (item:{iconSize?:number}) => Math.max(20, Math.min(72, item.iconSize ?? BAR_ICON_DEFAULT));
export const defaultBar = ():BottomBarItem[] => [
  {id:crypto.randomUUID(),title:'Carte',type:'information',target:'',text:'',url:'',builtinIcon:'utensils'},
  {id:crypto.randomUUID(),title:'Photos',type:'photos',photos:[],target:'',text:'',url:'',builtinIcon:'images'},
  {id:crypto.randomUUID(),title:'Espaces',type:'navigation',target:'',text:'',url:'',builtinIcon:'grid'},
  {id:crypto.randomUUID(),title:'Appeler',type:'lien',target:'',text:'',url:'',builtinIcon:'phone'},
  {id:crypto.randomUUID(),title:'Informations',type:'information',target:'',text:'',url:'',builtinIcon:'info'},
];
/**
 * Référence interne à un média du Cloud (« nvmedia:<chemin du bucket> », préfixe
 * défini par MEDIA_PREFIX dans cloud.ts). Ce n'est ni une URL ni un média
 * intégré : c'est le pointeur qu'un instantané Cloud met à la place des octets.
 * Elle est acceptée là où un média intégré est attendu pour qu'un projet dont
 * un fichier Cloud est devenu introuvable reste ouvrable et réparable : la
 * référence est conservée telle quelle dans les données (à l'enregistrement,
 * seuls les médias `data:` sont envoyés), au lieu de faire échouer toute
 * l'ouverture ou de remplacer silencieusement le média par un substitut.
 * Forme stricte : segments d'un chemin de bucket uniquement (uid/projet/fichier),
 * aucun caractère d'URL (pas de schéma, pas d'espace, pas de requête).
 */
export const isCloudMediaRef=(value:unknown):value is string=>
  typeof value==='string'&&value.length<=320&&/^nvmedia:[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(value);
export const isSafeIconDataUrl = (value: unknown): value is string =>
  typeof value === 'string' && (isCloudMediaRef(value) || /^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(value));
export const isSafeFrameImage = (value:unknown):value is string =>
  typeof value === 'string' && (isCloudMediaRef(value) || /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(value));
export const validateFrameCorners = (corners:unknown):corners is FrameCorners => {
  if (!corners || typeof corners !== 'object') return false;
  return (['tl','tr','br','bl'] as const).every(key=>{
    const v=(corners as Record<string,unknown>)[key] as Partial<Corner> | undefined;
    return !!v && typeof v.x==='number' && typeof v.y==='number' &&
      Number.isFinite(v.x) && Number.isFinite(v.y) && v.x>=-100 && v.x<=200 && v.y>=-100 && v.y<=200;
  });
};
/** Reflet de soleil d'un panorama : position du soleil (degrés), intensité 0–1, longueur des rayons (px), orientation (degrés), nombre de rayons. */
export type SunFlareEffect='rays'|'halo'|'bloom'|'lens'|'gold'|'spot';
export type SunFlare = {yaw:number;pitch:number;intensity:number;length:number;orientation:number;rays:number;effect?:SunFlareEffect;color?:string};
export type Scene = {
  id:string;name:string;
  /** Réglage facultatif du fondu à l’arrivée sur ce panorama. */
  transitionMs?:number;transitionStyle?:TransitionStyle;
  kind?:'video360';video360DataUrl?:string;video360Url?:string;video360Autoplay?:boolean;video360Loop?:boolean;/** Son de la vidéo coupé pour laisser la musique en avant ; volume de la vidéo (0–100 %) quand le son est actif. */video360Muted?:boolean;video360Volume?:number;
  /** Superficie réelle de la pièce en m² ; ne pas déduire d'une photographie. */
  surfaceM2?:number;
  /** Rectangle avec le nom de la pièce, dans la visite immersive : true/false imposé pour ce panorama ; absent = réglage du dossier (espace), sinon affiché. */
  showRoomName?:boolean;
  /** Idem dans le casque (VR). */
  showRoomNameVr?:boolean;
  sunFlare?:SunFlare;
  /** Animation de deux papillons en vue 360° classique, désactivée par défaut. */
  ambientButterflies?:boolean;
  /** Optional distant birds, shown in the daytime panorama with a lighter mobile flock. */
  ambientBirds?:boolean;
  flightZones?:FlightZones;
  /** Nom du panorama dans les autres langues de la visite (le français reste dans « name »). */
  nameTranslations?:Partial<Record<'en'|'es'|'de'|'nl',string>>;
  dataUrl:string;comparison?:PanoramaComparison;stagingMode?:'after';stagingViews?:import('./staging').StagingViews;nightDataUrl?:string;nightSourceSceneId?:string;/** Vue enregistrée pour le mode nuit (le panorama de nuit s'ouvre dessus). Attention : nightZoom est exprimé dans les unités internes du lecteur (contrairement à arrivalZoom, en unités « projet » de panoramaLens) et consommé tel quel par l'effet jour/nuit. */nightYaw?:number;nightPitch?:number;nightZoom?:number;pairMode?:'daynight'|'beforeafter';/** Texte du bouton de bascule Avant/Après affiché dans la vue Avant (défaut « Après ») et dans la vue Après (défaut « Avant »). */pairToLabel?:string;pairBackLabel?:string;hotspots:Hotspot[];
  arrivalYaw?:number;arrivalPitch?:number;arrivalZoom?:number;arrivalZoomModel?:'wide';
  /** Retouche de la photo du panorama (−100 à +100) : exposition, contraste, saturation, vibrance, température, points forts. Les incrustations (logos, photos, télés) ne sont pas touchées. */
  grade?:{exposure:number;contrast:number;saturation:number;vibrance:number;temperature:number;highlights:number};
  audioDataUrl?:string;audioUrl?:string;audioEnabled?:boolean;audioLoop?:boolean;audioVolume?:number;
  musicTrackId?:string;
  /** Panorama décoché : il reste dans le projet mais n'apparaît ni dans la visite publiée ni dans les exports. */
  excluded?:boolean;
};
export const isSafeVideoData = (s:unknown):s is string =>
  typeof s==='string' && (isCloudMediaRef(s) || /^data:video\/(?:mp4|webm);base64,[A-Za-z0-9+/=]+$/.test(s));
export const isSafeAudioData = (s:unknown):s is string =>
  typeof s==='string' && (isCloudMediaRef(s) || /^data:audio\/(?:mpeg|mp3|ogg|wav|webm|mp4|x-wav);base64,[A-Za-z0-9+/=]+$/.test(s));
export const isSafeMediaLinkItem=(m:MediaLinkItem):boolean=>!!m&&typeof m.id==='string'&&['photo','video','pdf'].includes(m.kind)&&typeof m.name==='string'&&m.name.length<=200&&['local','gdrive','kdrive','web'].includes(m.provider)&&
  (m.categoryId===undefined||(typeof m.categoryId==='string'&&m.categoryId.length<=80))&&
  (m.provider==='local'?(m.kind==='photo'?isSafeFrameImage(m.data)&&m.data.length<=12_000_000:m.kind==='pdf'?isCloudMediaRef(m.data)||isSafePdfData(m.data):isSafeVideoData(m.data)&&m.data.length<=Math.ceil(VIDEO_MAX_BYTES/3)*4+64):isSafeMediaUrl(m.url));
export const isSafeMediaUrl = (s:unknown):s is string =>
  typeof s==='string' && s.length<=2048 && /^https:\/\/[^\s]+$/i.test(s);
export type ClientProfile = {novagenId:string;name:string;category:string;address:string;city:string;phone:string;email:string;website:string;facebook:string;instagram:string;otherLinks:string;description:string; bookingUrl?:string; openingHours?:string; services?:string; logoUrl?:string; photoUrls?:string[]; sourceNotes?:string[];preferredSkinId?:string;/** Agent immobilier : prénom, nom et téléphone direct (reporté sur le bouton Appeler) ; lien d'intro propre au client. */agentId?:string;agentFirstName?:string;agentLastName?:string;agentPhone?:string;/** Lien du bouton « i » (information) de la barre. */agentInfoUrl?:string;introUrl?:string;activityCategory?:string;stylePreference?:string;visitType?:'classic'|'premium'|'vr'|'hybrid';brandLibraryId?:string};
export const emptyClientProfile=():ClientProfile=>({novagenId:'',name:'',category:'',address:'',city:'',phone:'',email:'',website:'',facebook:'',instagram:'',otherLinks:'',description:''});
export type StudioLanguage = 'fr'|'es'|'de'|'en'|'nl'|'it';
export const STUDIO_LANGUAGES:ReadonlyArray<{code:StudioLanguage;flag:string;name:string}>=[{code:'fr',flag:'🇫🇷',name:'Français'},{code:'en',flag:'🇬🇧',name:'English'},{code:'es',flag:'🇪🇸',name:'Español'},{code:'de',flag:'🇩🇪',name:'Deutsch'},{code:'nl',flag:'🇳🇱',name:'Nederlands'},{code:'it',flag:'🇮🇹',name:'Italiano'}];
export type DefaultNavigationIcon = {iconId:string;hoverIconId?:string;pressedIconId?:string;iconSize:number};
export type ImportedButtonSet = DefaultNavigationIcon & {id:string;name:string};
/** Commentaire d'équipe accroché à un endroit d'un panorama (jamais publié dans la visite). */
export type ProjectComment = {id:string;sceneId:string;yaw:number;pitch:number;text:string;author:string;at:number;done?:boolean;issueId?:string};
/** Positions in percentages of the plan image, independent of screen size. */
export type FloorPlanPoint = {sceneId:string;x:number;y:number};
/** Calibration d'échelle d'un plan : un segment de référence tracé sur l'image
 * (points en % de l'image) dont on connaît la longueur réelle en mètres.
 * `imageWidth`/`imageHeight` (pixels de l'image source au moment du calibrage)
 * permettent de convertir les % en pixels malgré les proportions de l'image. */
export type PlanCalibration = {x1:number;y1:number;x2:number;y2:number;meters:number;imageWidth?:number;imageHeight?:number};
export type FloorPlan = {id?:string;imageDataUrl:string;name:string;points:FloorPlanPoint[];/** Espace auquel appartient le plan, absent pour un plan du projet principal (anciens plans inclus). */spaceId?:string;/** Étage du plan : 0 = rez-de-chaussée, 1 = 1er étage, -1 = sous-sol. Absent = non précisé. */level?:number;/** Orientation du nord sur le plan, en degrés (0 = nord en haut du plan, sens horaire). Absent = non réglé. */northDeg?:number;/** Échelle du plan, définie par un segment de référence. Absent = plan non calibré. */calibration?:PlanCalibration};
/** Libellé court d'un étage : RDC, 1, 2… ; sans étage précisé, le numéro d'ordre du plan. */
export const planLevelLabel=(plan:Pick<FloorPlan,'level'>,index:number):string=>plan.level===undefined?String(index+1):plan.level===0?'RDC':plan.level<0?'S'+Math.abs(plan.level):String(plan.level);
/** Plans triés du plus bas au plus haut ; ceux sans étage gardent leur ordre, après les autres. */
export const plansByLevel=<T extends Pick<FloorPlan,'level'>>(plans:T[]):T[]=>plans.map((plan,i)=>({plan,i})).sort((a,b)=>{
  const la=a.plan.level,lb=b.plan.level;
  if(la===undefined&&lb===undefined)return a.i-b.i;
  if(la===undefined)return 1;if(lb===undefined)return -1;
  return la-lb||a.i-b.i;
}).map(x=>x.plan);
/** Compatibilité : les anciennes visites n'ont qu'un floorPlan.
 * Le tableau floorPlans devient la source de vérité dès sa création. */
export function getFloorPlans(project:Pick<StudioProject,'floorPlan'|'floorPlans'>):FloorPlan[]{
  if(Array.isArray(project.floorPlans))return project.floorPlans;
  return project.floorPlan?[project.floorPlan]:[];
}
export function withFloorPlans<T extends StudioProject>(project:T,plans:FloorPlan[]):T{
  return {...project,floorPlans:plans,floorPlan:plans[0]} as T;
}
export type GlossyStyle = {base:string;rim?:string;gloss:number;shadow:number};
/** Interface jaune du casque : actions de chaque colonne, dans l'ordre. `autoOpen` : s'ouvre dès l'entrée dans le casque. */
export type VrMenuConfig = {left:string[];right:string[];autoOpen?:boolean;/** Cadre et boutons aux couleurs de la barre du bas (au lieu du jaune). */themed?:boolean};
import type {BrandKit} from './brandKit';
import {validateIntroDesign,type IntroDesign} from './introDesign';
import type {InterestCategory,VerifiedInfo,Suggestion} from './interestPoints';
export type SoundChoiceStyle={sync:boolean;panelColor?:string;panelOutline?:string;buttonOutline?:string;iconOutline?:string;/** Fond des boutons « Avec / Sans le son ». */buttonColor?:string;/** Couleur du texte des boutons. */buttonInk?:string;/** Couleur du titre et du texte de la fenêtre. */panelInk?:string;panelWidth?:number;buttonWidth?:number;iconWidth?:number};
export function validateSoundChoiceStyle(value:unknown):SoundChoiceStyle|undefined{
  if(value===undefined)return undefined;
  if(!value||typeof value!=='object')throw Error('Style du choix du son invalide');
  const s=value as SoundChoiceStyle;
  if(typeof s.sync!=='boolean')throw Error('Synchronisation du choix du son invalide');
  for(const color of [s.panelColor,s.panelOutline,s.buttonOutline,s.iconOutline,s.buttonColor,s.buttonInk,s.panelInk])if(color!==undefined&&(typeof color!=='string'||!/^#[0-9a-f]{6}$/i.test(color)))throw Error('Couleur du choix du son invalide');
  for(const width of [s.panelWidth,s.buttonWidth,s.iconWidth])if(width!==undefined&&(!Number.isFinite(width)||width<0||width>8))throw Error('Épaisseur du choix du son invalide');
  return {...s};
}
export type StudioProject = { /** Galerie photo au design clair (fond crème, logo du projet en haut à gauche) ; absent = galerie sombre d’origine. */ galerieClaire?:boolean; novaAIDraftOnly?:true; novaAIDraftCloudId?:string|null; /** Panorama d’accueil public de la visite complète, indépendant de l’ordre des scènes. */ homeSceneId?:string; publicScope?:{masterId:string;spaceId:string}; pointIconPalette?:PointIconPalette; /** Les visiteurs peuvent télécharger les photos et vidéos agrandies (désactivé par défaut). */allowMediaDownload?:boolean; soundChoiceStyle?:SoundChoiceStyle; version: 1; pointPdfLibraryIndexed?:true; iconPaletteSource?:'project'; /** Affiche, sous chaque sphère de navigation, le nom du panorama de destination (onglet Panoramas). */ sphereLabels?:boolean; /** Charte graphique NovaStudio AI (optionnelle, phase 1). */ brandKit?: BrandKit; /** Introduction native NovaStudio AI (phase 3) ; l'URL externe reste prioritaire. */ introDesign?: IntroDesign; /** Points d'information NovaStudio AI (phase 4) : catégorie, infos vérifiées, décisions. */ interestCategory?: InterestCategory; interestInfo?: VerifiedInfo; interestPoints?: Suggestion[]; /** Traductions relues et validées par l'utilisateur (module 8). */ translationsValidated?: boolean; /** Masque le rectangle avec le nom des pièces partout dans la visite immersive (prioritaire sur les réglages des dossiers et des panoramas). */ hideRoomNames?:boolean; /** Idem dans le casque. */ hideRoomNamesVr?:boolean; /** Supprime partout (éditeur, visite, export) le contour doré autour des photos et vidéos cliquables. */ hideFrameHalo?:boolean; /** Durée du fondu entre deux panoramas, en ms (0 = instantané, défaut 200). */ transitionMs?:number; transitionStyle?:TransitionStyle; /** Couleur (#rrggbb) des croix de fermeture de toute la visite ; absent = couleur des boutons de la barre. */ closeButtonColor?:string; /** Position de la croix en haut des fenêtres de visite. Défaut : centre. */ closeButtonPosition?:import("./closePosition").ClosePosition; /** Affiche les raccourcis de la barre du bas (Photos, Informations, Galerie…) dans la fenêtre du plan (défaut : oui). */ planShortcuts?:boolean; /** Couleur (#rrggbb) du pictogramme des croix ; absent = blanc ou foncé selon le fond. */ closeButtonInk?:string; windowAnimation?: WindowAnimation; /** Hauteur du regard dans le casque, en mètres par rapport à la position par défaut (négatif = plus bas). */ vrEyeOffset?:number; /** Charte du bouton glossy (couleur, reflet, ombre), réutilisable via les thèmes. */ glossyStyle?:GlossyStyle; /** Boutons et actions de l'interface jaune du casque (défaut : interface actuelle). */ vrMenu?:VrMenuConfig; /** Réglage de soleil enregistré comme modèle pour les autres panoramas (cap, hauteur, intensité, longueur, orientation, rayons). */ sunFlareDefault?: SunFlare; /** Durée d'ouverture des fenêtres, en ms (200 à 2000, défaut 700). */ windowAnimationMs?: number; /** Autorise le mode immersif WebXR pour cette visite. Les anciens projets sans ce champ conservent la VR. */ vrEnabled?:boolean; floorPlan?:FloorPlan; floorPlans?:FloorPlan[]; comments?:ProjectComment[]; ignoredChecks?:string[]; defaultPhotoIcon?:DefaultNavigationIcon;defaultVideoIcon?:DefaultNavigationIcon; buttonSets?:ImportedButtonSet[]; preparationComplete?:boolean; defaultNavigationIcon?:DefaultNavigationIcon; defaultMusicTrackId?:string; iconPackId?:string; clientProfile?:ClientProfile; name: string; languages?:StudioLanguage[]; scenes: Scene[]; icons: CustomIcon[]; audioTracks: MusicTrack[]; bottomBar: BottomBarItem[]; barStyle: BarStyle; introUrl: string; introEnabled: boolean; introDuration: number; updatedAt: string; closeIconId?:string;closeIconHoverId?:string;closeIconPressedId?:string; soundOnIconId?:string; soundOnHoverIconId?:string; soundOnPressedIconId?:string; soundOffIconId?:string; soundOffHoverIconId?:string; soundOffPressedIconId?:string;settingsIconId?:string;settingsHoverIconId?:string;settingsPressedIconId?:string;mediaLibrary?:MediaLinkItem[];/** Catégories de la galerie photos de cette visite (créées dans la bibliothèque) : chaque média peut porter l'identifiant d'une catégorie, la galerie publiée affiche alors des onglets de filtre. */photoCategories?:PhotoCategory[];/** Barre du bas : rogne les marges transparentes des icônes pour qu'elles remplissent toutes leur bouton (défaut : non, case décochée — décision de Sylvain du 2026-12-13). */barIconTrim?:boolean;settingsButtonVisible?:boolean;settingsPosition?:'top-left';settingsBurger?:{enabled:boolean;background:string;ink:string;followBar?:boolean;menuControl?:string}; settingsPanelColor?:string; settingsIconSize?:number;settingsIconZoom?:number;settingsColor?:string;settingsIconColor?:string; hiddenIconSets?: string[]; hiddenAvailableIcons?:string[]; favoriteNavigationIconSet?:string; spaces?: {id:string;name:string;sceneIds:string[];/** Panorama d'entrée de l'espace : celui où arrive le visiteur quand une destination vise cet espace ; absent = premier panorama de l'espace. */entrySceneId?:string;/** Panorama d’accueil public propre à cet espace (indépendant des destinations de flèches). */homeSceneId?:string;coverDataUrl?:string;/** Rectangle avec le nom des pièces de ce dossier dans la visite immersive : false = masqué (défaut : affiché). */showRoomName?:boolean;/** Idem dans le casque (VR). */showRoomNameVr?:boolean;/** Liens des boutons de la barre propres à cet espace (id du bouton → URL) : modifier un lien dans un espace ne change pas les autres. */barUrls?:Record<string,string>}[] };

const DB_NAME = 'novavisio-studio-v1';
export function openLocalProjectDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains('projects')) req.result.createObjectStore('projects'); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
export async function loadProject(): Promise<StudioProject|null> {
  const db = await openLocalProjectDb();
  return new Promise((resolve,reject) => {
    const tx = db.transaction('projects','readonly');
    const request = tx.objectStore('projects').get('current');
    request.onsuccess = () => resolve(request.result ?? null);
    request.onerror = () => reject(request.error);
    tx.oncomplete = () => db.close();
  });
}
/** Le projet enregistré a été modifié ailleurs (autre onglet) depuis le dernier chargement/enregistrement de cet onglet. */
export class SaveConflictError extends Error {
  constructor(){super('Le projet a été modifié dans une autre fenêtre.');this.name='SaveConflictError';}
}
/**
 * Enregistre le projet SANS écraser silencieusement le travail d'un autre onglet : la lecture de la version
 * enregistrée et l'écriture se font dans la même transaction. `expected` = date (`updatedAt`) de la version que
 * cet onglet a chargée ou enregistrée en dernier ; si elle a changé entre-temps, rien n'est écrit (sauf `force`).
 * Renvoie la date de la version écrite.
 */
export async function saveProject(project:StudioProject,expected:string|null,force=false):Promise<string> {
  const db = await openLocalProjectDb();
  return new Promise((resolve,reject) => {
    const tx = db.transaction('projects','readwrite');
    const store = tx.objectStore('projects');
    const stamp = new Date().toISOString();
    const read = store.get('current');
    let conflict = false;
    read.onsuccess = () => {
      const current = read.result as {updatedAt?:string}|undefined;
      if (current && !force && (current.updatedAt ?? null) !== expected) {
        conflict = true;
        tx.abort();
        return;
      }
      store.put({...project,updatedAt:stamp},'current');
    };
    tx.oncomplete = () => { db.close(); resolve(stamp); };
    tx.onabort = () => { db.close(); reject(conflict ? new SaveConflictError() : (tx.error ?? new Error('Écriture annulée'))); };
    tx.onerror = () => { /* l'erreur est traitée dans onabort */ };
  });
}
export const newProject = ():StudioProject => ({version:1,vrEnabled:false,barIconTrim:false,name:'Ma première visite',scenes:[],icons:[],audioTracks:[],bottomBar:defaultBar(),barStyle:defaultBarStyle(),introUrl:'',introEnabled:false,introDuration:6,updatedAt:new Date().toISOString()});
export const uid = () => crypto.randomUUID();
export function readImage(file:File):Promise<string> {
  return new Promise((resolve,reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
export function validateProject(value:unknown):StudioProject {
  if (!value || typeof value !== 'object') throw new Error('Format de projet incorrect');
  const p = {...(value as Partial<StudioProject>)};
  if(p.novaAIDraftOnly!==undefined&&(p.novaAIDraftOnly!==true||(p.novaAIDraftCloudId!==null&&(typeof p.novaAIDraftCloudId!=='string'||!/^[-a-f0-9]{36}$/i.test(p.novaAIDraftCloudId)))))throw Error('Marqueur de brouillon NovaAI invalide');
  if(p.closeButtonPosition!==undefined&&!["left","center","right"].includes(p.closeButtonPosition))delete p.closeButtonPosition;
  if (p.version !== 1 || typeof p.name !== 'string' || !Array.isArray(p.scenes) || p.scenes.length > 500) throw new Error('Projet non reconnu');
  // Vérifier TOUS les plans, sans faire dépendre les autres étages de la
  // présence du plan historique. Un panorama peut figurer sur plusieurs plans.
  if(p.floorPlan!==undefined&&(!p.floorPlan||typeof p.floorPlan!=='object'))
    throw new Error('Plan de la visite invalide');
  if(p.floorPlans!==undefined&&(!Array.isArray(p.floorPlans)||p.floorPlans.length>200))
    throw new Error('La galerie des plans est invalide');
  const knownPlanIds=new Set<string>();
  // Dans les nouveaux projets, floorPlan est volontairement le miroir du
  // premier floorPlans. Ne pas valider deux fois cet identifiant.
  const allPlans=p.floorPlans!==undefined?p.floorPlans:(p.floorPlan?[p.floorPlan]:[]);
  for(const plan of allPlans){
    if(!plan||typeof plan!=='object'||!isSafeFrameImage(plan.imageDataUrl)||plan.imageDataUrl.length>6_000_000||
      typeof plan.name!=='string'||plan.name.length>200||!Array.isArray(plan.points)||plan.points.length>500||
      (plan.spaceId!==undefined&&(typeof plan.spaceId!=='string'||plan.spaceId.length>100||!plan.spaceId.trim()))||
      (plan.level!==undefined&&(!Number.isInteger(plan.level)||plan.level<-5||plan.level>60))||
      (plan.northDeg!==undefined&&(!Number.isFinite(plan.northDeg)||plan.northDeg<0||plan.northDeg>=360))||
      (plan.calibration!==undefined&&(!plan.calibration||typeof plan.calibration!=='object'||
        ![plan.calibration.x1,plan.calibration.y1,plan.calibration.x2,plan.calibration.y2].every(v=>Number.isFinite(v)&&v>=0&&v<=100)||
        !Number.isFinite(plan.calibration.meters)||plan.calibration.meters<=0||plan.calibration.meters>100000||
        (plan.calibration.imageWidth!==undefined&&(!Number.isFinite(plan.calibration.imageWidth)||plan.calibration.imageWidth<=0))||
        (plan.calibration.imageHeight!==undefined&&(!Number.isFinite(plan.calibration.imageHeight)||plan.calibration.imageHeight<=0))))||
      (plan.id!==undefined&&(typeof plan.id!=='string'||plan.id.length>120||!plan.id.trim())))
      throw new Error('Plan de la visite invalide');
    if(plan.id){
      if(knownPlanIds.has(plan.id))throw new Error('Identifiant de plan en double');
      knownPlanIds.add(plan.id);
    }
    const placed=new Set<string>();
    for(const point of plan.points){
      if(!point||typeof point.sceneId!=='string'||!p.scenes.some(scene=>scene.id===point.sceneId)||placed.has(point.sceneId)||
        !Number.isFinite(point.x)||!Number.isFinite(point.y)||point.x<0||point.x>100||point.y<0||point.y>100)
        throw new Error('Position de panorama sur le plan invalide');
      placed.add(point.sceneId);
    }
  }
  if(p.pointIconPalette!==undefined&&(!p.pointIconPalette||typeof p.pointIconPalette!=='object'||
    !/^#[a-f0-9]{6}$/i.test(p.pointIconPalette.background??'')||!/^#[a-f0-9]{6}$/i.test(p.pointIconPalette.ink??'')))
    throw new Error('Palette des points invalide');
  // Les anciens projets V0.1 n'ont pas encore de bibliothèque d'icônes.
  const icons = p.icons ?? [];
  if (!Array.isArray(icons) || icons.length > 150) throw new Error('Bibliothèque d’icônes non valide');
  for (const icon of icons) {
    if (!icon || typeof icon.id !== 'string' || typeof icon.name !== 'string' || icon.name.length > 150 || !isSafeIconDataUrl(icon.dataUrl) || icon.dataUrl.length > 3_000_000) {
      throw new Error('Icône importée non valide');
    }
  }
  const audioTracks = p.audioTracks ?? [];
  if(!Array.isArray(audioTracks) || audioTracks.length > 60) throw new Error('Bibliothèque de musique non valide');
  const ids=new Set<string>();
  for(const track of audioTracks){
    if(!track || typeof track.id!=='string'||!track.id||ids.has(track.id)||
      typeof track.name!=='string'||track.name.length>150||
      (track.dataUrl!==undefined && (track.dataUrl.length>34_000_000||!isSafeAudioData(track.dataUrl))) ||
      (track.url!==undefined && track.url!=='' && !isSafeMediaUrl(track.url)) ||
      !Number.isFinite(track.volume)||track.volume<0||track.volume>100||
      typeof track.loop!=='boolean') throw new Error('Piste musicale non valide');
    ids.add(track.id);
  }
  // Réparation : une icône absente de la bibliothèque (supprimée, ou non enregistrée dans le Cloud) ne doit pas empêcher d'ouvrir la visite.
  // Le bouton ou le point qui y faisait référence reprend alors son pictogramme intégré.
  {
    const known=new Set(icons.map(icon=>icon?.id));
    const missing=(id:unknown)=>typeof id==='string'&&!known.has(id);
    const dropMissing=<T extends {iconId?:string;hoverIconId?:string;pressedIconId?:string;useCustomIcon?:boolean}>(o:T):T=>{
      if(!o||typeof o!=='object'||!(missing(o.iconId)||missing(o.hoverIconId)||missing(o.pressedIconId)))return o;
      const c={...o};
      if(missing(c.iconId)){delete c.iconId;c.useCustomIcon=false;}
      if(missing(c.hoverIconId))delete c.hoverIconId;
      if(missing(c.pressedIconId))delete c.pressedIconId;
      return c;
    };
    if(Array.isArray(p.bottomBar))p.bottomBar=p.bottomBar.map(dropMissing);
    p.scenes=p.scenes.map(scene=>scene&&Array.isArray(scene.hotspots)?{...scene,hotspots:scene.hotspots.map(dropMissing)}:scene);
  }
  if(p.closeIconId!==undefined && (typeof p.closeIconId!=='string' || !icons.some(icon=>icon.id===p.closeIconId))) throw new Error('Icône de fermeture introuvable');
  for(const field of ['soundOnIconId','soundOnHoverIconId','soundOnPressedIconId','soundOffIconId','soundOffHoverIconId','soundOffPressedIconId','settingsIconId','settingsHoverIconId','settingsPressedIconId'] as const){
    if(p[field]!==undefined && (typeof p[field]!=='string'||!icons.some(icon=>icon.id===p[field]))) throw new Error('Icône de son introuvable');
  }
  if(p.barIconTrim!==undefined&&typeof p.barIconTrim!=='boolean')throw new Error('Réglage des icônes de la barre invalide');
  if(p.glossyStyle!==undefined){
    const g=p.glossyStyle as Partial<GlossyStyle>;
    const hex=/^#[0-9a-f]{6}$/i;
    if(typeof g!=='object'||g===null||typeof g.base!=='string'||!hex.test(g.base)||(g.rim!==undefined&&(typeof g.rim!=='string'||!hex.test(g.rim)))||
      typeof g.gloss!=='number'||typeof g.shadow!=='number'||g.gloss<0||g.gloss>1||g.shadow<0||g.shadow>1)throw new Error('Charte glossy invalide');
  }
  if(p.vrMenu!==undefined){
    const m=p.vrMenu as Partial<VrMenuConfig>;
    const column=(list:unknown)=>Array.isArray(list)&&list.length<=8&&list.every(id=>typeof id==='string'&&id.length<=80);
    if(typeof m!=='object'||m===null||!column(m.left)||!column(m.right)||(m.autoOpen!==undefined&&typeof m.autoOpen!=='boolean')||(m.themed!==undefined&&typeof m.themed!=='boolean'))throw new Error('Menu du casque invalide');
  }
  if(p.mediaLibrary!==undefined){

    if(!Array.isArray(p.mediaLibrary)||p.mediaLibrary.length>300||!p.mediaLibrary.every(item=>isSafeMediaLinkItem(item)&&(item.spaceId===undefined||(typeof item.spaceId==='string'&&item.spaceId.length>0&&item.spaceId.length<=100))))
      throw new Error('Bibliothèque Photos et Vidéos invalide');
  }
  if(p.photoCategories!==undefined){
    if(!Array.isArray(p.photoCategories)||p.photoCategories.length>50||
       !p.photoCategories.every(c=>c&&typeof c.id==='string'&&c.id.length>0&&c.id.length<=80&&typeof c.name==='string'&&c.name.length>0&&c.name.length<=60)||
       new Set(p.photoCategories.map(c=>c.id)).size!==p.photoCategories.length)
      throw new Error('Catégories de la galerie photos invalides');
  }
  if(p.settingsButtonVisible!==undefined&&typeof p.settingsButtonVisible!=='boolean')throw new Error('Visibilité du bouton Paramètres invalide');
  if(p.settingsPosition!==undefined&&p.settingsPosition!=='top-left')throw new Error('Position du bouton Paramètres invalide');
  if(p.settingsBurger!==undefined){
    const burger=p.settingsBurger;
    if(!burger||typeof burger!=='object'||typeof burger.enabled!=='boolean'||
       (burger.followBar!==undefined&&typeof burger.followBar!=='boolean')||
       (burger.menuControl!==undefined&&(typeof burger.menuControl!=='string'||!/^#[0-9a-f]{6}$/i.test(burger.menuControl)))||
       [burger.background,burger.ink].some(c=>typeof c!=='string'||!/^#[0-9a-f]{6}$/i.test(c)))throw new Error('Couleurs du menu burger invalides');
  }
  if((p.settingsIconSize!==undefined&&(!Number.isFinite(p.settingsIconSize)||p.settingsIconSize<32||p.settingsIconSize>120))||
     (p.settingsIconZoom!==undefined&&(!Number.isFinite(p.settingsIconZoom)||p.settingsIconZoom<100||p.settingsIconZoom>300))||
     [p.settingsColor,p.settingsIconColor,p.settingsPanelColor].some(c=>c!==undefined&&!(typeof c==='string'&&/^#[0-9a-fA-F]{6}$/.test(c))))throw new Error('Réglages du bouton Paramètres invalides');
  if(p.clientProfile!==undefined){
    if(!p.clientProfile||typeof p.clientProfile!=='object')throw new Error('Fiche client invalide');
    const profile=p.clientProfile as ClientProfile;
    for(const field of Object.keys(emptyClientProfile()) as (keyof ClientProfile)[]){
      if(typeof profile[field]!=='string'||profile[field].length>4000)throw new Error('Champ client invalide : '+field);
    }
  }
  if(p.clientProfile){
    const client=p.clientProfile as ClientProfile;
    for(const field of ['agentId','agentFirstName','agentLastName','agentPhone','agentInfoUrl','introUrl','bookingUrl','openingHours','services','preferredSkinId','activityCategory','stylePreference','visitType','brandLibraryId'] as const){
      if(client[field]!==undefined&&(typeof client[field]!=='string'||client[field].length>4000))
        throw new Error('Informations NovaGen invalides : '+field);
    }
    // Un logo invalide ou trop lourd ne doit jamais bloquer l'ouverture ni
    // l'enregistrement avec un message technique : on le retire proprement,
    // la carte Cloud affichera les initiales en attendant un logo valide.
    if(client.logoUrl!==undefined&&!isValidClientLogoUrl(client.logoUrl))delete client.logoUrl;
    for(const field of ['photoUrls','sourceNotes'] as const){
      if(client[field]!==undefined&&(!Array.isArray(client[field])||client[field].length>30||
        client[field].some(v=>typeof v!=='string'||v.length>2048)))
        throw new Error('Médias ou notes NovaGen invalides : '+field);
    }
  }
  // Les projets antérieurs à V0.4 reprennent automatiquement le thème par défaut.
  const barStyle = {...defaultBarStyle(),...(p.barStyle ?? {})};
  const isColor = (v:unknown)=>typeof v==='string' && /^#[0-9a-fA-F]{6}$/.test(v);
  if (!isColor(barStyle.background) || !isColor(barStyle.outline) ||
      typeof barStyle.useBarGlyphs!=='boolean' || (barStyle.logoPalette!==undefined&&typeof barStyle.logoPalette!=='boolean') || !isColor(barStyle.button) || !isColor(barStyle.buttonOutline) || !isColor(barStyle.icon) || !isColor(barStyle.dayNightColor) ||
      !Number.isInteger(barStyle.outlineWidth) || barStyle.outlineWidth < 0 || barStyle.outlineWidth > 8 ||
      !Number.isInteger(barStyle.buttonOutlineWidth) || barStyle.buttonOutlineWidth < 0 || barStyle.buttonOutlineWidth > 8 ||
      !Number.isInteger(barStyle.roundness) || barStyle.roundness < 0 || barStyle.roundness > 60 ||
      (barStyle.width!==undefined && (!Number.isInteger(barStyle.width)||barStyle.width<0||barStyle.width>1400)) ||
      (barStyle.height!==undefined && (!Number.isInteger(barStyle.height)||barStyle.height<56||barStyle.height>160))) {
    throw new Error('Style de la barre non valide');
  }
  const planColors=barStyle.planButtonColors;
  if(planColors!==undefined&&(!planColors||typeof planColors!=='object'||Array.isArray(planColors)||
    Object.entries(planColors).some(([state,colors])=>!PLAN_BUTTON_STATES.some(key=>key===state)||!validBarButtonColors(colors))))throw new Error('Couleurs du bouton Plan invalides');
  const introUrl = p.introUrl ?? '';
  const introEnabled = p.introEnabled ?? false;
  const introDuration = p.introDuration ?? 6;
  if(typeof introUrl !== 'string' || introUrl.length>2048 || typeof introEnabled !== 'boolean') throw new Error('Introduction de visite invalide');
  if(introUrl && !/^https:\/\/[^\s]+$/i.test(introUrl)) throw new Error('L’introduction doit commencer par https://');
  if(!Number.isFinite(introDuration)||introDuration<2||introDuration>60) throw new Error('Durée d’introduction invalide');
  const bottomBar = p.bottomBar ?? defaultBar();
  if(!Array.isArray(bottomBar) || bottomBar.length > 30) throw new Error('Barre d’icônes non valide');
  for(const item of bottomBar) {
    if (!item || typeof item.id !== 'string' || typeof item.title !== 'string' || item.title.length > 120 ||
      !['navigation','information','lien','gallery','photos','plan'].includes(item.type) ||
      (item.photos !== undefined && (!Array.isArray(item.photos) || item.photos.length > 300 || !item.photos.every(isSafeMediaLinkItem))) ||
      (item.gallery !== undefined && (!Array.isArray(item.gallery) || item.gallery.length > 200 ||
        !item.gallery.every(g => g && typeof g.sceneId === 'string' && typeof g.label === 'string' && g.label.length <= 100))) ||
      (item.gallerySpaceIds!==undefined&&(!Array.isArray(item.gallerySpaceIds)||item.gallerySpaceIds.length>80||item.gallerySpaceIds.some(id=>typeof id!=='string'))) ||
      !validLinkPlayback(item) ||
      (item.linkMode!==undefined&&!['embed','tab'].includes(item.linkMode)) ||
      (item.fontFamily!==undefined&&(typeof item.fontFamily!=='string'||item.fontFamily.length>50)) ||
      (item.galleryTitle !== undefined && (typeof item.galleryTitle !== 'string' || item.galleryTitle.length > 100)) ||
      (item.galleryBackgroundImage !== undefined && (item.galleryBackgroundImage.length > 3_000_000 || !isSafeFrameImage(item.galleryBackgroundImage))) ||
      (item.galleryCardTheme !== undefined && (typeof item.galleryCardTheme !== 'object' || item.galleryCardTheme === null ||
        !(['normal','hover','pressed'] as const).every(k => /^#[0-9a-f]{6}$/i.test(String(item.galleryCardTheme![k]))) ||
        (item.galleryCardTheme.ink !== undefined && !/^#[0-9a-f]{6}$/i.test(String(item.galleryCardTheme.ink))))) ||
      (item.galleryBackground !== undefined && (typeof item.galleryBackground !== 'string' || item.galleryBackground.length > 120)) ||
      typeof item.target !== 'string' || typeof item.text !== 'string' || typeof item.url !== 'string' ||
      item.url.length > 2048 || item.text.length > 8000 ||
      (item.translations!==undefined && (typeof item.translations!=='object' || item.translations===null || Object.entries(item.translations).some(([lang,txt])=>!['en','es','de','nl'].includes(lang)||typeof txt!=='string'||txt.length>8000))) ||
      (item.buttonColors!==undefined&&!validBarButtonColors(item.buttonColors)) ||
      (item.useCustomIcon!==undefined&&typeof item.useCustomIcon!=='boolean') ||
      (item.iconId !== undefined && (typeof item.iconId !== 'string' || !icons.some(icon => icon.id === item.iconId))) ||
      (item.hoverIconId !== undefined && (typeof item.hoverIconId !== 'string' || !icons.some(icon => icon.id === item.hoverIconId))) ||
      (item.pressedIconId !== undefined && (typeof item.pressedIconId !== 'string' || !icons.some(icon => icon.id === item.pressedIconId))) ||
      (item.iconSize !== undefined && (!Number.isFinite(item.iconSize) || item.iconSize < 20 || item.iconSize > 100)) ||
      (item.iconZoom !== undefined && (!Number.isFinite(item.iconZoom) || item.iconZoom < 100 || item.iconZoom > 250)) ||
      (item.builtinIcon !== undefined && typeof item.builtinIcon !== 'string')
    ) throw new Error('Bouton de la barre non valide');
  }
  for (const scene of p.scenes) {
    if (!scene || typeof scene.id !== 'string' || typeof scene.name !== 'string' || typeof scene.dataUrl !== 'string' || (!/^data:image\/(jpeg|png|webp);base64,/.test(scene.dataUrl) && !isCloudMediaRef(scene.dataUrl)) || !Array.isArray(scene.hotspots)) throw new Error('Scène non valide');
    if(scene.kind!==undefined&&scene.kind!=='video360')throw Error('Type de scène invalide');
    if(scene.kind==='video360'&&(!isSafeVideoData(scene.video360DataUrl)||scene.video360DataUrl.length>Math.ceil(VIDEO360_MAX_BYTES/3)*4+64))throw Error('Vidéo immersive invalide ou supérieure à 250 Mo');
    if(scene.video360Url!==undefined||scene.video360DataUrl!==undefined&&scene.kind!=='video360'||scene.video360Autoplay!==undefined&&typeof scene.video360Autoplay!=='boolean'||scene.video360Loop!==undefined&&typeof scene.video360Loop!=='boolean'||scene.video360Muted!==undefined&&typeof scene.video360Muted!=='boolean'||scene.video360Volume!==undefined&&(!Number.isFinite(scene.video360Volume)||scene.video360Volume<0||scene.video360Volume>100))throw Error('Réglage vidéo immersive invalide');
    if (scene.hotspots.length > 1000) throw new Error('Trop de points dans cette scène');
    if(scene.surfaceM2!==undefined && (!Number.isFinite(scene.surfaceM2)||scene.surfaceM2<=0||scene.surfaceM2>100000))throw new Error('Superficie de la pièce invalide');
    if((scene.showRoomName!==undefined && typeof scene.showRoomName!=='boolean')||(scene.showRoomNameVr!==undefined && typeof scene.showRoomNameVr!=='boolean'))throw new Error('Réglage du nom de la pièce invalide');
    if(scene.stagingViews!==undefined && (!scene.stagingViews || typeof scene.stagingViews!=='object' || Array.isArray(scene.stagingViews) ||
      !Object.entries(scene.stagingViews).every(([style,url])=>['scandinavian','modern','industrial','japandi','mediterranean','cosy','artisan-industrial','vintage','contemporary'].includes(style) &&
        typeof url==='string' && url.length<=56_000_000 && (isCloudMediaRef(url) || /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(url))))) throw Error('Panorama d’ambiance invalide');
    if(scene.stagingMode!==undefined&&scene.stagingMode!=='after')throw new Error('Mode d’ambiance invalide');
    if(scene.comparison!==undefined&&!validPanoramaComparison(scene.comparison))throw new Error('Réglage Avant / Après invalide');
    if(scene.nightDataUrl!==undefined && ((!/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(scene.nightDataUrl) && !isCloudMediaRef(scene.nightDataUrl)) || scene.nightDataUrl.length>85_000_000)) throw new Error('Panorama de nuit invalide');
    if(scene.nightSourceSceneId!==undefined && (typeof scene.nightSourceSceneId!=='string'||scene.nightSourceSceneId===scene.id||!p.scenes.some(other=>other.id===scene.nightSourceSceneId))) throw new Error('Panorama de nuit sélectionné introuvable');
    if(scene.pairMode!==undefined && !['daynight','beforeafter'].includes(scene.pairMode)) throw new Error('Mode de bascule du panorama invalide');
    if(scene.pairToLabel!==undefined && (typeof scene.pairToLabel!=='string'||scene.pairToLabel.length>40)) throw new Error('Texte du bouton Avant/Après invalide');
    if(scene.pairBackLabel!==undefined && (typeof scene.pairBackLabel!=='string'||scene.pairBackLabel.length>40)) throw new Error('Texte du bouton Avant/Après invalide');
    if(scene.musicTrackId!==undefined && (typeof scene.musicTrackId!=='string'||!ids.has(scene.musicTrackId)))
      throw new Error('Musique du panorama introuvable');
    if((scene.arrivalYaw!==undefined && (!Number.isFinite(scene.arrivalYaw)||Math.abs(scene.arrivalYaw)>100)) ||
       (scene.arrivalPitch!==undefined && (!Number.isFinite(scene.arrivalPitch)||Math.abs(scene.arrivalPitch)>Math.PI/2+0.001)) ||
       (scene.arrivalZoom!==undefined && (!Number.isFinite(scene.arrivalZoom)||scene.arrivalZoom<0||scene.arrivalZoom>100)) ||
       (scene.arrivalZoomModel!==undefined && scene.arrivalZoomModel!=='wide')
    ) throw new Error('Vue d’arrivée invalide');
    if(scene.grade!==undefined&&(!scene.grade||typeof scene.grade!=='object'||['exposure','contrast','saturation','vibrance','temperature','highlights'].some(k=>{const v=(scene.grade as Record<string,unknown>)[k];return typeof v!=='number'||!Number.isFinite(v)||v<-100||v>100;})))throw new Error('Retouche du panorama invalide');
    if ((scene.audioDataUrl !== undefined && (scene.audioDataUrl.length > 34_000_000 || !isSafeAudioData(scene.audioDataUrl))) ||
        (scene.audioUrl !== undefined && scene.audioUrl !== '' && !isSafeMediaUrl(scene.audioUrl)) ||
        (scene.audioEnabled !== undefined && typeof scene.audioEnabled !== 'boolean') ||
        (scene.audioLoop !== undefined && typeof scene.audioLoop !== 'boolean') ||
        (scene.audioVolume !== undefined && (!Number.isFinite(scene.audioVolume) || scene.audioVolume<0 || scene.audioVolume>100))
       ) throw new Error('Piste audio non valide');
    for (const h of scene.hotspots) {
      if (!h || typeof h.id !== 'string' || !['navigation','information','lien','image','video'].includes(h.type) || typeof h.title !== 'string' || typeof h.text !== 'string' || typeof h.target !== 'string' || !Number.isFinite(h.yaw) || !Number.isFinite(h.pitch) ||
        (h.targetSpaceId !== undefined && (typeof h.targetSpaceId !== 'string' || h.targetSpaceId.length>100)) ||
        (h.iconId !== undefined && (typeof h.iconId !== 'string' || !icons.some(icon=>icon.id===h.iconId))) ||
        (h.hoverIconId !== undefined && (typeof h.hoverIconId !== 'string' || !icons.some(icon=>icon.id===h.hoverIconId))) ||
        (h.pressedIconId !== undefined && (typeof h.pressedIconId !== 'string' || !icons.some(icon=>icon.id===h.pressedIconId))) ||
        (h.arrivalYaw !== undefined && (!Number.isFinite(h.arrivalYaw) || Math.abs(h.arrivalYaw) > 100)) ||
        (h.arrivalPitch !== undefined && (!Number.isFinite(h.arrivalPitch) || Math.abs(h.arrivalPitch) > Math.PI/2 + 0.001)) ||
        (h.arrivalZoom !== undefined && (!Number.isFinite(h.arrivalZoom) || h.arrivalZoom < 0 || h.arrivalZoom > 100)) ||
        (h.arrivalZoomModel !== undefined && h.arrivalZoomModel !== 'wide') ||
        (h.gallery !== undefined && (!Array.isArray(h.gallery) || h.gallery.length > 200 ||
          !h.gallery.every(g => g && typeof g.sceneId === 'string' && typeof g.label === 'string' && g.label.length <= 100))) ||
        (h.gallerySpaceIds !== undefined && (!Array.isArray(h.gallerySpaceIds) || h.gallerySpaceIds.length > 80 || h.gallerySpaceIds.some(id => typeof id !== 'string'))) ||
        (h.galleryTitle !== undefined && (typeof h.galleryTitle !== 'string' || h.galleryTitle.length > 100)) ||
        (h.galleryBackground !== undefined && (typeof h.galleryBackground !== 'string' || h.galleryBackground.length > 120)) ||
        (h.galleryBackgroundImage !== undefined && (h.galleryBackgroundImage.length > 3_000_000 || !isSafeFrameImage(h.galleryBackgroundImage))) ||
        (h.galleryCardTheme !== undefined && (typeof h.galleryCardTheme !== 'object' || h.galleryCardTheme === null ||
          !(['normal','hover','pressed'] as const).every(k => /^#[0-9a-f]{6}$/i.test(String(h.galleryCardTheme![k]))) ||
          (h.galleryCardTheme.ink !== undefined && !/^#[0-9a-f]{6}$/i.test(String(h.galleryCardTheme.ink))))) ||
        (h.iconSize !== undefined && (typeof h.iconSize !== 'number' || h.iconSize < 16 || h.iconSize > 120)) ||
        (h.sphere !== undefined && typeof h.sphere !== 'boolean') ||
        ([h.sphereBounce,h.sphereRipple].some(v=>v!==undefined&&(typeof v!=='number'||!Number.isFinite(v)||v<0||v>100))) ||
        (h.sphereZoom !== undefined && (typeof h.sphereZoom !== 'number' || !Number.isFinite(h.sphereZoom) || h.sphereZoom < 0 || h.sphereZoom > 100)) ||
        (h.imageUrl !== undefined && h.imageUrl !== '' && !isSafeMediaUrl(h.imageUrl)) ||
        (h.videoEmbed !== undefined && h.videoEmbed !== '' && !isSafeMediaUrl(h.videoEmbed)) ||
        (h.url !== undefined && (typeof h.url !== 'string' || h.url.length > 2048)) ||
        (h.imageDataUrl !== undefined && (h.imageDataUrl.length > 12_000_000 || !isSafeFrameImage(h.imageDataUrl))) ||
        (h.altImageUrl !== undefined && h.altImageUrl !== '' && !isSafeMediaUrl(h.altImageUrl)) ||
        (h.altImageDataUrl !== undefined && (h.altImageDataUrl.length > 12_000_000 || !isSafeFrameImage(h.altImageDataUrl))) ||
        (h.toggleOpenLabel !== undefined && (typeof h.toggleOpenLabel !== 'string' || h.toggleOpenLabel.length > 40)) ||
        (h.toggleCloseLabel !== undefined && (typeof h.toggleCloseLabel !== 'string' || h.toggleCloseLabel.length > 40)) ||
        (h.pdf !== undefined && (h.type!=='image'||!h.pdf||typeof h.pdf!=='object'||
          typeof h.pdf.name!=='string'||!h.pdf.name.trim()||h.pdf.name.length>120||(!isSafePdfData(h.pdf.data)&&!isCloudMediaRef(h.pdf.data)))) ||
        (h.fontFamily!==undefined&&(typeof h.fontFamily!=='string'||h.fontFamily.length>50)) ||
        (h.phase!==undefined&&!['day','night','both'].includes(h.phase)) ||
        !validLinkPlayback(h) ||
        (h.linkMode!==undefined&&!['embed','tab'].includes(h.linkMode)) ||
        (h.mediaDisplay !== undefined && !['popup','inline'].includes(h.mediaDisplay)) ||
        (h.interactiveEffect !== undefined && !validInteractiveEffect(h.interactiveEffect)) ||
        (h.directionArrow !== undefined && (!isDirectionArrow(h.directionArrow)||!(h.type==='information'||h.type==='navigation'))) ||
        (h.immersiveZoom !== undefined && !validImmersiveZoom(h.immersiveZoom)) ||
        (h.imageBounce !== undefined && typeof h.imageBounce !== 'boolean') ||
        (h.imageLinkOff !== undefined && typeof h.imageLinkOff !== 'boolean') ||
        (h.fingerAt !== undefined && (typeof h.fingerAt !== 'object' || h.fingerAt === null || !Number.isFinite(h.fingerAt.x) || !Number.isFinite(h.fingerAt.y) || Math.abs(h.fingerAt.x) > 300 || Math.abs(h.fingerAt.y) > 300)) ||
        (h.imageFrameStyle !== undefined && !IMAGE_FRAME_STYLES.includes(h.imageFrameStyle)) ||
        (h.videoDataUrl !== undefined && (h.videoDataUrl.length > Math.ceil(VIDEO_MAX_BYTES/3)*4+64 || !isSafeVideoData(h.videoDataUrl))) ||
        (h.videoUrl !== undefined && h.videoUrl !== '' && !isSafeMediaUrl(h.videoUrl)) ||
        (h.videoVolume !== undefined && (typeof h.videoVolume !== 'number' || !Number.isFinite(h.videoVolume) || h.videoVolume < 0 || h.videoVolume > 100)) ||
        (h.videoFrameFit !== undefined && !['cover','contain','stretch'].includes(h.videoFrameFit)) ||
        (h.videoAutoplay !== undefined && typeof h.videoAutoplay !== 'boolean') ||
        (h.videoLoop !== undefined && typeof h.videoLoop !== 'boolean') ||
        (h.videoOpenFullscreen !== undefined && typeof h.videoOpenFullscreen !== 'boolean') ||
        (h.frameWidth !== undefined && (!Number.isFinite(h.frameWidth) || h.frameWidth < 80 || h.frameWidth > 900)) ||
        (h.frameHeight !== undefined && (!Number.isFinite(h.frameHeight) || h.frameHeight < 60 || h.frameHeight > 700)) ||
        (h.frameReferenceHeight !== undefined && (!Number.isFinite(h.frameReferenceHeight) || h.frameReferenceHeight < 100 || h.frameReferenceHeight > 3000)) ||
        (h.frameReferenceZoom !== undefined && (!Number.isFinite(h.frameReferenceZoom) || h.frameReferenceZoom < 0 || h.frameReferenceZoom > 100)) ||
        (h.frameCorners !== undefined && !validateFrameCorners(h.frameCorners)) ||
        (h.frameSphericalCorners !== undefined && (
          !Array.isArray(h.frameSphericalCorners)||h.frameSphericalCorners.length!==4||
          !h.frameSphericalCorners.every(p=>p && Number.isFinite(p.yaw) && Math.abs(p.yaw)<100 &&
            Number.isFinite(p.pitch) && Math.abs(p.pitch)<=Math.PI/2+0.001)
        )) ||
        (h.fadeOnClick !== undefined && typeof h.fadeOnClick !== 'boolean') ||
        (h.pitchFixed !== undefined && typeof h.pitchFixed !== 'boolean') ||
        (h.isReturn !== undefined && typeof h.isReturn !== 'boolean') ||
        (h.frameShape !== undefined && (!Array.isArray(h.frameShape)||h.frameShape.length<3||h.frameShape.length>40||
          !h.frameShape.every(pt=>Array.isArray(pt)&&pt.length===2&&Number.isFinite(pt[0])&&Number.isFinite(pt[1])&&Math.abs(pt[0])<100&&Math.abs(pt[1])<=Math.PI/2+0.001))) ||
        (h.closeShiftY !== undefined && (typeof h.closeShiftY !== 'number' || !Number.isFinite(h.closeShiftY) || h.closeShiftY < -120 || h.closeShiftY > 80)) ||
        (h.frameMasks !== undefined && (!Array.isArray(h.frameMasks)||h.frameMasks.length>8||
          !h.frameMasks.every(poly=>Array.isArray(poly)&&poly.length>=3&&poly.length<=80&&poly.every(pt=>Array.isArray(pt)&&pt.length===2&&Number.isFinite(pt[0])&&Number.isFinite(pt[1])&&Math.abs(pt[0])<100&&Math.abs(pt[1])<=Math.PI/2+0.001))))
      ) throw new Error('Point interactif non valide');
    }
  }
  // Jeux d'icônes que l'utilisateur a retirés de la liste de suggestions (n'affecte aucun bouton ni point).
  if(p.ignoredChecks!==undefined&&(!Array.isArray(p.ignoredChecks)||p.ignoredChecks.length>500||
      p.ignoredChecks.some(id=>typeof id!=='string'||id.length>400)))
    throw new Error('Contrôles ignorés invalides');
  if(p.comments!==undefined){
    if(!Array.isArray(p.comments)||p.comments.length>500)throw new Error('Commentaires invalides');
    for(const c of p.comments){
      if(!c||typeof c.id!=='string'||typeof c.sceneId!=='string'||typeof c.text!=='string'||c.text.length>2000||typeof c.author!=='string'||c.author.length>100||(c.issueId!==undefined&&(typeof c.issueId!=='string'||c.issueId.length>300))||
        !Number.isFinite(c.yaw)||!Number.isFinite(c.pitch)||!Number.isFinite(c.at))throw new Error('Commentaire invalide');
    }
  }
  // Additive model: legacy visits have no spaces and remain intact.
  if(p.homeSceneId!==undefined&&(typeof p.homeSceneId!=='string'||!p.homeSceneId||p.homeSceneId.length>200))throw new Error('Panorama d’accueil invalide');
  const spaces=p.spaces??[];
  if(!Array.isArray(spaces)||spaces.length>80)throw new Error('Espaces invalides');
  const sceneIds=new Set(p.scenes.map(scene=>scene.id));
  const spaceIds=new Set<string>();
  for(const space of spaces){
    if(!space||typeof space.id!=='string'||!space.id||space.id.length>100||spaceIds.has(space.id)||
       typeof space.name!=='string'||!space.name.trim()||space.name.length>100||
       (space.coverDataUrl!==undefined&&(space.coverDataUrl.length>3_000_000||!isSafeFrameImage(space.coverDataUrl))) ||
       !Array.isArray(space.sceneIds)||space.sceneIds.length>p.scenes.length||
       (space.entrySceneId!==undefined&&(typeof space.entrySceneId!=='string'||space.entrySceneId.length>100))||
       (space.homeSceneId!==undefined&&(typeof space.homeSceneId!=='string'||!space.homeSceneId||space.homeSceneId.length>200))||
       (space.showRoomName!==undefined&&typeof space.showRoomName!=='boolean')||(space.showRoomNameVr!==undefined&&typeof space.showRoomNameVr!=='boolean')||
       new Set(space.sceneIds).size!==space.sceneIds.length||
       space.sceneIds.some((id:unknown)=>typeof id!=='string'||!sceneIds.has(id as string)))
       throw new Error('Un espace contient des références de panoramas invalides');
    spaceIds.add(space.id);
  }
  for(const plan of allPlans)if(plan.spaceId!==undefined&&!spaceIds.has(plan.spaceId))
    throw new Error('Le plan appartient à un espace inexistant');
  const languages=p.languages===undefined?STUDIO_LANGUAGES.map(l=>l.code):p.languages;
  if(!Array.isArray(languages)||!languages.length||languages.length>STUDIO_LANGUAGES.length||new Set(languages).size!==languages.length||languages.some(code=>!STUDIO_LANGUAGES.some(l=>l.code===code)))throw new Error('Langues du projet invalides');
  if(p.preparationComplete!==undefined && typeof p.preparationComplete!=='boolean')throw new Error('Préparation de projet invalide');
  if(p.vrEnabled!==undefined&&typeof p.vrEnabled!=='boolean')throw new Error('Option VR du projet invalide');
  if(p.galerieClaire!==undefined&&typeof p.galerieClaire!=='boolean')throw new Error('Option galerie claire invalide');
  if(p.defaultMusicTrackId!==undefined&&!audioTracks.some(t=>t.id===p.defaultMusicTrackId))throw new Error('Musique par défaut introuvable');
  for(const media of [p.defaultPhotoIcon,p.defaultVideoIcon]){
    if(media&&(typeof media!=='object'||!icons.some(i=>i.id===media.iconId)||[media.hoverIconId,media.pressedIconId].some(id=>id!==undefined&&!icons.some(i=>i.id===id))||!Number.isFinite(media.iconSize)||media.iconSize<16||media.iconSize>80))throw new Error('Icône de média par défaut invalide');
  }
  const nav=p.defaultNavigationIcon;
  if(nav && (typeof nav!=='object'||!icons.some(i=>i.id===nav.iconId)||[nav.hoverIconId,nav.pressedIconId].some(id=>id!==undefined&&!icons.some(i=>i.id===id))||!Number.isFinite(nav.iconSize)||nav.iconSize<16||nav.iconSize>80))throw new Error('Icône de navigation par défaut invalide');
  if(p.iconPackId!==undefined&&(typeof p.iconPackId!=='string'||p.iconPackId.length>100))throw new Error('Collection d’icônes invalide');
  if(p.buttonSets!==undefined){
    if(!Array.isArray(p.buttonSets)||p.buttonSets.length>150)throw new Error('Bibliothèque de boutons invalide');
    const buttonIds=new Set<string>();
    for(const set of p.buttonSets){
      if(!set||typeof set.id!=='string'||!set.id||buttonIds.has(set.id)||typeof set.name!=='string'||!set.name.trim()||set.name.length>100||!icons.some(i=>i.id===set.iconId)||[set.hoverIconId,set.pressedIconId].some(id=>id!==undefined&&!icons.some(i=>i.id===id))||!Number.isFinite(set.iconSize)||set.iconSize<20||set.iconSize>72)throw new Error('Bouton importé invalide');
      buttonIds.add(set.id);
    }
  }
  const hiddenIconSets = Array.isArray(p.hiddenIconSets) ? p.hiddenIconSets.filter(k => typeof k === 'string' && k.length < 600).slice(0, 300) : undefined;
  const hiddenAvailableIcons=Array.isArray(p.hiddenAvailableIcons)?p.hiddenAvailableIcons.filter(id=>typeof id==='string'&&icons.some(icon=>icon.id===id)).slice(0,300):undefined;
  const favoriteNavigationIconSet=typeof p.favoriteNavigationIconSet==='string'&&p.favoriteNavigationIconSet.length<600?p.favoriteNavigationIconSet:undefined;
  const brandKit = p.brandKit === undefined ? undefined : (() => {
    const k = p.brandKit as BrandKit;
    const ok = k && typeof k === 'object' && typeof k.styleId === 'string' && typeof k.validated === 'boolean' && k.colors && typeof k.colors === 'object'
      && Object.values(k.colors).every((v: unknown) => typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v as string));
    if (!ok) throw new Error('Charte graphique invalide');
    return k;
  })();
  const soundChoiceStyle=validateSoundChoiceStyle(p.soundChoiceStyle);
  const introDesign = p.introDesign === undefined ? undefined : validateIntroDesign(p.introDesign);
  // Initialise les anciennes intros à partir de leurs couleurs historiques.
  if(introDesign){
    introDesign.backgroundColor??=barStyle.background;
    introDesign.buttonColor??=barStyle.button;
  }
  const interestPoints = p.interestPoints === undefined ? undefined : (Array.isArray(p.interestPoints) && p.interestPoints.length <= 200 && p.interestPoints.every((x: any) => x && typeof x.id === 'string' && typeof x.key === 'string' && typeof x.title === 'string' && typeof x.icon === 'string' && ['proposed','confirmed','rejected'].includes(x.status) && x.title.length <= 120))
    ? p.interestPoints : (() => { throw new Error('Points d’information invalides'); })();
  const interestInfo = p.interestInfo === undefined ? undefined : (typeof p.interestInfo === 'object' && Object.values(p.interestInfo).every((v: any) => typeof v === 'string' || (Array.isArray(v) && v.every((x: any) => typeof x === 'string'))) ? p.interestInfo : (() => { throw new Error('Informations vérifiées invalides'); })());
  return {...p,version:1,name:p.name,brandKit,introDesign,soundChoiceStyle,interestPoints,interestInfo,translationsValidated:p.translationsValidated===true?true:(p.translationsValidated===false?false:undefined),interestCategory:p.interestCategory,languages,scenes:p.scenes,icons,audioTracks,bottomBar,barStyle,closeIconId:p.closeIconId,introUrl,introEnabled,introDuration,spaces,hiddenIconSets,hiddenAvailableIcons,favoriteNavigationIconSet,updatedAt:typeof p.updatedAt==='string'?p.updatedAt:new Date().toISOString()};
}

/**
 * Panoramas larger than 8192 px wide exceed the texture budget of many GPUs/phones and make
 * rotation stutter. Larger images are downscaled once at import; smaller files are kept untouched.
 */
// 8192 px : pleine définition pour le casque VR (134 Mo décodés par panorama ; 6144 px : 75 Mo). Choix assumé : visites vues au casque.
export const MAX_PANORAMA_WIDTH = 8192;
export async function readPanorama(file:File):Promise<string> {
  try {
    const bitmap = await createImageBitmap(file);
    try {
      // Les fichiers 360° jusqu'à 40 Mo sont importés sans les conserver
      // inutilement à leur poids d'origine dans les sauvegardes cloud.
      // Les petites images restent inchangées ; les grandes sont converties
      // en JPEG de qualité élevée, jusqu'à 8192 px, sans recadrage.
      // Recompression : PNG (souvent très lourds) et fichiers de plus de 3 Mo passent en JPEG 0,86, sans perte visible.
      const keepOriginal = bitmap.width <= MAX_PANORAMA_WIDTH && file.size <= 3 * 1024 * 1024 && file.type !== 'image/png';
      if (keepOriginal) return await readImage(file);
      const ratio = Math.min(1, MAX_PANORAMA_WIDTH / bitmap.width);
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
      canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
      const ctx = canvas.getContext('2d');
      if (!ctx) return await readImage(file);
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/jpeg', 0.92);
    } finally { bitmap.close(); }
  } catch {
    return readImage(file);
  }
}

/* ---------- Fichiers projet volumineux (.nvstudio.json) ----------
 * Un navigateur ne peut pas manipuler un texte de plus de ~512 Mo d'un seul bloc ; un projet avec beaucoup de grands panoramas
 * dépasse vite cette taille. Écriture et lecture se font donc par morceaux, sans jamais créer une chaîne géante.
 * Le format du fichier reste le même JSON qu'avant : les anciens fichiers restent lisibles, et ceux-ci aussi par les anciennes versions.
 */
export const MAX_PROJECT_FILE_BYTES = 1_500_000_000;
const MEDIA_MIN_LENGTH = 4096;

/** Morceaux de texte JSON du projet, à passer à `new Blob(parts)`. Chaque média (data:…) reste une chaîne à part. */
export function projectJsonParts(project: unknown): string[] {
  const media: string[] = [];
  const skeleton = JSON.stringify(project, (_key, value) => {
    if (typeof value === 'string' && value.length > MEDIA_MIN_LENGTH && value.startsWith('data:')) {
      media.push(value);
      return '@@NVMEDIA' + (media.length - 1) + '@@';
    }
    return value;
  });
  const parts: string[] = [];
  const re = /"@@NVMEDIA(\d+)@@"/g;
  let last = 0, match: RegExpExecArray | null;
  while ((match = re.exec(skeleton))) {
    parts.push(skeleton.slice(last, match.index) + '"');
    parts.push(media[Number(match[1])]);
    last = match.index + match[0].length - 1; // le guillemet fermant démarre le morceau suivant
  }
  parts.push(skeleton.slice(last));
  return parts;
}

/** Lit un fichier projet de n'importe quelle taille (jusqu'à 1,5 Go) en flux, avec progression en pourcentage. */
export async function readProjectFile(file: File, onProgress?: (percent: number) => void): Promise<unknown> {
  if (file.size > MAX_PROJECT_FILE_BYTES) {
    throw new Error('Fichier trop volumineux (' + Math.round(file.size / 1e6) + ' Mo, maximum ' + Math.round(MAX_PROJECT_FILE_BYTES / 1e6) + ' Mo)');
  }
  const START = ':"data:';
  const reader = file.stream().getReader();
  const decoder = new TextDecoder('utf-8');
  const skeleton: string[] = [];
  const media: string[] = [];
  const st = { mode: 'out' as 'out' | 'media' };
  let pending = '';
  let current: string[] = [];
  let read = 0, lastPercent = -1;
  const feed = (chunk: string) => {
    let text = pending + chunk;
    pending = '';
    while (text.length) {
      if (st.mode === 'out') {
        const i = text.indexOf(START);
        if (i < 0) {
          const keep = Math.min(START.length - 1, text.length);
          skeleton.push(text.slice(0, text.length - keep));
          pending = text.slice(text.length - keep);
          text = '';
        } else {
          skeleton.push(text.slice(0, i + 2) + '@@NVMEDIA' + media.length + '@@');
          text = text.slice(i + 2); // commence par « data: » : c'est la valeur du média
          st.mode = 'media';
          current = [];
        }
      } else {
        const q = text.indexOf('"');
        if (q < 0) { current.push(text); text = ''; }
        else {
          current.push(text.slice(0, q));
          media.push(current.join(''));
          current = [];
          text = text.slice(q); // le guillemet fermant revient dans le squelette
          st.mode = 'out';
        }
      }
    }
  };
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    read += value.byteLength;
    const percent = Math.min(99, Math.floor((read / Math.max(1, file.size)) * 100));
    if (onProgress && percent !== lastPercent) { lastPercent = percent; onProgress(percent); }
    feed(decoder.decode(value, { stream: true }));
  }
  feed(decoder.decode());
  if (st.mode === 'media') throw new Error('Fichier incomplet ou tronqué');
  skeleton.push(pending);
  const root = JSON.parse(skeleton.join(''));
  const restore = (v: unknown): unknown => {
    if (typeof v === 'string') {
      const m = /^@@NVMEDIA(\d+)@@$/.exec(v);
      return m && Number(m[1]) < media.length ? media[Number(m[1])] : v;
    }
    if (Array.isArray(v)) { for (let i = 0; i < v.length; i++) v[i] = restore(v[i]); return v; }
    if (v && typeof v === 'object') { const o = v as Record<string, unknown>; for (const k of Object.keys(o)) o[k] = restore(o[k]); return o; }
    return v;
  };
  return restore(root);
}

/**
 * Faut-il afficher le rectangle avec le nom de la pièce ? Réglé séparément pour la visite immersive (`visit`) et le casque (`vr`).
 * Priorité : réglage du panorama, puis celui de son dossier (premier espace qui le contient et qui a un réglage), sinon affiché.
 */
export function roomNameVisible(project:Pick<StudioProject,'spaces'|'hideRoomNames'|'hideRoomNamesVr'>,scene:Pick<Scene,'id'|'showRoomName'|'showRoomNameVr'>,mode:'visit'|'vr'='visit'):boolean{
  if(mode==='vr'?project.hideRoomNamesVr:project.hideRoomNames)return false;
  const own=mode==='vr'?scene.showRoomNameVr:scene.showRoomName;
  if(own!==undefined)return own;
  const space=(project.spaces??[]).find(sp=>(mode==='vr'?sp.showRoomNameVr:sp.showRoomName)!==undefined&&sp.sceneIds.includes(scene.id));
  if(!space)return true;
  return (mode==='vr'?space.showRoomNameVr:space.showRoomName)!==false;
}

/** État du masquage global du nom des pièces, porté par les deux drapeaux projet : aucun, les deux contextes, ou un seul (réglé depuis les réglages de la visite). */
export type RoomNameGlobalState='off'|'on'|'partial';
export function roomNameGlobalState(project:Pick<StudioProject,'hideRoomNames'|'hideRoomNamesVr'>):RoomNameGlobalState{
  const visit=!!project.hideRoomNames,vr=!!project.hideRoomNamesVr;
  return visit&&vr?'on':visit||vr?'partial':'off';
}
/**
 * Patch projet appliqué quand on bascule le contrôle « Tout masquer » de la section du nom de la pièce :
 * pas (ou partiellement) masqué → masque les deux contextes ; déjà tout masqué → réaffiche, c'est-à-dire
 * retire les deux drapeaux. Non destructif : les réglages des dossiers et des panoramas ne sont jamais
 * touchés, ils reprennent simplement effet quand le masquage global est retiré.
 */
export function roomNameGlobalPatch(project:Pick<StudioProject,'hideRoomNames'|'hideRoomNamesVr'>):Pick<StudioProject,'hideRoomNames'|'hideRoomNamesVr'>{
  return roomNameGlobalState(project)==='on'?{hideRoomNames:undefined,hideRoomNamesVr:undefined}:{hideRoomNames:true,hideRoomNamesVr:true};
}

/** Sites qui interdisent d'être affichés dans une page intégrée (iframe) : leurs liens s'ouvrent toujours dans un nouvel onglet. */
export const refusesEmbedding = (url: string): boolean => {
  try {
    const {hostname,pathname}=new URL(url);
    if(/(^|\.)(instagram|facebook|fb|linkedin|x|twitter|tiktok|pinterest)\.com$/i.test(hostname))return true;
    // The portal is explicitly embeddable by NovaStudio. The rest of the
    // arrival site (including the reserved guest materials) stays external.
    return hostname==='instant-narbonnais-arrivee.vercel.app'&&!/^\/portail(?:\/|$)/.test(pathname);
  } catch { return false; }
};

/** Default signal for embedded video screens is deliberately quiet; photos keep their historical gold outline. */
export function frameSignalFor(h:Hotspot):'gold'|'soft'|'pulse'|'none'{return h.frameHalo===false?'none':h.frameSignalStyle??(h.type==='video'&&h.mediaDisplay!=='popup'&&h.frameHalo!==true?'none':'gold');}
