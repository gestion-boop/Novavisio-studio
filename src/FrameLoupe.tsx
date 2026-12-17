import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import type {PointerEvent as RPointerEvent,KeyboardEvent as RKeyboardEvent} from 'react';
import type {Hotspot,FrameSphericalCorners} from './storage';
import {FRAME_KEYS,frameWorldCorners,type FrameKey} from './sphericalFrame';

/**
 * « Zoom de précision » : une vraie loupe sur le panorama (projection rectilinéaire comme la vue 3D),
 * avec les 4 coins du cadre déplaçables directement dessus. Les coins restent des coordonnées sphériques :
 * ce que l'on voit ici est exactement ce qui sera posé sur le panorama.
 */
const W=330,H=230;
/** Demande d'ouverture immédiate en plein écran pour un cadre (juste après la pose d'une incrustation). */
let pendingFull:string|null=null;
export function requestLoupeFull(id:string){pendingFull=id;window.dispatchEvent(new CustomEvent('nv-loupe-full',{detail:{id}}));}
const ORDER:FrameKey[]=['tl','tr','br','bl'];
const LABEL:Record<FrameKey,string>={tl:'haut gauche',tr:'haut droit',br:'bas droit',bl:'bas gauche'};
/** Ordre visuel de la grille 2×2 des coins (étape 1 du panneau) : haut gauche, haut droit, bas gauche, bas droit. */
const GRID:FrameKey[]=['tl','tr','bl','br'];
const cap=(s:string)=>s.charAt(0).toUpperCase()+s.slice(1);
/** Petit crochet qui dessine le coin concerné dans chaque bouton de la grille. */
function CornerMark({k}:{k:FrameKey}){
  const d={tl:'M2 10V4Q2 2 4 2H10',tr:'M14 10V4Q14 2 12 2H6',br:'M14 6V12Q14 14 12 14H6',bl:'M2 6V12Q2 14 4 14H10'}[k];
  return <svg className="nv-loupe-corner-mark" viewBox="0 0 16 16" aria-hidden="true"><path d={d} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>;
}
const ZOOMS=[1,2,3,4];
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));

type Basis={f:number;fw:[number,number,number];rt:[number,number,number];up:[number,number,number]};
function basis(cy:number,cp:number,fov:number):Basis{
  const f=(W/2)/Math.tan(fov/2);
  const sy=Math.sin(cy),cyy=Math.cos(cy),sp=Math.sin(cp),cpp=Math.cos(cp);
  return {f,fw:[sy*cpp,sp,cyy*cpp],rt:[cyy,0,-sy],up:[-sy*sp,cpp,-cyy*sp]};
}
/** yaw/pitch -> pixel de la loupe (null si derrière la caméra). */
function project(b:Basis,yaw:number,pitch:number):[number,number]|null{
  const d:[number,number,number]=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)];
  const z=d[0]*b.fw[0]+d[1]*b.fw[1]+d[2]*b.fw[2];
  if(z<=0.02)return null;
  const x=d[0]*b.rt[0]+d[1]*b.rt[1]+d[2]*b.rt[2];
  const y=d[0]*b.up[0]+d[1]*b.up[1]+d[2]*b.up[2];
  return [W/2+b.f*x/z,H/2-b.f*y/z];
}
/** pixel de la loupe -> yaw/pitch. */
function unproject(b:Basis,px:number,py:number){
  const dx=px-W/2,dy=-(py-H/2);
  const r=[b.f*b.fw[0]+dx*b.rt[0]+dy*b.up[0],b.f*b.fw[1]+dx*b.rt[1]+dy*b.up[1],b.f*b.fw[2]+dx*b.rt[2]+dy*b.up[2]];
  const n=Math.hypot(r[0],r[1],r[2])||1;
  return {yaw:Math.atan2(r[0],r[2]),pitch:clamp(Math.asin(r[1]/n),-Math.PI/2+0.005,Math.PI/2-0.005)};
}
/** Angle de yaw le plus proche de `ref` (évite les sauts de 2π). */
const nearYaw=(yaw:number,ref:number)=>yaw+2*Math.PI*Math.round((ref-yaw)/(2*Math.PI));

