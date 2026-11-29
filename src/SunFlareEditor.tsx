import {useEffect,useRef,useState} from 'react';
import {previewSunFlare} from './sunFlare';
import type {SunFlare,SunFlareEffect} from './storage';

const FACTORY_SUN:SunFlare={yaw:0,pitch:20,intensity:0.6,length:400,orientation:0,rays:16,effect:'halo',color:'#ffdfa8'};

/** Réglage du reflet de soleil d'un panorama : position (cap, hauteur), intensité, longueur, orientation, rayons. */
export function SunFlareEditor({value,defaultValue,onChange,onSaveDefault,onApplyAll,onPlace,sceneId}:{
  sceneId:string;
  value:SunFlare|undefined;
  defaultValue?:SunFlare;
  onChange:(next:SunFlare|undefined)=>void;
  onSaveDefault?:()=>void;
  onApplyAll?:()=>void;
  onPlace?:()=>{yaw:number;pitch:number}|undefined;
}){
  const base=defaultValue??FACTORY_SUN;
  const [draft,setDraft]=useState<SunFlare|undefined>(value);
  const latest=useRef(value);
  const dragging=useRef(false);
  const commitRef=useRef(onChange);commitRef.current=onChange;
  const sun=draft??base;
  useEffect(()=>{if(!dragging.current){latest.current=value;setDraft(value);}},[value]);
  const finish=()=>{
    if(!dragging.current)return;
    dragging.current=false;
    commitRef.current(latest.current);
  };
  useEffect(()=>{
    const end=()=>finish();
    window.addEventListener('pointerup',end);window.addEventListener('pointercancel',end);window.addEventListener('blur',end);
    return ()=>{window.removeEventListener('pointerup',end);window.removeEventListener('pointercancel',end);window.removeEventListener('blur',end);if(dragging.current){dragging.current=false;commitRef.current(latest.current);}};
  },[sceneId]);
  const set=(patch:Partial<SunFlare>)=>{
    const next={...(latest.current??base),...patch};
    latest.current=next;setDraft(next);previewSunFlare(sceneId,next);
    if(!dragging.current)onChange(next);
  };
  const sliderEvents={onPointerDown:()=>{dragging.current=true;},onPointerUp:finish,onPointerCancel:finish,onBlur:finish,onKeyUp:finish,onKeyDown:(e:React.KeyboardEvent<HTMLInputElement>)=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','PageUp','PageDown'].includes(e.key))dragging.current=true;}};

  return <div className="nv-sun-flare-editor" role="group" aria-label="Effets lumineux">
    <label className="toggle-row"><input type="checkbox" checked={!!value} onChange={e=>{finish();const next=e.target.checked?base:undefined;latest.current=next;setDraft(next);previewSunFlare(sceneId,next);onChange(next);}}/> Effet lumineux sur ce panorama</label>
    {value&&<>
      <div className="nv-light-effects" role="group" aria-label="Type de lumière">{([['rays','Rayons'],['halo','Halo doux'],['bloom','Lueur diffuse'],['lens','Lens flare'],['gold','Lumière dorée'],['spot','Point lumineux']] as [SunFlareEffect,string][]).map(([effect,label])=><button key={effect} type="button" aria-pressed={(sun.effect??'rays')===effect} onClick={()=>set({effect})}><span className={'nv-light-sample nv-light-'+effect}/>{label}</button>)}</div>
      <label>Couleur de la lumière<input type="color" value={sun.color??'#ffdfa8'} onChange={e=>set({color:e.target.value})}/></label>
      {onPlace&&<button type="button" onClick={()=>{const v=onPlace();if(v)set(v);}}>Placer au centre de la vue 360°</button>}
      <small>Cap : 0° = devant, positif = à droite. Hauteur : 0° = horizon, positif = vers le haut.</small>
      <label>Cap du soleil (horizontal) : {sun.yaw}°<input type="range" {...sliderEvents} min={-180} max={180} step={1} value={sun.yaw} onChange={e=>set({yaw:Number(e.target.value)})}/></label>
      <label>Hauteur du soleil (vertical) : {sun.pitch}°<input type="range" {...sliderEvents} min={-80} max={80} step={1} value={sun.pitch} onChange={e=>set({pitch:Number(e.target.value)})}/></label>
      <label>Intensité : {Math.round(sun.intensity*100)} %<input type="range" {...sliderEvents} min={0} max={1} step={0.05} value={sun.intensity} onChange={e=>set({intensity:Number(e.target.value)})}/></label>
      <label>Taille de la lumière : {sun.length} px<input type="range" {...sliderEvents} min={40} max={1200} step={10} value={sun.length} onChange={e=>set({length:Number(e.target.value)})}/></label>
      {(sun.effect??'rays')==='rays'&&<><label>Orientation des rayons : {sun.orientation}°<input type="range" {...sliderEvents} min={0} max={359} step={1} value={sun.orientation} onChange={e=>set({orientation:Number(e.target.value)})}/></label>
      <label>Nombre de rayons : {sun.rays}<input type="range" {...sliderEvents} min={4} max={48} step={1} value={sun.rays} onChange={e=>set({rays:Number(e.target.value)})}/></label></>}
      <div className="nv-sun-flare-actions">
        {onSaveDefault&&<button type="button" className="primary" onClick={onSaveDefault}>★ Enregistrer ce réglage par défaut</button>}
        {onApplyAll&&<button type="button" onClick={onApplyAll}>Appliquer à tous les panoramas</button>}
      </div>
      {defaultValue&&<small>Réglage par défaut actuel : cap {defaultValue.yaw}°, hauteur {defaultValue.pitch}°, intensité {Math.round(defaultValue.intensity*100)} %.</small>}
    </>}
  </div>;
}
