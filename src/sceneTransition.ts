import type {Viewer} from '@photo-sphere-viewer/core';
import type {TransitionStyle} from './transitionPrefs';
import {ensurePanoramaPreview,getCachedPanoramaPreview} from './panoPreview';

type Destination = {texture:string;position:{yaw:number;pitch:number};zoom:number};

/**
 * Crochets de la couche « sphères » pendant une transition enchaînée : les sphères fondent avec
 * l'image sortante puis réapparaissent après la validation, au lieu de flotter sur le mélange
 * et de se repositionner d'un coup à la fin. Tous facultatifs (aperçu sans sphères = inchangé).
 */
export type SceneTransitionSphereHooks = {
  prepare?:(durationMs:number)=>void;
  reveal?:()=>void;
  cancel?:()=>void;
};

/** Preview override: try the direct blend even with a deliberately saved dark preset. */
function previewCrossfade(){
  return typeof window!=='undefined'&&new URLSearchParams(window.location.search).get('fondu')==='enchaine';
}

/** Changes the panorama without committing an outdated request. */
export function createSceneTransition(viewer:Viewer,host:HTMLElement,spheres?:SceneTransitionSphereHooks){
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
      const crossfade=style!=='dark'||previewCrossfade();
      const animate=duration>0&&!(typeof window!=='undefined'&&window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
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
      // Fondu enchaîné : armer le fondu des sphères (il démarrera au chargement effectif du
      // panorama entrant). Toute autre forme de transition réaffiche les sphères si un fondu
      // précédent les avait laissées invisibles.
      if(blend)spheres?.prepare?.(duration);else spheres?.cancel?.();
      try{
        // Apparition progressive : si un aperçu réduit (2048 px) de la destination est déjà prêt,
        // on l'affiche d'abord — il décode ~16 fois moins de pixels, donc la scène apparaît vite —
        // puis la pleine résolution le remplace en place, même position et même zoom.
        // L'original n'est jamais modifié ; sans aperçu prêt, comportement habituel.
        const preview=getCachedPanoramaPreview(destination.texture);
        let committed=false;
        if(preview&&preview!==destination.texture){
          try{
            const shown=await viewer.setPanorama(preview,{
              showLoader:false,
              transition:blend?{effect:'fade',rotation:false,speed:duration}:false,
              position:destination.position,zoom:destination.zoom,
            });
            if(request!==generation)return;
            if(shown){commit();committed=true;spheres?.reveal?.();viewer.needsUpdate();}
          }catch{/* Aperçu illisible : on passe directement à la pleine résolution. */}
        }
        // A crossfade blends the two textures directly without adding a dark veil.
        let success:boolean;
        try{
          success=await viewer.setPanorama(destination.texture,{
            showLoader:false,
            transition:committed?false:(blend?{effect:'fade',rotation:false,speed:duration}:false),
            position:destination.position,zoom:destination.zoom,
          });
        }catch{
          if(request===generation&&!committed){
            viewer.hideError();
            spheres?.cancel?.();
            onError();
          }
          return;
        }
        // The texture and arrival camera are set. Update markers before the next paint.
        if(request===generation){
          if(success){
            if(!committed){commit();spheres?.reveal?.();viewer.needsUpdate();}
            // Prépare l'aperçu de cette scène pour ses prochaines apparitions (retours, voisins).
            if(!preview)setTimeout(()=>{void ensurePanoramaPreview(destination.texture);},1200);
          }else if(!committed){viewer.hideError();spheres?.cancel?.();onError();}
          // Si l'aperçu est affiché mais que la pleine résolution échoue, on garde l'aperçu visible.
        }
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
      spheres?.cancel?.();
      veil.remove();
    },
  };
}
