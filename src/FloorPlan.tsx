import {proposePlanLayout} from './planAutoPlace';
import {visitorSceneName} from './sceneDisplayName';
import {readPlanImage,matchScenesToRooms,type PlanRoom} from './planRead';
import {confirmAsk} from './confirmDialog';
import {createPortal} from 'react-dom';
import {Fragment,useEffect,useId,useRef,useState,type CSSProperties,type ReactNode} from 'react';
import {Map,Maximize2,X,Eye} from 'lucide-react';
import {isSafeFrameImage,type FloorPlan,type Scene} from './storage';
import {makePlanCalibration,planScaleLabel,scenesPlacedNowhere,scenesUnplacedOnPlan} from './planCalibration';
import {ui,pick} from './i18n';
import './floorPlan.css';

const visiblePoints=(plan:FloorPlan,scenes:Scene[])=>{
  const visible=new Set(scenes.filter(scene=>!scene.excluded).map(scene=>scene.id));
  return plan.points.filter(point=>visible.has(point.sceneId));
};

// Only the top dialog handles Escape / Tab when a 360 preview is open above the plan.
const modalStack:HTMLElement[]=[];
export function PlanModal({children,title,onClose,wide=false,immersive=false,icon,closeLabel='Fermer le plan',onEscape,animated=false}:{children:ReactNode;title:string;onClose:()=>void;wide?:boolean;immersive?:boolean;icon?:ReactNode;closeLabel?:string;onEscape?:()=>void;animated?:boolean}){
  const root=useRef<HTMLElement>(null),close=useRef(onClose);
  close.current=onClose;
  const escape=useRef(onEscape);escape.current=onEscape;
  const titleId=useId();
  useEffect(()=>{
    const previous=document.activeElement as HTMLElement|null;
    const element=root.current;
    if(element)modalStack.push(element);
    element?.focus();
    const key=(event:KeyboardEvent)=>{
      if(modalStack[modalStack.length-1]!==element)return;
      if(event.key==='Escape'){event.preventDefault();event.stopPropagation();(escape.current??close.current)();}
      if(event.key==='Tab'){
        const nodes=Array.from(root.current?.querySelectorAll<HTMLElement>('button,input,select,[tabindex="0"]')??[]).filter(el=>!el.hasAttribute('disabled')&&el.getClientRects().length);
        const first=nodes[0],last=nodes[nodes.length-1];
        if(event.shiftKey&&(document.activeElement===first||document.activeElement===root.current)){event.preventDefault();last?.focus();}
        else if(!event.shiftKey&&(document.activeElement===last||document.activeElement===root.current)){event.preventDefault();first?.focus();}
      }
    };
    document.addEventListener('keydown',key,true);
    return ()=>{document.removeEventListener('keydown',key,true);if(element){const index=modalStack.indexOf(element);if(index>=0)modalStack.splice(index,1);}previous?.focus();};
  },[]);
  return createPortal(<div className={'nv-plan-overlay'+(animated?' nv-plan-animated':'')} onClick={e=>{e.stopPropagation();if(e.target===e.currentTarget)onClose();}}>
    <section className={'nv-plan-dialog'+(wide?' nv-plan-dialog-editor':'')+(immersive?' nv-plan-dialog-immersive':'')} ref={root} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}>
      <header><h2 id={titleId}>{icon??<Map size={22}/>}{title}</h2><button type="button" aria-label={closeLabel} onClick={onClose}><X/></button></header>
      {children}
    </section>
  </div>,document.fullscreenElement??document.body);
}

