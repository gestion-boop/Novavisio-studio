import {useEffect,useId,useRef,useState} from 'react';
import {Armchair, Check, X} from 'lucide-react';
import {stagingStyleLabel,stagingLabels,stagingStyles,type StagingStyle,type StagingViews} from './staging';
import './staging.css';

export function StagingPicker({views,current,choose,lang,belowNight=false,night=false,afterOnly=false}:{views?:StagingViews;current?:StagingStyle;choose:(id?:StagingStyle)=>Promise<boolean>;lang?:string;belowNight?:boolean;night?:boolean;afterOnly?:boolean}){
  const [open,setOpen]=useState(false),[busy,setBusy]=useState<StagingStyle>(),[failed,setFailed]=useState(false);
  const title=stagingLabels(lang),panel=useId(),handle=useRef<HTMLButtonElement>(null),first=useRef<HTMLButtonElement>(null),attempt=useRef(0);
  const available=stagingStyles(views,afterOnly);
  const selected=afterOnly?(current??'cosy'):current;
  const selectable=!night||afterOnly;
  useEffect(()=>{if(open)first.current?.focus();},[open]);
  useEffect(()=>()=>{attempt.current++;},[]);
  const close=()=>{setOpen(false);handle.current?.focus();};
  const apply=async(id?:StagingStyle)=>{
    const call=++attempt.current;setBusy(id);setFailed(false);
    const ok=await choose(id).catch(()=>false);
    if(call!==attempt.current)return;
    setBusy(undefined);
    if(ok)close();else setFailed(true);
  };
  if(!available.length||(afterOnly&&!night))return null;
  return <section className={'nv-staging'+(afterOnly?' nv-staging-artisan':belowNight?' below-night':'')} onKeyDown={e=>{if(e.key==='Escape'&&open){e.preventDefault();e.stopPropagation();close();}}}>
    <button ref={handle} className="nv-staging-trigger" type="button" aria-controls={panel} aria-expanded={open} onClick={()=>open?close():setOpen(true)}><Armchair size={17} aria-hidden="true"/>{title[0]}</button>
    {selected&&selectable&&!open&&<span className="nv-staging-label">{afterOnly?'Simulation IA illustrative':title[7]} · {stagingStyleLabel(selected,lang)}</span>}
    {open&&<div id={panel} className="nv-staging-panel" role="group" aria-label={title[0]}>
      <div className="nv-staging-title"><strong>{title[0]}</strong><button type="button" aria-label={title[10]} onClick={close}><X size={16}/></button></div>
      {!afterOnly&&<button ref={first} type="button" aria-pressed={!current&&!night} onClick={()=>void apply()}>{title[1]}{!current&&!night&&<Check size={16}/>}</button>}
      {available.map((id,index)=><button ref={afterOnly&&index===0?first:undefined} type="button" key={id} disabled={busy===id} aria-pressed={selected===id&&selectable} onClick={()=>void apply(id)}>
        {stagingStyleLabel(id,lang)}{busy===id?<small role="status">{title[8]}</small>:selected===id&&selectable?<Check size={16}/>:null}
      </button>)}
      <small className="nv-staging-caption">{afterOnly?'Simulation IA illustrative':title[7]}</small>
      {failed&&<small role="alert">{title[9]}</small>}
    </div>}
  </section>;
}
