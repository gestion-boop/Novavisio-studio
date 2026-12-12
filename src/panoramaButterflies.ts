import type {Viewer} from '@photo-sphere-viewer/core';
import {trackFlightZone,type FlightZone} from './flightZone';
import './panoramaButterflies.css';

export type PanoramaButterflies={set:(sceneId?:string,zone?:FlightZone)=>void;destroy:()=>void};

const wing='<path d="M32 33C27 12 13 3 6 11C0 18 5 31 16 34C4 36 7 49 15 51C22 53 28 44 32 35Z" fill="var(--nv-butterfly-wing)" stroke="#664023" stroke-width="1.25"/><path d="M12 14c7 1 13 7 17 17-8-4-15-6-18-11m3 21c5-3 10-3 14-6-4 8-8 12-12 11" fill="var(--nv-butterfly-light)" opacity=".8"/><path d="M8 16c1 9 8 15 22 17M13 46c4 1 10-3 16-9" fill="none" stroke="#664023" stroke-width="1" opacity=".68"/>';
const butterfly='<svg viewBox="0 0 64 64" focusable="false"><g class="nv-butterfly-wing">'+wing+'</g><g class="nv-butterfly-wing nv-butterfly-wing-right"><g transform="translate(64 0) scale(-1 1)">'+wing+'</g></g><path d="M32 42c-2-8-2-13 0-17 2 4 2 10 0 17m0-16c-1-5-4-7-6-9m6 9c1-5 4-7 6-9" fill="#36241c" stroke="#36241c" stroke-width="1.2" stroke-linecap="round"/></svg>';

const bird='<svg viewBox="0 0 40 22" focusable="false"><g class="nv-bird-wing" fill="currentColor"><path d="M20 11C15 9 11 1 1 2c5 2 6 6 9 8l8 3z"/><path d="M20 11C26 9 31 1 39 3c-4 2-6 6-10 8l-8 2z"/></g><path fill="currentColor" d="M18 10c3-1 5 0 6 1l4 1-5 1-3 3-3-3z"/></svg>';

/** Optional screen-space decoration, independent of WebGL and panorama hit targets. */
function createPanoramaAmbient(host:HTMLElement,birds:boolean,getViewer?:()=>Viewer|null):PanoramaButterflies{
 const doc=host.ownerDocument;
 const compact=doc.defaultView?.matchMedia('(max-width: 700px), (pointer: coarse)');
 const reduction=doc.defaultView?.matchMedia('(prefers-reduced-motion: reduce)');
 const layer=doc.createElement('div');
 layer.className=birds?'nv-panorama-birds':'nv-panorama-butterflies';
 layer.setAttribute('aria-hidden','true');
 let sceneId:string|undefined,zone:FlightZone|undefined,stopTracking:(()=>void)|undefined;
 const detach=()=>{
   stopTracking?.();stopTracking=undefined;layer.remove();layer.replaceChildren();
   layer.classList.remove('nv-flight-bounded');layer.removeAttribute('style');
 };
 const sync=()=>{
   if(!sceneId||reduction?.matches||doc.hidden){detach();return;}
   const spriteCount=compact?.matches?(birds?2:1):(birds?4:2);
   if(layer.parentElement===host){
     if(layer.childElementCount===spriteCount)return;
     detach();
   }
   const viewer=zone?getViewer?.():null;
   if(zone&&!viewer)return;
   for(let i=0;i<spriteCount;i++){
     const trajectory=doc.createElement('div');
     trajectory.className=birds?'nv-bird-trajectory':'nv-butterfly-trajectory';
     trajectory.innerHTML=birds?'<span class="nv-distant-bird">'+bird+'</span>':'<span class="nv-butterfly">'+butterfly+'</span>';
     layer.append(trajectory);
   }
   host.append(layer);
   if(zone&&viewer){
     layer.classList.add('nv-flight-bounded');
     stopTracking=trackFlightZone(viewer,zone,points=>{
       if(!points){layer.style.visibility='hidden';return;}
       const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
       const left=Math.min(...xs),top=Math.min(...ys),width=Math.max(...xs)-left,height=Math.max(...ys)-top;
       if(width<8||height<8||left>host.clientWidth||left+width<0||top>host.clientHeight||top+height<0){layer.style.visibility='hidden';return;}
       Object.assign(layer.style,{visibility:'visible',inset:'auto',left:left+'px',top:top+'px',width:width+'px',height:height+'px',
         clipPath:'polygon('+points.map(p=>(p.x-left).toFixed(2)+'px '+(p.y-top).toFixed(2)+'px').join(',')+')'});
     });
   }
 };
 compact?.addEventListener('change',sync);
 reduction?.addEventListener('change',sync);
 doc.addEventListener('visibilitychange',sync);
 return {
   set(next,nextZone){if(next!==sceneId||zone!==nextZone){detach();sceneId=next;zone=nextZone;}sync();},
   destroy(){compact?.removeEventListener('change',sync);reduction?.removeEventListener('change',sync);doc.removeEventListener('visibilitychange',sync);detach();}
 };
}

export const createPanoramaButterflies=(host:HTMLElement,getViewer?:()=>Viewer|null)=>createPanoramaAmbient(host,false,getViewer);
export const createPanoramaBirds=(host:HTMLElement,getViewer?:()=>Viewer|null)=>createPanoramaAmbient(host,true,getViewer);
