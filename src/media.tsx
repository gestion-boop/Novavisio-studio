import {useEffect,useLayoutEffect,useRef,useState,type RefObject,type ReactNode} from 'react';
import {Download,Play,Volume2,VolumeX,X,ZoomIn,ZoomOut,RotateCcw} from 'lucide-react';
import {downloadMediaFile} from './mediaDownload';
import {perspectiveMatrix,escapeAttribute} from './imageFrame';
import {defaultFrameCorners,type CustomIcon,type Hotspot,type ImageFrameStyle,type Scene} from './storage';
import {XMark} from './XMark';
import {getPrefs} from './visitorPrefs';
import {contentZoomForFill,measureIconFill,trimIcon} from './iconFit';

export const iconById=(icons:CustomIcon[],id?:string)=>icons.find(icon=>icon.id===id)?.dataUrl;

export function iconStateHtml(icons:CustomIcon[],normal?:string,hover?:string,pressed?:string,kind:'nv-marker'|'tour-marker'='nv-marker'):string {
  const src=iconById(icons,normal);
  if(!src)return '';
  const hoverSrc=iconById(icons,hover)??src;
  const pressedSrc=iconById(icons,pressed)??hoverSrc;
  return '<span class="'+kind+' '+kind+'-custom nv-icon-states">'+
    '<img class="nv-state-normal" src="'+escapeAttribute(src)+'" draggable="false" alt=""/>'+
    '<img class="nv-state-hover" src="'+escapeAttribute(hoverSrc)+'" draggable="false" alt=""/>'+
    '<img class="nv-state-press" src="'+escapeAttribute(pressedSrc)+'" draggable="false" alt=""/>'+
  '</span>';
}

/** Source d'icône recadrée sur son contenu visible (si `enabled`) ; en attendant le recadrage, l'image d'origine est utilisée. */
function useTrimmed(src:string|undefined,enabled:boolean){
  const [out,setOut]=useState<{from:string;to:string}|null>(null);
  useEffect(()=>{
    if(!enabled||!src)return;
    let live=true;
    void trimIcon(src).then(to=>{if(live)setOut({from:src,to});});
    return ()=>{live=false;};
  },[src,enabled]);
  return enabled&&src&&out?.from===src?out.to:src;
}
const contentZoomCache=new Map<string,number>();
/**
 * Zoom de compensation des marges transparentes d'une icône PNG : mesuré une
 * fois par source (puis servi par le cache, y compris dès le premier rendu),
 * il amène le dessin visible à la même grosseur que les icônes plein cadre,
 * sans que l'auteur ait à ajuster chaque icône à la main. Ne s'applique que
 * si `enabled` (aucun zoom manuel/auto déjà réglé sur le bouton).
 */
function useContentZoom(src:string|undefined,enabled:boolean){
  const [out,setOut]=useState<{from:string;to:number}|null>(null);
  useEffect(()=>{
    if(!enabled||!src||contentZoomCache.has(src))return;
    let live=true;
    void measureIconFill(src).then(fill=>{
      const z=contentZoomForFill(fill);
      contentZoomCache.set(src,z);
      if(live)setOut({from:src,to:z});
    });
    return ()=>{live=false;};
  },[src,enabled]);
  if(!enabled||!src)return undefined;
  const cached=contentZoomCache.get(src);
  if(cached!==undefined)return cached;
  return out?.from===src?out.to:undefined;
}
export function IconStateVisual({icons,normal,hover,pressed,size,zoom=1,trim=false}:{icons:CustomIcon[];normal?:string;hover?:string;pressed?:string;size:number;zoom?:number;trim?:boolean}) {
  const rawMain=iconById(icons,normal),rawHover=iconById(icons,hover),rawPress=iconById(icons,pressed);
  const main=useTrimmed(rawMain,trim),hov=useTrimmed(rawHover,trim),prs=useTrimmed(rawPress,trim);
  // Sans réglage de zoom propre au bouton, les marges transparentes de chaque
  // PNG sont compensées automatiquement (par état : normal, survol, pressé) pour
  // que toutes les icônes de la barre aient la même grosseur visuelle. Un zoom
  // déjà réglé (à la main ou par l'ajustement automatique de l'éditeur) prime.
  const normalize=zoom===1;
  const hovSrc=hov??main,prsSrc=prs??hovSrc;
  const zMain=useContentZoom(main,normalize),zHov=useContentZoom(hovSrc,normalize),zPrs=useContentZoom(prsSrc,normalize);
  const fit=(z?:number)=>z&&z!==1?{transform:'scale('+z+')'}:undefined;
  if(!main)return null;
  return <span className="nv-icon-states nv-bar-png" style={{width:size,height:size,...(zoom!==1?{transform:'scale('+zoom+')'}:{})}}>
    <img alt="" draggable={false} className="nv-state-normal" src={main} style={fit(zMain)}/>
    <img alt="" draggable={false} className="nv-state-hover" src={hovSrc} style={fit(zHov)}/>
    <img alt="" draggable={false} className="nv-state-press" src={prsSrc} style={fit(zPrs)}/>
  </span>;
}

