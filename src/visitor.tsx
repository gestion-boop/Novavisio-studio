import {createRoot} from 'react-dom/client';
import {ErrorBoundary,installErrorLog} from './ErrorBoundary';
import {Tour} from './tour';
import {DEVICE_PREVIEW_EVENT,type DevicePreviewData} from './devicePreview';

installErrorLog();
const root=createRoot(document.getElementById('visitor-root')!);
if(window.frameElement?.matches('.nv-device-preview-shell > iframe')&&new URLSearchParams(location.search).get('studio_preview')==='1'){
  window.addEventListener(DEVICE_PREVIEW_EVENT,event=>{
    const {project,sceneId,topLeftSettings}=(event as CustomEvent<DevicePreviewData>).detail;
    root.render(<ErrorBoundary label="aperçu de la visite"><Tour key={sceneId} project={project} initialSceneId={sceneId} studioPreview topLeftSettings={topLeftSettings}/></ErrorBoundary>);
  });
}else root.render(<ErrorBoundary label="visite exportée"><Tour/></ErrorBoundary>);