function useSource(url:string){
  const [src,setSrc]=useState<{w:number;h:number;data:Uint8ClampedArray}|null>(null);
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    let dead=false;setSrc(null);setFailed(false);
    const img=new Image();img.crossOrigin='anonymous';
    img.onload=()=>{
      if(dead)return;
      try{
        const w=Math.min(4096,img.naturalWidth),h=Math.round(w*img.naturalHeight/img.naturalWidth);
        const c=document.createElement('canvas');c.width=w;c.height=h;
        const x=c.getContext('2d',{willReadFrequently:true})!;x.drawImage(img,0,0,w,h);
        setSrc({w,h,data:x.getImageData(0,0,w,h).data});
      }catch{setFailed(true);}
    };
    img.onerror=()=>{if(!dead)setFailed(true);};
    img.src=url;
    return ()=>{dead=true;};
  },[url]);
  return {src,failed};
}

export function FrameLoupe({hotspot,sceneUrl,onCorners,onShape,onFit,onAdjusting}:{
  hotspot:Hotspot;sceneUrl:string;onCorners:(corners:FrameSphericalCorners)=>void;onAdjusting?:(on:boolean)=>void;
  /** Découpe de l'écran : contour (yaw, pitch) de la partie visible ; undefined = pas de découpe. */
  onShape?:(shape:[number,number][]|undefined)=>void;
  /** Remet les coins au format réel du média (garde le bord gauche ou droit). */
  onFit?:(anchor:'left'|'right')=>void;
}){
  const {src,failed}=useSource(sceneUrl);
  const canvas=useRef<HTMLCanvasElement>(null);
  const savedCorners=useMemo(()=>frameWorldCorners(hotspot),[hotspot]);
  const [draftCorners,setDraftCorners]=useState<FrameSphericalCorners|null>(null);
  const [draftShape,setDraftShape]=useState<[number,number][]|null>(null);
  const corners=draftCorners??savedCorners;
  const gesture=useRef(false);
  const dirtyCorners=useRef<FrameSphericalCorners|null>(null);
  const dirtyShape=useRef<[number,number][]|null>(null);
  const [zoom,setZoom]=useState(1);
  const [active,setActive]=useState<FrameKey>('tl');
  const [guided,setGuided]=useState(false);
  const [snap,setSnap]=useState(false);
  const [fine,setFine]=useState(false);
  const [dragging,setDragging]=useState(false);
  const [snapped,setSnapped]=useState(false);
  const [hoverKey,setHoverKey]=useState<FrameKey|null>(null);
  // Mode « Contour de découpe » : points ajoutés en cliquant sur un bord, glissés, supprimés depuis la liste.
  const [mode,setMode]=useState<'corners'|'shape'>('corners');
  const [sel,setSel]=useState(0);
  const [hoverEdge,setHoverEdge]=useState<number|null>(null);
  const frozen=useRef<{yaw:number;pitch:number;fov:number}|null>(null);
  const grad=useRef<{m:Float32Array;k:number}|null>(null);
  const rootRef=useRef<HTMLDivElement>(null);
  const [wide,setWide]=useState(false);
  const [full,setFull]=useState(()=>{if(pendingFull===hotspot.id){pendingFull=null;return true;}return false;});
  useEffect(()=>{
    const on=(e:Event)=>{if((e as CustomEvent<{id:string}>).detail?.id===hotspot.id){pendingFull=null;setFull(true);}};
    window.addEventListener('nv-loupe-full',on);return()=>window.removeEventListener('nv-loupe-full',on);
  },[hotspot.id]);
  // Échelle réelle d'affichage de la loupe : les points et les traits gardent une taille d'écran constante, même en plein écran.
  const [ratio,setRatio]=useState(1);
  const stageRef=useRef<HTMLDivElement>(null);
  useEffect(()=>{if(!full)return;const onKey=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.stopPropagation();setFull(false);}};window.addEventListener('keydown',onKey,true);const prev=document.body.style.overflow;document.body.style.overflow='hidden';return ()=>{window.removeEventListener('keydown',onKey,true);document.body.style.overflow=prev;};},[full]);
  useEffect(()=>{const el=rootRef.current;if(!el||typeof ResizeObserver==='undefined')return;const ro=new ResizeObserver(([e])=>setWide(e.contentRect.width>=600));ro.observe(el);return ()=>ro.disconnect();},[full]);
  useEffect(()=>{const el=stageRef.current;if(!el||typeof ResizeObserver==='undefined')return;const ro=new ResizeObserver(([e])=>{const w=e.contentRect.width;if(w>0)setRatio(w/W);});ro.observe(el);return()=>ro.disconnect();},[full,mode]);
  const cornersRef=useRef(corners);cornersRef.current=corners;

  // Centre de la frame (moyenne) et champ de vision « cadre entier ».
  const geo=useMemo(()=>{
    const ref=corners[0].yaw;
    const ys=corners.map(c=>nearYaw(c.yaw,ref)),ps=corners.map(c=>c.pitch);
    const cy=ys.reduce((a,b)=>a+b,0)/4,cp=ps.reduce((a,b)=>a+b,0)/4;
    const span=Math.max((Math.max(...ys)-Math.min(...ys))*Math.cos(cp),Math.max(...ps)-Math.min(...ps),0.02);
    return {cy,cp,fit:clamp(span*2.1,0.12,1.1)};
  },[corners]);
  const idx=ORDER.indexOf(active);
  const activePt=corners[FRAME_KEYS.indexOf(active)];
  // Zoom > 1 : on suit le coin actif ; zoom 1 : le cadre entier. Figé pendant un glissement pour ne pas bouger sous le doigt.
  const view=useMemo(()=>{
    if(frozen.current&&dragging)return frozen.current;
    return zoom>1?{yaw:nearYaw(activePt.yaw,geo.cy),pitch:activePt.pitch}:{yaw:geo.cy,pitch:geo.cp};
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[zoom,active,geo,dragging,activePt.yaw,activePt.pitch]);
  const fov=frozen.current?.fov??clamp(geo.fit/(zoom>1?zoom*0.9:1),0.02,1.4);
  const b=useMemo(()=>basis(view.yaw,view.pitch,fov),[view.yaw,view.pitch,fov]);
  const viewRef=useRef(b);viewRef.current=b;

  // Rendu du fond : vrai panorama échantillonné (bilinéaire) à travers la même projection que la vue 3D.
  useEffect(()=>{
    const c=canvas.current;if(!c||!src)return;
    // The projected background stays frozen during a gesture; only SVG handles move.
    if(gesture.current)return;
    const sc=full?3:1.6,cw=Math.round(W*sc),ch=Math.round(H*sc);
    c.width=cw;c.height=ch;
    const ctx=c.getContext('2d')!;const out=ctx.createImageData(cw,ch);const o=out.data;
    const {w,h,data}=src;const g=new Float32Array(cw*ch);
    for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){
      const p=unproject(b,x/sc,y/sc);
      const u=((p.yaw/(2*Math.PI)+0.5)%1+1)%1*w-0.5,v=clamp((0.5-p.pitch/Math.PI)*h-0.5,0,h-1.001);
      const x0=Math.floor(u),y0=Math.floor(v),fx=u-x0,fy=v-y0;
      const xa=((x0%w)+w)%w,xb=(xa+1)%w,ya=y0,yb=Math.min(h-1,y0+1);
      const i=(y*cw+x)*4;
      for(let k=0;k<3;k++){
        const a=data[(ya*w+xa)*4+k],bb=data[(ya*w+xb)*4+k],cc=data[(yb*w+xa)*4+k],d=data[(yb*w+xb)*4+k];
        o[i+k]=a*(1-fx)*(1-fy)+bb*fx*(1-fy)+cc*(1-fx)*fy+d*fx*fy;
      }
      o[i+3]=255;g[y*cw+x]=0.299*o[i]+0.587*o[i+1]+0.114*o[i+2];
    }
    ctx.putImageData(out,0,0);
    // Gradient (Sobel simplifié) pour le magnétisme sur les bords : recalculé seulement au repos.
    const mag=new Float32Array(cw*ch),kk=sc;
    for(let y=1;y<ch-1;y++)for(let x=1;x<cw-1;x++){
      const gx=g[y*cw+x+1]-g[y*cw+x-1]+0.5*(g[(y-1)*cw+x+1]-g[(y-1)*cw+x-1]+g[(y+1)*cw+x+1]-g[(y+1)*cw+x-1]);
      const gy=g[(y+1)*cw+x]-g[(y-1)*cw+x]+0.5*(g[(y+1)*cw+x-1]-g[(y-1)*cw+x-1]+g[(y+1)*cw+x+1]-g[(y-1)*cw+x+1]);
      mag[y*cw+x]=Math.hypot(gx,gy)*kk;
    }
    grad.current={m:mag,k:kk};
  },[src,b,full,dragging]);

  const setCorner=useCallback((key:FrameKey,px:number,py:number,useSnap:boolean)=>{
    let x=clamp(px,0,W),y=clamp(py,0,H);
    const gr=grad.current,m=gr?.m,k=gr?.k??1,gw=Math.round(W*k),gh=Math.round(H*k);
    let isSnapped=false;
    if(useSnap&&m){
      let best=0,bx=x,by=y;
      for(let dy=-7;dy<=7;dy++)for(let dx=-7;dx<=7;dx++){
        const xx=Math.round((x+dx)*k),yy=Math.round((y+dy)*k);
        if(xx<1||yy<1||xx>=gw-1||yy>=gh-1)continue;
        const score=m[yy*gw+xx]-0.9*(dx*dx+dy*dy)/2;
        if(score>best){best=score;bx=x+dx;by=y+dy;}
      }
      // Seulement si un vrai bord est détecté : le calage reste léger, jamais brutal.
      if(best>38){x=x+(bx-x)*0.6;y=y+(by-y)*0.6;isSnapped=true;}
    }
    setSnapped(isSnapped);
    const p=unproject(viewRef.current,x,y);
    const next=cornersRef.current.map(c=>({...c})) as FrameSphericalCorners;
    next[FRAME_KEYS.indexOf(key)]={yaw:p.yaw,pitch:p.pitch};
    cornersRef.current=next;
    if(gesture.current){dirtyCorners.current=next;setDraftCorners(next);}else onCorners(next);
  },[onCorners]);

  const local=(e:{clientX:number;clientY:number;currentTarget:Element})=>{
    const r=(e.currentTarget as SVGSVGElement).getBoundingClientRect();
    return [(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height] as const;
  };
  const shapeNow=useMemo<[number,number][]>(()=>draftShape??(hotspot.frameShape&&hotspot.frameShape.length>=3?hotspot.frameShape:corners.map(c=>[c.yaw,c.pitch] as [number,number])),[draftShape,hotspot.frameShape,corners]);
  const shapeRef=useRef(shapeNow);shapeRef.current=shapeNow;
  const spts=useMemo(()=>shapeNow.map(([y,p])=>project(b,y,p)),[b,shapeNow]);
  const emitShape=(next:[number,number][])=>{shapeRef.current=next;if(gesture.current){dirtyShape.current=next;setDraftShape(next);}else onShape?.(next.length>=3?next:undefined);};
  const placeVertex=(i:number,px:number,py:number,useSnap:boolean)=>{
    let x=clamp(px,0,W),y=clamp(py,0,H);
    const gr=grad.current,m=gr?.m,k=gr?.k??1,gw=Math.round(W*k),gh=Math.round(H*k);
    let isSnapped=false;
    if(useSnap&&m){
      let best=0,bx=x,by=y;
      for(let dy=-7;dy<=7;dy++)for(let dx=-7;dx<=7;dx++){
        const xx=Math.round((x+dx)*k),yy=Math.round((y+dy)*k);
        if(xx<1||yy<1||xx>=gw-1||yy>=gh-1)continue;
        const score=m[yy*gw+xx]-0.9*(dx*dx+dy*dy)/2;
        if(score>best){best=score;bx=x+dx;by=y+dy;}
      }
      if(best>38){x=x+(bx-x)*0.6;y=y+(by-y)*0.6;isSnapped=true;}
    }
    setSnapped(isSnapped);
    const p=unproject(viewRef.current,x,y);
    const next=shapeRef.current.map(q=>[q[0],q[1]] as [number,number]);
    if(i<0||i>=next.length)return;
    next[i]=[p.yaw,p.pitch];
    emitShape(next);
  };
  /** Point du bord le plus proche de (x, y) en pixels de loupe : {segment, position, distance}. */
  const nearestEdge=(x:number,y:number)=>{
    let best:{i:number;x:number;y:number;d:number}|null=null;
    for(let i=0;i<spts.length;i++){
      const a=spts[i],c=spts[(i+1)%spts.length];if(!a||!c)continue;
      const vx=c[0]-a[0],vy=c[1]-a[1],len2=vx*vx+vy*vy;if(len2<1)continue;
      const t=clamp(((x-a[0])*vx+(y-a[1])*vy)/len2,0,1);
      const qx=a[0]+t*vx,qy=a[1]+t*vy,d=Math.hypot(qx-x,qy-y);
      if(!best||d<best.d)best={i,x:qx,y:qy,d};
    }
    return best;
  };
  const removeVertex=(i:number)=>{
    if(shapeRef.current.length<=3)return;
    const next=shapeRef.current.filter((_,j)=>j!==i).map(q=>[q[0],q[1]] as [number,number]);
    setSel(Math.max(0,Math.min(i,next.length-1)));
    emitShape(next);
  };
  const pts=useMemo(()=>FRAME_KEYS.map(k=>project(b,corners[FRAME_KEYS.indexOf(k)].yaw,corners[FRAME_KEYS.indexOf(k)].pitch)),[b,corners]);

  function down(e:RPointerEvent<SVGSVGElement>){
    const [x,y]=local(e);
    if(e.button!==0||gesture.current)return;
    if(mode==='shape'){
      let near=-1,dist=12/Math.max(ratio,0.5);
      spts.forEach((p,i)=>{if(!p)return;const d=Math.hypot(p[0]-x,p[1]-y);if(d<dist){dist=d;near=i;}});
      if(near<0){
        // Clic sur un bord : un nouveau point est inséré à cet endroit, puis se glisse aussitôt.
        const edge=nearestEdge(x,y);
        if(!edge||edge.d>9/Math.max(ratio,0.5))return;
        const p=unproject(viewRef.current,edge.x,edge.y);
        const next=shapeRef.current.map(q=>[q[0],q[1]] as [number,number]);
        next.splice(edge.i+1,0,[p.yaw,p.pitch]);
        if(next.length>40)return;
        gesture.current=true;shapeRef.current=next;near=edge.i+1;emitShape(next);
      }
      setSel(near);
      e.currentTarget.setPointerCapture(e.pointerId);
      gesture.current=true;frozen.current={yaw:view.yaw,pitch:view.pitch,fov};
      setDragging(true);onAdjusting?.(true);
      return;
    }
    let near:FrameKey|null=null,dist=22;
    FRAME_KEYS.forEach((k,i)=>{const p=pts[i];if(!p)return;const d=Math.hypot(p[0]-x,p[1]-y);if(d<dist){dist=d;near=k;}});
    const key=near??active;
    if(near){setActive(near);if(guided)setGuided(false);}
    e.currentTarget.setPointerCapture(e.pointerId);
    gesture.current=true;frozen.current={yaw:view.yaw,pitch:view.pitch,fov};
    setDragging(true);onAdjusting?.(true);
    // Clic dans la zone : le coin actif vient se poser exactement là.
    if(!near)setCorner(key,x,y,snap);
  }
  function move(e:RPointerEvent<SVGSVGElement>){
    const [x,y]=local(e);
    if(mode==='shape'){
      if(dragging){placeVertex(sel,x,y,snap);return;}
      const edge=nearestEdge(x,y);
      const overPoint=spts.some(p=>p&&Math.hypot(p[0]-x,p[1]-y)<12/Math.max(ratio,0.5));
      setHoverEdge(!overPoint&&edge&&edge.d<=9/Math.max(ratio,0.5)?edge.i:null);
      return;
    }
    if(!dragging){
      let near:FrameKey|null=null,dist=22;
      FRAME_KEYS.forEach((k,i)=>{const p=pts[i];if(!p)return;const d=Math.hypot(p[0]-x,p[1]-y);if(d<dist){dist=d;near=k;}});
      setHoverKey(near);
      return;
    }
    setCorner(active,x,y,snap);
  }
  function up(){
    if(!gesture.current)return;
    gesture.current=false;
    const c=dirtyCorners.current,shape=dirtyShape.current;
    dirtyCorners.current=null;dirtyShape.current=null;
    if(c)onCorners(c);if(shape)onShape?.(shape);
    frozen.current=null;setDraftCorners(null);setDraftShape(null);setDragging(false);setSnapped(false);onAdjusting?.(false);
  }
  // Micro-ajustements : 1 px de loupe (ou 0,1 px) dans la direction demandée.
  function nudge(dx:number,dy:number){
    if(mode==='shape'){
      const q=spts[sel];if(!q)return;const st=fine?0.1:1;
      onAdjusting?.(true);placeVertex(sel,q[0]+dx*st,q[1]+dy*st,false);window.setTimeout(()=>onAdjusting?.(false),500);return;
    }
    const p=pts[FRAME_KEYS.indexOf(active)];if(!p)return;
    const s=fine?0.1:1;
    onAdjusting?.(true);setCorner(active,p[0]+dx*s,p[1]+dy*s,false);
    window.setTimeout(()=>onAdjusting?.(false),500);
  }
  function key(e:RKeyboardEvent){
    const m:Record<string,[number,number]>={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
    const d=m[e.key];if(d){e.preventDefault();nudge(d[0]*(e.shiftKey?5:1),d[1]*(e.shiftKey?5:1));}
  }
  const goStep=(n:number)=>{const i=clamp(n,0,3);setActive(ORDER[i]);};
  const startGuided=()=>{setGuided(true);setActive('tl');setZoom(3);};

  if(failed)return <p className="nv-loupe-note">Impossible d’afficher la loupe pour ce panorama (image non lisible). Déplace les coins directement dans la vue 3D.</p>;
  const polygon=pts.every(Boolean)?pts.map(p=>p![0].toFixed(1)+','+p![1].toFixed(1)).join(' '):'';
  const activeColor=snapped?'#4bebde':'#ffe9b0';
  const body=<div className={"nv-loupe"+(wide?" is-wide":"")+(full?" is-full":"")} ref={rootRef} onKeyDown={key}>
    <div className="nv-loupe-head"><strong>Zoom de précision</strong>
      {onShape&&<span className="nv-loupe-mode" role="group" aria-label="Ce que je règle"><button type="button" className={mode==='corners'?'is-on':''} aria-pressed={mode==='corners'} onClick={()=>setMode('corners')}>Coins du cadre</button><button type="button" className={mode==='shape'?'is-on':''} aria-pressed={mode==='shape'} onClick={()=>setMode('shape')}>Contour de découpe</button></span>}
    </div>
    <div className="nv-loupe-stage" ref={stageRef} style={{aspectRatio:W+'/'+H}}>
      <canvas ref={canvas} width={W} height={H}/>
      {!src&&<div className="nv-loupe-wait">Chargement du panorama…</div>}
      <svg viewBox={`0 0 ${W} ${H}`} tabIndex={0} style={{cursor:dragging?'grabbing':hoverKey?'grab':'crosshair'}} aria-label="Loupe : glisse un coin ou clique pour le poser" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={()=>setHoverKey(null)}>
        <defs><pattern id="nv-loupe-grid" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M22 0H0V22" fill="none" stroke="#fff" strokeOpacity=".16" strokeWidth=".6"/></pattern></defs>
        {mode==='shape'&&spts.every(Boolean)&&(()=>{
          const sp=spts.map(p=>p![0].toFixed(1)+','+p![1].toFixed(1)).join(' ');
          return <>
            {polygon&&<polygon points={polygon} fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="1" strokeDasharray="2 4"/>}
            <polygon points={sp} fill="rgba(75,235,222,.14)" stroke="#000" strokeOpacity=".6" strokeWidth={2.4/Math.max(ratio,0.5)}/>
            <polygon points={sp} fill="none" stroke="#4bebde" strokeWidth={1.2/Math.max(ratio,0.5)}/>
            {hoverEdge!==null&&spts[hoverEdge]&&spts[(hoverEdge+1)%spts.length]&&<line x1={spts[hoverEdge]![0]} y1={spts[hoverEdge]![1]} x2={spts[(hoverEdge+1)%spts.length]![0]} y2={spts[(hoverEdge+1)%spts.length]![1]} stroke="#ffd98a" strokeWidth="3.4" strokeLinecap="round" opacity=".9"/>}
            {spts.map((p,i)=>{if(!p)return null;const on=i===sel;const u=1/Math.max(ratio,0.5);
              return <g key={i}><circle cx={p[0]} cy={p[1]} r={(on?4.6:3.2)*u} fill={on?'#ffd98a':'#4bebde'} stroke="#000" strokeOpacity=".75" strokeWidth={1.1*u}/>
                <text x={p[0]+6*u} y={p[1]-5*u} fontSize={9*u} fontWeight="700" fill="#fff" stroke="#000" strokeWidth={2.2*u} paintOrder="stroke">{i+1}</text></g>;})}
          </>;
        })()}
        {mode==='corners'&&polygon&&<><polygon points={polygon} fill="url(#nv-loupe-grid)" stroke="#000" strokeOpacity=".6" strokeWidth="2.6"/>
          <polygon points={polygon} fill="none" stroke={snapped?'#4bebde':'#ffd98a'} strokeWidth={snapped?'1.4':'1'} strokeDasharray="5 4"/></>}
        {mode==='corners'&&FRAME_KEYS.map((k,i)=>{const p=pts[i];if(!p)return null;const on=k===active;const hovered=k===hoverKey&&!on;
          return <g key={k} opacity={on?1:hovered?.85:.42}>
            <circle cx={p[0]} cy={p[1]} r={on?11:hovered?8:6} fill="none" stroke="#000" strokeOpacity=".55" strokeWidth={on?3.2:2.4}/>
            <circle cx={p[0]} cy={p[1]} r={on?11:hovered?8:6} fill="none" stroke={on?activeColor:hovered?'#9fdcf3':'#fff'} strokeWidth={on?1.6:1.1}/>
            {on&&<path d={`M${p[0]-17} ${p[1]}H${p[0]-4}M${p[0]+4} ${p[1]}H${p[0]+17}M${p[0]} ${p[1]-17}V${p[1]-4}M${p[0]} ${p[1]+4}V${p[1]+17}`} stroke={activeColor} strokeWidth="1.1"/>}
          </g>;})}
      </svg>
    </div>
    <div className="nv-loupe-side">
    {mode==='shape'&&<div className="nv-loupe-shape">
      <b>Points du contour <span className="nv-loupe-count">{shapeNow.length}</span></b>
      <ul className="nv-loupe-pointlist">
        {shapeNow.map((_,i)=><li key={i} className={i===sel?'is-on':''}>
          <button type="button" className="nv-loupe-pick" onClick={()=>setSel(i)}>Point {i+1}</button>
          <button type="button" className="nv-loupe-trash" aria-label={'Supprimer le point '+(i+1)} title={shapeNow.length<=3?'3 points minimum':'Supprimer ce point'} disabled={shapeNow.length<=3} onClick={()=>removeVertex(i)}>🗑</button>
        </li>)}
      </ul>
      <button type="button" disabled={!hotspot.frameShape} onClick={()=>{setSel(0);onShape?.(undefined);}}>Retirer la découpe (écran entier)</button>
      <small className="nv-loupe-note">Clique sur un bord du contour pour y ajouter un point, puis glisse-le. La photo ou la vidéo garde ses proportions : ce qui sort du contour est simplement coupé.</small>
    </div>}
    {mode==='corners'&&<section className="nv-loupe-step">
      <h3 className="nv-loupe-steptitle"><span className="nv-loupe-stepnum" aria-hidden="true">1</span>Choisis le coin à régler</h3>
      <div className="nv-loupe-cornergrid" role="group" aria-label="Coin à régler">{GRID.map(k=><button key={k} type="button" className={'nv-loupe-corner'+(k===active?' is-on':'')} aria-pressed={k===active} onClick={()=>{setActive(k);}}><CornerMark k={k}/>{cap(LABEL[k])}</button>)}</div>
      {snapped&&<p className="nv-loupe-snapped">✦ Bord aimanté</p>}
    </section>}
    <section className="nv-loupe-step">
      {mode==='corners'&&<h3 className="nv-loupe-steptitle"><span className="nv-loupe-stepnum" aria-hidden="true">2</span>Déplace le coin</h3>}
      <div className="nv-loupe-nudge">
        <div className="nv-loupe-pad" aria-label="Micro-ajustement">
          <button type="button" onClick={()=>nudge(0,-1)} aria-label="Monter">↑</button>
          <button type="button" onClick={()=>nudge(-1,0)} aria-label="Gauche">←</button>
          <button type="button" onClick={()=>nudge(1,0)} aria-label="Droite">→</button>
          <button type="button" onClick={()=>nudge(0,1)} aria-label="Descendre">↓</button>
        </div>
        <div className="nv-loupe-opts">
          <label className="toggle-row"><input type="checkbox" checked={fine} onChange={e=>setFine(e.target.checked)}/> Pas fin (0,1 px)</label>
          <label className="toggle-row"><input type="checkbox" checked={snap} onChange={e=>setSnap(e.target.checked)}/> Magnétisme sur les bords</label>
        </div>
      </div>
    </section>
    <section className="nv-loupe-step">
      <h3 className="nv-loupe-steptitle">{mode==='corners'&&<span className="nv-loupe-stepnum" aria-hidden="true">3</span>}Zoom</h3>
      <div className="nv-loupe-zoomseg">
        <button type="button" className="nv-loupe-seg-full" onClick={()=>setFull(f=>!f)} title={full?'Réduire (Échap)':'Plein écran pour plus de précision'}>{full?'✕ Réduire':'⛶ Plein écran'}</button>
        <span className="nv-loupe-zoom" role="group" aria-label="Niveau de zoom">{ZOOMS.map(z=><button key={z} type="button" className={zoom===z?'is-on':''} onClick={()=>setZoom(z)} aria-pressed={zoom===z}>×{z}</button>)}</span>
      </div>
    </section>
    {mode==='corners'&&onFit&&<div className="nv-loupe-fit" role="group" aria-label="Format de l’écran">
      <b>Format de la vidéo / photo</b>
      <div><button type="button" onClick={()=>onFit('left')} title="Garde le bord gauche et étend l’écran vers la droite au vrai format">Respecter le format · garder le bord gauche</button>
      <button type="button" onClick={()=>onFit('right')} title="Garde le bord droit et étend l’écran vers la gauche au vrai format">garder le bord droit</button></div>
      <small className="nv-loupe-note">Si l’écran est écrasé, le média est déformé ou rogné. Remets les coins au vrai format, puis cache ce qui dépasse avec « Contour de découpe ».</small>
    </div>}
    {mode==='corners'&&(guided?<div className="nv-loupe-guide" role="status">
      <span>Étape {idx+1}/4 · place le coin <b>{LABEL[active]}</b></span>
      <button type="button" disabled={idx===0} onClick={()=>goStep(idx-1)}>← Précédent</button>
      {idx<3?<button type="button" className="is-primary" onClick={()=>goStep(idx+1)}>Suivant →</button>:<button type="button" className="is-primary" onClick={()=>{setGuided(false);setZoom(1);}}>✓ Terminer</button>}
    </div>:<button type="button" className="nv-loupe-start" onClick={startGuided}>Ajuster coin par coin</button>)}
    {mode==='corners'&&<small className="nv-loupe-note">Clique dans la loupe pour poser le coin actif, ou glisse-le. Flèches du clavier = micro-réglage (Maj = ×5).</small>}
    </div>
  </div>;
  return full?createPortal(body,document.body):body;
}
