import {useLayoutEffect,useRef,useState} from 'react';
type Rect={left:number;right:number;top:number;bottom:number};
/** Align the bottom of NovaAI with the actual top of the editor wave. Collision
 * adjustment only when a visitor control occupies the same horizontal area. */
export function calculateNovaAIAnchor(viewHeight:number,viewWidth:number,wave:Rect|null,obstacles:readonly Rect[],buttonWidth:number,buttonHeight:number,gap=6){
 const edge=viewWidth<=720?9:16,right=viewWidth-edge,left=right-buttonWidth;
 let bottom=Math.max(8,viewHeight-(wave?.top??(viewHeight-64))+gap);
 for(let pass=0;pass<obstacles.length+1;pass++){
  const top=viewHeight-bottom-buttonHeight,lower=viewHeight-bottom;
  const hit=obstacles.filter(r=>r.right>left&&r.left<right&&r.bottom>top&&r.top<lower);
  if(!hit.length)break;
  bottom=Math.max(bottom,...hit.map(r=>viewHeight-r.top+gap));
 }
 return Math.min(Math.max(8,viewHeight-buttonHeight-8),bottom);
}
const visible=(el:Element)=>{const r=el.getBoundingClientRect(),s=getComputedStyle(el);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'&&r.bottom>0&&r.top<innerHeight};
export function useNovaAIFabAnchor(enabled:boolean,preview:boolean,documentId:string,device:string){
 const ref=useRef<HTMLButtonElement>(null),[bottom,setBottom]=useState(70);
 useLayoutEffect(()=>{
  if(!enabled)return;
  let raf=0,stopped=false;
  const measure=()=>{if(stopped)return;const b=ref.current;
   const waves=[...document.querySelectorAll('.nv-studio-dock-wave')].filter(visible).map(e=>e.getBoundingClientRect()).sort((a,b)=>b.bottom-a.bottom);
   const wave=waves[0]??null;
   const obstacles=[...document.querySelectorAll('.visitor-bottom-bar,.mode-active-pill,.nv-visitor-settings')].filter(visible).map(e=>e.getBoundingClientRect() as Rect);
   // Desktop/mobile emulated preview uses a same-origin iframe. Only geometry is read.
   for(const frame of document.querySelectorAll<HTMLIFrameElement>('iframe[title^="Visite 360°"]')){try{if(!visible(frame))continue;const fr=frame.getBoundingClientRect(),sx=fr.width/(frame.clientWidth||fr.width),sy=fr.height/(frame.clientHeight||fr.height);for(const el of frame.contentDocument?.querySelectorAll('.tour-bottom-bar,.nv-visitor-settings')??[]){const r=el.getBoundingClientRect();if(!r.width||!r.height)continue;obstacles.push({left:fr.left+r.left*sx,right:fr.left+r.right*sx,top:fr.top+r.top*sy,bottom:fr.top+r.bottom*sy});}}catch{/* sandboxed or not ready: wave anchor remains valid */}}
   const next=calculateNovaAIAnchor(innerHeight,innerWidth,wave,obstacles,b?.offsetWidth??(innerWidth<=620?44:108),b?.offsetHeight??43);setBottom(old=>Math.abs(old-next)<1?old:next);
  };
  const schedule=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(measure)};
  const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(schedule);
  observer?.observe(document.documentElement);for(const el of document.querySelectorAll('.nv-studio-dock-wave,.visitor-bottom-bar,.view-area,.nv-preview-dock'))observer?.observe(el);
  const frames=[...document.querySelectorAll<HTMLIFrameElement>('iframe[title^="Visite 360°"]')];for(const frame of frames)frame.addEventListener('load',schedule);
  const mutation=typeof MutationObserver==='undefined'?null:new MutationObserver(schedule);for(const host of document.querySelectorAll('.view-area,.nv-device-preview'))mutation?.observe(host,{childList:true,subtree:false});
  window.addEventListener('resize',schedule);window.visualViewport?.addEventListener('resize',schedule);window.addEventListener('orientationchange',schedule);
  // Preview iframe layout and drawer transitions can finish after the first frame.
  const late=window.setTimeout(schedule,320);schedule();
  return()=>{stopped=true;cancelAnimationFrame(raf);clearTimeout(late);observer?.disconnect();mutation?.disconnect();for(const frame of frames)frame.removeEventListener('load',schedule);window.removeEventListener('resize',schedule);window.visualViewport?.removeEventListener('resize',schedule);window.removeEventListener('orientationchange',schedule);};
 },[enabled,preview,documentId,device]);
 return {ref,bottom};
}
