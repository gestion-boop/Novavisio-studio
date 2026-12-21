import type {Scene} from './storage';

export type ComparisonButtonStyle={background?:string;ink?:string;outline?:string;outlineWidth?:number};
export type PanoramaComparison={showAfter?:string;showBefore?:string;buttonStyle?:ComparisonButtonStyle};
export const comparisonHex=(v:unknown):v is string=>typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v);
export function validPanoramaComparison(value:unknown):value is PanoramaComparison{
  if(!value||typeof value!=='object'||Array.isArray(value))return false;
  const v=value as PanoramaComparison;
  if(![v.showAfter,v.showBefore].every(s=>s===undefined||(typeof s==='string'&&s.length<=42)))return false;
  const style=v.buttonStyle;
  return style===undefined||(
    !!style&&typeof style==='object'&&!Array.isArray(style)&&
    [style.background,style.ink,style.outline].every(c=>c===undefined||comparisonHex(c))&&
    (style.outlineWidth===undefined||(Number.isInteger(style.outlineWidth)&&style.outlineWidth>=0&&style.outlineWidth<=8))
  );
}
const labels={
  fr:['Voir après','Revenir avant','Avant / Après','Vue Avant','Vue Après'],
  en:['See after','Back to before','Before / After','Before view','After view'],
  es:['Ver después','Volver al antes','Antes / Después','Vista anterior','Vista posterior'],
  de:['Nachher ansehen','Zurück zu Vorher','Vorher / Nachher','Vorher-Ansicht','Nachher-Ansicht'],
  nl:['Bekijk na','Terug naar voor','Voor / Na','Weergave voor','Weergave na'],
} as const;
export function comparisonLabels(settings:PanoramaComparison,lang='fr'){
  const [after,before,title,beforeState,afterState]=labels[lang as keyof typeof labels]??labels.fr;
  return {after:settings.showAfter?.trim()||after,before:settings.showBefore?.trim()||before,title,beforeState,afterState};
}
const NO_POINTS:Scene['hotspots']=[];
export function comparisonScene(scene:Scene,after:boolean):Scene{
  if(!scene.comparison)return scene;
  // Les anciennes sphères affectées à la Nuit restent disponibles dans l’Avant
  // si cette scène a été convertie en comparaison ; l’Après ne reprend aucun point.
  const hotspots=after?NO_POINTS:scene.hotspots.some(p=>p.type==='navigation'&&p.phase==='night')
    ?scene.hotspots.map(p=>p.type==='navigation'&&p.phase==='night'?{...p,phase:'day' as const}:p)
    :scene.hotspots;
  return {...scene,hotspots,nightYaw:undefined,nightPitch:undefined,nightZoom:undefined};
}
