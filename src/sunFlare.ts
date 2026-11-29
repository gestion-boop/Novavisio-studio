import type {Viewer} from '@photo-sphere-viewer/core';
import {Vector3} from 'three';
import type {SunFlare} from './storage';

const clamp=(v:number,min:number,max:number)=>Math.min(max,Math.max(min,v));
// Ephemeral editor-only channel; no project mutation and no public viewer subscription.
const draftListeners=new Map<string,Set<(flare:SunFlare|undefined)=>void>>();
export function previewSunFlare(id:string,flare:SunFlare|undefined){draftListeners.get(id)?.forEach(fn=>fn(flare));}
export function subscribeSunFlare(id:string,fn:(flare:SunFlare|undefined)=>void):()=>void{
  const listeners=draftListeners.get(id)??new Set<(flare:SunFlare|undefined)=>void>();listeners.add(fn);draftListeners.set(id,listeners);
  return ()=>{listeners.delete(fn);if(!listeners.size)draftListeners.delete(id);};
}
export type SunFlareHandle={set:(flare:SunFlare|undefined)=>void;destroy:()=>void};

/** One persistent overlay per viewer; geometry and appearance are updated at most once per animation frame. */
export function createSunFlare(viewer:Viewer):SunFlareHandle{
  const el=document.createElement('div');
  el.className='nv-sun-flare';
  el.setAttribute('aria-hidden','true');
  el.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:8;overflow:hidden;display:none';
  const make=()=>{const d=document.createElement('div');d.style.cssText='position:absolute;left:0;top:0;pointer-events:none;will-change:transform;';el.appendChild(d);return d;};
  const halo=make(),rays=make(),ghosts=Array.from({length:4},make);
  viewer.container.appendChild(el);
  const world=new Vector3(),projected=new Vector3(),cameraSpace=new Vector3();
  let flare:SunFlare|undefined,frame=0,dead=false,appearance='';
  const update=()=>{
    frame=0;if(dead)return;
    const f=flare;
    const w=viewer.container.clientWidth,h=viewer.container.clientHeight;
    const camera=(viewer as unknown as {renderer?:{camera?:import('three').PerspectiveCamera}}).renderer?.camera;
    if(!f||!w||!h||!camera){el.style.display='none';return;}
    const len=clamp(f.length??400,40,1200);
    const n=Math.round(clamp(f.rays??16,4,48));
    const a=clamp(f.intensity??.6,0,1);
    const type=f.effect??'rays';
    const color=typeof f.color==='string'&&/^#[0-9a-f]{6}$/i.test(f.color)?f.color:'#ffdfa8';
    const hex=(alpha:number)=>color+Math.round(alpha*255).toString(16).padStart(2,'0');
    viewer.dataHelper.sphericalCoordsToVector3({yaw:f.yaw*Math.PI/180,pitch:f.pitch*Math.PI/180},world,10);
    camera.updateMatrixWorld();
    if(cameraSpace.copy(world).applyMatrix4(camera.matrixWorldInverse).z>=0){el.style.display='none';return;}
    projected.copy(world).project(camera);
    if(!Number.isFinite(projected.x)||!Number.isFinite(projected.y)){el.style.display='none';return;}
    const x=(projected.x+1)/2*w,y=(1-projected.y)/2*h;
    el.style.display='block';
    const key=[n,type,color,f.orientation].join('|');
    const diameter=len*2*(type==='spot'?.28:type==='bloom'?1.5:type==='gold'?1.35:1);
    if(key!==appearance){
      appearance=key;
      halo.style.width=halo.style.height='512px';
      halo.style.background=type==='bloom'?'radial-gradient(circle,'+hex(.72)+', '+hex(.3)+' 30%,transparent 70%)':type==='gold'?'radial-gradient(circle,'+hex(.9)+', '+hex(.45)+' 18%, '+hex(.15)+' 45%,transparent 72%)':type==='spot'?'radial-gradient(circle,#fff 0%,#fff 8%, '+hex(.85)+' 17%,transparent 65%)':type==='halo'?'radial-gradient(circle,#fff 0%, '+hex(.75)+' 10%, '+hex(.28)+' 30%,transparent 65%)':'radial-gradient(circle,#fffaf0 0%, '+hex(.65)+' 6%, '+hex(.18)+' 26%,transparent 58%)';
      rays.style.display=type==='rays'?'block':'none';rays.style.width=rays.style.height='512px';
      rays.style.background='repeating-conic-gradient(from '+(f.orientation??0)+'deg,'+hex(.85)+' 0deg 1.2deg,transparent 1.2deg '+360/n+'deg)';
      rays.style.maskImage='radial-gradient(circle,#000 0%,#000 14%,transparent 70%)';
      ghosts.forEach((g,i)=>{g.style.display=type==='lens'?'block':'none';g.style.width=g.style.height='128px';g.style.borderRadius='50%';g.style.background='radial-gradient(circle,transparent 20%, '+hex(.55)+' 72%, transparent 100%)';});
    }
    halo.style.opacity=String(a);halo.style.transformOrigin='0 0';halo.style.transform='translate3d('+(x-diameter/2)+'px,'+(y-diameter/2)+'px,0) scale('+diameter/512+')';
    rays.style.opacity=String(a*.9);rays.style.transformOrigin='0 0';rays.style.transform='translate3d('+(x-len)+'px,'+(y-len)+'px,0) scale('+len*2/512+')';
    if(type==='lens')ghosts.forEach((g,i)=>{const k=.35+i*.42,d=len*(.12+i*.08);g.style.opacity=String(a*(.34-i*.035));g.style.transformOrigin='0 0';g.style.transform='translate3d('+(x+(w/2-x)*k-d/2)+'px,'+(y+(h/2-y)*k-d/2)+'px,0) scale('+d/128+')';});
  };
  const schedule=()=>{if(!dead&&!frame)frame=requestAnimationFrame(update);};
  const events=['ready','position-updated','zoom-updated','size-updated','before-render'] as const;
  events.forEach(ev=>viewer.addEventListener(ev,schedule));
  return {set(next){flare=next;schedule();},destroy(){dead=true;if(frame)cancelAnimationFrame(frame);events.forEach(ev=>viewer.removeEventListener(ev,schedule));el.remove();}};
}
export function attachSunFlare(viewer:Viewer,flare:SunFlare|undefined):()=>void{
  const handle=createSunFlare(viewer);handle.set(flare);return ()=>handle.destroy();
}
