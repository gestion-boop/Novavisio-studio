/**
 * Shared panorama lens settings for the editor, public viewer and exported HTML.
 *
 * Photo Sphere Viewer: zoom 0 = widest, zoom 100 = tightest.
 * The old viewer used minFov=35/maxFov=75 and fallback zoom 60, which cropped
 * indoor rooms. The updated optical range is kept below 90 degrees vertically
 * to avoid the severe edge distortion caused by ultra-wide perspective.
 * Update 24/11: widest field raised to 120° at the user's request (visits felt too zoomed in).
 *
 * No existing project is rewritten. Legacy stored entry zoom values are
 * interpreted with a one-time optical offset until the user explicitly saves
 * a new arrival view, which is then tagged as the new model.
 */
export const PANORAMA_MIN_FOV = 35;
/** Champ de vision vertical le plus large (zoom 0). 120° (avant : 90°) : la visite arrive moins zoomée et le visiteur peut dézoomer davantage. */
export const PANORAMA_MAX_FOV = 120;
export const PANORAMA_DEFAULT_ZOOM = 30;
const LEGACY_ZOOM_OFFSET = 25;

/**
 * Loi de conversion zoom (0–100, unités « projet ») → champ de vision.
 *
 * Le lecteur (Photo Sphere Viewer) convertit son niveau 0–100 en FOV de façon
 * LINÉAIRE entre maxFov et minFov. Sur une plage aussi large (120° → 35°), le
 * grossissement perçu (proportionnel à 1/tan(FOV/2)) ne bouge presque pas côté
 * large : de 30 à 10 il ne varie que de ×1,36, et de 10 à 5 de ×1,08 — le
 * curseur semblait donc « ne rien faire » entre 30, 10 et 5 (constat de
 * Sylvain, reproduit sur l'éditeur : même nombre de colonnes de mire visibles
 * à 0, 5 et 10).
 *
 * La loi ci-dessous interpole tan(FOV/2) de façon GÉOMÉTRIQUE (rapport de
 * grossissement constant à chaque cran du curseur) sur chaque segment, avec
 * trois ancres EXACTES sur l'ancienne loi linéaire : zoom 0 → 120°, zoom 30
 * (défaut) → 94,5°, zoom 100 → 35°. Le cadrage par défaut et les extrêmes ne
 * changent donc pas ; entre les ancres, l'écart de rendu pour une valeur déjà
 * enregistrée reste sous ~9 % de grossissement. Les valeurs stockées dans les
 * projets restent dans ces unités « projet » ; la conversion vers/depuis le
 * niveau interne du lecteur se fait uniquement à la frontière du viewer
 * (panoramaViewerZoomLevel / panoramaZoomFromViewerLevel).
 */
/** FOV donné par l'ancienne loi linéaire à la valeur par défaut : c'est l'ancre de compatibilité. */
const PANORAMA_DEFAULT_FOV = PANORAMA_MAX_FOV+(PANORAMA_MIN_FOV-PANORAMA_MAX_FOV)*PANORAMA_DEFAULT_ZOOM/100;
const TAN_AT_MAX_FOV = Math.tan(PANORAMA_MAX_FOV*Math.PI/360);
const TAN_AT_DEFAULT_FOV = Math.tan(PANORAMA_DEFAULT_FOV*Math.PI/360);
const TAN_AT_MIN_FOV = Math.tan(PANORAMA_MIN_FOV*Math.PI/360);

const clampZoom=(value:number)=>Math.max(0,Math.min(100,value));

/** Champ de vision vertical (degrés) pour un zoom « projet » de 0 à 100. Décroissant, ancres exactes à 0, 30 et 100. */
export function panoramaZoomToFov(zoom:number):number{
  const z=clampZoom(zoom);
  const tanHalf=z<=PANORAMA_DEFAULT_ZOOM
    ?TAN_AT_MAX_FOV*Math.pow(TAN_AT_DEFAULT_FOV/TAN_AT_MAX_FOV,z/PANORAMA_DEFAULT_ZOOM)
    :TAN_AT_DEFAULT_FOV*Math.pow(TAN_AT_MIN_FOV/TAN_AT_DEFAULT_FOV,(z-PANORAMA_DEFAULT_ZOOM)/(100-PANORAMA_DEFAULT_ZOOM));
  return 2*Math.atan(tanHalf)*180/Math.PI;
}

/** Niveau interne du lecteur (0–100, loi linéaire du lecteur) qui produit le cadrage du zoom « projet » demandé. */
export function panoramaViewerZoomLevel(zoom:number):number{
  const fov=panoramaZoomToFov(zoom);
  return clampZoom((PANORAMA_MAX_FOV-fov)/(PANORAMA_MAX_FOV-PANORAMA_MIN_FOV)*100);
}

/** Inverse : zoom « projet » correspondant au niveau interne actuel du lecteur (pour enregistrer la vue réelle). */
export function panoramaZoomFromViewerLevel(level:number):number{
  const fov=PANORAMA_MAX_FOV+(PANORAMA_MIN_FOV-PANORAMA_MAX_FOV)*clampZoom(level)/100;
  const tanHalf=Math.tan(fov*Math.PI/360);
  if(tanHalf>=TAN_AT_DEFAULT_FOV)return PANORAMA_DEFAULT_ZOOM*Math.log(tanHalf/TAN_AT_MAX_FOV)/Math.log(TAN_AT_DEFAULT_FOV/TAN_AT_MAX_FOV);
  return PANORAMA_DEFAULT_ZOOM+(100-PANORAMA_DEFAULT_ZOOM)*Math.log(tanHalf/TAN_AT_DEFAULT_FOV)/Math.log(TAN_AT_MIN_FOV/TAN_AT_DEFAULT_FOV);
}

type ArrivalZoom = {
  arrivalZoom?:number;
  arrivalZoomModel?:'wide';
} | null | undefined;

export function panoramaArrivalZoom(arrival:ArrivalZoom):number{
  if(arrival?.arrivalZoom===undefined)return PANORAMA_DEFAULT_ZOOM;
  const value=arrival.arrivalZoomModel==='wide'
    ?arrival.arrivalZoom
    :arrival.arrivalZoom-LEGACY_ZOOM_OFFSET;
  return Math.max(0,Math.min(100,value));
}

/**
 * Une flèche impose-t-elle sa propre vue d'arrivée ?
 *  - réglée à la main (arrivalCustom === true) : oui ;
 *  - explicitement « vue du panorama » (arrivalCustom === false) : non ;
 *  - ancienne flèche ou flèche dont la destination a été choisie dans la galerie (arrivalCustom absent) : oui tant que le panorama de
 *    destination n'a pas sa propre vue enregistrée. Avant, la vue choisie à la création était ignorée et la visite repartait de la vue initiale.
 */
export function arrowImposesArrival(arrow:{arrivalYaw?:number;arrivalCustom?:boolean}|null|undefined,destination?:{arrivalYaw?:number}|null):boolean{
  if(!arrow||arrow.arrivalYaw===undefined)return false;
  if(arrow.arrivalCustom===true)return true;
  if(arrow.arrivalCustom===false)return false;
  return destination?.arrivalYaw===undefined;
}
