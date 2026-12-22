import {useEffect,useRef,useState} from 'react';
import {PREVIEW_SCENE_MIME} from './devicePreview';
import {ImageOff} from 'lucide-react';
import {panoramaArrivalZoom,panoramaZoomToFov} from './panoramaLens';
import {displaySceneName} from './sceneDisplayName';
import {renderViewThumb} from './viewThumbs';
import {getCachedPanoramaPreview} from './panoPreview';
import type {Scene} from './storage';

type ThumbResult={dataUrl:string;yaw:number;pitch:number;fov:number;url?:string};

/** Vignette d'un panorama de destination : la vue d'arrivée du panorama,
 * rendue comme PreviewDestinationThumb (même cache, pas de second lecteur 360°). */
function DestinationCellThumb({scene}:{scene:Scene}){
  const {id:sceneId,dataUrl,arrivalYaw=0,arrivalPitch=0}=scene;
  const fov=panoramaZoomToFov(panoramaArrivalZoom(scene));
  const [result,setResult]=useState<ThumbResult>();
  const host=useRef<HTMLSpanElement>(null);
  const [visible,setVisible]=useState(false);
  useEffect(()=>{const el=host.current;if(!el)return;const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){setVisible(true);observer.disconnect();}},{rootMargin:"80px"});observer.observe(el);return ()=>observer.disconnect();},[]);
  const current=result?.dataUrl===dataUrl&&result.yaw===arrivalYaw&&result.pitch===arrivalPitch&&result.fov===fov?result:undefined;
  useEffect(()=>{
    if(!visible)return;
    let active=true;
    const frame={dataUrl,yaw:arrivalYaw,pitch:arrivalPitch,fov};
    const lightweight=getCachedPanoramaPreview(dataUrl);
    const render=()=>renderViewThumb({...frame,sceneId});
    void (lightweight?renderViewThumb({...frame,sceneId,dataUrl:lightweight}).catch(render):render()).then(url=>{if(active)setResult({...frame,url});},()=>{if(active)setResult(frame);});
    return ()=>{active=false;};
  },[sceneId,dataUrl,arrivalYaw,arrivalPitch,fov,visible]);
  return <span ref={host} className="nv-preview-dest-cell-view" aria-busy={!current}>
    {current?.url?<img src={current.url} alt="" draggable={false}/>:
      <span className="nv-preview-dest-cell-wait">{current&&<ImageOff size={16} aria-hidden="true"/>}{current?'Aperçu indisponible':'…'}</span>}
  </span>;
}

/**
 * Choix d'un panorama de destination SUR VIGNETTES (aperçu : création et
 * édition d'un point de navigation). Remplace la liste déroulante de noms :
 * on voit la vue d'arrivée de chaque panorama avant de choisir.
 */
export function PreviewDestinationGallery({scenes,selectedId,onSelect,label,dragRequest}:{
  scenes:Scene[];selectedId:string;onSelect:(id:string)=>void;label?:string;dragRequest?:string;
}){
  if(!scenes.length)return <p className="nv-preview-panel-hint">Aucun autre panorama dans cet espace pour l’instant.</p>;
  return <div className="nv-preview-dest-grid" role="group" aria-label={label??'Panorama de destination'}>
    {scenes.map(s=><button type="button" key={s.id} className={'nv-preview-dest-cell'+(s.id===selectedId?' is-selected':'')}
      aria-pressed={s.id===selectedId} draggable={!!dragRequest}
      onDragStart={event=>{if(!dragRequest){event.preventDefault();return;}event.dataTransfer.effectAllowed='copy';event.dataTransfer.setData(PREVIEW_SCENE_MIME,JSON.stringify({request:dragRequest,targetId:s.id}));}}
      onClick={()=>onSelect(s.id)} title={dragRequest?'Glisser dans le panorama · '+displaySceneName(s.name):displaySceneName(s.name)}>
      <DestinationCellThumb scene={s}/>
      <span className="nv-preview-dest-cell-name">{displaySceneName(s.name)}</span>
    </button>)}
  </div>;
}

