import {PointGlyphIcon} from './PointStyleControls';
import {pointGlyphs,type PointGlyph} from './pointIconPalette';
import {linkIconCatalog,resolvePreviewLinkIcon,type PreviewLinkIcon} from './previewLinkIcon';
import {VIDEO_FILE_ACCEPT} from './videoImport';
import {useEffect,useId,useMemo,useRef,useState,type ReactNode} from 'react';
import {Image,Info,Link2,Save,SlidersHorizontal,Video,X,Crosshair,ScanEye,Check,Navigation} from 'lucide-react';
import {PlanButtonAppearance} from './PlanButtonAppearance';
import {DevicePreviewFrame} from './DevicePreviewFrame';
import {StudioDockWave} from './StudioDockWave';
import {PreviewDestinationThumb} from './PreviewDestinationThumb';
import {safeLink} from './EditorPanorama';
import {visitMedia} from './visitMedia';
import {inPhase} from './phase';
import {isPopupMedia} from './mediaDisplay';
import {displaySceneName} from './sceneDisplayName';
import type {PreviewPick,PreviewView,DevicePreviewData,PreviewDevice} from './devicePreview';
import type {BarButtonColors,BarStyle,Hotspot,StudioProject} from './storage';
import './previewQuickSettings.css';

export type PreviewPointInput={type:'navigation'|'information'|'lien'|'image'|'video';title:string;text?:string;url?:string;linkIcon?:PreviewLinkIcon;file?:File;mediaKey?:string;targetId?:string;placement:PreviewPick;onConversionProgress?:(percent:number)=>void};
export type PreviewPointPatch=Pick<Hotspot,'title'>&Partial<Pick<Hotspot,'text'|'url'|'iconSize'>>;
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
  onUpdatePoint:(view:PreviewView,pointId:string,patch:PreviewPointPatch)=>boolean;
  onSaveTarget:(view:PreviewView)=>Promise<boolean>;
  planStyle:BarStyle;
  barButton?:BarButtonColors;
  onChange:(patch:Partial<BarStyle>)=>void;
};
const tools=[
  ['navigation','Navigation','Navigation',Navigation],
  ['information','Info','Ajouter un point d’information',Info],
  ['lien','Lien','Ajouter un lien',Link2],
  ['image','Photo','Ajouter une photo',Image],
  ['video','Vidéo','Ajouter une vidéo',Video],
  ['settings','Réglages','Réglages en direct',SlidersHorizontal],
] as const;
const fields=[
  {key:'background',label:'Fond de la barre'},
  {key:'button',label:'Fond des boutons'},
  {key:'icon',label:'Pictogrammes'},
] as const;
const sceneScope=(view?:Pick<PreviewView,'sceneId'|'spaceId'|'night'>)=>view?JSON.stringify([view.sceneId,view.spaceId??null,!!view.night]):'';

