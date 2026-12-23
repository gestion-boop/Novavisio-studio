import {createRoot} from 'react-dom/client';
import {ErrorBoundary,installErrorLog} from './ErrorBoundary';
import {Tour} from './tour';
import {DEVICE_PREVIEW_EVENT,DEVICE_PREVIEW_EXIT,DEVICE_PREVIEW_VIEW,DEVICE_PREVIEW_PICK,DEVICE_PREVIEW_SELECT,DEVICE_PREVIEW_JUMP,isPreviewJump,type PreviewJump,type PreviewPick,type PreviewSelect,type PreviewView,type DevicePreviewData} from './devicePreview';

installErrorLog();
const root=createRoot(document.getElementById('visitor-root')!);
if(window.frameElement?.matches('.nv-device-preview-shell > iframe')&&new URLSearchParams(location.search).get('studio_preview')==='1'){
  // Let the reader's own modal handlers close their UI before exiting Studio.
  window.addEventListener('keydown',event=>{
    if(event.key!=='Escape'||event.defaultPrevented||event.isComposing||
      document.querySelector('[role="dialog"],dialog[open],.tour-overlay,.nv-minimap.is-zoomed'))return;
    if(window.frameElement?.closest('.nv-device-preview')){
      event.preventDefault();
      parent.postMessage(DEVICE_PREVIEW_EXIT,location.origin);
    }
  },{capture:true});
  const reportView=(view:PreviewView)=>window.frameElement?.dispatchEvent(new CustomEvent(DEVICE_PREVIEW_VIEW,{detail:view}));
  const reportPick=(pick:PreviewPick)=>window.frameElement?.dispatchEvent(new CustomEvent(DEVICE_PREVIEW_PICK,{detail:pick}));
  const reportSelect=(sel:PreviewSelect)=>window.frameElement?.dispatchEvent(new CustomEvent(DEVICE_PREVIEW_SELECT,{detail:sel}));
  // « Aller à la destination » demandé par le panneau d'édition du Studio :
  // la fonction de navigation du Tour s'enregistre ici à son montage.
  let jumpToPoint:((jump:PreviewJump)=>void)|undefined;
  window.addEventListener(DEVICE_PREVIEW_JUMP,event=>{
    const jump=(event as CustomEvent<unknown>).detail;
    if(isPreviewJump(jump))jumpToPoint?.(jump);
  });
  window.addEventListener(DEVICE_PREVIEW_EVENT,event=>{
    const {project,sceneId,entryId,view,initialPreview,pickRequest,pointSelect,dragRequest}=(event as CustomEvent<DevicePreviewData>).detail;
    root.render(<ErrorBoundary label="aperçu de la visite"><Tour key={entryId??sceneId} project={project} initialSceneId={sceneId} initialView={view} studioInitialPreview={initialPreview} onPreviewView={reportView} previewPickRequest={pickRequest} previewDragRequest={dragRequest} onPreviewPick={reportPick} onPreviewSelect={reportSelect} registerJump={fn=>{jumpToPoint=fn;}} pointSelect={pointSelect} studioPreview/></ErrorBoundary>);
  });
}else root.render(<ErrorBoundary label="visite exportée"><Tour/></ErrorBoundary>);
