import type {Scene} from './storage';

export type PanoramaComparison={showAfter?:string;showBefore?:string};
export function validPanoramaComparison(value:unknown):value is PanoramaComparison{
  if(!value||typeof value!=='object'||Array.isArray(value))return false;
  const v=value as PanoramaComparison;
  return [v.showAfter,v.showBefore].every(s=>s===undefined||(typeof s==='string'&&s.length<=42));
}
const labels={
  fr:['Voir après','Revenir avant','Avant / Après'],
  en:['See after','Back to before','Before / After'],
  es:['Ver después','Volver al antes','Antes / Después'],
  de:['Nachher ansehen','Zurück zu Vorher','Vorher / Nachher'],
  nl:['Bekijk na','Terug naar voor','Voor / Na'],
} as const;
export function comparisonLabels(settings:PanoramaComparison,lang='fr'){
  const [after,before,title]=labels[lang as keyof typeof labels]??labels.fr;
  return {after:settings.showAfter?.trim()||after,before:settings.showBefore?.trim()||before,title};
}
export function comparisonScene(scene:Scene,after:boolean):Scene{
  if(!scene.comparison)return scene;
  // Une photo d'après n'est pas une nouvelle scène : ses sphères ne se transfèrent pas.
  return {...scene,hotspots:after?[]:scene.hotspots,nightYaw:undefined,nightPitch:undefined,nightZoom:undefined};
}
