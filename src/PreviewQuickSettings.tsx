import {PointGlyphIcon} from './PointStyleControls';
import {pointGlyphs,type PointGlyph} from './pointIconPalette';
import {linkIconCatalog,resolvePreviewLinkIcon,type PreviewLinkIcon} from './previewLinkIcon';
import {VIDEO_FILE_ACCEPT} from './videoImport';
import {useEffect,useId,useMemo,useRef,useState,type ReactNode} from 'react';
import {Image,Info,Link2,Save,SlidersHorizontal,Video,X,Crosshair,ScanEye,Check,Navigation,Trash2,MousePointerClick,Pencil,ArrowRight} from 'lucide-react';
import {DevicePreviewFrame} from './DevicePreviewFrame';
import {StudioDockWave} from './StudioDockWave';
import {PreviewDestinationThumb} from './PreviewDestinationThumb';
import {PreviewDestinationGallery} from './PreviewDestinationGallery';
import {safeLink} from './EditorPanorama';
import {visitMedia} from './visitMedia';
import {displaySceneName} from './sceneDisplayName';
import {sphereDiameter} from './sphereMotion';
import type {PreviewJump,PreviewPick,PreviewSelect,PreviewView,DevicePreviewData,PreviewDevice} from './devicePreview';
import {isCloudMediaRef,type Hotspot,type Scene,type StudioProject} from './storage';
import './previewQuickSettings.css';

export type PreviewPointInput={type:'navigation'|'information'|'lien'|'image'|'video';title:string;text?:string;url?:string;linkIcon?:PreviewLinkIcon;file?:File;mediaKey?:string;targetId?:string;placement:PreviewPick;onConversionProgress?:(percent:number)=>void};
type Tool=PreviewPointInput['type']|'settings';
type WorkspaceProps={
  device:PreviewDevice;
  data:DevicePreviewData;
  project:StudioProject;
  canEdit:boolean;
  spaceId?:string;
  deviceControls:ReactNode;
  exitRef:React.Ref<HTMLButtonElement>;
  onExit:()=>void;
  onShare:()=>void;
  sharingOpen:boolean;
  onView:(view:PreviewView)=>void;
  onAdd:(input:PreviewPointInput)=>Promise<void>;
  onSave:()=>Promise<boolean>;
  onSaveTarget:(view:PreviewView)=>Promise<boolean>;
  /** Édition d'un point existant cliqué dans l'aperçu (chantier P1-1) : patch appliqué au projet maître. */
  onPatchPoint:(sceneId:string,hotspotId:string,patch:Partial<Hotspot>)=>void;
  onDeletePoint:(sceneId:string,hotspotId:string)=>void;
  onSetPointLinkIcon:(sceneId:string,point:Hotspot,choice:PreviewLinkIcon)=>void;
  /** La barre du bas ne s'édite plus ici : lien vers le panneau canonique « Barre et icônes ». */
  onOpenBarPanel:()=>void;
};
const tools=[
  ['navigation','Navigation','Navigation',Navigation],
  ['information','Info','Ajouter un point d’information',Info],
  ['lien','Lien','Ajouter un lien',Link2],
  ['image','Photo','Ajouter une photo',Image],
  ['video','Vidéo','Ajouter une vidéo',Video],
  ['settings','Réglages','Réglages de la barre du bas',SlidersHorizontal],
] as const;
const sceneScope=(view?:Pick<PreviewView,'sceneId'|'spaceId'|'night'>)=>view?JSON.stringify([view.sceneId,view.spaceId??null,!!view.night]):'';
const pointTypeLabels:Record<Hotspot['type'],string>={navigation:'Navigation',information:'Information',lien:'Lien',image:'Photo',video:'Vidéo'};

/**
 * Panneau d'ÉDITION d'un point existant, ouvert par le clic sur le point dans
 * l'aperçu (même coquille « vague » que le panneau de création, à droite).
 * Chaque champ écrit directement dans le projet (brouillon), comme l'inspecteur
 * de l'éditeur — mais sans quitter l'aperçu.
 */
