import {createRoot} from 'react-dom/client';
import {ErrorBoundary,installErrorLog} from './ErrorBoundary';
import {Tour} from './tour';
import {DEVICE_PREVIEW_EVENT,DEVICE_PREVIEW_EXIT,type DevicePreviewData} from './devicePreview';

installErrorLog();
const root=createRoot(document.getElementById('visitor-root')!);
if(window.frameElement?.matches('.nv-device-preview-shell > iframe')&&new URLSearchParams(location.search).get('studio_preview')==='1'){
  // Let the reader's own modal handlers close their UI before exiting Studio.
  window.addEventListener('keydown',event=>{
    if(event.key!=='Escape'||event.defaultPrevented||event.isComposing||
      document.querySelector('[role="dialog"],dialog[open],.tour-overlay,.nv-minimap.is-zoomed'))return;
    if(window.frameElement?.closest('.nv-device-preview-full')){
      event.preventDefault();
      parent.postMessage(DEVICE_PREVIEW_EXIT,location.origin);
    }
  },{capture:true});
  window.addEventListener(DEVICE_PREVIEW_EVENT,event=>{
    const {project,sceneId}=(event as CustomEvent<DevicePreviewData>).detail;
    root.render(<ErrorBoundary label="aperçu de la visite"><Tour key={sceneId} project={project} initialSceneId={sceneId} studioPreview/></ErrorBoundary>);
  });
}else root.render(<ErrorBoundary label="visite exportée"><Tour/></ErrorBoundary>);
