import {useEffect,useRef} from 'react';
import {Image as ImageIcon} from 'lucide-react';
import {FullscreenGalleryHoverPreview} from './EditorPanorama';
import type {OpeningPreview} from './progressiveOpening';
import {ProgressBar} from './ProgressBar';
import type {ProgressCounts} from './progress';
import './cloudOpeningPreview.css';
/** The preview is read-only and contains no draft, cloud link, or edit actions. */
export function CloudOpeningPreview({preview,progress,onCancel}:{preview:OpeningPreview;progress?:ProgressCounts|null;onCancel?:()=>void}){
  const panel=useRef<HTMLElement>(null);
  useEffect(()=>{panel.current?.focus({preventScroll:true});},[]);
  const entry=preview.entry;
  const heroThumb=preview.tiles.find(t=>t.id===entry.id)?.source;
  return <section ref={panel} tabIndex={-1} className="nv-cloud-opening" aria-label="Aperçu de la visite en cours d’ouverture">
    <header><div><small>OUVERTURE PROGRESSIVE</small><h3>{preview.name}</h3><span>{entry.name} · panorama d’entrée</span></div>{onCancel&&<button type="button" className="tool" onClick={onCancel}>Annuler l’ouverture</button>}</header>
    <div className="nv-cloud-opening-view">{entry.source?<FullscreenGalleryHoverPreview scene={{id:entry.id,name:entry.name,dataUrl:entry.source,hotspots:[],arrivalYaw:entry.yaw,arrivalPitch:entry.pitch,arrivalZoom:entry.zoom,arrivalZoomModel:entry.zoomModel}} thumb={heroThumb}/>:<div className="nv-cloud-opening-wait" role="status">{heroThumb?<img src={heroThumb} alt=""/>:<ImageIcon size={28}/>}<span>Préparation du premier panorama…</span></div>}</div>
    <div className="nv-cloud-opening-tiles" aria-label="Premiers panoramas">{preview.tiles.map(tile=><div key={tile.id} className="nv-cloud-opening-tile">{tile.source?<img src={tile.source} alt=""/>:<span aria-hidden="true"><ImageIcon size={18}/></span>}<small title={tile.name}>{tile.name}</small></div>)}</div>
    <ProgressBar done={progress?.done} total={progress?.total} label="Chargement des médias originaux"/>
    <p>Tu peux explorer la première vue pendant le chargement. L’édition et la sauvegarde s’ouvriront lorsque la visite aura été entièrement vérifiée. Aucune visite publiée n’est modifiée.</p>
  </section>;
}