export function PreviewWorkspace({device,data,project,canEdit,spaceId,deviceControls,exitRef,onExit,onShare,sharingOpen,onView,onAdd,onSave,onUpdatePoint,onSaveTarget,planStyle,barButton,onChange}:WorkspaceProps){
  const [tool,setTool]=useState<Tool|null>(null);
  const [section,setSection]=useState<'bar'|'plan'|'points'>('bar');
  const [inspectId,setInspectId]=useState('');
  const [inspectSearch,setInspectSearch]=useState('');
  const [inspectTitle,setInspectTitle]=useState('');
  const [inspectText,setInspectText]=useState('');
  const [inspectUrl,setInspectUrl]=useState('');
  const [inspectSize,setInspectSize]=useState<number>();
  const inspectToken=useId();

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
  const inspectRequest=canEdit&&tool==='settings'&&section==='points'&&scope?inspectToken:undefined;
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const [targetStatus,setTargetStatus]=useState<'idle'|'saving'|'saved'|'error'>('idle');
  const panelId=useId(), titleId=useId();
  const panelTitle=useRef<HTMLHeadingElement>(null);
  const launcher=useRef<HTMLButtonElement>();
  const tone=tool==='settings'?'settings':tool??'settings';
  const linkAnchor=tool==='lien'&&pendingLink&&scope===sceneScope(pendingLink)?pendingLink:undefined;
  const frameData=useMemo(()=>{
    if(!linkAnchor)return {...data,pickRequest,inspectRequest};
    // This point exists only in Studio’s reader copy, never in the editable
    // project, until a valid address is confirmed.
    const pin:Hotspot={id:'nv-preview-link-anchor:'+linkAnchor.request,type:'lien',title:'Lien à compléter',
      target:'',text:'',yaw:linkAnchor.yaw,pitch:linkAnchor.pitch,...(linkAnchor.night?{phase:'night' as const}:{})};
    let marker=pin;
    let icons=data.project.icons;
    if(linkIcon){try{const resolved=resolvePreviewLinkIcon(data.project,pin,linkIcon);marker=resolved.point;icons=resolved.icons;}
      catch{/* The provisional marker remains visible; submitting will explain the issue. */}}
    return {...data,pickRequest,project:{...data.project,icons,scenes:data.project.scenes.map(s=>
      s.id===linkAnchor.sceneId?{...s,hotspots:[...s.hotspots,marker]}:s)}};
  },[data,pickRequest,linkAnchor,linkIcon,inspectRequest]);
  const scene=project.scenes.find(sc=>sc.id===viewRef.current?.sceneId);
  const selection=project.spaces?.find(s=>s.id===(viewRef.current?.spaceId??spaceId))??null;
  const library=useMemo(()=>tool==='image'||tool==='video'?visitMedia(project,tool,selection).filter(item=>!item.pdf):[],[project,tool,selection]);
  const destinations=data.project.scenes.filter(s=>!s.excluded&&s.id!==(viewRef.current?.sceneId??data.sceneId)&&
    (!selection||selection.sceneIds.includes(s.id)));
  const destination=destinations.find(s=>s.id===targetId);
  const isMedia=tool==='image'||tool==='video';
  const sourceReady=tool==='information'?!!information.trim():tool==='lien'?!!safeLink(url):tool==='navigation'?!!file||!!destination:!!(file||mediaKey);
  const viewAfter=!!viewRef.current?.night&&!!(scene?.comparison||scene?.pairMode==='beforeafter');
  const inspectPoints=viewAfter?[]:(data.project.scenes.find(sc=>sc.id===viewRef.current?.sceneId)?.hotspots??[]).filter(h=>inPhase(h,!!viewRef.current?.night));
  const inspectPoint=inspectPoints.find(h=>h.id===inspectId);
  const sharedPointNote=!!(project.spaces??[]).some(sp=>sp.sceneIds.includes(viewRef.current?.sceneId??''));
  const choosePoint=(point:Hotspot)=>{setInspectId(point.id);setInspectTitle(point.title);setInspectText(point.text);setInspectUrl(point.url??'');setInspectSize(point.iconSize);setMessage('');};
  const applyPoint=()=>{const v=viewRef.current;if(!v||!inspectPoint)return;
    const link=inspectPoint.type==='lien'?safeLink(inspectUrl):undefined;
    if(inspectPoint.type==='lien'&&!link){setMessage('Renseigne une adresse valide (https, mailto ou tel).');return;}
    const update:PreviewPointPatch={title:inspectTitle.trim(),...(inspectPoint.type==='information'?{text:inspectText}:{}),...(link?{url:link}:{}),...(inspectSize!==undefined?{iconSize:inspectSize}:{})};
    setMessage(onUpdatePoint(v,inspectPoint.id,update)?'Point modifié dans le brouillon.':'Le point ou le panorama a changé. Sélectionne-le de nouveau.');
  };
  const stopPicking=()=>{currentRequest.current=undefined;setPickRequest(undefined);};
  const arm=()=>{
    if(!canEdit||busy||!scope||viewAfter)return;
    const request=crypto.randomUUID();
    currentRequest.current=request;setPickRequest(request);setMessage('');
  };
  const close=()=>{setTool(null);setInspectId('');setPendingLink(undefined);stopPicking();launcher.current?.focus({preventScroll:true});};
  const escape=()=>{if(sharingOpen)return;if(currentRequest.current){stopPicking();return;}if(tool)close();else onExit();};
  // Keep the frame mounted and keep its last view even when flipping through tools.
  useEffect(()=>{if(tool)panelTitle.current?.focus({preventScroll:true});},[tool]);
  useEffect(()=>{if(!canEdit){setTool(null);currentRequest.current=undefined;setPickRequest(undefined);}},[canEdit]);
  const show=(next:Tool,event:React.MouseEvent<HTMLButtonElement>)=>{
    if(tool===next){close();return;}
    launcher.current=event.currentTarget;
    setTool(next);setInspectId('');setTitle('');setInformation('');setUrl('');setLinkIcon(undefined);setFile(undefined);setMediaKey('');setTargetId('');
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
  const submit=async(placement:PreviewPick)=>{
    if(!tool||tool==='settings'||!sourceReady||busy||viewAfter)return;
    const label=tool==='navigation'?title.trim():tool==='information'?title.trim()||'Information':title.trim()||file?.name.replace(/\.[^.]+$/,'')||library.find(item=>item.key===mediaKey)?.name||tools.find(item=>item[0]===tool)?.[1]||'';
    const input={type:tool,title:label.slice(0,120),text:tool==='information'?information.trim():undefined,url:tool==='lien'?safeLink(url)??undefined:undefined,file,mediaKey,targetId,placement,linkIcon:tool==='lien'?linkIcon:undefined,onConversionProgress:(percent:number)=>setMessage('Conversion MOV… '+percent+' %')};
    setBusy(true);setMessage('Ajout en cours…');
    try{
      await onAdd(input);
      setMessage(tool==='navigation'?(file?'Panorama importé et sphère ajoutée. Enregistre le brouillon pour les conserver.':'Sphère ajoutée. Enregistre le brouillon pour la conserver.'):'Point ajouté à l’aperçu. Enregistre le brouillon pour le conserver.');
      setTitle('');setInformation('');setUrl('');setLinkIcon(undefined);setFile(undefined);setMediaKey('');setTargetId('');setPendingLink(undefined);
      const el=document.getElementById(panelId)?.querySelector<HTMLInputElement>('input[type=file]');if(el)el.value='';
    }catch(error){setMessage(error instanceof Error?error.message:'Impossible d’ajouter ce point.');}
    finally{setBusy(false);}
  };
  const currentTool=tools.find(item=>item[0]===tool);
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
      <span className="nv-preview-target-status" role="status">{targetStatus==='saved'?(viewAfter?'Vue Après enregistrée dans le brouillon.':viewRef.current?.via?'Vue cible de cette sphère enregistrée dans le brouillon.':'Vue cible enregistrée dans le brouillon.'):targetStatus==='error'?'Le cadrage n’a pas pu être enregistré.':targetStatus==='saving'?'Enregistrement du cadrage…':''}</span>
    </div>}
  </>;
  const panel=canEdit&&tool&&currentTool?<aside id={panelId} className={'nv-preview-quick-settings nv-preview-tone-'+tone} aria-labelledby={titleId}
    onKeyDown={event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();escape();}}}>
    <header className="nv-preview-panel-head">
      <div><small>{scene?.name||'Aperçu de la visite'}</small><h2 id={titleId} ref={panelTitle} tabIndex={-1}>{currentTool[2]}</h2></div>
      <button type="button" className="nv-preview-panel-close nv-no-fx" aria-label="Fermer le panneau" onClick={close}><X size={20}/></button>
    </header>
    <div className="nv-preview-quick-body">
      {tool==='settings'?<>
        <div className="nv-preview-quick-groups" role="group" aria-label="Élément à modifier">
          <button type="button" aria-pressed={section==='bar'} onClick={()=>setSection('bar')}>Barre du bas</button>
          <button type="button" aria-pressed={section==='plan'} onClick={()=>setSection('plan')}>Bouton Plan</button>
          <button type="button" aria-pressed={section==='points'} onClick={()=>{setSection('points');setInspectId('');setMessage('');}}>Points</button>
        </div>
        {section==='bar'?<div className="nv-preview-quick-colors" role="group" aria-label="Couleurs de la barre du bas">
          {fields.map(({key,label})=><label key={key} className="nv-preview-quick-color"><span>{label}</span>
            <input type="color" disabled={busy} value={project.barStyle[key]} onChange={event=>{setMessage('');onChange({[key]:event.target.value});}}/>
          </label>)}
        </div>:section==='points'?<>
          <p className="nv-preview-panel-hint">Clique directement sur un point dans le panorama ou choisis-le ci-dessous. Pour naviguer normalement, ferme les réglages.</p>
          {viewAfter?<p className="nv-preview-panel-hint">Reviens à « Avant » pour modifier les points.</p>:<>
          <label>Rechercher un point<input type="search" value={inspectSearch} placeholder="Nom ou type…" onChange={e=>setInspectSearch(e.currentTarget.value)}/></label>
          <div className="nv-preview-inspect-list" role="group" aria-label="Points à modifier">{inspectPoints.filter(h=>(h.title+' '+h.type).toLocaleLowerCase('fr').includes(inspectSearch.trim().toLocaleLowerCase('fr'))).map(h=><button type="button" key={h.id} aria-pressed={inspectId===h.id} onClick={()=>choosePoint(h)}><strong>{h.title||h.type}</strong><small>{h.type==='navigation'?'Navigation':h.type==='lien'?'Lien':h.type==='information'?'Information':h.type==='image'?'Photo':'Vidéo'}</small></button>)}</div>
          {!inspectPoints.length&&<p className="nv-preview-panel-hint">Aucun point visible dans ce panorama.</p>}
          {inspectPoint&&<>
            <label>Nom du point<input value={inspectTitle} maxLength={120} onChange={e=>setInspectTitle(e.currentTarget.value)}/></label>
            {inspectPoint.type==='information'&&<label>Texte de l’information<textarea value={inspectText} rows={4} maxLength={8000} onChange={e=>setInspectText(e.currentTarget.value)}/></label>}
            {inspectPoint.type==='lien'&&<label>Adresse du lien<input type="url" value={inspectUrl} onChange={e=>setInspectUrl(e.currentTarget.value)}/></label>}
            {(inspectPoint.type!=='image'&&inspectPoint.type!=='video'||isPopupMedia(inspectPoint))&&<label>Taille de l’icône · {inspectSize??(inspectPoint.sphere?90:isPopupMedia(inspectPoint)?42:28)} px<input type="range" min={16} max={120} value={inspectSize??(inspectPoint.sphere?90:isPopupMedia(inspectPoint)?42:28)} onChange={e=>setInspectSize(+e.currentTarget.value)}/></label>}
            {sharedPointNote&&<p className="nv-preview-panel-hint">Ce panorama est référencé dans un ou plusieurs espaces. Modifier son point modifie aussi ces espaces du même projet.</p>}
            <button type="button" className="nv-preview-panel-primary" disabled={busy} onClick={applyPoint}>{sharedPointNote?'Appliquer au panorama partagé':'Appliquer au point'}</button>
          </>}
          </>}
        </>:<PlanButtonAppearance style={planStyle} barButton={barButton} onChange={patch=>{if(!busy){setMessage('');onChange(patch);}}}/>}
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
          <label>Panorama de destination<select value={targetId} onChange={e=>{
            const id=e.currentTarget.value;setTargetId(id);setFile(undefined);stopPicking();setMessage('');
            const input=document.getElementById(panelId)?.querySelector<HTMLInputElement>('input[type=file]');if(input)input.value='';
          }}><option value="">Choisir un panorama…</option>{destinations.map(s=><option key={s.id} value={s.id}>{displaySceneName(s.name)}</option>)}</select></label>
          {destination&&<PreviewDestinationThumb key={destination.id} scene={destination}/>}
          <label>Ou importer une photo 360°<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{
            setFile(e.currentTarget.files?.[0]);setTargetId('');stopPicking();setMessage('');
          }}/></label>
          <p className="nv-preview-panel-hint">La nouvelle sphère reprend l’apparence de la dernière sphère disponible dans cet espace.</p>
        </>}
        {isMedia&&<>
          <label>{tool==='image'?'Fichier photo':'Fichier vidéo'}<input type="file" accept={tool==='image'?'image/*,.heic,.heif':VIDEO_FILE_ACCEPT} onChange={e=>{const f=e.currentTarget.files?.[0];setFile(f);setMediaKey('');if(f)arm();else stopPicking();}}/></label>
          {library.length>0&&<label>ou média de cet espace<select value={mediaKey} onChange={e=>{
            const key=e.target.value;setMediaKey(key);setFile(undefined);if(key)arm();else stopPicking();const input=document.getElementById(panelId)?.querySelector<HTMLInputElement>('input[type=file]');if(input)input.value='';
          }}><option value="">Choisir un média existant…</option>{library.map(item=><option key={item.key} value={item.key}>{item.name}</option>)}</select></label>}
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
              <p className="nv-preview-panel-hint">{tool==='navigation'?'Choisis un panorama de destination, puis place la sphère dans la vue 360°.':tool==='information'?'Écris le texte à afficher, puis place le point dans le panorama.':'Choisis un média, puis clique directement dans le panorama.'}</p>}
        </>}

      </>}
      <p className="nv-preview-panel-hint" role="status">{message||'Les changements restent dans le brouillon.'}</p>
    </div>
    <div className="nv-preview-panel-foot"><button type="button" className="nv-preview-panel-save nv-no-fx" disabled={busy} onClick={()=>void save()}><Save size={16}/> Enregistrer le brouillon</button></div>
  </aside>:null;
  return <DevicePreviewFrame device={device} data={frameData} deviceControls={deviceControls} tools={toolbar} panel={panel} exitRef={exitRef} onExit={onExit} onShare={onShare}
    onEscape={escape} onView={view=>{
      const nextScope=sceneScope(view);
      if(nextScope!==sceneScope(viewRef.current)){setScope(nextScope);stopPicking();setPendingLink(undefined);setInspectId('');setInspectSearch('');setTargetStatus('idle');}
      viewRef.current=view;
      onView(view);
    }}
    onPick={pick=>{
      if(inspectRequest&&pick.request===inspectRequest&&pick.pointId&&sceneScope(pick)===sceneScope(viewRef.current)&&!busy){const found=inspectPoints.find(h=>h.id===pick.pointId);if(found)choosePoint(found);return;}
      if(pick.pointId||!canEdit||busy||(!sourceReady&&tool!=='lien')||pick.request!==currentRequest.current||sceneScope(pick)!==sceneScope(viewRef.current))return;
      stopPicking();
      if(tool==='lien'&&!sourceReady){setPendingLink(pick);setMessage('');requestAnimationFrame(()=>linkField.current?.focus({preventScroll:true}));return;}
      void submit(pick);
      requestAnimationFrame(()=>panelTitle.current?.focus({preventScroll:true}));
    }}/>;
}
