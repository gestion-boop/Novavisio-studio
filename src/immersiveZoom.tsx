import {useLayoutEffect,useRef,useState,type CSSProperties} from 'react';
import {createPortal} from 'react-dom';
import {XMark} from './XMark';
import {immersiveCloseX,type ClosePosition} from './closePosition';
import type {Viewer} from '@photo-sphere-viewer/core';
import type {Hotspot,ImmersiveZoomSettings,FrameCorners} from './storage';
import {DEFAULT_IMMERSIVE_ZOOM,validImmersiveZoom} from './storage';
import {frameWorldCorners} from './sphericalFrame';
import {perspectiveMatrix} from './imageFrame';
import {framedPhotoSource} from './photoFrame';
export type ScreenPoint={x:number;y:number};
export type ZoomQuad=[ScreenPoint,ScreenPoint,ScreenPoint,ScreenPoint];
export type ImmersiveOrigin={quad:ZoomQuad;viewport:{left:number;top:number;width:number;height:number};source:string};
export function immersiveOrigin(viewer:Viewer,host:HTMLElement|null,h:Hotspot):ImmersiveOrigin|undefined{
 if(!host||h.type!=='image'||h.mediaDisplay==='popup'||!h.imageDataUrl||!h.immersiveZoom?.enabled)return;
 try{
  const r=host.getBoundingClientRect();
  const quad=frameWorldCorners(h).map(p=>{const q=viewer.dataHelper.sphericalCoordsToViewerCoords(p);return {x:q.x+r.left,y:q.y+r.top};}) as ZoomQuad;
  if(!quad.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)))return;
  if(Math.abs(quad.reduce((sum,p,i)=>sum+p.x*quad[(i+1)%4].y-p.y*quad[(i+1)%4].x,0))<10)return;
  return {quad,viewport:{left:r.left,top:r.top,width:r.width,height:r.height},source:framedPhotoSource(h)};
 }catch{return;}
}
export function ImmersiveZoomSettingsPanel({hotspot,onChange,onTest,onApply}:{hotspot:Hotspot;onChange:(patch:Partial<Hotspot>)=>void;onTest:()=>void;onApply:(settings:ImmersiveZoomSettings,scope:'scene'|'project')=>void}){
 const value=validImmersiveZoom(hotspot.immersiveZoom)?hotspot.immersiveZoom:DEFAULT_IMMERSIVE_ZOOM;
 const patch=(v:Partial<ImmersiveZoomSettings>)=>onChange({immersiveZoom:{...value,...v}});
 return <fieldset style={{border:'1px solid #607d8b',borderRadius:10,padding:10,margin:'10px 0'}}><legend>Zoom immersif 3D</legend>
 <label className="toggle-row"><input type="checkbox" checked={value.enabled} onChange={e=>patch({enabled:e.target.checked})}/> Activer au clic</label>
 {value.enabled&&<><label>Durée : {value.duration} ms<input type="range" min={200} max={1500} step={50} value={value.duration} onChange={e=>patch({duration:+e.target.value})}/></label>
 <label>Taille maximale : {value.size} %<input type="range" min={30} max={100} value={value.size} onChange={e=>patch({size:+e.target.value})}/></label>
 {(['shadow','darken','reverse'] as const).map((key,i)=><label className="toggle-row" key={key}><input type="checkbox" checked={value[key]} onChange={e=>patch({[key]:e.target.checked})}/>{['Ombre portée','Assombrir le panorama','Retour animé'][i]}</label>)}
 <button type="button" className="tool" onClick={onTest}>Tester dans le panorama</button><small>En aperçu, clique sur l’image pour voir le déploiement depuis ses quatre coins.</small>
 <div style={{display:'grid',gap:6,marginTop:8}}><button type="button" className="nv-apply-all" onClick={()=>onApply(value,'scene')}>⟳ Appliquer à toutes les images du panorama</button><button type="button" className="nv-apply-all" onClick={()=>onApply(value,'project')}>⟳ Appliquer à toutes les images de la visite</button></div></>}
 </fieldset>;
}
export function centeredQuad(width:number,height:number,ratio:number,size:number):ZoomQuad{
 const w=Math.min(width*size/100,height*size/100*ratio),h=w/ratio,x=(width-w)/2,y=(height-h)/2;
 return [{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
}
export function interpolateQuad(a:ZoomQuad,b:ZoomQuad,t:number):ZoomQuad{return a.map((p,i)=>({x:p.x+(b[i].x-p.x)*t,y:p.y+(b[i].y-p.y)*t})) as ZoomQuad;}
export function ImmersiveZoom({origin,settings,alt,closeTheme,customClose,closePosition="center",onClose}:{origin:ImmersiveOrigin;settings:ImmersiveZoomSettings;alt:string;closeTheme:CSSProperties;customClose?:boolean;closePosition?:ClosePosition;onClose:()=>void}){
 const closeButton=useRef<HTMLButtonElement>(null);
 const host=useRef<HTMLDivElement>(null),photo=useRef<HTMLImageElement>(null),raf=useRef(0),progress=useRef(0),closing=useRef(false),closeRef=useRef(onClose);
 closeRef.current=onClose;
 const [ready,setReady]=useState(false);
 const [done,setDone]=useState(false);
 const [close,setClose]=useState(false);
 useLayoutEffect(()=>{
  const el=photo.current,root=host.current;if(!el||!root||!ready)return;
  const r=root.getBoundingClientRect(),ratio=(el.naturalWidth||1)/(el.naturalHeight||1);
  const start=origin.quad.map(p=>({x:p.x-r.left,y:p.y-r.top})) as ZoomQuad;
  const target=centeredQuad(r.width,r.height,ratio,settings.size);
  const w=Math.max(1,target[1].x-target[0].x),h=Math.max(1,target[3].y-target[0].y);
  el.style.width=w+'px';el.style.height=h+'px';
  const initial=progress.current,final=close?0:1;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const duration=reduced||close&&!settings.reverse?0:settings.duration*Math.abs(final-initial);
  const paint=(t:number)=>{
   const lift=Math.sin(Math.PI*t)*Math.min(18,r.height*.025);
   const q=interpolateQuad(start,target,t).map(p=>({x:p.x,y:p.y-lift})) as ZoomQuad,keys=['tl','tr','br','bl'] as const;
   const corners=Object.fromEntries(keys.map((k,i)=>[k,{x:q[i].x/w*100,y:q[i].y/h*100}])) as FrameCorners;
   el.style.transform=perspectiveMatrix(corners,w,h);
   const button=closeButton.current;
   if(button){button.style.left=immersiveCloseX(closePosition,q[0].x,q[1].x,r.width)+'px';button.style.top=Math.max(0,Math.min(r.height-40,(q[0].y+q[1].y)/2+4))+'px';button.style.opacity=String(t);button.style.pointerEvents=t>.96?'auto':'none';}
   el.style.filter=settings.shadow?'drop-shadow(0 '+(16*t)+'px '+(24*t)+'px rgba(0,0,0,'+(.45*t)+'))':'none';
   root.style.background=settings.darken?'rgba(0,0,0,'+(.48*t)+')':'transparent';
  };
  paint(initial);const begin=performance.now();
  const tick=(now:number)=>{const u=duration?Math.min(1,(now-begin)/duration):1;const ease=1-Math.pow(1-u,3);progress.current=initial+(final-initial)*ease;paint(progress.current);if(u<1)raf.current=requestAnimationFrame(tick);else if(close)closeRef.current();else setDone(true);};
  raf.current=requestAnimationFrame(tick);return()=>cancelAnimationFrame(raf.current);
 },[origin,settings,ready,close,closePosition]);
 const requestClose=()=>{if(closing.current)return;closing.current=true;if(!ready||!settings.reverse){closeRef.current();return;}setDone(false);setClose(true);};
 useLayoutEffect(()=>{const fn=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();requestClose();}};window.addEventListener('keydown',fn);return()=>window.removeEventListener('keydown',fn);},[ready,settings.reverse]);
 return createPortal(<div ref={host} className={customClose?'nv-immersive-zoom nv-custom-close':'nv-immersive-zoom'} role="dialog" aria-label={alt||'Image agrandie'} aria-modal="true" onClick={requestClose} style={{...closeTheme,position:'fixed',left:origin.viewport.left,top:origin.viewport.top,width:origin.viewport.width,height:origin.viewport.height,zIndex:2000,overflow:'hidden',touchAction:'none'}}>
 <img ref={photo} src={origin.source} alt={alt} onLoad={()=>setReady(true)} onError={()=>closeRef.current()} onClick={e=>e.stopPropagation()} draggable={false} style={{position:'absolute',left:0,top:0,transformOrigin:'0 0',visibility:ready?'visible':'hidden',pointerEvents:done?'auto':'none'}}/>
 {ready&&<button ref={closeButton} className="nv-immersive-zoom-close" type="button" aria-label="Fermer l’image" tabIndex={done?0:-1} disabled={!done} onClick={e=>{e.stopPropagation();requestClose();}} style={{position:'absolute',left:0,top:0,opacity:0,pointerEvents:'none',display:'grid',placeItems:'center',borderRadius:'50%',width:40,height:40,boxShadow:'0 4px 14px #000a',cursor:'pointer',zIndex:5}}><XMark size={20}/></button>}
 </div>,document.fullscreenElement??document.body);
}