/** The image determines the canvas size: markers never drift into letterboxing. */
function PlanImage({plan,scenes,currentId,onPick,onPlace,onMove,onRemove,thumbs,lang='fr',calibrationMarks}:{lang?:string;onRemove?:(id:string)=>void;plan:FloorPlan;scenes:Scene[];currentId?:string;onPick:(id:string)=>void;onPlace?:(x:number,y:number)=>void;onMove?:(id:string,x:number,y:number)=>void;thumbs?:Record<string,string>;/** Points du segment de référence de l'échelle (éditeur) : affichés en pastilles numérotées reliées par un trait. */calibrationMarks?:{x:number;y:number}[]}){
  const drag=useRef<{x:number;y:number;moved:boolean;dx:number;dy:number}|null>(null);
  const suppressClick=useRef(false);
  const [dragOverPos,setDragOverPos]=useState<{x:number;y:number}|null>(null);
  const [ripple,setRipple]=useState<{x:number;y:number;id:number}|null>(null);
  const [movingPointId,setMovingPointId]=useState<string|null>(null);
  const [hoveredSceneId,setHoveredSceneId]=useState<string|null>(null);
  // Plus de pièces colorées : seuls les repères sont affichés ; la pièce où l'on se trouve a un halo qui scintille.
  const rooms:Record<string,string>={};
  const roomCanvases=useRef<Record<string,HTMLCanvasElement>>({});
  // Visite : on clique sur l’œil d’une pièce pour y aller.
  const visitor=!onPlace&&!onMove;
  const roomAt=(clientX:number,clientY:number,rect:DOMRect):string|null=>{
    const nx=(clientX-rect.left)/rect.width,ny=(clientY-rect.top)/rect.height;
    if(nx<0||ny<0||nx>1||ny>1)return null;
    for(const [id,canvas] of Object.entries(roomCanvases.current)){
      try{
        const x=Math.min(canvas.width-1,Math.floor(nx*canvas.width)),y=Math.min(canvas.height-1,Math.floor(ny*canvas.height));
        if(canvas.getContext('2d')!.getImageData(x,y,1,1).data[3]>0)return id;
      }catch{/* canvas illisible : pas de pièce */}
    }
    return null;
  };
  const position=(clientX:number,clientY:number,rect:DOMRect)=>({x:Math.max(0,Math.min(100,(clientX-rect.left)/rect.width*100)),y:Math.max(0,Math.min(100,(clientY-rect.top)/rect.height*100))});
  return <div className={'nv-plan-image'+(onPlace?' is-editing':'')+(dragOverPos?' is-drag-over':'')+(visitor?' is-visitor':'')+(visitor&&hoveredSceneId&&rooms[hoveredSceneId]?' is-room-hover':'')}
    onPointerMove={visitor?e=>{const id=roomAt(e.clientX,e.clientY,e.currentTarget.getBoundingClientRect());setHoveredSceneId(cur=>cur===id?cur:id);}:undefined}
    onPointerLeave={visitor?()=>setHoveredSceneId(null):undefined}
    onClickCapture={visitor?e=>{const id=roomAt(e.clientX,e.clientY,e.currentTarget.getBoundingClientRect());if(id){e.stopPropagation();onPick(id);}}:undefined}
    onDragOver={onMove?e=>{e.preventDefault();e.dataTransfer.dropEffect='move';const rect=e.currentTarget.getBoundingClientRect();setDragOverPos(position(e.clientX,e.clientY,rect));}:undefined}
    onDragLeave={onMove?e=>{if(e.currentTarget.contains(e.relatedTarget as Node))return;setDragOverPos(null);}:undefined}
    onDrop={onMove?e=>{
      e.preventDefault();e.stopPropagation();setDragOverPos(null);
      const id=e.dataTransfer.getData('text/plain');if(!scenes.some(scene=>scene.id===id))return;
      const p=position(e.clientX,e.clientY,e.currentTarget.getBoundingClientRect());
      setRipple({x:p.x,y:p.y,id:Date.now()});
      onMove(id,p.x,p.y);
    }:undefined}
    onClick={onPlace?e=>{
      const rect=e.currentTarget.getBoundingClientRect();
      const p=position(e.clientX,e.clientY,rect);
      setRipple({x:p.x,y:p.y,id:Date.now()});
      onPlace(p.x,p.y);
    }:undefined}>
    <img src={plan.imageDataUrl} alt={plan.name||'Plan de la visite'} draggable={false}/>
    {visiblePoints(plan,scenes).map(point=>{
      const url=rooms[point.sceneId];
      if(!url||(visitor&&point.sceneId!==hoveredSceneId))return null;
      return <img key={'room-'+point.sceneId} className={'nv-plan-room'+(point.sceneId===currentId?' is-current':'')+(point.sceneId===hoveredSceneId?' is-hover':'')} src={url} alt="" aria-hidden="true" draggable={false}/>;
    })}
    {calibrationMarks&&calibrationMarks.length===2&&<svg className="nv-plan-cal-line" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><line x1={calibrationMarks[0].x} y1={calibrationMarks[0].y} x2={calibrationMarks[1].x} y2={calibrationMarks[1].y} vectorEffect="non-scaling-stroke"/></svg>}
    {calibrationMarks?.map((mark,i)=><span key={i} className="nv-plan-cal-dot" style={{left:mark.x+'%',top:mark.y+'%'}} aria-hidden="true">{i+1}</span>)}
    {dragOverPos&&<div className="nv-plan-reticle" style={{left:dragOverPos.x+'%',top:dragOverPos.y+'%'}}>
      <div className="nv-plan-reticle-ring"/>
      <div className="nv-plan-reticle-crosshair"/>
      <span className="nv-plan-reticle-label">Déposer ici</span>
    </div>}
    {ripple&&<div key={ripple.id} className="nv-plan-drop-ripple" style={{left:ripple.x+'%',top:ripple.y+'%'}}/>}
    {visiblePoints(plan,scenes).map(point=>{
      const scene=scenes.find(scene=>scene.id===point.sceneId)!;
      const current=scene.id===currentId;
      const isMoving=movingPointId===point.sceneId;
      const isHovered=hoveredSceneId===point.sceneId&&!movingPointId;
      return <Fragment key={point.sceneId}>
        <button type="button" className={'nv-plan-point nv-no-fx'+(current?' is-current':'')+(isMoving?' is-moving':'')} style={{left:point.x+'%',top:point.y+'%'}}
          aria-label={ui('goTo',lang)+visitorSceneName(pick(scene.name,scene.nameTranslations,lang))} aria-current={current?'location':undefined} title={visitorSceneName(pick(scene.name,scene.nameTranslations,lang))}
          onMouseEnter={()=>setHoveredSceneId(point.sceneId)}
          onMouseLeave={()=>setHoveredSceneId(id=>id===point.sceneId?null:id)}
          onPointerDown={onMove?e=>{if(e.button!==0)return;e.stopPropagation();const rect=e.currentTarget.getBoundingClientRect();drag.current={x:e.clientX,y:e.clientY,moved:false,dx:e.clientX-rect.left-rect.width/2,dy:e.clientY-rect.top-rect.height/2};suppressClick.current=false;setMovingPointId(point.sceneId);e.currentTarget.setPointerCapture(e.pointerId);}:undefined}
          onPointerMove={onMove?e=>{if(!drag.current)return;if(Math.hypot(e.clientX-drag.current.x,e.clientY-drag.current.y)>4)drag.current.moved=true;if(drag.current.moved){const p=position(e.clientX-drag.current.dx,e.clientY-drag.current.dy,e.currentTarget.parentElement!.getBoundingClientRect());e.currentTarget.style.left=p.x+'%';e.currentTarget.style.top=p.y+'%';}}:undefined}
          onPointerUp={onMove?e=>{if(!drag.current)return;const {moved,dx,dy}=drag.current;drag.current=null;setMovingPointId(null);suppressClick.current=moved;if(moved){const p=position(e.clientX-dx,e.clientY-dy,e.currentTarget.parentElement!.getBoundingClientRect());setRipple({x:p.x,y:p.y,id:Date.now()});onMove(point.sceneId,p.x,p.y);}}:undefined}
          onPointerCancel={e=>{drag.current=null;setMovingPointId(null);e.currentTarget.style.left=point.x+'%';e.currentTarget.style.top=point.y+'%';}}
          onClick={e=>{e.stopPropagation();if(suppressClick.current){suppressClick.current=false;return;}onPick(point.sceneId);}}><Eye className="nv-plan-point-eye" aria-hidden="true"/></button>
        {onRemove&&<button type="button" className="nv-plan-remove nv-no-fx" style={{left:`calc(${point.x}% + 16px)`,top:`calc(${point.y}% - 16px)`}}
          aria-label={'Retirer le point : '+scene.name} title={'Retirer le point : '+scene.name} onPointerDown={e=>e.stopPropagation()} onClick={e=>{e.stopPropagation();onRemove(point.sceneId);}}><X size={13}/></button>}
        {isHovered&&<div className="nv-plan-point-tooltip">
          {thumbs?.[point.sceneId]&&<img src={thumbs[point.sceneId]} alt="" draggable={false}/>}
          <strong>{visitorSceneName(pick(scene.name,scene.nameTranslations,lang))}</strong>
        </div>}
      </Fragment>;
    })}
  </div>;
}


