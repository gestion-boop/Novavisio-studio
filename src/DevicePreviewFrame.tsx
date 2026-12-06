import {useCallback,useLayoutEffect,useRef,useState,type CSSProperties} from 'react';
import {DEVICE_PREVIEW_EVENT,previewDevices,type DevicePreviewData,type PreviewDevice} from './devicePreview';
import './devicePreview.css';

const previewSource='./visitor.html?studio_preview=1';

export function DevicePreviewFrame({device,data}:{device:Exclude<PreviewDevice,'desktop'>;data:DevicePreviewData}){
  const viewport=useRef<HTMLDivElement>(null);
  const frame=useRef<HTMLIFrameElement>(null);
  const [size,setSize]=useState({width:0,height:0});
  const lastSent=useRef<DevicePreviewData>();
  const [failed,setFailed]=useState(false);
  const {label,width,height}=previewDevices[device];
  const scale=Math.min(1,size.width/width,size.height/height);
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
  useLayoutEffect(()=>{if(lastSent.current)send();},[send]);
  return <section className="nv-device-preview" aria-label={'Aperçu de la visite · '+label}>
    <p className="nv-device-preview-label">{label} · {width} × {height}</p>
    <div className="nv-device-preview-viewport" ref={viewport}>
      <div className="nv-device-preview-shell" style={{width:width*scale,height:height*scale}}>
        <iframe ref={frame} src={previewSource} title={'Visite 360° · '+label}
          width={width} height={height} onLoad={()=>{lastSent.current=undefined;send();}} onError={()=>setFailed(true)}
          style={{'--nv-device-scale':scale} as CSSProperties}
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads"
          allow="autoplay; fullscreen" allowFullScreen/>
      </div>
      {failed&&<p className="nv-device-preview-error" role="status">Impossible de charger l’aperçu. Revenez en mode Éditer, puis réessayez.</p>}
    </div>
  </section>;
}
