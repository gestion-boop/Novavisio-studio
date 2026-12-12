import type {Viewer} from '@photo-sphere-viewer/core';
import {Vector3,type PerspectiveCamera} from 'three';
export type FlightKind='butterflies'|'birds';
type Corner={yaw:number;pitch:number};
export type FlightZone=[Corner,Corner,Corner,Corner];
export type FlightZones=Partial<Record<FlightKind,FlightZone>>;
type XY={x:number;y:number};
const events=['ready','position-updated','zoom-updated','size-updated','before-render'] as const;
const svg='http://www.w3.org/2000/svg';

export function trackFlightZone(viewer:Viewer,zone:FlightZone,render:(points:XY[]|null)=>void){
 const camera=()=> (viewer as unknown as {renderer?:{camera?:PerspectiveCamera}}).renderer?.camera;
 const vectors=Array.isArray(zone)&&zone.length===4&&zone.every(p=>Number.isFinite(p?.yaw)&&Number.isFinite(p?.pitch))
   ?zone.map(p=>viewer.dataHelper.sphericalCoordsToVector3(p,new Vector3(),10)):[];
 const local=new Vector3(),screen=new Vector3();let previous='';
 const update=()=>{
   const cam=camera(),w=viewer.container.clientWidth,h=viewer.container.clientHeight;
   const apply=(points:XY[]|null)=>{
     const key=points?.map(p=>p.x.toFixed(1)+','+p.y.toFixed(1)).join(' ')??'-';
     if(key!==previous){previous=key;render(points);}
   };
   if(!cam||!w||!h||vectors.length!==4){apply(null);return;}
   cam.updateMatrixWorld();
   const points:XY[]=[];
   for(const v of vectors){
     if(local.copy(v).applyMatrix4(cam.matrixWorldInverse).z>-.12){apply(null);return;}
     screen.copy(v).project(cam);
     if(!Number.isFinite(screen.x)||!Number.isFinite(screen.y)||Math.max(Math.abs(screen.x),Math.abs(screen.y))>12){apply(null);return;}
     points.push({x:(screen.x+1)*w/2,y:(1-screen.y)*h/2});
   }
   apply(points);
 };
 for(const event of events)viewer.addEventListener(event,update);
 update();
 return ()=>{for(const event of events)viewer.removeEventListener(event,update);};
}

export function showFlightGuides(viewer:Viewer,host:HTMLElement,zones:FlightZones){
 const doc=host.ownerDocument,layer=doc.createElementNS(svg,'svg');
 layer.classList.add('nv-flight-guides');layer.setAttribute('aria-hidden','true');host.append(layer);
 const stops:(()=>void)[]=[];
 for(const kind of ['butterflies','birds'] as const){
   const zone=zones[kind];if(!zone)continue;
   const poly=doc.createElementNS(svg,'polygon');poly.setAttribute('data-flight-kind',kind);layer.append(poly);
   stops.push(trackFlightZone(viewer,zone,p=>poly.setAttribute('points',p?.map(q=>q.x.toFixed(1)+','+q.y.toFixed(1)).join(' ')??'')));
 }
 return ()=>{stops.forEach(stop=>stop());layer.remove();};
}

export function drawFlightZone(viewer:Viewer,host:HTMLElement,kind:FlightKind,complete:(zone:FlightZone|null)=>void){
 const doc=host.ownerDocument,layer=doc.createElement('div'),rect=doc.createElement('div'),label=doc.createElement('span');
 layer.className='nv-flight-draw';layer.dataset.flightKind=kind;layer.setAttribute('role','region');layer.setAttribute('aria-label','Tracer la zone de vol');
 rect.className='nv-flight-draw-rectangle';rect.hidden=true;
 label.className='nv-flight-draw-label';label.textContent='Trace un cadre en faisant glisser la souris. Échap pour annuler.';
 layer.append(rect,label);host.append(layer);
 let start:XY|null=null,pointer:number|null=null;
 const coords=(e:PointerEvent):XY=>{
   const b=viewer.container.getBoundingClientRect();
   return {x:Math.min(Math.max(0,e.clientX-b.left),b.width),y:Math.min(Math.max(0,e.clientY-b.top),b.height)};
 };
 const down=(e:PointerEvent)=>{
   if(e.button!==0||pointer!==null)return;
   e.preventDefault();e.stopPropagation();pointer=e.pointerId;start=coords(e);layer.setPointerCapture(pointer);
 };
 const move=(e:PointerEvent)=>{
   if(pointer!==e.pointerId||!start)return;
   const p=coords(e);rect.hidden=false;
   Object.assign(rect.style,{left:Math.min(start.x,p.x)+'px',top:Math.min(start.y,p.y)+'px',width:Math.abs(start.x-p.x)+'px',height:Math.abs(start.y-p.y)+'px'});
 };
 const reset=()=>{if(pointer!==null&&layer.hasPointerCapture(pointer))layer.releasePointerCapture(pointer);pointer=null;start=null;rect.hidden=true;};
 const up=(e:PointerEvent)=>{
   if(pointer!==e.pointerId||!start)return;
   e.preventDefault();e.stopPropagation();
   const p=coords(e),left=Math.min(start.x,p.x),right=Math.max(start.x,p.x),top=Math.min(start.y,p.y),bottom=Math.max(start.y,p.y);
   reset();
   if(right-left<24||bottom-top<20){label.textContent='Cadre trop petit. Trace un cadre plus large ou appuie sur Échap.';return;}
   const corners=[[left,top],[right,top],[right,bottom],[left,bottom]].map(([x,y])=>viewer.dataHelper.viewerCoordsToSphericalCoords({x,y}));
   if(corners.every(v=>v&&Number.isFinite(v.yaw)&&Number.isFinite(v.pitch))){complete(corners.map(v=>({yaw:v!.yaw,pitch:v!.pitch})) as FlightZone);}
   else label.textContent='Impossible de tracer ici. Réessaie après le chargement du panorama.';
 };
 const escape=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();complete(null);}};
 layer.addEventListener('pointerdown',down);layer.addEventListener('pointermove',move);layer.addEventListener('pointerup',up);layer.addEventListener('pointercancel',reset);
 doc.addEventListener('keydown',escape,true);
 return ()=>{reset();doc.removeEventListener('keydown',escape,true);layer.remove();};
}
