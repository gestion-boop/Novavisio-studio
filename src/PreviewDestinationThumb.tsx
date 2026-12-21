import {useEffect,useState} from 'react';
import {ImageOff} from 'lucide-react';
import {panoramaArrivalZoom,panoramaZoomToFov} from './panoramaLens';
import {displaySceneName} from './sceneDisplayName';
import {renderViewThumb} from './viewThumbs';
import {getCachedPanoramaPreview} from './panoPreview';
import type {Scene} from './storage';

type PreviewResult={dataUrl:string;yaw:number;pitch:number;fov:number;url?:string};

/** One perspective preview, limited to the currently selected destination.
 * It doesn't instantiate another 360° player or move the main preview. */
export function PreviewDestinationThumb({scene}:{scene:Scene}){
  const {id:sceneId,dataUrl,arrivalYaw=0,arrivalPitch=0}=scene;
  const fov=panoramaZoomToFov(panoramaArrivalZoom(scene));
  const [result,setResult]=useState<PreviewResult>();
  const current=result?.dataUrl===dataUrl&&result.yaw===arrivalYaw&&result.pitch===arrivalPitch&&result.fov===fov?result:undefined;
  useEffect(()=>{
    let active=true;
    const frame={dataUrl,yaw:arrivalYaw,pitch:arrivalPitch,fov};
    const lightweight=getCachedPanoramaPreview(dataUrl);
    const render=()=>renderViewThumb({...frame,sceneId});
    void (lightweight?renderViewThumb({...frame,sceneId,dataUrl:lightweight}).catch(render):render()).then(url=>{if(active)setResult({...frame,url});},()=>{if(active)setResult(frame);});
    return ()=>{active=false;};
  },[sceneId,dataUrl,arrivalYaw,arrivalPitch,fov]);
  const name=displaySceneName(scene.name);
  return <figure className="nv-preview-destination">
    <div className="nv-preview-destination-view" aria-busy={!current}>
      {current?.url?<img src={current.url} alt={'Vue d’arrivée : '+name} width={512} height={320} draggable={false}/>:
        <span>{current&&<ImageOff size={20} aria-hidden="true"/>}{current?'Aperçu indisponible':'Préparation de l’aperçu…'}</span>}
    </div>
    <figcaption><small>Vue d’arrivée</small><strong>{name}</strong></figcaption>
  </figure>;
}
