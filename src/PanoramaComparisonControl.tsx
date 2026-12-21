import type {CSSProperties} from 'react';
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
  return <div className="nv-daynight-switch nv-comparison-switch" role="group" aria-label={copy.title} style={style}>
    {([false,true] as const).map(view=><button type="button" key={String(view)}
      className={after===view?'is-active':''} data-view={view?'after':'before'}
      aria-pressed={after===view} onClick={onEdit??(()=>{if(after!==view)onChange(view);})}
      title={onEdit?'Modifier le bouton Avant / Après':undefined}>
      <span>{view?copy.after:copy.before}</span>
    </button>)}
  </div>;
}
