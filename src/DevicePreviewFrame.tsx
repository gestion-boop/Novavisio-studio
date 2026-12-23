import {retainPanoramaPreview} from './panoPreview';
import {Share2} from 'lucide-react';
import {useCallback,useLayoutEffect,useRef,useState,type CSSProperties,type Ref,type ReactNode} from 'react';
import {DEVICE_PREVIEW_EVENT,DEVICE_PREVIEW_EXIT,DEVICE_PREVIEW_VIEW,DEVICE_PREVIEW_PICK,DEVICE_PREVIEW_SELECT,DEVICE_PREVIEW_JUMP,isPreviewView,isPreviewPick,isPreviewSelect,previewDevices,type PreviewView,type PreviewPick,type PreviewSelect,type PreviewJump,type DevicePreviewData,type PreviewDevice} from './devicePreview';
import './devicePreview.css';

const previewSource='./visitor.html?studio_preview=1';

export function DevicePreviewFrame({device,data,onView,onExit,onShare,onEscape,exitRef,deviceControls,tools,panel,onPick,onSelect,jumpSignal}:{device:PreviewDevice;data:DevicePreviewData;onView?:(view:PreviewView)=>void;onExit?:()=>void;onShare?:()=>void;onEscape?:()=>void;exitRef?:Ref<HTMLButtonElement>;deviceControls?:ReactNode;tools?:ReactNode;panel?:ReactNode;onPick?:(pick:PreviewPick)=>void;onSelect?:(sel:PreviewSelect)=>void;jumpSignal?:{jump:PreviewJump;nonce:number}|null}){
  const desktop=device==='desktop';
  const viewport=useRef<HTMLDivElement>(null);
  const frame=useRef<HTMLIFrameElement>(null);
  const dock=useRef<HTMLElement>(null);
  const [size,setSize]=useState({width:0,height:0});
  const lastSent=useRef<DevicePreviewData>();
  useLayoutEffect(()=>data.initialPreview?.url?retainPanoramaPreview(data.initialPreview.url):undefined,[data.initialPreview?.url]);
  const [failed,setFailed]=useState(false);
  const {label,width,height}=desktop?{label:'Ordinateur',width:1,height:1}:previewDevices[device];
  const scale=Math.min(1,Math.max(0,size.width-20)/width,Math.max(0,size.height-20)/height);
  const syncDockSpace=useCallback(()=>{
    const iframe=frame.current;
    try{
      if(!iframe||iframe.contentWindow?.location.href!==new URL(previewSource,document.baseURI).href)return;
      const root=iframe.contentDocument?.documentElement;
      if(!root)return;
      root.toggleAttribute('data-nv-studio-desktop-preview',desktop);
      if(desktop)root.style.setProperty('--nv-studio-dock-space',(dock.current?.offsetHeight??0)+'px');
      else root.style.removeProperty('--nv-studio-dock-space');
    }catch{/* An externally navigated frame cannot be styled by Studio. */}
  },[desktop]);
  useLayoutEffect(()=>{
    const footer=dock.current;
    if(!footer)return;
    syncDockSpace();
    const observer=new ResizeObserver(syncDockSpace);
    observer.observe(footer);
    return ()=>observer.disconnect();
  },[syncDockSpace]);
  const send=useCallback(()=>{
    const target=frame.current?.contentWindow;
    try{
      // Do not hand over the unsaved draft if a visitor link has navigated the frame elsewhere.
      if(!target||target.location.href!==new URL(previewSource,document.baseURI).href||lastSent.current===data)return;
      // A same-origin event avoids copying the draft's panorama buffers into a second heap.
      target.dispatchEvent(new CustomEvent<DevicePreviewData>(DEVICE_PREVIEW_EVENT,{detail:data}));
      lastSent.current=data;
      setFailed(false);
    }catch{setFailed(true);}
  },[data]);
  useLayoutEffect(()=>{
    const el=viewport.current;
    if(!el)return;
    const measure=()=>setSize({width:el.clientWidth,height:el.clientHeight});
    measure();
    const observer=new ResizeObserver(measure);
    observer.observe(el);
    return ()=>observer.disconnect();
  },[]);
  useLayoutEffect(()=>{
    const iframe=frame.current;if(!iframe)return;
    const receive=(event:Event)=>{
      try{
        if(iframe.contentWindow?.location.href!==new URL(previewSource,document.baseURI).href)return;
        const view=(event as CustomEvent<unknown>).detail;
        if(isPreviewView(view))onView?.(view);
      }catch{/* Aucun état importé depuis une page externe. */}
    };
    const receivePick=(event:Event)=>{
      try{
        if(iframe.contentWindow?.location.href!==new URL(previewSource,document.baseURI).href)return;
        const pick=(event as CustomEvent<unknown>).detail;
        if(isPreviewPick(pick))onPick?.(pick);
      }catch{/* La visite ne transmet que depuis le lecteur Studio. */}
    };
    const receiveSelect=(event:Event)=>{
      try{
        if(iframe.contentWindow?.location.href!==new URL(previewSource,document.baseURI).href)return;
        const sel=(event as CustomEvent<unknown>).detail;
        if(isPreviewSelect(sel))onSelect?.(sel);
      }catch{/* La visite ne transmet que depuis le lecteur Studio. */}
    };
    iframe.addEventListener(DEVICE_PREVIEW_VIEW,receive);
    iframe.addEventListener(DEVICE_PREVIEW_PICK,receivePick);
    iframe.addEventListener(DEVICE_PREVIEW_SELECT,receiveSelect);
    return ()=>{iframe.removeEventListener(DEVICE_PREVIEW_VIEW,receive);iframe.removeEventListener(DEVICE_PREVIEW_PICK,receivePick);iframe.removeEventListener(DEVICE_PREVIEW_SELECT,receiveSelect);};
  },[onView,onPick,onSelect]);
  // Ordre « aller à la destination de cette sphère » vers la visite.
  const jumpNonce=jumpSignal?.nonce;
  useLayoutEffect(()=>{
    if(!jumpSignal)return;
    const target=frame.current?.contentWindow;
    try{
      if(!target||target.location.href!==new URL(previewSource,document.baseURI).href)return;
      target.dispatchEvent(new CustomEvent<PreviewJump>(DEVICE_PREVIEW_JUMP,{detail:jumpSignal.jump}));
    }catch{/* La visite ne reçoit que depuis le lecteur Studio. */}
  },[jumpNonce]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(()=>{if(lastSent.current)send();},[send]);
  useLayoutEffect(()=>{
    if(!onEscape)return;
    const escape=(event:MessageEvent)=>{
      if(event.origin===location.origin&&event.source===frame.current?.contentWindow&&event.data===DEVICE_PREVIEW_EXIT)onEscape();
    };
    window.addEventListener('message',escape);
    return ()=>window.removeEventListener('message',escape);
  },[onEscape]);
  return <section className={'nv-device-preview'+(desktop?' nv-device-preview-full':'')+(panel?' nv-device-preview-panel-open':'')} aria-label={'Aperçu de la visite · '+label}>
    <div className="nv-preview-stage">
    <div className="nv-device-preview-viewport" ref={viewport}>
      <div className="nv-device-preview-shell" style={desktop?undefined:{width:width*scale,height:height*scale}}>
        <iframe ref={frame} src={previewSource} title={'Visite 360° · '+label}
          width={desktop?'100%':width} height={desktop?'100%':height} onLoad={()=>{lastSent.current=undefined;syncDockSpace();send();}} onError={()=>setFailed(true)}
          style={{'--nv-device-scale':desktop?1:scale} as CSSProperties}
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads"
          allow="autoplay; fullscreen" allowFullScreen/>
      </div>
      {failed&&<p className="nv-device-preview-error" role="status">Impossible de charger l’aperçu. Revenez en mode Éditer, puis réessayez.</p>}
    </div>
    {panel}
    </div>
    <footer className="nv-preview-dock" ref={dock}>
      <div className="nv-preview-footer">
        {tools}
        {deviceControls}
        <button ref={exitRef} type="button" className="nv-preview-exit nv-no-fx" onClick={onExit}
          aria-label="Éditer : revenir à l’éditeur" aria-keyshortcuts="Escape" title="Revenir à l’éditeur">↩ <span>Éditer</span></button>
        {onShare&&<button type="button" className="nv-preview-share nv-no-fx" onClick={onShare}
          aria-label="Partager la visite" aria-haspopup="dialog" title="Partager la visite"><Share2 size={18} aria-hidden="true"/></button>}
      </div>
    </footer>
  </section>;
}
