/**
 * Réglage « Transitions » : durée du fondu entre deux panoramas (0 = instantané). Commun à tout le projet.
 * Lu au moment de chaque changement de panorama, dans l'éditeur comme dans la visite.
 */
export const DEFAULT_TRANSITION_MS = 450;
export type TransitionStyle = 'dark' | 'crossfade';
type TransitionSettings = {transitionMs?:number;transitionStyle?:TransitionStyle};
type ResolvedTransition = Required<TransitionSettings>;
const validDuration=(n:unknown):n is number=>typeof n==='number'&&Number.isFinite(n);
const clampDuration=(n:number)=>Math.max(0,Math.min(3000,Math.round(n)));
let current:ResolvedTransition={transitionMs:DEFAULT_TRANSITION_MS,transitionStyle:'crossfade'};
export function resolveSceneTransition(scene:TransitionSettings,defaults:TransitionSettings):ResolvedTransition{
  const transitionMs=validDuration(scene.transitionMs)?scene.transitionMs:validDuration(defaults.transitionMs)?defaults.transitionMs:DEFAULT_TRANSITION_MS;
  const transitionStyle=scene.transitionStyle==='crossfade'||scene.transitionStyle==='dark'?scene.transitionStyle:
    defaults.transitionStyle==='dark'?'dark':'crossfade';
  return {transitionMs:clampDuration(transitionMs),transitionStyle};
}
export function setTransitionMs(ms?:number,style?:TransitionStyle){
  current=resolveSceneTransition({}, {transitionMs:ms,transitionStyle:style});
}
export const getTransitionMs=()=>current.transitionMs;
export const getSceneTransition=(scene:TransitionSettings)=>resolveSceneTransition(scene,current);
export function applyTransitionToAll<S extends TransitionSettings,P extends TransitionSettings&{scenes:S[]}>(project:P,settings:ResolvedTransition):P{
  return {...project,...settings,
    scenes:project.scenes.map(s=>{
      if(s.transitionMs===undefined&&s.transitionStyle===undefined)return s;
      const clean={...s};
      delete clean.transitionMs;delete clean.transitionStyle;
      return clean;
    }),
  };
}

import {ensurePanoramaPreview} from './panoPreview';

/** Précharge les panoramas voisins (adresses réseau) pour que le changement soit quasi instantané. */
const warmed = new Set<string>();
const queue = new Set<string>();
let active=0;
const inFlight=new Set<string>();
function drainWarm(){
  while(active<2&&queue.size){
    const next=queue.values().next();if(next.done)return;
    const url=next.value;queue.delete(url);
    active++;inFlight.add(url);
    const img=new Image();img.decoding='async';
    let done=false;
    const finish=(ok:boolean)=>{
      if(done)return;done=true;clearTimeout(timer);img.onload=img.onerror=null;
      if(ok){warmed.add(url);if(warmed.size>60){const first=warmed.values().next();if(!first.done)warmed.delete(first.value);}}
      else img.removeAttribute('src');
      active--;inFlight.delete(url);drainWarm();
    };
    const timer=window.setTimeout(()=>finish(false),20000);
    img.onload=()=>finish(true);img.onerror=()=>finish(false);img.src=url;
  }
}
export function warmPanoramas(urls:Array<string|undefined>):void{
  if(typeof Image==='undefined'||document.hidden)return;
  let localPreviews=0;
  for(const url of urls){
    if(!url)continue;
    if(/^(data:|blob:)/i.test(url)){
      // Panorama local (data:/blob:) : le télécharger ne sert à rien, il est déjà là — ce qui coûte,
      // c'est le décodage pleine résolution à l'affichage. On prépare donc seulement un aperçu
      // réduit (2048 px) du voisin, en file séquentielle bornée, jamais un décodage HD complet.
      if(localPreviews<4){localPreviews++;void ensurePanoramaPreview(url);}
      continue;
    }
    if(!/^https?:/i.test(url)||warmed.has(url)||queue.has(url)||inFlight.has(url))continue;
    if(queue.size>=8)break;queue.add(url);
  }
  drainWarm();
}
