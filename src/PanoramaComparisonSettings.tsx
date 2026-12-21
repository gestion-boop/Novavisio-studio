import {useRef,useState} from 'react';
import {ArrowLeftRight,ImagePlus,Trash2} from 'lucide-react';
import type {Viewer} from '@photo-sphere-viewer/core';
import {FullscreenGalleryHoverPreview} from './EditorPanorama';
import {comparisonLabels,type PanoramaComparison} from './panoramaComparison';
import type {Scene} from './storage';
import './panoramaComparison.css';

type Side='before'|'after';
type Mirror=Pick<Viewer,'getPosition'|'getZoomLevel'|'rotate'|'zoom'>;

export function PanoramaComparisonSettings({scene,after,afterChoices,thumb,afterThumb,onImport,onChoose,onRemove,onSettings}:{
  scene:Scene;after?:string;afterChoices:Scene[];thumb?:string;afterThumb?:string;
  onImport:(side:Side,file:File)=>Promise<void>;onChoose:(id:string)=>void;onRemove:()=>void;
  onSettings:(value:PanoramaComparison)=>void;
}){
  const settings=scene.comparison??{};
  const viewers=useRef<Partial<Record<Side,Mirror>>>({});
  const comparing=useRef(false);
  const pose=useRef<{yaw:number;pitch:number;zoom:number}|null>(null);
  const [pending,setPending]=useState<Side|null>(null);
  const inputBefore=useRef<HTMLInputElement>(null),inputAfter=useRef<HTMLInputElement>(null);
  const mirror=(viewer:Mirror)=>{
    const view=pose.current;if(!view||comparing.current)return;
    const here=viewer.getPosition();
    comparing.current=true;
    try{
      const dy=Math.atan2(Math.sin(view.yaw-here.yaw),Math.cos(view.yaw-here.yaw));
      if(Math.abs(dy)>.0005||Math.abs(here.pitch-view.pitch)>.0005)viewer.rotate({yaw:view.yaw,pitch:view.pitch});
      if(Math.abs(viewer.getZoomLevel()-view.zoom)>.2)viewer.zoom(view.zoom);
    }finally{comparing.current=false;}
  };
  const sync=(side:Side)=>{
    const viewer=viewers.current[side];if(!viewer||comparing.current)return;
    pose.current={...viewer.getPosition(),zoom:viewer.getZoomLevel()};
    const peer=viewers.current[side==='before'?'after':'before'];if(peer)mirror(peer);
  };
  const receive=(side:Side,viewer:Mirror|null)=>{
    if(!viewer){delete viewers.current[side];return;}
    viewers.current[side]=viewer;
    if(pose.current)mirror(viewer);else sync(side);
  };
  async function importView(side:Side,file?:File){
    if(!file||pending)return;
    setPending(side);try{await onImport(side,file);}finally{setPending(null);}
  }
  const lbl=comparisonLabels(settings);
  const cards=(['before','after'] as const).map(side=>{
    const isAfter=side==='after', label=isAfter?'Après':'Avant';
    const src=isAfter?after:scene.dataUrl, ref=isAfter?inputAfter:inputBefore;
    const view=src?{...scene,id:scene.id+':'+side,name:label,dataUrl:src}:null;
    return <article className="nv-comparison-card" key={side}
      onDragOver={e=>{if(e.dataTransfer.types.includes('Files'))e.preventDefault();}}
      onDrop={e=>{if(e.dataTransfer.files.length){e.preventDefault();void importView(side,e.dataTransfer.files[0]);}}}>
      <div className="nv-comparison-card-head"><strong>{label}</strong><small>{isAfter?'Version comparative':'Panorama de la visite'}</small></div>
      <div className="nv-comparison-view">{view?<FullscreenGalleryHoverPreview key={view.id} scene={view} thumb={isAfter?afterThumb:thumb} onOrientation={()=>sync(side)} onLiveViewer={viewer=>receive(side,viewer)}/>:
        <div className="nv-comparison-empty"><ImagePlus size={29} aria-hidden="true"/><span>Ajoute le panorama Après</span></div>}</div>
      <input ref={ref} type="file" hidden accept="image/jpeg,image/png,image/webp" aria-label={'Importer le panorama '+label}
        onChange={e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value='';void importView(side,file);}}/>
      <button type="button" className="import" disabled={!!pending} onClick={()=>ref.current?.click()}>{pending===side?'Import en cours…':src?'Remplacer l’'+label:'Importer l’'+label}</button>
      {isAfter&&<label>Ou depuis la galerie
        <select aria-label="Panorama Après depuis la galerie" value={scene.nightSourceSceneId??''} onChange={e=>{if(e.target.value)onChoose(e.target.value);}}>
          <option value="">Choisir un panorama…</option>
          {afterChoices.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </label>}
    </article>;
  });
  return <section className="nv-comparison-settings" aria-label="Réglages Avant / Après">
    <p className="hint">Les deux vues gardent le même angle. Les sphères et points interactifs sont masqués dans l’Après.</p>
    <div className="nv-comparison-grid">{cards}</div>
    <div className="nv-comparison-button-settings">
      <strong><ArrowLeftRight size={16} aria-hidden="true"/> Bouton de comparaison</strong>
      <label>Texte pour passer à l’Après<input maxLength={42} value={settings.showAfter??''} placeholder={lbl.after} onChange={e=>onSettings({...settings,showAfter:e.target.value})}/></label>
      <label>Texte pour revenir à l’Avant<input maxLength={42} value={settings.showBefore??''} placeholder={lbl.before} onChange={e=>onSettings({...settings,showBefore:e.target.value})}/></label>
      <small>Couleurs et contour repris de la barre de cette visite.</small>
    </div>
    {after&&<button type="button" className="style-reset" onClick={onRemove}><Trash2 size={15} aria-hidden="true"/> Retirer l’Après</button>}
  </section>;
}
