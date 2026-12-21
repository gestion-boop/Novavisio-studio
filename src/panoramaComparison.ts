import type {Scene} from './storage';

export type ComparisonButtonStyle={background?:string;ink?:string;outline?:string;outlineWidth?:number};
// Zoom uses the reader's 0–100 units, as in the existing Night settings.
export type VariantView={yaw:number;pitch:number;zoom:number};
export type PanoramaComparison={showAfter?:string;showBefore?:string;buttonStyle?:ComparisonButtonStyle;afterView?:VariantView};
export function variantView(scene:Scene):{yaw:number;pitch:number;zoom?:number}|undefined{
  if(scene.comparison)return scene.comparison.afterView;
  return scene.nightYaw!==undefined&&scene.nightPitch!==undefined
    ?{yaw:scene.nightYaw,pitch:scene.nightPitch,zoom:scene.nightZoom}:undefined;
}
export const comparisonHex=(v:unknown):v is string=>typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v);
export function validPanoramaComparison(value:unknown):value is PanoramaComparison{
  if(!value||typeof value!=='object'||Array.isArray(value))return false;
  const v=value as PanoramaComparison;
  if(![v.showAfter,v.showBefore].every(s=>s===undefined||(typeof s==='string'&&s.length<=42)))return false;
  const view=v.afterView;
  if(view!==undefined&&(!view||typeof view!=='object'||Array.isArray(view)||
    !Number.isFinite(view.yaw)||!Number.isFinite(view.pitch)||!Number.isFinite(view.zoom)||
    Math.abs(view.pitch)>Math.PI/2||view.zoom<0||view.zoom>100))return false;
  const style=v.buttonStyle;
  return style===undefined||(
    !!style&&typeof style==='object'&&!Array.isArray(style)&&
    [style.background,style.ink,style.outline].every(c=>c===undefined||comparisonHex(c))&&
    (style.outlineWidth===undefined||(Number.isInteger(style.outlineWidth)&&style.outlineWidth>=0&&style.outlineWidth<=8))
  );
}
const labels={
  fr:['Après','Avant','Avant / Après'],
  en:['After','Before','Before / After'],
  es:['Después','Antes','Antes / Después'],
  de:['Nachher','Vorher','Vorher / Nachher'],
  nl:['Na','Voor','Voor / Na'],
} as const;
export function comparisonLabels(settings:PanoramaComparison,lang='fr'){
  const [after,before,title]=labels[lang as keyof typeof labels]??labels.fr;
  return {after:settings.showAfter?.trim()||after,before:settings.showBefore?.trim()||before,title};
}
const NO_POINTS:Scene['hotspots']=[];
export const legacyComparison=(scene:Scene|undefined)=>!!scene&&!scene.comparison&&scene.pairMode==='beforeafter';
export function comparisonScene(scene:Scene,after:boolean):Scene{
  if(!scene.comparison)return after&&legacyComparison(scene)?{...scene,hotspots:NO_POINTS}:scene;
  // Les anciennes sphères affectées à la Nuit restent disponibles dans l’Avant
  // si cette scène a été convertie en comparaison ; l’Après ne reprend aucun point.
  const hotspots=after?NO_POINTS:scene.hotspots.some(p=>p.type==='navigation'&&p.phase==='night')
    ?scene.hotspots.map(p=>p.type==='navigation'&&p.phase==='night'?{...p,phase:'day' as const}:p)
    :scene.hotspots;
  return {...scene,hotspots,nightYaw:undefined,nightPitch:undefined,nightZoom:undefined};
}
