import {iconStateHtml} from './media';
import type {Hotspot,CustomIcon} from './storage';
import {escapeAttribute} from './imageFrame';

import {requestLoupeFull} from './FrameLoupe';
export const isPopupMedia=(h:Hotspot)=>(h.type==='image'||h.type==='video')&&(h.mediaDisplay==='popup'||(h.type==='image'&&!!h.pdf&&!h.imageDataUrl&&!h.imageUrl));
export function popupMediaMarkerHtml(h:Hotspot,icons:CustomIcon[]=[]){
  const custom=iconStateHtml(icons,h.iconId,h.hoverIconId,h.pressedIconId);
  if(custom)return '<span class="nv-media-popup-custom" aria-label="'+escapeAttribute(h.title)+'">'+custom+'</span>';
  const pdf=h.type==='image'&&h.pdf;
  return '<span class="nv-media-popup-marker'+(pdf?' nv-point-pdf-marker':'')+'" aria-label="'+escapeAttribute(h.title)+'">'+(h.type==='video'?'▶':pdf?'PDF':'▣')+'</span>';
}
export function MediaDisplayControl({hotspot,onChange}:{hotspot:Hotspot;onChange:(patch:Partial<Hotspot>)=>void}){
  const pdfOnly=hotspot.type==='image'&&!!hotspot.pdf&&!hotspot.imageDataUrl&&!hotspot.imageUrl;
  if(pdfOnly)return <fieldset className="nv-media-display-control"><legend>Affichage du média</legend><small>Ce PDF est représenté par une icône. Ajoute une photo si tu souhaites une incrustation.</small></fieldset>;
  return <fieldset className="nv-media-display-control"><legend>Affichage du média</legend><div>
    <button type="button" aria-pressed={isPopupMedia(hotspot)} onClick={()=>onChange({mediaDisplay:'popup',...(hotspot.type==='video'?{videoOpenFullscreen:true}:{})})}>Popup</button>
    <button type="button" aria-pressed={!isPopupMedia(hotspot)} onClick={()=>{onChange({mediaDisplay:'inline'});requestLoupeFull(hotspot.id);}}>Incrustation</button>
    </div><small>{isPopupMedia(hotspot)?'Un clic sur le repère ouvre le média en grand.':'Le média apparaît dans le panorama. Déplace les quatre poignées pour régler sa taille et sa perspective.'}</small>
  </fieldset>;
}
