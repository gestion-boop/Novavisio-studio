import type {Viewer} from '@photo-sphere-viewer/core';
import type {TransitionStyle} from './transitionPrefs';

type Destination = {texture:string;position:{yaw:number;pitch:number};zoom:number};

/** Explicit preview opt-in: the existing transition stays unchanged on normal links. */
function previewCrossfade(){
  return typeof window!=='undefined'&&new URLSearchParams(window.location.search).get('fondu')==='enchaine';
}

/** Changes the panorama without committing an outdated request. */
export function createSceneTransition(viewer:Viewer,host:HTMLElement){
  const veil=document.createElement('div');
  veil.setAttribute('aria-hidden','true');
  Object.assign(veil.style,{
    position:'absolute',inset:'0',zIndex:'18',pointerEvents:'none',background:'#071925',opacity:'0',
  });
  let generation=0, pending=false, loading=false;
  let animation:Animation|undefined;

  const moveVeil=(opacity:number,duration:number)=>{
    const from=veil.isConnected?Number(getComputedStyle(veil).opacity):0;
    veil.style.opacity=String(opacity);
    animation?.cancel();
    animation=undefined;
    if(opacity&&!veil.isConnected)host.appendChild(veil);
    if(!duration||from===opacity)return;
    animation=veil.animate([{opacity:from},{opacity}],{duration,easing:'ease-in-out'});
    return animation.finished.catch(()=>{});
  };

  return {
    get pending(){return pending;},
    async change(destination:Destination,duration:number,commit:()=>void,onError:()=>void,style?:TransitionStyle){
      const request=++generation;
      pending=true;
      const crossfade=style==='crossfade'||previewCrossfade();
      const animate=duration>0&&!(crossfade&&typeof window!=='undefined'&&window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
      const blend=crossfade&&animate;
      const half=animate&&!blend?Math.round(duration/2):0;
      if(half){
        // A subsequent request can supersede an in-flight load immediately: the veil is already opaque.
        const covering=moveVeil(1,loading?0:half);
        if(covering)await covering;
      }else{
        moveVeil(0,0);
        veil.remove();
      }
      if(request!==generation)return;
      loading=true;
      try{
        // A crossfade blends the two textures directly without adding a dark veil.
        let success:boolean;
        try{
          success=await viewer.setPanorama(destination.texture,{
            showLoader:false,
            transition:blend?{effect:'fade',rotation:false,speed:duration}:false,
            position:destination.position,zoom:destination.zoom,
          });
        }catch{
          if(request===generation){
            viewer.hideError();
            onError();
          }
          return;
        }
        // The texture and arrival camera are set. Update markers before the next paint.
        if(request===generation){if(success){commit();viewer.needsUpdate();}else{viewer.hideError();onError();}}
      }finally{
        if(request===generation){
          pending=false;
          loading=false;
          const revealing=moveVeil(0,half);
          if(revealing)await revealing;
          if(request===generation)veil.remove();
        }
      }
    },
    destroy(){
      generation++;
      pending=false;loading=false;
      animation?.cancel();
      veil.remove();
    },
  };
}
