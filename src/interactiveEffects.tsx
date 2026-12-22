import {ARROW_DIRECTIONS,DEFAULT_DIRECTION_ARROW,directionArrowFor,directionArrowHtml,supportsDirectionArrow,type DirectionArrow} from './directionArrow';
import {useState,type CSSProperties} from 'react';
import {frameSignalFor,DEFAULT_INTERACTIVE_EFFECT,validInteractiveEffect,type Hotspot,type InteractiveEffect} from './storage';
import './interactiveEffects.css';
const labels={none:'Aucun effet',bounce:'Rebond lent',pulse:'Respiration',halo:'Halo (onde pulsée)',shine:'Reflet lumineux',outline:'Contour pulsé',dot:'Doigt animé (affiches) / indicateur'} as const;
/** Effet donné d'office aux NOUVEAUX points (hors navigation) : halo lumineux dans la couleur des pictos de la barre du bas ; les points existants ne changent pas. */
export function newPointEffect(color?:string):InteractiveEffect{
  return {...DEFAULT_INTERACTIVE_EFFECT,kind:'halo',color:color&&/^#[0-9a-f]{6}$/i.test(color)?color:DEFAULT_INTERACTIVE_EFFECT.color};
}
export function effectVars(e:InteractiveEffect,id=''):Record<string,string>{
  const delay=[...id].reduce((n,c)=>(n*31+c.charCodeAt(0))%1000,0)/1000*e.duration;
  return {'--nv-fx-duration':e.duration+'s','--nv-fx-delay':-delay+'s','--nv-fx-color':e.color,'--nv-fx-strength':String(e.intensity/100),'--nv-fx-rise':(e.intensity*(e.kind==='bounce'?.24:.15))+'px','--nv-fx-scale':String(1+e.intensity*(e.kind==='pulse'?.006:.003)),'--nv-fx-glow':(e.intensity*.25)+'px'};
}
export function fingerHtml(e:InteractiveEffect,id=''):string{
  if(!validInteractiveEffect(e))return '';
  const vars=Object.entries({...effectVars(e,id),'--nv-finger-color':e.fingerColor??'#ffffff','--nv-finger-depth':String(1+e.intensity*.006)}).map(([k,v])=>k+':'+v).join(';');
  return '<span class="nv-poster-finger nv-finger-'+(e.fingerMotion??'depth')+'" style="'+vars+'"><svg viewBox="0 0 48 52" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><path d="M15 29V8a5 5 0 0 1 10 0v16a4.5 4.5 0 0 1 9 0v3a4.5 4.5 0 0 1 9 0v7c0 10-6 16-16 16h-4c-6 0-10-3-14-8L3 34a5 5 0 0 1 8-6l4 5z" fill="var(--nv-finger-color,#fff)" stroke="var(--nv-fx-color,#e6c17c)" stroke-width="1.2" stroke-linejoin="round"/></svg></span>';
}
export function effectHtml(h:Hotspot,content:string):string{
  const e=h.interactiveEffect;
  if(!validInteractiveEffect(e)||e.kind==='none'||!e.intensity)return content;
  const vars=Object.entries(effectVars(e,h.id)).map(([k,v])=>k+':'+v).join(';');
  // Pastille d'icône (information, lien, média en fenêtre…) : l'onde est un cercle ; cadres photo/vidéo incrustés : onde rectangulaire.
  const round=!((h.type==='image'||h.type==='video')&&h.mediaDisplay!=='popup');
  return '<span class="nv-interactive-fx nv-fx-'+e.kind+(round?' nv-fx-round':'')+'" style="'+vars+'">'+content+'</span>';
}
export function InteractiveEffectsPanel({point,onChange,onApplyAll,onPatchPoint,defaultColor}:{point:Hotspot;defaultColor?:string;onChange:(e:InteractiveEffect|undefined)=>void;onApplyAll:(e:InteractiveEffect)=>void;onPatchPoint?:(patch:Partial<Hotspot>)=>void}){
  const [all,setAll]=useState(false);
  const quiet=point.type==='video'&&point.mediaDisplay!=='popup'&&frameSignalFor(point)==='none';
  const base=defaultColor&&/^#[0-9a-f]{6}$/i.test(defaultColor)?{...DEFAULT_INTERACTIVE_EFFECT,color:defaultColor}:DEFAULT_INTERACTIVE_EFFECT; // couleur par défaut : celle des pictos de la barre du bas
  const e=validInteractiveEffect(point.interactiveEffect)?point.interactiveEffect:quiet?{...base,kind:'none' as const}:base;
  const patch=(p:Partial<InteractiveEffect>)=>onChange({...e,...p});
  const fixed=(point.type==='image'||point.type==='video')&&point.mediaDisplay!=='popup';
  const finger=fixed&&e.kind==='dot'; // doigt animé : photos ET vidéos incrustées
  const arrow=directionArrowFor(point);
  const showArrowSwitch=Boolean(onPatchPoint&&supportsDirectionArrow(point));
  const patchArrow=(delta:Partial<DirectionArrow>)=>onPatchPoint?.({directionArrow:{...DEFAULT_DIRECTION_ARROW,...arrow,...delta}});
  const arrowSwitch=showArrowSwitch&&<label className="toggle-row"><input type="checkbox" checked={!!arrow}
    onChange={ev=>onPatchPoint?.({directionArrow:ev.target.checked?{...DEFAULT_DIRECTION_ARROW}:undefined})}/> Flèche de direction</label>;
  if(arrow)return <div className="nv-fx-settings">
    {arrowSwitch}
    <div className="nv-fx-demo nv-direction-demo" aria-label="Aperçu de la flèche directionnelle" style={{'--nv-arrow-demo-size':Math.min(82,arrow.size)+'px'} as CSSProperties} dangerouslySetInnerHTML={{__html:directionArrowHtml(arrow)}}/>
    <label>Direction<select aria-label="Direction" value={arrow.angle} onChange={ev=>patchArrow({angle:Number(ev.target.value)})}>
      {!ARROW_DIRECTIONS.some(([angle])=>angle===arrow.angle)&&<option value={arrow.angle}>Angle personnalisé : {arrow.angle}°</option>}
      {ARROW_DIRECTIONS.map(([angle,name])=><option key={angle} value={angle}>{name}</option>)}
    </select></label>
    <label>Angle : {arrow.angle}°<input aria-label="Angle de la flèche" type="range" min={0} max={359} step={1} value={arrow.angle} onChange={ev=>patchArrow({angle:Number(ev.target.value)})}/></label>
    <label>Effet de la flèche<select aria-label="Effet de la flèche" value={arrow.motion} onChange={ev=>patchArrow({motion:ev.target.value==='bounce'?'bounce':'none'})}><option value="none">Fixe</option><option value="bounce">Rebond dans la direction</option></select></label>
    {arrow.motion==='bounce'&&<>
      <label>Durée du rebond : {arrow.duration} s<input type="range" min={1} max={7} step={.5} value={arrow.duration} onChange={ev=>patchArrow({duration:Number(ev.target.value)})}/></label>
      <label>Amplitude du rebond : {arrow.intensity} %<input type="range" min={0} max={100} step={5} value={arrow.intensity} onChange={ev=>patchArrow({intensity:Number(ev.target.value)})}/></label>
    </>}
    <label>Taille de la flèche : {arrow.size} px<input type="range" min={32} max={115} step={1} value={arrow.size} onChange={ev=>patchArrow({size:Number(ev.target.value)})}/></label>
    <label>Couleur de la flèche<input type="color" value={arrow.color} onChange={ev=>patchArrow({color:ev.target.value})}/></label>
    <small>{point.type==='information'?'Indication visuelle seule. Elle n’ouvre pas le panneau Info. Décoche la flèche pour rétablir l’action du point.':'La flèche conserve la destination de ce point de navigation.'}</small>
  </div>;
  return <div className="nv-fx-settings">
    {arrowSwitch}
    <label>Animation<select value={point.interactiveEffect?.kind??(quiet?'none':'legacy')} onChange={ev=>{const kind=ev.target.value;if(kind==='legacy')onChange(undefined);else patch({kind:kind as InteractiveEffect['kind']});}}><option value="legacy">Réglage historique</option>{Object.entries(labels).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
    {finger?<div className="nv-fx-demo nv-finger-demo" dangerouslySetInnerHTML={{__html:fingerHtml(e,point.id)}}/>:<div className="nv-fx-demo"><span className={'nv-interactive-fx nv-fx-'+(e.kind==='none'||!e.intensity?'none':fixed||point.sphere?'outline':e.kind)+(fixed?'':' nv-fx-round')} style={effectVars(e,point.id) as CSSProperties}><span className="nv-fx-demo-content">{fixed?(point.type==='video'?'VIDÉO':'PHOTO'):point.sphere?'360°':'ⓘ'}</span></span></div>}
    <small>{fixed||point.sphere?'Aperçu du signal : ancrage 360° fixe.':'Aperçu de l’animation de l’icône.'}</small>
    <label>Durée : {e.duration} s<input type="range" min={1} max={10} step={.5} value={e.duration} onChange={ev=>patch({duration:Number(ev.target.value)})}/></label>
    <label>Intensité : {e.intensity} %<input type="range" min={0} max={100} step={5} value={e.intensity} onChange={ev=>patch({intensity:Number(ev.target.value)})}/></label>
    <label>{finger?'Couleur du halo':'Couleur'}<input type="color" value={e.color} onChange={ev=>patch({color:ev.target.value})}/></label>
    {finger&&<><label>Couleur du doigt<input type="color" value={e.fingerColor??'#ffffff'} onChange={ev=>patch({fingerColor:ev.target.value})}/></label><label>Mouvement<select value={e.fingerMotion??'depth'} onChange={ev=>patch({fingerMotion:ev.target.value as InteractiveEffect['fingerMotion']})}><option value="depth">Avant / arrière</option><option value="vertical">Haut / bas</option><option value="both">Combiné</option></select></label>
      {onPatchPoint&&<fieldset className="nv-finger-place"><legend>Position du doigt</legend>
        <label>Horizontale : {Math.round(point.fingerAt?.x??50)} %<input type="range" min={-20} max={120} step={1} value={point.fingerAt?.x??50} onChange={ev=>onPatchPoint({fingerAt:{x:Number(ev.target.value),y:point.fingerAt?.y??105}})}/></label>
        <label>Verticale : {Math.round(point.fingerAt?.y??105)} %<input type="range" min={-20} max={130} step={1} value={point.fingerAt?.y??105} onChange={ev=>onPatchPoint({fingerAt:{x:point.fingerAt?.x??50,y:Number(ev.target.value)}})}/></label>
        <small>Le bout du doigt se pose à cet endroit du cadre (0 % = haut / gauche, 100 % = bas / droite). Tu peux le sortir un peu du cadre.</small>
        {point.fingerAt&&<button type="button" onClick={()=>onPatchPoint({fingerAt:undefined})}>Replacer sous la photo</button>}
      </fieldset>}</>}
    <button type="button" onClick={()=>onChange({...e})}>Appliquer au point</button>
    <label className="toggle-row"><input type="checkbox" checked={all} onChange={ev=>setAll(ev.target.checked)}/> Appliquer aux points du même type</label>
    {all&&<button type="button" onClick={()=>onApplyAll(e)}>Appliquer à toute la visite (même type)</button>}
  </div>;
}
