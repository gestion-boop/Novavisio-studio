import {useEffect,useId,useMemo,useRef,useState,type ReactNode} from 'react';
import {Image,Link2,Save,SlidersHorizontal,Video,X,Crosshair,Check} from 'lucide-react';
import {PlanButtonAppearance} from './PlanButtonAppearance';
import {DevicePreviewFrame} from './DevicePreviewFrame';
import {StudioDockWave} from './StudioDockWave';
import {safeLink} from './EditorPanorama';
import {visitMedia} from './visitMedia';
import type {PreviewPick,PreviewView,DevicePreviewData,PreviewDevice} from './devicePreview';
import type {BarButtonColors,BarStyle,StudioProject} from './storage';
import './previewQuickSettings.css';

export type PreviewPointInput={type:'lien'|'image'|'video';title:string;url?:string;file?:File;mediaKey?:string;placement:PreviewPick};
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
  onView:(view:PreviewView)=>void;
  onAdd:(input:PreviewPointInput)=>Promise<void>;
  onSave:()=>Promise<boolean>;
  planStyle:BarStyle;
  barButton?:BarButtonColors;
  onChange:(patch:Partial<BarStyle>)=>void;
};
const tools=[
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

export function PreviewWorkspace({device,data,project,canEdit,spaceId,deviceControls,exitRef,onExit,onView,onAdd,onSave,planStyle,barButton,onChange}:WorkspaceProps){
  const [tool,setTool]=useState<Tool|null>(null);
  const [section,setSection]=useState<'bar'|'plan'>('bar');
  const [title,setTitle]=useState('');
  const [url,setUrl]=useState('');
  const [file,setFile]=useState<File>();
  const [mediaKey,setMediaKey]=useState('');
  const [pickRequest,setPickRequest]=useState<string>();
  const [placement,setPlacement]=useState<PreviewPick>();
  const viewRef=useRef<PreviewView>();
  const [scope,setScope]=useState('');
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const panelId=useId(), titleId=useId();
  const panelTitle=useRef<HTMLHeadingElement>(null);
  const launcher=useRef<HTMLButtonElement>();
  const tone=tool==='settings'?'settings':tool??'settings';
  const frameData=useMemo(()=>({...data,pickRequest}),[data,pickRequest]);
  const scene=project.scenes.find(sc=>sc.id===viewRef.current?.sceneId);
  const selection=project.spaces?.find(s=>s.id===(viewRef.current?.spaceId??spaceId))??null;
  const library=useMemo(()=>tool==='image'||tool==='video'?visitMedia(project,tool,selection).filter(item=>!item.pdf):[],[project,tool,selection]);
  const isMedia=tool==='image'||tool==='video';
  const sourceReady=tool==='lien'?!!safeLink(url):!!(file||mediaKey);
  const validPlace=placement&&scope===sceneScope(placement)?placement:undefined;
  const close=()=>{setTool(null);setPickRequest(undefined);launcher.current?.focus({preventScroll:true});};
  // Keep the frame mounted and keep its last view even when flipping through tools.
  useEffect(()=>{if(tool)panelTitle.current?.focus({preventScroll:true});},[tool]);
  useEffect(()=>{if(!canEdit){setTool(null);setPickRequest(undefined);}},[canEdit]);
  const show=(next:Tool,event:React.MouseEvent<HTMLButtonElement>)=>{
    if(tool===next){close();return;}
    launcher.current=event.currentTarget;
    setTool(next);setTitle('');setUrl('');setFile(undefined);setMediaKey('');
    setMessage('');setPlacement(undefined);setPickRequest(undefined);
  };
  const save=async()=>{
    setBusy(true);setMessage('Enregistrement…');
    try{setMessage(await onSave()?'Brouillon enregistré. Aucune visite republiée.':'Le brouillon n’a pas pu être enregistré.');}
    catch{setMessage('Le brouillon n’a pas pu être enregistré.');}
    finally{setBusy(false);}
  };
  const submit=async()=>{
    if(!tool||tool==='settings'||!validPlace||!sourceReady||busy)return;
    const label=title.trim()||file?.name.replace(/\.[^.]+$/,'')||library.find(item=>item.key===mediaKey)?.name||tools.find(item=>item[0]===tool)?.[1]||'';
    const input={type:tool,title:label.slice(0,120),url:tool==='lien'?safeLink(url)??undefined:undefined,file,mediaKey,placement:validPlace};
    setBusy(true);setMessage('Ajout en cours…');
    try{
      await onAdd(input);
      setMessage('Point ajouté à l’aperçu. Enregistre le brouillon pour le conserver.');
      setPlacement(undefined);setTitle('');setUrl('');setFile(undefined);setMediaKey('');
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
    </div>}
  </>;
  const panel=canEdit&&tool&&currentTool?<aside id={panelId} className={'nv-preview-quick-settings nv-preview-tone-'+tone} aria-labelledby={titleId}
    onKeyDown={event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close();}}}>
    <header className="nv-preview-panel-head">
      <div><small>{scene?.name||'Aperçu de la visite'}</small><h2 id={titleId} ref={panelTitle} tabIndex={-1}>{currentTool[2]}</h2></div>
      <button type="button" className="nv-preview-panel-close nv-no-fx" aria-label="Fermer le panneau" onClick={close}><X size={20}/></button>
    </header>
    <div className="nv-preview-quick-body">
      {tool==='settings'?<>
        <div className="nv-preview-quick-groups" role="group" aria-label="Élément à modifier">
          <button type="button" aria-pressed={section==='bar'} onClick={()=>setSection('bar')}>Barre du bas</button>
          <button type="button" aria-pressed={section==='plan'} onClick={()=>setSection('plan')}>Bouton Plan</button>
        </div>
        {section==='bar'?<div className="nv-preview-quick-colors" role="group" aria-label="Couleurs de la barre du bas">
          {fields.map(({key,label})=><label key={key} className="nv-preview-quick-color"><span>{label}</span>
            <input type="color" disabled={busy} value={project.barStyle[key]} onChange={event=>{setMessage('');onChange({[key]:event.target.value});}}/>
          </label>)}
        </div>:<PlanButtonAppearance style={planStyle} barButton={barButton} onChange={patch=>{if(!busy){setMessage('');onChange(patch);}}}/>}
      </>:<>
        <label>Titre <small>(facultatif)</small><input type="text" value={title} maxLength={120} placeholder={currentTool[1]} onChange={e=>setTitle(e.target.value)}/></label>
        {tool==='lien'?<label>Adresse du lien<input type="url" value={url} placeholder="https://…" onChange={e=>setUrl(e.target.value)}/></label>:null}
        {isMedia&&<>
          <label>{tool==='image'?'Fichier photo':'Fichier vidéo'}<input type="file" accept={tool==='image'?'image/*,.heic,.heif':'video/mp4,video/webm'} onChange={e=>{setFile(e.currentTarget.files?.[0]);setMediaKey('');}}/></label>
          {library.length>0&&<label>ou média de cet espace<select value={mediaKey} onChange={e=>{
            setMediaKey(e.target.value);setFile(undefined);const input=document.getElementById(panelId)?.querySelector<HTMLInputElement>('input[type=file]');if(input)input.value='';
          }}><option value="">Choisir un média existant…</option>{library.map(item=><option key={item.key} value={item.key}>{item.name}</option>)}</select></label>}
        </>}
        <button type="button" className="nv-preview-panel-position nv-no-fx" disabled={busy||!scope} aria-pressed={!!pickRequest} onClick={()=>{
          if(pickRequest){setPickRequest(undefined);return;}
          setMessage('');setPickRequest(crypto.randomUUID());
        }}>{validPlace&&!pickRequest?<Check size={17}/>:<Crosshair size={17}/>}
        {pickRequest?'Annuler le choix':validPlace?'Emplacement choisi · modifier':'Choisir l’emplacement'}</button>
        <p className="nv-preview-panel-hint" aria-live="polite">{pickRequest?'Clique sur le panorama, à l’endroit où le point doit apparaître.':validPlace?'L’emplacement est prêt.':'Place le point directement dans le panorama.'}</p>
        <button type="button" className="nv-preview-panel-primary nv-no-fx" disabled={!validPlace||!sourceReady||!!pickRequest||busy} onClick={()=>void submit()}>Ajouter {tool==='lien'?'le lien':tool==='image'?'la photo':'la vidéo'}</button>
      </>}
      <p className="nv-preview-panel-hint" role="status">{message||'Les changements restent dans le brouillon.'}</p>
    </div>
    <div className="nv-preview-panel-foot"><button type="button" className="nv-preview-panel-save nv-no-fx" disabled={busy} onClick={()=>void save()}><Save size={16}/> Enregistrer le brouillon</button></div>
  </aside>:null;
  return <DevicePreviewFrame device={device} data={frameData} deviceControls={deviceControls} tools={toolbar} panel={panel} exitRef={exitRef} onExit={onExit}
    onEscape={tool?close:onExit} onView={view=>{
      const nextScope=sceneScope(view);
      if(nextScope!==sceneScope(viewRef.current)){setScope(nextScope);setPickRequest(undefined);}
      viewRef.current=view;
      onView(view);
    }}
    onPick={pick=>{
      if(!canEdit||busy||pick.request!==pickRequest||sceneScope(pick)!==sceneScope(viewRef.current))return;
      setPlacement(pick);setPickRequest(undefined);setMessage('');
      requestAnimationFrame(()=>panelTitle.current?.focus({preventScroll:true}));
    }}/>;
}
