import type {FloorPlan, PlanCalibration, Scene} from './storage';

/**
 * Calibration des plans (lot P2) — logique pure.
 *
 * Un plan est calibré quand on a tracé sur son image un segment de référence
 * (deux points en % de l'image) et saisi sa longueur réelle en mètres. Les
 * dimensions de l'image source au moment du calibrage permettent de convertir
 * les % en pixels : sans elles, on retombe sur un carré 100×100 (approximation
 * signalée comme telle par l'absence de largeur réelle calculable).
 */

/** Construit une calibration valide, ou null si le segment ou la longueur sont inexploitables. */
export function makePlanCalibration(
  p1:{x:number;y:number}, p2:{x:number;y:number}, meters:number,
  imageWidth?:number, imageHeight?:number,
): PlanCalibration|null{
  const inRange=(v:number)=>Number.isFinite(v)&&v>=0&&v<=100;
  if(!inRange(p1.x)||!inRange(p1.y)||!inRange(p2.x)||!inRange(p2.y))return null;
  if(!Number.isFinite(meters)||meters<=0||meters>100000)return null;
  if(Math.hypot(p2.x-p1.x,p2.y-p1.y)<0.5)return null; // segment trop court : échelle sans signification
  const cal:PlanCalibration={x1:p1.x,y1:p1.y,x2:p2.x,y2:p2.y,meters};
  if(imageWidth!==undefined&&Number.isFinite(imageWidth)&&imageWidth>0)cal.imageWidth=Math.round(imageWidth);
  if(imageHeight!==undefined&&Number.isFinite(imageHeight)&&imageHeight>0)cal.imageHeight=Math.round(imageHeight);
  return cal;
}

/** Longueur du segment de référence, en pixels de l'image source. */
export function planSegmentPixels(cal:PlanCalibration):number{
  const w=cal.imageWidth??100, h=cal.imageHeight??100;
  return Math.hypot((cal.x2-cal.x1)/100*w,(cal.y2-cal.y1)/100*h);
}

/** Mètres réels représentés par un pixel de l'image du plan (null si non calculable). */
export function planMetersPerPixel(cal:PlanCalibration|undefined):number|null{
  if(!cal)return null;
  const px=planSegmentPixels(cal);
  return px>0?cal.meters/px:null;
}

/** Largeur réelle estimée du plan entier, en mètres (null sans dimensions d'image connues). */
export function planRealWidthMeters(cal:PlanCalibration|undefined):number|null{
  if(!cal?.imageWidth)return null;
  const mpp=planMetersPerPixel(cal);
  return mpp===null?null:mpp*cal.imageWidth;
}

const fmtM=(v:number)=>v>=100?String(Math.round(v)):v.toFixed(2).replace(/\.?0+$/,'').replace('.',',');

/** Libellé d'échelle affichable dans l'éditeur (« Segment de référence : 4,5 m · largeur du plan ≈ 12 m »). */
export function planScaleLabel(cal:PlanCalibration|undefined):string{
  if(!cal)return 'Échelle non définie';
  const width=planRealWidthMeters(cal);
  return 'Segment de référence : '+fmtM(cal.meters)+' m'+(width!==null?' · largeur du plan ≈ '+fmtM(width)+' m':'');
}

/** Panoramas (non retirés de la visite) qui ne sont placés sur AUCUN plan. */
export function scenesPlacedNowhere(plans:readonly FloorPlan[],scenes:readonly Scene[]):Scene[]{
  const placed=new Set(plans.flatMap(plan=>plan.points.map(point=>point.sceneId)));
  return scenes.filter(scene=>!scene.excluded&&!placed.has(scene.id));
}

/** Panoramas (non retirés de la visite) absents du plan donné. */
export function scenesUnplacedOnPlan(plan:FloorPlan,scenes:readonly Scene[]):Scene[]{
  const placed=new Set(plan.points.map(point=>point.sceneId));
  return scenes.filter(scene=>!scene.excluded&&!placed.has(scene.id));
}