export function videoMarkerHtml(h:Hotspot,width:number,height:number):string {
  const source=h.videoDataUrl||h.videoUrl;
  const matrix=perspectiveMatrix(h.frameCorners??defaultFrameCorners(),width,height);
  if(!source)return '<span class="nv-frame-host nv-frame-placeholder">＋ Ajouter une vidéo</span>';
  const loop=h.videoLoop!==false?' loop':'';
  const autoplay=h.videoAutoplay!==false?' autoplay':'';
  return '<span class="nv-frame-host nv-tv-marker"><video class="nv-frame-video" src="'+escapeAttribute(source)+
    '" playsinline muted preload="metadata"'+loop+autoplay+' style="transform:'+matrix+'"></video>'+
    '<span class="nv-tv-play">▶</span></span>';
}

export function SceneAudio({scene,paused=false}:{scene:Scene;paused?:boolean}) {
  const audio=useRef<HTMLAudioElement>(null);
  const [needsGesture,setNeedsGesture]=useState(false);
  const [muted,setMuted]=useState(false);
  const src=scene.audioDataUrl||scene.audioUrl;
  useEffect(()=>{
    const el=audio.current;
    if(!el||!src||scene.audioEnabled===false)return;
    el.volume=(scene.audioVolume??50)/100;
    el.muted=muted;
    if(paused){el.pause();return;}
    let disposed=false;
    el.play().then(()=>{if(!disposed)setNeedsGesture(false);}).catch(()=>{if(!disposed)setNeedsGesture(true);});
    return ()=>{disposed=true;el.pause();};
  },[scene.id,src,scene.audioEnabled,scene.audioVolume,paused,muted]);
  if(!src || scene.audioEnabled===false)return null;
  return <div className="nv-audio-layer">
    <audio ref={audio} src={src} loop={scene.audioLoop!==false} preload="auto"/>
    {needsGesture?
      <button type="button" className="nv-audio-start" onClick={()=>{audio.current?.play().then(()=>setNeedsGesture(false)).catch(()=>setNeedsGesture(true));}}>
        <Volume2 size={16}/> Activer le son
      </button>:
      <button type="button" className="nv-audio-mute" title={muted?'Réactiver le son':'Couper le son'} onClick={()=>{
        setMuted(value=>!value);
      }}>{muted?<VolumeX size={16}/>:<Volume2 size={16}/>}</button>}
  </div>;
}


/** Point (écran) où l'on a cliqué pour ouvrir la photo / vidéo : l'image « vient » de là vers le plein écran. */
export type ZoomOrigin={x:number;y:number;immersive?:import('./immersiveZoom').ImmersiveOrigin};
/**
 * Animation d'ouverture/fermeture : la photo ou la vidéo part de l'endroit cliqué, grossit progressivement
 * jusqu'au plein écran avec un fondu, et refait le trajet inverse à la fermeture.
 * Désactivée si `enabled` est faux (option « fondu » du cadre décochée).
 */