function PreviewPointEditor({point,scene,destinations,project,onPatch,onDelete,onSetLinkIcon,onJump,onClose,onSave,busy}:{
  point:Hotspot;scene:Scene;destinations:Scene[];project:StudioProject;
  onPatch:(patch:Partial<Hotspot>)=>void;
  onDelete:()=>void;
  onSetLinkIcon:(point:Hotspot,choice:PreviewLinkIcon)=>void;
  onJump:()=>void;
  onClose:()=>void;
  onSave:()=>void;
  busy:boolean;
}){
  const panelTitle=useRef<HTMLHeadingElement>(null);
  const [title,setTitle]=useState(point.title);
  const [text,setText]=useState(point.text);
  const [url,setUrl]=useState(point.url??'');
  const [linkIcon,setLinkIcon]=useState<PreviewLinkIcon>();
  const iconCatalog=useMemo(()=>linkIconCatalog(project.icons),[project.icons]);
  useEffect(()=>{panelTitle.current?.focus({preventScroll:true});},[]);
  const destination=destinations.find(s=>s.id===point.target);
  const sizeValue=point.type==='navigation'&&point.sphere?sphereDiameter(point.iconSize):point.iconSize??(point.type==='image'||point.type==='video'?42:28);
  return <aside className={'nv-preview-quick-settings nv-preview-tone-'+point.type} aria-label={'Réglages du point '+pointTypeLabels[point.type]}
    onKeyDown={event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();onClose();}}}>
    <header className="nv-preview-panel-head">
      <div><small>{displaySceneName(scene.name)}</small><h2 ref={panelTitle} tabIndex={-1}>Point · {pointTypeLabels[point.type]}</h2></div>
      <button type="button" className="nv-preview-panel-close nv-no-fx" aria-label="Fermer les réglages du point" onClick={onClose}><X size={20}/></button>
    </header>
    <div className="nv-preview-quick-body">
      <label>Titre<input type="text" value={title} maxLength={120} onChange={e=>{setTitle(e.target.value);onPatch({title:e.target.value});}}/></label>
      {point.type==='information'&&<label>Texte de l’information<textarea value={text} rows={5} maxLength={8000} onChange={e=>{setText(e.target.value);onPatch({text:e.target.value});}}/></label>}
      {point.type==='lien'&&<>
        <label>Adresse du lien<input type="url" value={url} placeholder="https://…" onChange={e=>{
          const value=e.target.value;setUrl(value);
          const checked=safeLink(value);
          if(checked)onPatch({url:checked});
          else if(!value.trim())onPatch({url:undefined});
        }}/></label>
        {url.trim()&&!safeLink(url)&&<p className="nv-preview-panel-hint">Adresse incomplète : le lien enregistré reste le précédent tant qu’elle n’est pas valide.</p>}
        <fieldset className="nv-preview-link-icons">
          <legend>Icône du lien</legend>
          <div className="nv-preview-link-icon-row" role="group" aria-label="Pictogrammes du lien">
            <button type="button" aria-label="Icône par défaut" title="Par défaut" aria-pressed={!linkIcon} disabled={busy} onClick={()=>{setLinkIcon(undefined);onPatch({iconId:undefined,hoverIconId:undefined,pressedIconId:undefined});}}>↗</button>
            {(Object.keys(pointGlyphs) as PointGlyph[]).map(glyph=><button type="button" key={glyph}
              aria-pressed={!!linkIcon&&'glyph' in linkIcon&&linkIcon.glyph===glyph} aria-label={'Icône '+pointGlyphs[glyph].label.toLowerCase()}
              title={pointGlyphs[glyph].label} disabled={busy} onClick={()=>{const choice:PreviewLinkIcon={glyph};setLinkIcon(choice);onSetLinkIcon(point,choice);}}><PointGlyphIcon glyph={glyph} size={17}/></button>)}
          </div>
          {iconCatalog.length>0&&<label>Icônes de ce projet<select value={linkIcon&&'asset' in linkIcon?linkIcon.asset:''} disabled={busy} onChange={event=>{
            const asset=event.currentTarget.value;const choice:PreviewLinkIcon|undefined=asset?{asset}:undefined;setLinkIcon(choice);if(choice)onSetLinkIcon(point,choice);
          }}><option value="">Choisir une icône importée…</option>{iconCatalog.map(icon=><option key={icon.primary.id} value={icon.primary.id}>{icon.name}</option>)}</select></label>}
        </fieldset>
      </>}
      {point.type==='navigation'&&<>
        <div>
          <p className="nv-preview-edit-label">Destination <small>(clique une vignette)</small></p>
          <PreviewDestinationGallery scenes={destinations} selectedId={point.target} label="Destination de la sphère"
            onSelect={id=>onPatch({target:id,targetSpaceId:undefined,arrivalYaw:undefined,arrivalPitch:undefined,arrivalZoom:undefined,arrivalCustom:undefined})}/>
        </div>
        {destination&&<PreviewDestinationThumb key={destination.id} scene={destination}/>}
        <button type="button" className="nv-preview-panel-primary nv-no-fx" disabled={busy||!point.target} onClick={onJump}>
          <ArrowRight size={16}/> Aller à la destination
        </button>
        <p className="nv-preview-panel-hint">{point.arrivalYaw!==undefined
          ?'Vue d’arrivée propre à cette sphère : déjà réglée. Pour la refaire, va à la destination, cadre, puis clique « Vue cible » dans la vague.'
          :'Vue d’arrivée : celle du panorama de destination. Pour la régler au plus juste, va à la destination, cadre, puis clique « Vue cible » dans la vague — elle ne vaudra que pour cette sphère.'}</p>
        <div className="nv-preview-quick-groups" role="group" aria-label="Forme du point de navigation">
          <button type="button" aria-pressed={!!point.sphere} disabled={busy} onClick={()=>onPatch({sphere:!point.sphere,iconSize:point.iconSize&&point.iconSize>=40?point.iconSize:90})}>{point.sphere?'Sphère 3D : oui':'Sphère 3D : non'}</button>
        </div>
      </>}
      {(point.type==='image'||point.type==='video')&&<p className="nv-preview-panel-hint">Le média lui-même se remplace dans l’éditeur (clique « Éditer » puis le point). Titre et taille se règlent ici.</p>}
      <label>{point.type==='navigation'&&point.sphere?'Diamètre de la sphère':'Taille de l’icône'} : <b>{sizeValue} px</b>
        <input type="range" min={point.type==='navigation'&&point.sphere?40:16} max={120} step={2} value={sizeValue}
          onChange={e=>onPatch({iconSize:Number(e.target.value)})}/>
      </label>
      <p className="nv-preview-panel-hint" role="status">Les changements s’appliquent tout de suite dans l’aperçu et restent dans le brouillon.</p>
    </div>
    <div className="nv-preview-panel-foot nv-preview-edit-foot">
      <button type="button" className="nv-preview-delete nv-no-fx" disabled={busy} onClick={onDelete}><Trash2 size={16}/> Supprimer le point</button>
      <button type="button" className="nv-preview-panel-save nv-no-fx" disabled={busy} onClick={onSave}><Save size={16}/> Enregistrer le brouillon</button>
    </div>
  </aside>;
}

