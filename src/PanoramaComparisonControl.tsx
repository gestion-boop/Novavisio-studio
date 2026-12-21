import {ArrowLeftRight} from 'lucide-react';
import {comparisonLabels,type PanoramaComparison} from './panoramaComparison';

export function PanoramaComparisonControl({settings,after,lang,onChange}:{settings:PanoramaComparison;after:boolean;lang?:string;onChange:(after:boolean)=>void}){
  const copy=comparisonLabels(settings,lang);
  return <div className="nv-daynight-switch nv-comparison-switch">
    <button type="button" className={after?'is-active':''} data-view={after?'after':'before'}
      onClick={()=>onChange(!after)}><ArrowLeftRight size={16} aria-hidden="true"/><span>{after?copy.before:copy.after}</span></button>
  </div>;
}