/** `animation` : effet choisi par l'auteur (réglage général ou du point). « fade » / absent = zoom depuis l'icône (historique). */
export function useZoomTransition(origin:ZoomOrigin|null|undefined,enabled:boolean,onClose:()=>void,animation?:string){
  const custom=!!animation&&animation!=='fade';
  const overlay=useRef<HTMLDivElement>(null);
  const body=useRef<HTMLElement>(null);
  const [closing,setClosing]=useState(false);
  useLayoutEffect(()=>{
    const o=overlay.current,b=body.current;
    if(!o||!b)return;
    const r=o.getBoundingClientRect();
    const dx=origin?origin.x-(r.left+r.width/2):0;
    const dy=origin?origin.y-(r.top+r.height/2):0;
    b.style.setProperty('--zx',Math.round(dx)+'px');
    b.style.setProperty('--zy',Math.round(dy)+'px');
    b.style.setProperty('--zs',origin?'.14':'.6');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);
  const requestClose=()=>{
    if(!enabled){onClose();return;}
    if(closing)return;
    setClosing(true);
    window.setTimeout(onClose,320);
  };
  return {overlay,body:body as RefObject<never>,requestClose,
    overlayClass:enabled?(closing?' nv-backdrop-out':' nv-backdrop-in'):'',
    bodyClass:enabled?(closing?' nv-zoom-out':(custom?'':' nv-zoom-in')):'',
    anim:custom?animation:undefined};
}

const LOUPE_MAX=8;
/**
 * Loupe : zoom et déplacement dans une image agrandie (cartes, plans, affiches…).
 * Boutons + / − / retour, molette (centrée sur le curseur), glisser pour se déplacer, pincement à deux doigts, double-clic.
 */
type LoupeProps={src:string;alt:string;frameStyle:ImageFrameStyle};
/** Les affiches très verticales ont besoin d'une surface de lecture, pas
 * d'un zoom découpé dans la petite vignette initiale. */
function ImageLoupe(props:LoupeProps){
  const [dimensions,setDimensions]=useState<{src:string;width:number;height:number}|null>(null);
  useEffect(()=>{
    let live=true;
    const image=new Image();
    const read=()=>{if(live&&image.naturalWidth&&image.naturalHeight)setDimensions({src:props.src,width:image.naturalWidth,height:image.naturalHeight});};
    image.onload=read;image.src=props.src;if(image.complete)read();
    return()=>{live=false;image.onload=null;};
  },[props.src]);
  const d=dimensions?.src===props.src?dimensions:null;
  if(d&&d.height/d.width>=1.8)return <TallImageLoupe key={props.src} {...props} ratio={d.width/d.height}/>;
  return <StandardImageLoupe key={props.src} {...props}/>;
}
function TallImageLoupe({src,alt,frameStyle,ratio}:LoupeProps&{ratio:number}){
  const view=useRef<HTMLDivElement>(null);
  const image=useRef<HTMLImageElement>(null);
  const [space,setSpace]=useState({w:0,h:0});
  // 'lecture' remplit l'espace en largeur ; 'entière' affiche tout le roll-up.
  const [mode,setMode]=useState<'lecture'|'entiere'>('lecture');
  const [zoom,setZoom]=useState(1);
  const [pending,setPending]=useState<{x:number;y:number}|null>(null);
  useLayoutEffect(()=>{
    const el=view.current;if(!el)return;
    const read=()=>setSpace({w:Math.max(1,el.clientWidth-16),h:Math.max(1,el.clientHeight-12)});
    read();const observer=new ResizeObserver(read);observer.observe(el);return()=>observer.disconnect();
  },[]);
  const readingWidth=Math.min(740,space.w);
  const fitWidth=Math.min(space.w,space.h*ratio);
  const width=Math.max(1,(mode==='lecture'?readingWidth:fitWidth)*zoom);
  useLayoutEffect(()=>{
    if(!pending||!view.current)return;
    const el=view.current;
    el.scrollLeft=pending.x*width-el.clientWidth/2;
    el.scrollTop=pending.y*width/ratio-el.clientHeight/2;
    setPending(null);
  },[width,pending,ratio]);
  const reset=(next:'lecture'|'entiere')=>{
    setMode(next);setZoom(1);setPending(null);
    const el=view.current;if(el){el.scrollTop=0;el.scrollLeft=0;}
  };
  const zoomBy=(factor:number)=>{
    const el=view.current,im=image.current;
    if(!el||!im)return;
    const r=el.getBoundingClientRect(),ir=im.getBoundingClientRect();
    const x=Math.max(0,Math.min(1,(r.left+r.width/2-ir.left)/Math.max(1,ir.width)));
    const y=Math.max(0,Math.min(1,(r.top+r.height/2-ir.top)/Math.max(1,ir.height)));
    const next=Math.max(1,Math.min(LOUPE_MAX,zoom*factor));
    if(mode==='entiere'&&factor>1){reset('lecture');return;}
    if(mode==='lecture'&&factor<1&&zoom===1){reset('entiere');return;}
    if(next===zoom)return;
    setPending({x,y});setZoom(next);
  };
  return <div className="nv-tall-photo">
    <div className="nv-tall-photo-scroll" ref={view} tabIndex={0} role="region" aria-label="Affiche à parcourir" onDoubleClick={()=>reset(mode==='lecture'?'entiere':'lecture')}>
      <img ref={image} className={('nv-photo-frame nv-photo-frame-'+frameStyle).trim()} src={src} alt={alt} draggable={false} style={{width:space.w?width:undefined}}/>
    </div>
    {mode==='lecture'&&<small className="nv-tall-photo-hint">↓ Faire défiler pour lire la suite</small>}
    <div className="nv-tall-photo-controls" role="group" aria-label="Loupe">
      <button type="button" className="nv-loupe-btn" aria-label="Agrandir" title="Agrandir" disabled={mode==='lecture'&&zoom>=LOUPE_MAX} onClick={()=>zoomBy(1.35)}><ZoomIn size={22}/></button>
      <button type="button" className="nv-loupe-btn" aria-label="Réduire" title="Réduire" disabled={mode==='entiere'} onClick={()=>zoomBy(1/1.35)}><ZoomOut size={22}/></button>
      <button type="button" className="nv-tall-mode" onClick={()=>reset(mode==='lecture'?'entiere':'lecture')}><RotateCcw size={18}/>{mode==='lecture'?'Vue entière':'Lire en grand'}</button>
    </div>
  </div>;
}
function StandardImageLoupe({src,alt,frameStyle}:LoupeProps){
  const [t,setT]=useState({s:1,x:0,y:0});
  const view=useRef<HTMLDivElement>(null);
  const tRef=useRef(t);tRef.current=t;
  const pointers=useRef(new Map<number,{x:number;y:number}>());
  const drag=useRef<{x:number;y:number;tx:number;ty:number}|null>(null);
  const pinch=useRef<{d:number;s:number}|null>(null);
  const limit=(s:number,x:number,y:number)=>{
    const el=view.current;const w=el?.clientWidth??0,h=el?.clientHeight??0;
    const mx=Math.max(0,(s-1)*w/2),my=Math.max(0,(s-1)*h/2);
    return {s,x:Math.max(-mx,Math.min(mx,x)),y:Math.max(-my,Math.min(my,y))};
  };
  /** Zoom d'un facteur, autour du point (px, py) mesuré depuis le centre de l'image. */
  const zoomBy=(factor:number,px=0,py=0)=>setT(cur=>{
    const s=Math.max(1,Math.min(LOUPE_MAX,cur.s*factor));
    if(s===1)return {s:1,x:0,y:0};
    const k=s/cur.s;
    return limit(s,px-(px-cur.x)*k,py-(py-cur.y)*k);
  });
  const fromCenter=(clientX:number,clientY:number)=>{
    const r=view.current!.getBoundingClientRect();
    return {x:clientX-(r.left+r.width/2),y:clientY-(r.top+r.height/2)};
  };
  useEffect(()=>{
    const el=view.current;if(!el)return;
    const onWheel=(e:WheelEvent)=>{e.preventDefault();const p=fromCenter(e.clientX,e.clientY);zoomBy(e.deltaY<0?1.2:1/1.2,p.x,p.y);};
    el.addEventListener('wheel',onWheel,{passive:false});
    return ()=>el.removeEventListener('wheel',onWheel);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);
  const down=(e:React.PointerEvent)=>{
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pointers.current.size===2){
      const [a,b]=[...pointers.current.values()];
      pinch.current={d:Math.hypot(a.x-b.x,a.y-b.y)||1,s:tRef.current.s};drag.current=null;
    }else drag.current={x:e.clientX,y:e.clientY,tx:tRef.current.x,ty:tRef.current.y};
  };
  const move=(e:React.PointerEvent)=>{
    if(!pointers.current.has(e.pointerId))return;
    pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pointers.current.size>=2&&pinch.current){
      const [a,b]=[...pointers.current.values()];
      const d=Math.hypot(a.x-b.x,a.y-b.y)||1;
      const p=fromCenter((a.x+b.x)/2,(a.y+b.y)/2);
      const target=Math.max(1,Math.min(LOUPE_MAX,pinch.current.s*d/pinch.current.d));
      zoomBy(target/tRef.current.s,p.x,p.y);
    }else if(drag.current&&tRef.current.s>1){
      const dx=e.clientX-drag.current.x,dy=e.clientY-drag.current.y;
      setT(cur=>limit(cur.s,drag.current!.tx+dx,drag.current!.ty+dy));
    }
  };
  const up=(e:React.PointerEvent)=>{pointers.current.delete(e.pointerId);if(pointers.current.size<2)pinch.current=null;if(!pointers.current.size)drag.current=null;};
  const dbl=(e:React.MouseEvent)=>{const p=fromCenter(e.clientX,e.clientY);if(tRef.current.s>1)setT({s:1,x:0,y:0});else zoomBy(2.5,p.x,p.y);};
  const zoomed=t.s>1;
  return <>
    <div ref={view} className={'nv-zoom-view'+(zoomed?' is-zoomed':'')} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onDoubleClick={dbl}>
      <img className={('nv-photo-frame nv-photo-frame-'+frameStyle).trim()} src={src} alt={alt} draggable={false} style={{transform:'translate('+t.x.toFixed(1)+'px,'+t.y.toFixed(1)+'px) scale('+t.s.toFixed(3)+')'}}/>
    </div>
    <div className="nv-loupe-tools" role="group" aria-label="Loupe">
      <button type="button" className="nv-loupe-btn" aria-label="Agrandir" title="Agrandir (ou molette, ou double-clic)" disabled={t.s>=LOUPE_MAX} onClick={()=>zoomBy(1.6)}><ZoomIn size={22}/></button>
      <button type="button" className="nv-loupe-btn" aria-label="Réduire" title="Réduire" disabled={!zoomed} onClick={()=>zoomBy(1/1.6)}><ZoomOut size={22}/></button>
      <button type="button" className="nv-loupe-btn" aria-label="Taille d’origine" title="Revenir à la taille d’origine" disabled={!zoomed} onClick={()=>setT({s:1,x:0,y:0})}><RotateCcw size={20}/></button>
      {zoomed&&<span className="nv-loupe-level" aria-live="polite">×{t.s.toFixed(1).replace('.',',')}</span>}
    </div>
  </>;
}