export function PreviewWorkspace({device,data,project,canEdit,spaceId,deviceControls,exitRef,onExit,onShare,sharingOpen,onView,onAdd,onSave,onSaveTarget,onPatchPoint,onDeletePoint,onSetPointLinkIcon,onOpenBarPanel}:WorkspaceProps){
  const [tool,setTool]=useState<Tool|null>(null);
  const [title,setTitle]=useState('');
  const [information,setInformation]=useState('');
  const [url,setUrl]=useState('');
  const [linkIcon,setLinkIcon]=useState<PreviewLinkIcon>();
  const iconCatalog=useMemo(()=>linkIconCatalog(project.icons),[project.icons]);
  const [pendingLink,setPendingLink]=useState<PreviewPick>();
  const linkField=useRef<HTMLInputElement>(null);
  const [file,setFile]=useState<File>();
  const [mediaKey,setMediaKey]=useState('');
  const [targetId,setTargetId]=useState('');
  const [pickRequest,setPickRequest]=useState<string>();
  const currentRequest=useRef<string>();
  const viewRef=useRef<PreviewView>();
  const [scope,setScope]=useState('');
  const [message,setMessage]=useState('');
  const addingRef=useRef(false);
  const dragToken=useMemo(()=>crypto.randomUUID(),[scope,tool]);
  const [busy,setBusy]=useState(false);
  const [targetStatus,setTargetStatus]=useState<'idle'|'saving'|'saved'|'error'>('idle');
  // Édition d'un point existant (clic dans l'aperçu) et mode d'interaction :
  // visite par défaut ; sélection explicite via le bouton Éditer les points.
  const [selection,setSelection]=useState<PreviewSelect|null>(null);
  const [pointSelect,setPointSelect]=useState(false);
  const [jumpSignal,setJumpSignal]=useState<{jump:PreviewJump;nonce:number}|null>(null);
  const panelId=useId(), titleId=useId();
  const panelTitle=useRef<HTMLHeadingElement>(null);
  const launcher=useRef<HTMLButtonElement>();
  const tone=tool==='settings'?'settings':tool??'settings';
  const linkAnchor=tool==='lien'&&pendingLink&&scope===sceneScope(pendingLink)?pendingLink:undefined;
  const dragRequest=canEdit&&tool==='navigation'&&scope&&!busy?dragToken:undefined;
  const frameData=useMemo(()=>{
    const base={...data,pickRequest,pointSelect,dragRequest};
    if(!linkAnchor)return base;
    // This point exists only in Studio’s reader copy, never in the editable
    // project, until a valid address is confirmed.
    const pin:Hotspot={id:'nv-preview-link-anchor:'+linkAnchor.request,type:'lien',title:'Lien à compléter',
      target:'',text:'',yaw:linkAnchor.yaw,pitch:linkAnchor.pitch,...(linkAnchor.night?{phase:'night' as const}:{})};
    let marker=pin;
    let icons=data.project.icons;
    if(linkIcon){try{const resolved=resolvePreviewLinkIcon(data.project,pin,linkIcon);marker=resolved.point;icons=resolved.icons;}
      catch{/* The provisional marker remains visible; submitting will explain the issue. */}}
    return {...base,project:{...data.project,icons,scenes:data.project.scenes.map(s=>
      s.id===linkAnchor.sceneId?{...s,hotspots:[...s.hotspots,marker]}:s)}};
  },[data,pickRequest,linkAnchor,linkIcon,pointSelect,dragRequest]);
  const scene=project.scenes.find(sc=>sc.id===viewRef.current?.sceneId);
  const selectionSpace=project.spaces?.find(s=>s.id===(viewRef.current?.spaceId??spaceId))??null;
  const library=useMemo(()=>tool==='image'||tool==='video'?visitMedia(project,tool,selectionSpace).filter(item=>!item.pdf):[],[project,tool,selectionSpace]);
  const destinations=data.project.scenes.filter(s=>!s.excluded&&s.id!==(viewRef.current?.sceneId??data.sceneId)&&
    (!selectionSpace||selectionSpace.sceneIds.includes(s.id)));
  const destination=destinations.find(s=>s.id===targetId);
  const isMedia=tool==='image'||tool==='video';
  const sourceReady=tool==='information'?!!information.trim():tool==='lien'?!!safeLink(url):tool==='navigation'?!!file||!!destination:!!(file||mediaKey);
  const viewAfter=!!viewRef.current?.night&&!!(scene?.comparison||scene?.pairMode==='beforeafter');
  const stopPicking=()=>{currentRequest.current=undefined;setPickRequest(undefined);};
  const arm=()=>{
    if(!canEdit||busy||!scope||viewAfter)return;
    const request=crypto.randomUUID();
    currentRequest.current=request;setPickRequest(request);setMessage('');
  };
  const close=()=>{setTool(null);setPendingLink(undefined);stopPicking();launcher.current?.focus({preventScroll:true});};
  const closeSelection=()=>{setSelection(null);setPointSelect(false);};
  const escape=()=>{if(sharingOpen)return;if(currentRequest.current){stopPicking();return;}if(selection){closeSelection();return;}if(tool)close();else onExit();};
  // Keep the frame mounted and keep its last view even when flipping through tools.
  useEffect(()=>{if(tool)panelTitle.current?.focus({preventScroll:true});},[tool]);
  useEffect(()=>{if(!canEdit){setTool(null);setSelection(null);setPointSelect(false);currentRequest.current=undefined;setPickRequest(undefined);}},[canEdit]);
  const show=(next:Tool,event:React.MouseEvent<HTMLButtonElement>)=>{
    if(tool===next){close();return;}
    launcher.current=event.currentTarget;
    setSelection(null);setPointSelect(false);
    setTool(next);setTitle('');setInformation('');setUrl('');setLinkIcon(undefined);setFile(undefined);setMediaKey('');setTargetId('');
    setMessage('');setPendingLink(undefined);
    stopPicking();if(next==='lien')arm();
  };
  const save=async()=>{
    setBusy(true);setMessage('Enregistrement…');
    try{setMessage(await onSave()?'Brouillon enregistré. Aucune visite republiée.':'Le brouillon n’a pas pu être enregistré.');}
    catch{setMessage('Le brouillon n’a pas pu être enregistré.');}
    finally{setBusy(false);}
  };
  const saveTarget=async()=>{
    const view=viewRef.current;
    if(!view||busy||pickRequest||!canEdit)return;
    setBusy(true);setTargetStatus('saving');
    try{setTargetStatus(await onSaveTarget(view)?'saved':'error');}
    catch{setTargetStatus('error');}
    finally{setBusy(false);}
  };
  const submit=async(placement:PreviewPick,dragTarget?:string)=>{
    if(!tool||tool==='settings'||(!sourceReady&&!dragTarget)||busy||addingRef.current||viewAfter)return;
    if(dragTarget&&(tool!=='navigation'||!destinations.some(s=>s.id===dragTarget)))return;
    addingRef.current=true;
    const label=tool==='navigation'?title.trim():tool==='information'?title.trim()||'Information':title.trim()||file?.name.replace(/\.[^.]+$/,'')||library.find(item=>item.key===mediaKey)?.name||tools.find(item=>item[0]===tool)?.[1]||'';
    const input={type:tool,title:label.slice(0,120),text:tool==='information'?information.trim():undefined,url:tool==='lien'?safeLink(url)??undefined:undefined,file:dragTarget?undefined:file,mediaKey,targetId:dragTarget??targetId,placement,linkIcon:tool==='lien'?linkIcon:undefined,onConversionProgress:(percent:number)=>setMessage('Conversion MOV… '+percent+' %')};
    setBusy(true);setMessage('Ajout en cours…');
    try{
      await onAdd(input);
      setMessage(tool==='navigation'?((file&&!dragTarget)?'Panorama importé et sphère ajoutée. Enregistre le brouillon pour les conserver.':'Sphère ajoutée. Enregistre le brouillon pour la conserver.'):'Point ajouté à l’aperçu. Enregistre le brouillon pour le conserver.');
      setTitle('');setInformation('');setUrl('');setLinkIcon(undefined);setFile(undefined);setMediaKey('');setTargetId('');setPendingLink(undefined);
      const el=document.getElementById(panelId)?.querySelector<HTMLInputElement>('input[type=file]');if(el)el.value='';
    }catch(error){setMessage(error instanceof Error?error.message:'Impossible d’ajouter ce point.');}
    finally{addingRef.current=false;setBusy(false);}
  };
  const currentTool=tools.find(item=>item[0]===tool);
  // Point cliqué dans l'aperçu : on le retrouve dans le projet maître (mêmes
  // identifiants que la copie affichée) pour l'éditer en direct.
  const editScene=selection?project.scenes.find(sc=>sc.id===selection.sceneId):undefined;
  const editPoint=editScene&&selection?editScene.hotspots.find(h=>h.id===selection.hotspotId):undefined;
  useEffect(()=>{if(selection&&!editPoint)setSelection(null);},[selection,editPoint]);
  const editDestinations=editScene?data.project.scenes.filter(s=>!s.excluded&&s.id!==editScene.id&&
    (!selectionSpace||selectionSpace.sceneIds.includes(s.id))):[];
  const toolbar=<>
    <StudioDockWave/>
    {canEdit&&<div className="nv-preview-actions" role="group" aria-label="Outils d’aperçu">
      {tools.map(([key,label,accessible,Icon])=><button type="button" className={'nv-preview-action nv-no-fx nv-preview-tone-'+key} key={key}
        aria-label={accessible} aria-expanded={tool===key} aria-controls={tool===key?panelId:undefined} title={accessible}
        disabled={busy} onClick={event=>show(key,event)}><Icon size={18}/><span>{label}</span></button>)}
      <button type="button" className="nv-preview-action nv-preview-target-view nv-no-fx"
        aria-label="Enregistrer la vue de cible" disabled={busy||!scope||!!pickRequest} onClick={()=>void saveTarget()}
        title={viewAfter?'Enregistrer le cadrage de l’Après':viewRef.current?.night?'Enregistrer le cadrage de la Nuit':'Enregistrer le cadrage d’arrivée du panorama affiché'}>
        {targetStatus==='saved'?<Check size={18} aria-hidden="true"/>:<ScanEye size={18} aria-hidden="true"/>}
        <span>{targetStatus==='saved'?'Vue enregistrée':targetStatus==='saving'?'Enregistrement…':targetStatus==='error'?'Réessayer':'Vue cible'}</span>
      </button>
      <button type="button" className="nv-preview-action nv-preview-select-mode nv-no-fx" aria-pressed={pointSelect}
        aria-label={pointSelect?'Les clics sur les points ouvrent leurs réglages. Passer en mode visite.':'Les clics se comportent comme un visiteur. Passer en mode édition des points.'}
        title={pointSelect?'Mode édition : cliquer un point ouvre ses réglages':'Mode visite : cliquer un point l’ouvre comme un visiteur'}
        disabled={busy} onClick={()=>{setPointSelect(v=>!v);setSelection(null);setTool(null);setPendingLink(undefined);stopPicking();}}>
        {pointSelect?<Pencil size={18} aria-hidden="true"/>:<MousePointerClick size={18} aria-hidden="true"/>}
        <span>{pointSelect?'Tester la visite':'Éditer les points'}</span>
      </button>
      <span className="nv-preview-target-status" role="status">{targetStatus==='saved'?(viewAfter?'Vue Après enregistrée dans le brouillon.':viewRef.current?.via?'Vue cible de cette sphère enregistrée dans le brouillon.':'Vue cible enregistrée dans le brouillon.'):targetStatus==='error'?'Le cadrage n’a pas pu être enregistré.':targetStatus==='saving'?'Enregistrement du cadrage…':''}</span>
    </div>}
  </>;
  const editPanel=canEdit&&selection&&editScene&&editPoint?<PreviewPointEditor key={selection.sceneId+':'+selection.hotspotId}
    point={editPoint} scene={editScene} destinations={editDestinations} project={project} busy={busy}
    onPatch={patch=>onPatchPoint(editScene.id,editPoint.id,patch)}
    onDelete={()=>{onDeletePoint(editScene.id,editPoint.id);setSelection(null);}}
    onSetLinkIcon={(p,choice)=>onSetPointLinkIcon(editScene.id,p,choice)}
    onJump={()=>{closeSelection();setJumpSignal({jump:{fromSceneId:editScene.id,hotspotId:editPoint.id},nonce:Date.now()});}}
    onClose={closeSelection}
    onSave={()=>void save()}/>:null;
  const panel=editPanel??(canEdit&&tool&&currentTool?<aside id={panelId} className={'nv-preview-quick-settings nv-preview-tone-'+tone} aria-labelledby={titleId}
    onKeyDown={event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();escape();}}}>
    <header className="nv-preview-panel-head">
      <div><small>{scene?.name||'Aperçu de la visite'}</small><h2 id={titleId} ref={panelTitle} tabIndex={-1}>{currentTool[2]}</h2></div>
      <button type="button" className="nv-preview-panel-close nv-no-fx" aria-label="Fermer le panneau" onClick={close}><X size={20}/></button>
    </header>
    <div className="nv-preview-quick-body">
      {tool==='settings'?<>
        <p className="nv-preview-panel-hint">La barre du bas se règle à <strong>un seul endroit</strong> : le panneau « Barre et icônes » de l’éditeur (boutons, couleurs, tailles, harmonisation, bouton Plan). Les réglages rapides d’ici ont été retirés pour ne plus avoir deux écrans qui se contredisent.</p>
        <button type="button" className="nv-preview-panel-primary nv-no-fx" onClick={onOpenBarPanel}>Ouvrir le panneau Barre et icônes</button>
        <p className="nv-preview-panel-hint">Tu quittes l’aperçu ; ton cadrage est conservé et restauré quand tu reviens dans l’éditeur.</p>
      </>:<>
        <label>Titre <small>(facultatif)</small><input type="text" value={title} maxLength={120} placeholder={currentTool[1]} onChange={e=>setTitle(e.target.value)}/></label>
        {tool==='information'&&<label>Texte de l’information<textarea value={information} rows={5} maxLength={8000} placeholder="Ex. : Les couvertures sont dans le tiroir." onChange={event=>{
          setInformation(event.currentTarget.value);if(!event.currentTarget.value.trim())stopPicking();
        }}/></label>}
        {tool==='lien'?<label>Adresse du lien<input ref={linkField} type="url" value={url} placeholder="https://…" onChange={e=>{
          setUrl(e.target.value);
          if(!linkAnchor&&!pickRequest&&safeLink(e.target.value))arm();
        }} onKeyDown={event=>{
          if(event.key==='Enter'&&linkAnchor&&sourceReady&&!pickRequest){event.preventDefault();void submit(linkAnchor);}
        }}/></label>:null}
        {tool==='lien'&&<fieldset className="nv-preview-link-icons">
          <legend>Icône du lien</legend>
          <div className="nv-preview-link-icon-row" role="group" aria-label="Pictogrammes du lien">
            <button type="button" aria-label="Icône par défaut" title="Par défaut" aria-pressed={!linkIcon} disabled={busy} onClick={()=>setLinkIcon(undefined)}>↗</button>
            {(Object.keys(pointGlyphs) as PointGlyph[]).map(glyph=><button type="button" key={glyph}
              aria-pressed={!!linkIcon&&'glyph' in linkIcon&&linkIcon.glyph===glyph} aria-label={'Icône '+pointGlyphs[glyph].label.toLowerCase()}
              title={pointGlyphs[glyph].label} disabled={busy} onClick={()=>setLinkIcon({glyph})}><PointGlyphIcon glyph={glyph} size={17}/></button>)}
          </div>
          {iconCatalog.length>0&&<label>Icônes de ce projet<select value={linkIcon&&'asset' in linkIcon?linkIcon.asset:''} disabled={busy} onChange={event=>{
            const asset=event.currentTarget.value;setLinkIcon(asset?{asset}:undefined);
          }}><option value="">Choisir une icône importée…</option>{iconCatalog.map(icon=><option key={icon.primary.id} value={icon.primary.id}>{icon.name}</option>)}</select></label>}
        </fieldset>}
        {tool==='navigation'&&<>
          <div>
            <p className="nv-preview-edit-label">Panorama de destination <small>(glisse une vignette dans la vue 360°)</small></p>
            <PreviewDestinationGallery scenes={destinations} selectedId={targetId} label="Panorama de destination" dragRequest={!viewAfter?dragRequest:undefined}
              onSelect={id=>{setTargetId(id);setFile(undefined);stopPicking();setMessage('');
                const input=document.getElementById(panelId)?.querySelector<HTMLInputElement>('input[type=file]');if(input)input.value='';}}/>
          </div>
          {destination&&<PreviewDestinationThumb key={destination.id} scene={destination}/>}
          <label>Ou importer une photo 360°<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{
            setFile(e.currentTarget.files?.[0]);setTargetId('');stopPicking();setMessage('');
          }}/></label>
          <p className="nv-preview-panel-hint">Glisse un panorama dans la vue 360° : il devient une sphère au point de dépôt, avec l’apparence de la dernière sphère de cet espace. Tu peux aussi cliquer sur une vignette puis placer la sphère. Pour modifier la sphère, active « Éditer les points ».</p>
        </>}
        {isMedia&&<>
          <label>{tool==='image'?'Fichier photo':'Fichier vidéo'}<input type="file" accept={tool==='image'?'image/*,.heic,.heif':VIDEO_FILE_ACCEPT} onChange={e=>{const f=e.currentTarget.files?.[0];setFile(f);setMediaKey('');if(f)arm();else stopPicking();}}/></label>
          {library.length>0&&<label>ou média de cet espace<select value={mediaKey} onChange={e=>{
            const key=e.target.value;setMediaKey(key);setFile(undefined);if(key)arm();else stopPicking();const input=document.getElementById(panelId)?.querySelector<HTMLInputElement>('input[type=file]');if(input)input.value='';
          }}><option value="">Choisir un média existant…</option>{library.map(item=><option key={item.key} value={item.key} disabled={isCloudMediaRef(item.dataUrl)}>{item.name}{isCloudMediaRef(item.dataUrl)?' · Média non chargé (bibliothèque)':''}</option>)}</select></label>}
        </>}
        {pickRequest?<div className="nv-preview-pick-prompt" aria-live="polite"><Crosshair size={19} aria-hidden="true"/>
          <span><strong>Clique dans le panorama</strong><small>{tool==='lien'&&!sourceReady?'Tu peux placer l’icône avant de coller l’adresse.':'Le point est ajouté au brouillon à l’endroit cliqué.'}</small></span>
          <button type="button" className="nv-preview-panel-close nv-no-fx" aria-label="Annuler la pose" onClick={stopPicking}><X size={16}/></button>
        </div>:<>
          {viewAfter?<p className="nv-preview-panel-hint" aria-live="polite">Reviens à « Avant » pour ajouter un point. La vue « Après » reste sans points.</p>:
            linkAnchor?<div className="nv-preview-quick-groups" role="group" aria-label="Icône à compléter">
              <p className="nv-preview-panel-hint" aria-live="polite">Emplacement choisi. Tu peux changer l’icône avant d’ajouter le lien.</p>
              <button type="button" className="nv-preview-panel-primary nv-no-fx" disabled={busy||!sourceReady} onClick={()=>void submit(linkAnchor)}>Ajouter le lien</button>
              <button type="button" className="nv-preview-panel-position nv-no-fx" disabled={busy} onClick={arm}>Replacer l’icône</button>
            </div>:
            (sourceReady||tool==='lien')?<button type="button" className="nv-preview-panel-primary nv-no-fx" disabled={busy||!scope} onClick={arm}><Crosshair size={16}/>{tool==='lien'?'Placer l’icône':tool==='image'?'Placer la photo':tool==='navigation'?'Placer la sphère':tool==='information'?'Placer le point d’information':'Placer la vidéo'}</button>:
              <p className="nv-preview-panel-hint">{tool==='navigation'?'Choisis un panorama de destination sur sa vignette, puis place la sphère dans la vue 360°.':tool==='information'?'Écris le texte à afficher, puis place le point dans le panorama.':'Choisis un média, puis clique directement dans le panorama.'}</p>}
        </>}

      </>}
      <p className="nv-preview-panel-hint" role="status">{message||'Les changements restent dans le brouillon.'}</p>
    </div>
    <div className="nv-preview-panel-foot"><button type="button" className="nv-preview-panel-save nv-no-fx" disabled={busy} onClick={()=>void save()}><Save size={16}/> Enregistrer le brouillon</button></div>
  </aside>:null);
  return <DevicePreviewFrame device={device} data={frameData} deviceControls={deviceControls} tools={toolbar} panel={panel} exitRef={exitRef} onExit={onExit} onShare={onShare}
    onEscape={escape}
    onSelect={sel=>{if(!canEdit||busy||!pointSelect||sceneScope(sel)!==sceneScope(viewRef.current))return;stopPicking();setTool(null);setPendingLink(undefined);setSelection(sel);}}
    jumpSignal={jumpSignal}
    onView={view=>{
      const nextScope=sceneScope(view);
      if(nextScope!==sceneScope(viewRef.current)){setScope(nextScope);stopPicking();setPendingLink(undefined);setSelection(null);setTargetStatus('idle');}
      viewRef.current=view;
      onView(view);
    }}
    onPick={pick=>{
      if(pick.targetId){
        if(!canEdit||busy||viewAfter||tool!=='navigation'||!dragRequest||pick.request!==dragRequest||sceneScope(pick)!==sceneScope(viewRef.current)||!destinations.some(s=>s.id===pick.targetId))return;
        stopPicking();void submit(pick,pick.targetId);return;
      }
      if(!canEdit||busy||(!sourceReady&&tool!=='lien')||pick.request!==currentRequest.current||sceneScope(pick)!==sceneScope(viewRef.current))return;
      stopPicking();
      if(tool==='lien'&&!sourceReady){setPendingLink(pick);setMessage('');requestAnimationFrame(()=>linkField.current?.focus({preventScroll:true}));return;}
      void submit(pick);
      requestAnimationFrame(()=>panelTitle.current?.focus({preventScroll:true}));
    }}/>;
}