/** Galerie publique de plans : l'étage actif est prioritaire si le panorama courant y figure. */
/**
 * Mini-plan fixe, en haut à droite pendant la navigation (PC, tablette, téléphone).
 * Un œil sur le côté le masque ou le réaffiche ; le plan ne bouge pas. Un clic sur un œil ouvre le panorama,
 * et le numéro de la pièce où l'on se trouve a son halo qui scintille. Le bouton « agrandir » ouvre le grand plan.
 */
export function PlanMiniMap({plans,scenes,currentId,onPick,onExpand,lang='fr',pillMode=false,expanded,onExpandedChange}:{plans:FloorPlan[];scenes:Scene[];currentId?:string;onPick:(id:string)=>void;onExpand?:()=>void;lang?:string;
  /** Mode « bouton Plan centré en haut » (barStyle.planHautDroite) : rien n'est montré au repos
   *  (ni mini-carte ni œil) ; le clic sur la pilule Plan affiche EXACTEMENT l'état déplié du survol
   *  ci-dessous, et un second clic le referme. L'état déplié reste celui de ce composant : il est
   *  piloté par `expanded` et resynchronisé vers le parent par `onExpandedChange` (choix d’un
   *  repère, appui à l'extérieur, Échap ou changement de pièce referment aussi). */
  pillMode?:boolean;expanded?:boolean;onExpandedChange?:(open:boolean)=>void}){
  // Le mini-plan s'affiche dès qu'un plan existe (même si aucun panorama n'y est encore placé : on voit alors le plan sans numéros).
  const usable=plans.filter(plan=>!!plan.imageDataUrl);
  const [hidden,setHidden]=useState(()=>{try{return localStorage.getItem('nv-minimap-hidden')==='1';}catch{return false;}});
  const [manual,setManual]=useState<number|null>(null);
  // Survol (souris) : le plan grandit, depuis le coin haut droit ; il y revient dès que l'on sort ou que l'on choisit un numéro.
  const [zoom,setZoom]=useState(1);
  const [offset,setOffset]=useState({x:0,y:0});
  const body=useRef<HTMLDivElement>(null);
  const root=useRef<HTMLElement>(null);
  const canHover=typeof window!=='undefined'&&!!window.matchMedia?.('(hover:hover) and (pointer:fine)').matches;
  useEffect(()=>{setManual(null);setZoom(1);},[currentId]);
  // Tablette / téléphone : un appui hors du plan le replie (en mode pilule, la pilule Plan elle-même
  // est exclue : son clic bascule l'état, il ne doit pas être doublé d'une fermeture ici).
  useEffect(()=>{
    if(zoom<=1)return;
    const outside=(event:PointerEvent)=>{if((event.target as Element).closest?.('.tour-plan-pill'))return;if(!root.current?.contains(event.target as Node))setZoom(1);};
    const key=(event:KeyboardEvent)=>{if(event.key==='Escape')setZoom(1);};
    const resize=()=>setZoom(1);
    document.addEventListener('pointerdown',outside,true);document.addEventListener('keydown',key);window.addEventListener('resize',resize);
    return ()=>{document.removeEventListener('pointerdown',outside,true);document.removeEventListener('keydown',key);window.removeEventListener('resize',resize);};
  },[zoom,canHover]);
  // Mode pilule : resynchronise l'état déplié vers le parent (pour l'état « ouvert » de la pilule Plan).
  const expandedCb=useRef(onExpandedChange);expandedCb.current=onExpandedChange;
  const zoomRef=useRef(zoom);zoomRef.current=zoom;
  useEffect(()=>{if(pillMode)expandedCb.current?.(zoom>1);},[zoom,pillMode]);
  // Mode pilule : le parent commande l'ouverture et la fermeture (clics sur la pilule Plan) ;
  // on réutilise tel quel le dépliage du survol (unfold), sans aucun autre affichage.
  const unfoldRef=useRef<()=>void>(()=>{});
  useEffect(()=>{
    if(!pillMode||expanded===undefined)return;
    if(expanded&&zoomRef.current<=1)unfoldRef.current();
    else if(!expanded&&zoomRef.current>1)setZoom(1);
  },[pillMode,expanded]);
  if(!usable.length)return null;
  // Keep the preview below its own button and reserve the lower navigation zone.
  const unfold=()=>{
    if(!body.current||(hidden&&!pillMode))return;
    const rect=body.current.getBoundingClientRect();
    const frame=(root.current?.offsetParent as HTMLElement|null)?.getBoundingClientRect();
    if(!rect.width||!rect.height)return;
    const width=frame?.width??window.innerWidth;
    const left=frame?.left??0;
    const bottom=Math.min(frame?.bottom??window.innerHeight,window.innerHeight);
    const mobile=width<=700;
    const top=Math.max(frame?.top??0,0);
    // Keep the Plan toggle clickable: reserve its own strip when the enlarged
    // map is taller than usual, without putting a control over the image.
    const pill=frame?.width?root.current?.offsetParent?.querySelector(':scope > .tour-plan-pill'):null;
    const mapTop=pillMode?Math.max(top+(mobile?54:62),(pill?.getBoundingClientRect().bottom??top)+6):top;
    const height=bottom-mapTop;
    const availableWidth=Math.max(1,width-(mobile?24:80));
    const availableHeight=Math.max(1,height-(pillMode?(mobile?30:14):(mobile?100:64)));
    const scale=Math.max(1,Math.min(availableWidth/rect.width,availableHeight/rect.height));
    setOffset({x:left+width/2-(rect.right-rect.width*scale/2),y:mapTop+height/2-(rect.top+rect.height*scale/2)});
    setZoom(scale);
  };
  unfoldRef.current=unfold;
  const enter=()=>{if(pillMode)return;if(canHover&&zoom===1)unfold();};
  const leave=()=>{};
  const auto=usable.findIndex(plan=>plan.points.some(point=>point.sceneId===currentId));
  const firstWithPoints=usable.findIndex(plan=>visiblePoints(plan,scenes).length>0);
  const index=Math.max(0,Math.min(manual??(auto>=0?auto:Math.max(0,firstWithPoints)),usable.length-1));
  const plan=usable[index];
  const toggle=()=>{if(zoom>1){setZoom(1);return;}setZoom(1);setHidden(value=>{const next=!value;try{localStorage.setItem('nv-minimap-hidden',next?'1':'0');}catch{/* stockage indisponible */}return next;});};
  return <>{(pillMode||!hidden)&&zoom>1&&<div className="nv-minimap-backdrop" aria-hidden="true"/>}<aside ref={root} className={'nv-minimap'+(hidden&&!pillMode?' is-hidden':'')+(zoom>1?' is-zoomed':'')+(pillMode?' nv-minimap-pill':'')} aria-label="Plan de la visite" onMouseEnter={enter} onMouseLeave={leave}
    style={{'--mm-pt':String(Math.min(1,1.9/zoom).toFixed(3)),'--mm-corner':String(Math.min(1,1.7/zoom).toFixed(3)),'--mm-lvl':String(Math.min(1,1/zoom).toFixed(3))} as CSSProperties}>
    {!pillMode&&<button type="button" className="nv-minimap-eye" aria-pressed={!hidden} onClick={toggle}
      aria-label={hidden?'Afficher le plan':'Masquer le plan'} title={hidden?'Afficher le plan':'Masquer le plan'}>
      <Map size={20}/>
    </button>}
    {(!hidden||pillMode)&&<div className="nv-minimap-body" ref={body} style={zoom>1?{transform:'translate('+offset.x+'px,'+offset.y+'px) scale('+zoom.toFixed(3)+')'}:undefined}
      onClickCapture={!pillMode&&!canHover&&zoom===1?e=>{if((e.target as Element).closest('button'))return;e.preventDefault();e.stopPropagation();unfold();}:undefined}>
      {usable.length>1&&<div className="nv-minimap-head"><div className="nv-minimap-levels" role="group" aria-label="Étages">
        {usable.map((item,i)=><button type="button" key={item.id??i} aria-pressed={i===index} title={item.name||'Plan '+(i+1)} onClick={()=>setManual(i)}>{i+1}</button>)}
      </div></div>}
      <div className="nv-plan-view"><PlanImage key={plan.id??index} plan={plan} scenes={scenes} currentId={currentId} onPick={id=>{setZoom(1);onPick(id);}} lang={lang}/></div>
      {onExpand&&<button type="button" className="nv-minimap-corner" onClick={()=>{setZoom(1);onExpand();}} aria-label="Plan en plein écran" title="Plan en plein écran"><Maximize2 size={16}/></button>}
    </div>}
  </aside></>;
}

