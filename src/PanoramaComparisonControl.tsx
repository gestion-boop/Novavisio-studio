import type {CSSProperties} from 'react';
import {ArrowLeftRight,Settings2} from 'lucide-react';
import {comparisonLabels,type PanoramaComparison} from './panoramaComparison';

export function PanoramaComparisonControl({settings,after,lang,onChange,onEdit}:{settings:PanoramaComparison;after:boolean;lang?:string;onChange:(after:boolean)=>void;onEdit?:()=>void}){
  const copy=comparisonLabels(settings,lang);
  const local=settings.buttonStyle;
  const width=local?.outlineWidth===undefined?undefined:local.outlineWidth+'px';
  const style={
    '--nv-button-bg':local?.background,'--nv-icon-color':local?.ink,
    '--nv-bar-outline':local?.outline,'--nv-button-outline':local?.outline,'--nv-comparison-outline':local?.outline,
    '--nv-bar-border-width':width,'--nv-button-border-width':width,
  } as CSSProperties;
  return <div className="nv-daynight-switch nv-comparison-switch" style={style}>
    {!onEdit&&<span className="nv-comparison-state" role="status">{after?copy.afterState:copy.beforeState}</span>}
    <button type="button" className={after?'is-active':''} data-view={after?'after':'before'}
      onClick={onEdit??(()=>onChange(!after))}
      title={onEdit?'Modifier le bouton Avant / Après':undefined}>
      {onEdit?<Settings2 size={16} aria-hidden="true"/>:<ArrowLeftRight size={16} aria-hidden="true"/>}
      <span>{onEdit?copy.title:after?copy.before:copy.after}</span>
    </button>
  </div>;
}