/** Bouton « Télécharger » posé sous la photo ou la vidéo agrandie. */
export function DownloadButton({source,title,kind}:{source:string;title:string;kind:'photo'|'video'}){
  const [busy,setBusy]=useState(false);
  return <button type="button" className="nv-media-download" disabled={busy} aria-label={kind==='video'?'Télécharger la vidéo':'Télécharger la photo'}
    onClick={e=>{e.stopPropagation();setBusy(true);void downloadMediaFile(source,title,kind).finally(()=>setBusy(false));}}>
    <Download size={18}/><span>{busy?'Téléchargement…':'Télécharger'}</span>
  </button>;
}
export function ZoomImage({src,alt,origin,animate,variant,frameStyle='none',animation,closeShiftY,onClose,canDownload,altSrc,openLabel,closeLabel}:{canDownload?:boolean;closeShiftY?:number;animation?:string;frameStyle?:ImageFrameStyle;src:string;alt:string;origin?:ZoomOrigin|null;animate:boolean;variant:'studio'|'tour';onClose:()=>void;altSrc?:string;openLabel?:string;closeLabel?:string}) {
  const z=useZoomTransition(origin,animate,onClose,animation);
  // Bascule entre la photo principale et la photo alternative (ex. panneau fermé / ouvert) : un seul bouton, en haut de la photo.
  const [showAlt,setShowAlt]=useState(false);
  useEffect(()=>{setShowAlt(false);},[src,altSrc]);
  const shownSrc=showAlt&&altSrc?altSrc:src;
  // La croix est collée au coin supérieur droit de l'image (et suit son animation), pas au coin de l'écran.
  const wrap=(close:ReactNode)=><div ref={z.body as never} data-win-anim={z.anim} className={('nv-zoom-wrap'+z.bodyClass).trim()} style={closeShiftY?{'--nv-close-dy':closeShiftY+'px'} as React.CSSProperties:undefined} onClick={e=>e.stopPropagation()}>
    <ImageLoupe src={shownSrc} alt={alt} frameStyle={frameStyle}/>
    {altSrc&&<button type="button" className="nv-photo-toggle" aria-pressed={showAlt} onClick={()=>setShowAlt(v=>!v)}>{showAlt?(closeLabel?.trim()||'Fermer'):(openLabel?.trim()||'Ouvrir')}</button>}
    {close}
    {canDownload&&<DownloadButton source={shownSrc} title={alt} kind="photo"/>}
  </div>;
  if(variant==='tour')return <div ref={z.overlay} className={'tour-image-viewer'+z.overlayClass} onClick={z.requestClose}>
    {wrap(<button className="tour-close-image" onClick={z.requestClose} type="button" aria-label="Fermer"><X/></button>)}
  </div>;
  return <div ref={z.overlay} className={'image-lightbox'+z.overlayClass} onClick={z.requestClose}>
    {wrap(<button type="button" aria-label="Fermer l'image" className="lightbox-close" onClick={z.requestClose}><XMark/></button>)}
  </div>;
}

