import {useEffect,useMemo,useRef,useState} from 'react';
import {getOpeningThumb} from './openingThumbCache';
import type {Scene} from './storage';

/**
 * Petites miniatures (192×96) des panoramas pour la liste de gauche.
 * Avant, la liste affichait les panoramas complets réduits par le navigateur : chaque image géante
 * (plusieurs Mo, des dizaines de Mpx) devait rester décodée en mémoire. Les miniatures sont calculées
 * une fois, en arrière-plan, et ne sont jamais enregistrées dans le projet.
 */
const W=192,H=96;
async function makeThumb(dataUrl:string):Promise<string>{
  const blob=await (await fetch(dataUrl)).blob();
  let bitmap:ImageBitmap;
  try{bitmap=await createImageBitmap(blob,{resizeWidth:W,resizeHeight:H,resizeQuality:'medium'});}
  catch{bitmap=await createImageBitmap(blob);}
  try{
    const canvas=document.createElement('canvas');
    canvas.width=W;canvas.height=H;
    const ctx=canvas.getContext('2d');
    if(!ctx)throw new Error('canvas');
    ctx.drawImage(bitmap,0,0,W,H);
    return canvas.toDataURL('image/jpeg',0.72);
  }finally{bitmap.close();}
}
// A replacement can keep the same scene ID and byte length. Compare the actual
// immutable source, not its length, so a new panorama cannot reuse an old thumb.
type CachedThumb={source:string;url:string};
const signature=(s:Scene)=>s.dataUrl;

/** `paused` : on ne calcule rien pendant l'aperçu/la visite (la liste n'est pas visible et le fil principal doit rester libre). */
export function useSceneThumbs(scenes:Scene[],paused=false,preset?:Readonly<Record<string,string>>):Record<string,string>{
  const [thumbs,setThumbs]=useState<Record<string,CachedThumb>>({});
  const done=useRef(new Map<string,string>()); // id -> signature déjà calculée
  useEffect(()=>{
    let cancelled=false;
    let pending:Record<string,CachedThumb>={};
    let timer:ReturnType<typeof setTimeout>|undefined;
    const flush=()=>{
      timer=undefined;
      if(cancelled||!Object.keys(pending).length)return;
      const batch=pending;pending={};
      setThumbs(t=>({...t,...batch}));
    };
    // Keep references only for current scenes. A deleted/changed panorama must
    // not retain its old large source; stale entries are also hidden at render.
    const sources=new Map(scenes.map(s=>[s.id,signature(s)]));
    for(const [id,source] of done.current)if(sources.get(id)!==source)done.current.delete(id);
    setThumbs(prev=>{const entries=Object.entries(prev),kept=entries.filter(([id,entry])=>sources.get(id)===entry.source);return kept.length===entries.length?prev:Object.fromEntries(kept);});
    if(paused)return;
    const todo=scenes.filter(s=>!preset?.[s.id]&&done.current.get(s.id)!==signature(s));
    if(!todo.length)return;
    void (async()=>{
      for(const scene of todo){
        if(cancelled)return;
        try{
          const url=getOpeningThumb(scene.dataUrl)??await makeThumb(scene.dataUrl);
          if(cancelled)return;
          done.current.set(scene.id,signature(scene));
          pending[scene.id]={source:signature(scene),url};
          if(!timer)timer=setTimeout(flush,400); // un seul rendu pour plusieurs miniatures
        }catch{
          done.current.set(scene.id,signature(scene)); // image illisible : on n'insiste pas
        }
        await new Promise(r=>setTimeout(r,25)); // laisse respirer l'interface entre deux miniatures
      }
      flush();
    })();
    return ()=>{if(timer)clearTimeout(timer);flush();cancelled=true;};
  },[scenes,paused,preset]);
  // While the new thumbnail is decoding, display its placeholder rather than
  // the image from the previous source/project. Preserve explicit preset priority.
  return useMemo(()=>{const visible:Record<string,string>={};
    for(const scene of scenes){const entry=thumbs[scene.id];if(preset?.[scene.id])visible[scene.id]=preset[scene.id];else if(entry?.source===signature(scene))visible[scene.id]=entry.url;}
    return visible;
  },[scenes,thumbs,preset]);
}