export function FloorPlanDialog({plans,scenes,currentId,onPick,onClose,thumbs,lang='fr',shortcuts,onShortcut}:{
  plans:FloorPlan[];scenes:Scene[];currentId?:string;onPick:(id:string)=>void;onClose:()=>void;
  thumbs?:Record<string,string>;lang?:string;
  /** Raccourcis de la barre du bas affichés sous le plan (option « Intégrer les raccourcis dans le plan »). */
  shortcuts?:{id:string;label:string;icon?:string}[];onShortcut?:(id:string)=>void;
}){
  const [selectedIndex,setSelectedIndex]=useState(()=>{
    const index=plans.findIndex(plan=>plan.points.some(point=>point.sceneId===currentId));
    return index>=0?index:0;
  });
  const index=Math.max(0,Math.min(selectedIndex,plans.length-1));
  const plan=plans[index];
  const points=plan?visiblePoints(plan,scenes):[];
  const change=(step:number)=>setSelectedIndex(i=>(i+step+plans.length)%plans.length);
  return <PlanModal animated immersive title={ui('planTitle',lang)} closeLabel={ui('close',lang)} onClose={onClose}>
    {plan?.imageDataUrl?<div className="nv-plan-immersive-layout">
      <div className="nv-plan-immersive-stage">
        <div className="nv-plan-immersive-caption">
          <strong>{plan.name||'Plan '+(index+1)}</strong>
          <small>{index+1} / {plans.length} · {points.length} panorama{points.length>1?'s':''}</small>
        </div>
        <div className="nv-plan-view"><PlanImage key={plan.id??index} plan={plan} scenes={scenes}
          currentId={currentId} onPick={onPick} thumbs={thumbs} lang={lang}/></div>
        {!points.length&&<small className="nv-plan-immersive-empty">{ui('noPlanPoint',lang)}</small>}
        {shortcuts&&shortcuts.length>0&&onShortcut&&<nav className="nv-plan-shortcuts" aria-label="Raccourcis">
          {shortcuts.map(s=><button type="button" key={s.id} title={s.label} onClick={()=>onShortcut(s.id)}>
            {s.icon?<img src={s.icon} alt="" draggable={false}/>:<span aria-hidden="true">●</span>}<span>{s.label}</span></button>)}
        </nav>}
      </div>
      {plans.length>1&&<aside className="nv-plan-immersive-rail" aria-label="Changer de plan">
        <button type="button" className="nv-plan-rail-arrow" onClick={()=>change(-1)} aria-label="Plan précédent">‹</button>
        <div className="nv-plan-immersive-thumbs" role="group" aria-label="Galerie de plans">
          {plans.map((item,i)=><button type="button" key={item.id??i} aria-pressed={i===index}
            title={item.name||'Plan '+(i+1)} aria-label={'Afficher '+(item.name||'plan '+(i+1))}
            onClick={()=>setSelectedIndex(i)}>
            <img src={item.imageDataUrl} alt=""/><span>{i+1}</span>
          </button>)}
        </div>
        <button type="button" className="nv-plan-rail-arrow" onClick={()=>change(1)} aria-label="Plan suivant">›</button>
      </aside>}
    </div>:<p role="status" className="nv-plan-help">Aucun plan n'a encore été ajouté à cette visite.</p>}
  </PlanModal>;
}

async function importPlan(file:File):Promise<string>{
  if(!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('Choisis une image PNG, JPG ou WebP.');
  if(file.size>25*1024*1024)throw Error('Le plan doit peser moins de 25 Mo.');
  const bitmap=await createImageBitmap(file);
  try{
    const scale=Math.min(1,3000/Math.max(bitmap.width,bitmap.height));
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
    const ctx=canvas.getContext('2d');
    if(!ctx)throw Error('Impossible de lire cette image.');
    ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
    for(const quality of [.95,.85,.7,.5]){
      const data=canvas.toDataURL('image/jpeg',quality);
      if(isSafeFrameImage(data)&&data.length<=6_000_000)return data;
    }
    throw Error('Image trop lourde : réduis ses dimensions avant de l’importer.');
  }finally{bitmap.close();}
}


export function FloorPlanEditor({plans,scenes,onChange,hasPlanButton,onAddButton,onPreview,thumbs={},renderPreview,onSceneChange}:{
  renderPreview?:(id:string)=>ReactNode;thumbs?:Record<string,string>;
  /** Renomme un panorama ou règle sa superficie (m²) directement depuis le plan. */
  onSceneChange?:(id:string,patch:{name?:string;surfaceM2?:number|null})=>void;
  plans:FloorPlan[];scenes:Scene[];onChange:(plans:FloorPlan[])=>void;
  hasPlanButton:boolean;onAddButton:()=>void;onPreview:()=>void;
}){
  const [selectedIndex,setSelectedIndex]=useState(0);
  const [selectedId,setSelectedId]=useState('');
  const [error,setError]=useState(''),[busy,setBusy]=useState(false);
  const [expanded,setExpanded]=useState(false);
  const [previewId,setPreviewId]=useState<string|null>(null);
  const [draggingSceneId,setDraggingSceneId]=useState<string|null>(null);
  // Calibration du plan sélectionné (lot P2) : mode actif, points du segment
  // de référence en cours de pose et longueur réelle saisie.
  const [calibrating,setCalibrating]=useState(false);
  const [calPoints,setCalPoints]=useState<{x:number;y:number}[]>([]);
  const [calMeters,setCalMeters]=useState('');
  const [calError,setCalError]=useState('');
  type ReadRow={sceneId:string;room:number;apply:boolean;name:string;surface:string};
  const [reading,setReading]=useState<{rooms:PlanRoom[];rows:ReadRow[];place:boolean}|null>(null);
  const [readBusy,setReadBusy]=useState(false);
  const readPlan=async()=>{
    if(!plan||readBusy)return;
    setReadBusy(true);setError('');
    try{
      const result=await readPlanImage(plan.imageDataUrl);
      if(!result.rooms.length){setError('Aucune pièce lisible sur ce plan : essaie une image plus nette, avec les noms des pièces écrits.');return;}
      const proposal=proposePlanLayout(available,result.entrance??undefined);
      const points=available.map(sc=>plan.points.find(pt=>pt.sceneId===sc.id)??proposal.find(pt=>pt.sceneId===sc.id)).filter((pt):pt is NonNullable<typeof pt>=>!!pt);
      const match=matchScenesToRooms(points,result.rooms);
      const rows=available.map(sc=>{const room=match.get(sc.id)??-1,r=result.rooms[room];
        return {sceneId:sc.id,room,apply:room>=0,name:r?.label??sc.name,surface:r?.surfaceM2!=null?String(r.surfaceM2).replace('.',','):''};});
      setReading({rooms:result.rooms,rows,place:true});
    }catch(e){setError(e instanceof Error?e.message:'Lecture du plan impossible.');}
    finally{setReadBusy(false);}
  };
  const applyReading=()=>{
    if(!reading)return;
    const chosen=reading.rows.filter(r=>r.apply&&r.room>=0);
    for(const r of chosen){
      const n=Number(r.surface.replace(',','.'));
      const surfaceM2=r.surface.trim()!==''&&Number.isFinite(n)&&n>0&&n<=100000?n:undefined;
      onSceneChange?.(r.sceneId,{name:r.name.trim()||undefined,...(surfaceM2!==undefined?{surfaceM2}:{})});
    }
    if(reading.place)updatePlan(item=>({...item,points:[...item.points.filter(pt=>!chosen.some(r=>r.sceneId===pt.sceneId)),...chosen.map(r=>({sceneId:r.sceneId,x:reading.rooms[r.room].x,y:reading.rooms[r.room].y}))]}));
    setError(chosen.length+' panorama'+(chosen.length>1?'s':'')+' mis à jour depuis le plan.');
    setReading(null);
  };
  const fileInput=useRef<HTMLInputElement>(null),importing=useRef(false);
  const importMode=useRef<'append'|'replace'>('append');
  const available=scenes.filter(scene=>!scene.excluded);
  const index=Math.max(0,Math.min(selectedIndex,plans.length-1));
  const plan=plans[index];
  const selected=available.find(scene=>scene.id===selectedId)??available[0];
  const previewScene=scenes.find(scene=>scene.id===previewId);
  const updatePlan=(change:(plan:FloorPlan)=>FloorPlan)=>{
    if(!plan)return;
    onChange(plans.map((item,i)=>i===index?change(item):item));
  };
  const removePoint=(id:string)=>updatePlan(item=>({...item,points:item.points.filter(point=>point.sceneId!==id)}));
  const movePoint=(sceneId:string,x:number,y:number)=>{
    if(!plan||!available.some(scene=>scene.id===sceneId))return;
    setSelectedId(sceneId);
    updatePlan(item=>({...item,points:item.points.some(point=>point.sceneId===sceneId)?
      item.points.map(point=>point.sceneId===sceneId?{sceneId,x,y}:point):
      [...item.points,{sceneId,x,y}]}));
  };
  const place=(x:number,y:number)=>{if(selected)movePoint(selected.id,x,y);};
  const choose=(i:number)=>{setSelectedIndex(i);setPreviewId(null);setSelectedId('');setCalibrating(false);setCalPoints([]);setCalError('');};
  // --- Calibration (échelle + nord), mêmes informations dans le tiroir et dans l'espace de travail plein écran ---
  const setNorth=(value:number|null)=>updatePlan(item=>{
    const {northDeg:_old,...rest}=item;
    return value===null?rest:{...rest,northDeg:((Math.round(value)%360)+360)%360};
  });
  const startCalibration=()=>{
    if(!plan)return;
    setCalPoints(plan.calibration?[{x:plan.calibration.x1,y:plan.calibration.y1},{x:plan.calibration.x2,y:plan.calibration.y2}]:[]);
    setCalMeters(plan.calibration?String(plan.calibration.meters).replace('.',','):'');
    setCalError('');setCalibrating(true);setExpanded(true);
  };
  const cancelCalibration=()=>{setCalibrating(false);setCalPoints([]);setCalError('');};
  const addCalPoint=(x:number,y:number)=>setCalPoints(prev=>prev.length>=2?[{x,y}]:[...prev,{x,y}]);
  const saveCalibration=async()=>{
    if(!plan||calPoints.length!==2)return;
    const meters=Number(calMeters.trim().replace(',','.'));
    let dims:{w:number;h:number}|undefined;
    try{
      const img=new Image();
      await new Promise<void>((resolve,reject)=>{img.onload=()=>resolve();img.onerror=()=>reject(new Error('image'));img.src=plan.imageDataUrl;});
      if(img.naturalWidth>0&&img.naturalHeight>0)dims={w:img.naturalWidth,h:img.naturalHeight};
    }catch{/* image illisible : la calibration reste valable, sans largeur réelle calculable */}
    const cal=makePlanCalibration(calPoints[0],calPoints[1],meters,dims?.w,dims?.h);
    if(!cal){setCalError('Segment trop court ou longueur invalide : trace un segment net sur le plan et saisis sa longueur réelle en mètres.');return;}
    updatePlan(item=>({...item,calibration:cal}));
    setCalibrating(false);setCalPoints([]);setCalError('');
    setError('Échelle enregistrée pour ce plan : '+planScaleLabel(cal)+'.');
  };
  const calibrationBlock=plan&&<div className="nv-plan-calibration-block">
    <strong>Calibration du plan</strong>
    <label>Orientation du nord{plan.northDeg!==undefined?' : '+Math.round(plan.northDeg)+'°':' (non réglée)'}
      <input type="range" min={0} max={359} step={1} value={plan.northDeg??0} aria-label="Orientation du nord en degrés"
        onChange={e=>setNorth(Number(e.target.value))}/>
    </label>
    <small>0° = le nord est en haut du plan. Tourne le curseur jusqu’à ce que la flèche pointe le nord réel du logement.</small>
    <span className="nv-plan-north-arrow" style={{transform:'rotate('+(plan.northDeg??0)+'deg)'}} aria-hidden="true">↑ N</span>
    {plan.northDeg!==undefined&&<button type="button" className="quiet" onClick={()=>setNorth(null)}>Retirer l’orientation du nord</button>}
    <p>{plan.calibration?planScaleLabel(plan.calibration):'Échelle non définie : sans segment de référence, aucune distance réelle ne peut être déduite de ce plan.'}</p>
    {calibrating?<>
      <p className="hint">Clique deux points du plan entre lesquels tu connais la distance réelle (largeur d’une pièce, d’une porte…), puis saisis cette longueur. {calPoints.length}/2 point{calPoints.length>1?'s':''} posé{calPoints.length>1?'s':''}.</p>
      <label>Longueur réelle du segment (mètres)
        <input type="text" inputMode="decimal" value={calMeters} placeholder="ex. 4,5" onChange={e=>setCalMeters(e.target.value)}/>
      </label>
      {calError&&<p role="alert">{calError}</p>}
      <div className="nv-plans-editor-actions">
        <button type="button" className="primary" disabled={calPoints.length!==2} onClick={()=>void saveCalibration()}>Enregistrer l’échelle</button>
        <button type="button" onClick={cancelCalibration}>Annuler</button>
      </div>
    </>:<div className="nv-plans-editor-actions">
      <button type="button" onClick={startCalibration}>{plan.calibration?'Redéfinir l’échelle':'Définir l’échelle sur le plan'}</button>
      {plan.calibration&&<button type="button" onClick={()=>updatePlan(item=>{const {calibration:_c,...rest}=item;return rest;})}>Effacer l’échelle</button>}
    </div>}
  </div>;
  const unplacedHere=plan?scenesUnplacedOnPlan(plan,available):[];
  const unplacedNowhere=scenesPlacedNowhere(plans,available);
  const unplacedBlock=plan&&<div className="nv-plan-unplaced-block">
    <strong>Panoramas non placés sur ce plan ({unplacedHere.length})</strong>
    <p className="hint">Sans repère sur ce plan, un panorama n’apparaît pas quand le visiteur ouvre le plan : il reste atteignable par les sphères et la galerie.{unplacedNowhere.length>0?' '+unplacedNowhere.length+' panorama'+(unplacedNowhere.length>1?'s ne sont':' n’est')+' placé'+(unplacedNowhere.length>1?'s':'')+' sur aucun plan.':''} Pour placer un panorama : clique « Placer », puis clique son emplacement sur le plan (ou glisse sa vignette sur le plan).</p>
    {unplacedHere.map(scene=><div className="nv-plan-unplaced-row" key={scene.id}>
      <span>{scene.name}</span>
      <button type="button" onClick={()=>{setSelectedId(scene.id);setExpanded(true);}}>Placer</button>
    </div>)}
    {!unplacedHere.length&&<small>Tous les panoramas de la visite ont un repère sur ce plan.</small>}
  </div>;
  const reorder=(offset:number)=>{
    const destination=index+offset;
    if(destination<0||destination>=plans.length)return;
    const next=[...plans];[next[index],next[destination]]=[next[destination],next[index]];
    onChange(next);choose(destination);
  };
  const removePlan=async ()=>{
    if(!plan||!await confirmAsk('Supprimer « '+plan.name+' » et ses repères ? Les panoramas restent intacts.'))return;
    onChange(plans.filter((_,i)=>i!==index));
    choose(Math.max(0,index-1));
  };
  const selectFile=(mode:'append'|'replace')=>{
    importMode.current=mode;
    if(fileInput.current){fileInput.current.multiple=mode==='append';fileInput.current.click();}
  };
  const controls=<div className="nv-plan-editor">
    <p>Glisse un panorama sur le plan ou sélectionne-le et clique à l’emplacement souhaité. Le même panorama peut figurer sur plusieurs plans.</p>
    {plan&&<div className="nv-plan-workspace">
      <div className="nv-plan-workspace-map">
        <div className="nv-plan-pane-heading"><strong>{plan.name||'Plan '+(index+1)}</strong>
          <small>{visiblePoints(plan,available).length} / {available.length} panoramas placés</small>
          {available.length>0&&<button type="button" className="nv-plan-autoplace" title="Propose un placement : l’entrée d’abord, puis les panoramas reliés. À corriger à la souris."
            onClick={async()=>{
              if(plan.points.length&&!await confirmAsk('Remplacer les '+plan.points.length+' repères de ce plan par une proposition automatique ? (Tu peux annuler avec la flèche retour.)'))return;
              updatePlan(item=>({...item,points:proposePlanLayout(available)}));
              setError('Proposition appliquée : l’entrée est en bas du plan, ajuste chaque repère à la souris.');
            }}>✨ Placer automatiquement</button>}
          {available.length>0&&onSceneChange&&<button type="button" className="nv-plan-autoplace" disabled={readBusy}
            title="Lit les noms de pièces et les superficies écrits sur le plan (IA) et te propose de renommer et placer les panoramas."
            onClick={()=>void readPlan()}>{readBusy?'Lecture du plan…':'🔎 Lire le plan (noms + m²)'}</button>}
        </div>
        <div className="nv-plan-edit-canvas">
          <div className="nv-plan-map-surface" style={{visibility:previewScene?'hidden':undefined}}>
            <PlanImage key={plan.id??index} plan={plan} scenes={available} currentId={selected?.id}
              onPick={id=>{setSelectedId(id);if(renderPreview)setPreviewId(id);}} onPlace={calibrating?addCalPoint:selected?place:undefined} onMove={movePoint}
              onRemove={removePoint} thumbs={thumbs}
              calibrationMarks={calibrating?calPoints:plan.calibration?[{x:plan.calibration.x1,y:plan.calibration.y1},{x:plan.calibration.x2,y:plan.calibration.y2}]:undefined}/>
          </div>
          {previewScene&&renderPreview&&<section className="nv-plan-inline-preview" role="dialog"
              aria-modal="false" aria-label={'Aperçu 360° · '+visitorSceneName(previewScene.name)}>
            <header><strong><Eye size={18}/> {visitorSceneName(previewScene.name)}</strong>
              <button type="button" aria-label="Fermer l’aperçu 360°" onClick={()=>setPreviewId(null)}><X size={20}/></button>
            </header>
            <div className="nv-plan-inline-preview-view" key={previewScene.id}>{renderPreview(previewScene.id)}</div>
            <small>Glisse pour regarder à 360°. Choisis un panorama à droite.</small>
          </section>}
        </div>
      </div>
      {reading&&<div className="nv-plan-read" role="dialog" aria-modal="true" aria-label="Lecture du plan">
        <div className="nv-plan-read-card">
          <header><strong>Pièces lues sur le plan ({reading.rooms.length})</strong>
            <button type="button" aria-label="Fermer" onClick={()=>setReading(null)}><X size={18}/></button></header>
          <p>Vérifie chaque panorama : choisis sa pièce, corrige le nom et la superficie si besoin. Rien n’est modifié avant « Appliquer ».</p>
          <div className="nv-plan-read-rows">
            {reading.rows.map((row,i)=>{const sc=available.find(x=>x.id===row.sceneId);if(!sc)return null;
              const set=(patch:Partial<ReadRow>)=>setReading(r=>r&&({...r,rows:r.rows.map((x,k)=>k===i?{...x,...patch}:x)}));
              return <div key={row.sceneId} className="nv-plan-read-row">
                <input type="checkbox" checked={row.apply} aria-label={'Appliquer à '+sc.name} onChange={e=>set({apply:e.target.checked})}/>
                <span className="nv-plan-read-scene" title={sc.name}>{sc.name}</span>
                <select value={row.room} onChange={e=>{const room=Number(e.target.value),r=reading.rooms[room];set({room,apply:room>=0,name:r?.label??sc.name,surface:r?.surfaceM2!=null?String(r.surfaceM2).replace('.',','):''});}}>
                  <option value={-1}>— aucune pièce —</option>
                  {reading.rooms.map((r,k)=><option key={k} value={k}>{r.label}{r.surfaceM2!=null?' · '+r.surfaceM2+' m²':''}</option>)}
                </select>
                <input type="text" value={row.name} maxLength={150} aria-label="Nom" onChange={e=>set({name:e.target.value})}/>
                <input type="text" inputMode="decimal" value={row.surface} placeholder="m²" aria-label="Superficie en m²" onChange={e=>set({surface:e.target.value})}/>
              </div>;})}
          </div>
          <label className="nv-plan-read-place"><input type="checkbox" checked={reading.place} onChange={e=>setReading(r=>r&&({...r,place:e.target.checked}))}/> Placer aussi les panoramas cochés au centre de leur pièce</label>
          <footer><button type="button" onClick={()=>setReading(null)}>Annuler</button>
            <button type="button" className="primary" onClick={applyReading}>Appliquer</button></footer>
        </div>
      </div>}
      <aside className="nv-plan-panorama-pane" aria-label="Panoramas à placer">
        <strong>Panoramas ({available.length})</strong>
        {onSceneChange&&selected&&<div className="nv-plan-scene-edit" key={selected.id}>
          <span className="nv-plan-scene-edit-title">Panorama sélectionné</span>
          <label>Nom<input type="text" maxLength={150} value={selected.name} onChange={e=>onSceneChange(selected.id,{name:e.target.value})}/></label>
          <label>Superficie (m²)<input type="text" inputMode="decimal" placeholder="ex. 25" defaultValue={selected.surfaceM2!==undefined?String(selected.surfaceM2):''}
            onChange={e=>{
              const raw=e.target.value.trim().replace(',','.');
              if(raw===''){onSceneChange(selected.id,{surfaceM2:null});return;}
              const n=Number(raw);
              if(Number.isFinite(n)&&n>0&&n<=100000)onSceneChange(selected.id,{surfaceM2:n});
            }}/></label>
          <small>Le nom et la superficie s’affichent dans la visite.</small>
        </div>}
        <div className="nv-plan-source-list" role="group">{available.map(scene=>{
          const placed=plan.points.some(point=>point.sceneId===scene.id);
          return <div className="nv-plan-source-row" key={scene.id}>
            <button type="button" draggable aria-label={scene.name}
              className={'nv-plan-source-card'+(selected?.id===scene.id?' is-selected':'')+
                (draggingSceneId===scene.id?' is-dragging':'')}
              aria-pressed={selected?.id===scene.id}
              onClick={()=>{setSelectedId(scene.id);if(previewId)setPreviewId(scene.id);}}
              onDragStart={event=>{event.dataTransfer.setData('text/plain',scene.id);
                event.dataTransfer.effectAllowed='move';setPreviewId(null);
                setSelectedId(scene.id);setDraggingSceneId(scene.id);}}
              onDragEnd={()=>setDraggingSceneId(null)}>
              {thumbs[scene.id]?<img src={thumbs[scene.id]} alt="" loading="lazy" draggable={false}/>:
                <span className="nv-plan-thumb-placeholder">360°</span>}
              <span className="nv-plan-source-copy"><strong>{scene.name}</strong>
                <small>{placed?'✓ Placé sur ce plan':'À placer sur ce plan'}</small></span>
            </button>
            {renderPreview&&<button type="button" className="nv-plan-preview-eye" aria-label={'Voir '+scene.name+' en 360°'}
              onClick={event=>{event.stopPropagation();setSelectedId(scene.id);setPreviewId(scene.id);}}>
              <Eye size={18}/></button>}
          </div>;
        })}</div>
        {calibrationBlock}
        {unplacedBlock}
      </aside>
    </div>}
  </div>;
  return <div className="nv-plan-editor nv-plan-premium">
    <p>Ajoute autant de plans que nécessaire : RDC, étage, extérieur, dépendance. Chaque plan possède ses propres points panoramiques.</p>
    <input ref={fileInput} hidden type="file" accept="image/png,image/jpeg,image/webp"
      disabled={busy} onChange={async event=>{
        const files=Array.from(event.target.files??[]);
        event.target.value='';
        if(!files.length||importing.current)return;
        const mode=importMode.current;
        if(mode==='replace'&&plan?.points.length&&!await confirmAsk('Remplacer l’image de ce plan ? Les repères de ce plan seront retirés.'))return;
        importing.current=true;setBusy(true);setError('');
        try{
          const imported:FloorPlan[]=[];
          for(const file of files)imported.push({id:crypto.randomUUID(),
            imageDataUrl:await importPlan(file),name:file.name.replace(/\.[^.]+$/,'').slice(0,200),points:[]});
          if(mode==='replace'&&plan){
            onChange(plans.map((old,i)=>i===index?{...imported[0],id:old.id??imported[0].id}:old));
          }else{
            onChange([...plans,...imported]);
            choose(plans.length);
          }
          setExpanded(true);
        }catch(e){setError(e instanceof Error?e.message:'Import des plans impossible.');}
        finally{importing.current=false;setBusy(false);}
      }}/>
    <div className="nv-plans-editor-actions">
      <button type="button" className="primary" disabled={busy} onClick={()=>selectFile('append')}>
        {busy?'Importation…':'+ Ajouter des plans (PNG, JPG, WebP)'}
      </button>
      {plan&&<button type="button" disabled={busy} onClick={()=>selectFile('replace')}>Remplacer l’image du plan sélectionné</button>}
    </div>
    {error&&<p role="alert">{error}</p>}
    {plans.length>0&&<>
      <nav className="nv-plans-editor-nav" aria-label="Parcourir les plans">
        <button type="button" disabled={plans.length<2} onClick={()=>choose((index-1+plans.length)%plans.length)}>‹</button>
        <strong>{plan?.name||'Plan'} <small>{index+1} / {plans.length}</small></strong>
        <button type="button" disabled={plans.length<2} onClick={()=>choose((index+1)%plans.length)}>›</button>
      </nav>
      <div className="nv-plans-strip nv-plans-editor-strip" role="group" aria-label="Plans importés">
        {plans.map((p,i)=><button type="button" key={p.id??i} onClick={()=>choose(i)}
          aria-pressed={i===index}>
          <img src={p.imageDataUrl} alt=""/><span>{p.name||'Plan '+(i+1)}</span>
        </button>)}
      </div>
      <label>Nom du plan sélectionné
        <input type="text" maxLength={200} value={plan.name}
          onChange={event=>updatePlan(item=>({...item,name:event.target.value}))}/>
      </label>
      <label>Étage de ce plan <small>(affiché à gauche dans le casque)</small>
        <select value={plan.level===undefined?'':String(plan.level)}
          onChange={event=>updatePlan(item=>{const {level:_old,...rest}=item;return event.target.value===''?rest:{...rest,level:Number(event.target.value)};})}>
          <option value="">Non précisé</option>
          <option value="-1">Sous-sol</option>
          <option value="0">Rez-de-chaussée</option>
          {[1,2,3,4,5,6,7,8,9,10].map(n=><option key={n} value={n}>{n===1?'1er étage':n+'e étage'}</option>)}
        </select>
      </label>
      <div className="nv-plans-editor-actions">
        <button type="button" onClick={()=>reorder(-1)} disabled={index===0}>↑ Monter le plan</button>
        <button type="button" onClick={()=>reorder(1)} disabled={index===plans.length-1}>↓ Descendre le plan</button>
        <button type="button" className="nv-plan-delete" onClick={removePlan}>Supprimer ce plan</button>
      </div>
      {calibrationBlock}
      {unplacedBlock}
      <button type="button" className="primary nv-plan-open-workspace" onClick={()=>setExpanded(true)}><Maximize2 size={16}/> Ouvrir le plan et positionner les panoramas</button>
      {expanded?<PlanModal wide title={'Plan et panoramas · '+(plan.name||'Plan '+(index+1))}
        onEscape={previewId?()=>setPreviewId(null):undefined} onClose={()=>{setExpanded(false);setPreviewId(null);}}>
        <div className="nv-plan-expanded-editor">{controls}</div>
      </PlanModal>:null}
      <div className="nv-plan-editor-actions">
        {!hasPlanButton&&<button type="button" onClick={onAddButton}>＋ Ajouter le bouton Plan à la visite</button>}
        {hasPlanButton&&<small>✓ Le bouton Plan est configuré dans la barre de la visite.</small>}
        <button type="button" onClick={onPreview}><Eye size={16}/> Tester la galerie de plans dans la visite</button>
      </div>
    </>}
  </div>;
}