export function VideoPopup({hotspot,onClose,origin,animation,canDownload}:{canDownload?:boolean;animation?:string;hotspot:Hotspot;onClose:()=>void;origin?:ZoomOrigin|null}) {
  const ref=useRef<HTMLVideoElement>(null);
  const z=useZoomTransition(origin,hotspot.fadeOnClick!==false,onClose,animation);
  const [blocked,setBlocked]=useState(false);
  const url=hotspot.videoDataUrl||hotspot.videoUrl;
  const embed=!url?hotspot.videoEmbed:undefined;
  useEffect(()=>{
    const el=ref.current;
    if(!el)return;
    let live=true;
    const vol=Math.max(0,Math.min(100,hotspot.videoVolume??100));
    el.volume=vol/100;
    el.muted=getPrefs().sound==='off'||vol===0;
    el.play().then(()=>{if(live)setBlocked(false);}).catch(()=>{if(live)setBlocked(true);});
    return ()=>{live=false;el.pause();};
  },[url,hotspot.videoVolume]);
  if(!url&&!embed)return null;
  return <div ref={z.overlay} className={'nv-video-overlay'+z.overlayClass} onClick={z.requestClose} role="presentation">
    <section ref={z.body} data-win-anim={z.anim} className={'nv-video-dialog'+z.bodyClass} onClick={e=>e.stopPropagation()} aria-label={'Vidéo : '+hotspot.title}>
      <button type="button" onClick={z.requestClose} className="nv-video-close" aria-label="Fermer la vidéo"><X size={24}/></button>
      {embed?<><iframe className="nv-video-embed" src={embed} title={hotspot.title} allow="autoplay; fullscreen; encrypted-media" allowFullScreen referrerPolicy="no-referrer"/><a className="nv-video-open" href={embed} target="_blank" rel="noopener noreferrer">Ouvrir dans un nouvel onglet</a></>
        :<video ref={ref} src={url} controls playsInline loop={hotspot.videoLoop!==false} preload="metadata"/>}
      {blocked&&<button type="button" className="nv-video-start" onClick={()=>{
        const el=ref.current;if(!el)return;
        el.muted=(hotspot.videoVolume??100)===0;
        el.play().then(()=>setBlocked(false)).catch(()=>setBlocked(true));
      }}><Play size={20}/> Lancer la vidéo avec le son</button>}
      {canDownload&&url&&<DownloadButton source={url} title={hotspot.title} kind="video"/>}
      <div className="nv-video-caption">{hotspot.title}</div>
    </section>
  </div>;
}
