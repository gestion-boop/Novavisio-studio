import {useEffect,useRef,useState} from 'react';
import {ArrowLeftRight,ImagePlus,Trash2} from 'lucide-react';
import type {Viewer} from '@photo-sphere-viewer/core';
import {FullscreenGalleryHoverPreview} from './EditorPanorama';
import {comparisonHex,comparisonLabels,variantView,type VariantView,type ComparisonButtonStyle,type PanoramaComparison} from './panoramaComparison';
import type {Scene} from './storage';
import {panoramaZoomFromViewerLevel} from './panoramaLens';
import './panoramaComparison.css';


export function PanoramaComparisonSettings({scene,after,afterChoices,thumb,afterThumb,inheritedStyle,focusSignal,mode='beforeAfter',onChoose,onRemove,onSettings,onSaveView,onResetView}:{
  scene:Scene;after?:string;afterChoices:Scene[];mode?:'beforeAfter'|'dayNight';thumb?:string;afterThumb?:string;inheritedStyle:Required<ComparisonButtonStyle>;focusSignal:number;
  onChoose:(id:string)=>void;onRemove:()=>void;
  onSettings:(value:PanoramaComparison)=>void;
  onSaveView:(view:VariantView)=>void;onResetView:()=>void;
}){
  const settings=scene.comparison??{};
  const dayNight=mode==='dayNight';
  const baseLabel=dayNight?'Jour':'Avant', altLabel=dayNight?'Nuit':'Après';
  const buttonFields=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(!focusSignal||dayNight)return;
    const frame=requestAnimationFrame(()=>{
      buttonFields.current?.scrollIntoView({block:'nearest'});
      buttonFields.current?.focus({preventScroll:true});
    });
    return ()=>cancelAnimationFrame(frame);
  },[focusSignal,dayNight]);
  const local=settings.buttonStyle;
  const patchButton=(patch:ComparisonButtonStyle)=>onSettings({...settings,buttonStyle:{...local,...patch}});

  const saved=variantView(scene);
  const targetViewer=useRef<Viewer|null>(null);
  const [targetReady,setTargetReady]=useState(false);
  const receiveTarget=(viewer:Viewer|null)=>{targetViewer.current=viewer;setTargetReady(!!viewer);};
  const saveTarget=()=>{
    const viewer=targetViewer.current;if(!viewer)return;
    const {yaw,pitch}=viewer.getPosition();
    onSaveView({yaw,pitch,zoom:viewer.getZoomLevel()});
  };
  const lbl=comparisonLabels(settings);
  const hasSourceChoice=afterChoices.some(item=>item.id===scene.nightSourceSceneId);
  const cards=(['before','after'] as const).map(side=>{
    const isAfter=side==='after',label=isAfter?altLabel:baseLabel;
    const src=isAfter?after:scene.dataUrl;
    const view=src?{...scene,id:scene.id+':'+side+(isAfter?':'+(scene.nightSourceSceneId??'local')+':'+mode:''),name:label,dataUrl:src,
      ...(isAfter&&saved?{arrivalYaw:saved.yaw,arrivalPitch:saved.pitch,...(saved.zoom===undefined?{}:{arrivalZoom:panoramaZoomFromViewerLevel(saved.zoom),arrivalZoomModel:'wide' as const})}:{})}:null;
    return <article className="nv-comparison-card" key={side}>
      <div className="nv-comparison-card-head"><strong>{label}</strong><small>{isAfter?(dayNight?'Variante de nuit':'Version comparative'):'Panorama ouvert dans la visite'}</small></div>
      <div className="nv-comparison-view">{view?<FullscreenGalleryHoverPreview key={view.id} scene={view} thumb={isAfter?afterThumb:thumb} onLiveViewer={isAfter?receiveTarget:undefined}/>:
        <div className="nv-comparison-empty"><ImagePlus size={29} aria-hidden="true"/><span>Choisis un panorama déjà dans la visite</span></div>}</div>
      {isAfter&&<label>Panorama {altLabel}
        <select aria-label={'Panorama '+altLabel+' depuis la galerie'} value={hasSourceChoice?scene.nightSourceSceneId:after?'__existing__':''}
          disabled={!afterChoices.length} onChange={e=>{if(afterChoices.some(s=>s.id===e.target.value))onChoose(e.target.value);}}>
          <option value="" disabled>Choisir dans les panoramas de la visite…</option>
          {!!after&&!hasSourceChoice&&<option value="__existing__" disabled>Vue {altLabel} déjà enregistrée</option>}
          {afterChoices.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        {!afterChoices.length&&<small>Aucun autre panorama 360° dans la galerie affichée.</small>}
      </label>}
      {isAfter&&view&&<div className="nv-comparison-view-actions">
        <button type="button" className="primary" disabled={!targetReady} onClick={saveTarget}>Enregistrer le cadrage {altLabel}</button>
        {saved&&<button type="button" className="style-reset" onClick={onResetView}>Effacer ce cadrage</button>}
      </div>}
    </article>;
  });
  return <section className="nv-comparison-settings" aria-label={dayNight?'Réglages Jour / Nuit':'Réglages Avant / Après'}>
    <p className="hint">{dayNight?'Glisse et zoome dans chaque vue séparément. Enregistre le cadrage de droite pour l’ouverture de la Nuit.':'Glisse et zoome dans chaque vue séparément. Enregistre le cadrage de droite pour l’ouverture de l’Après, sans les sphères ni les points interactifs.'}</p>
    <div className="nv-comparison-grid">{cards}</div>
    {!dayNight&&<div className="nv-comparison-button-settings" ref={buttonFields} tabIndex={-1} aria-label="Réglages du bouton Avant / Après">
      <strong><ArrowLeftRight size={16} aria-hidden="true"/> Bouton de comparaison</strong>
      <label>Libellé à droite<input maxLength={42} value={settings.showAfter??''} placeholder={lbl.after} onChange={e=>onSettings({...settings,showAfter:e.target.value})}/></label>
      <label>Libellé à gauche<input maxLength={42} value={settings.showBefore??''} placeholder={lbl.before} onChange={e=>onSettings({...settings,showBefore:e.target.value})}/></label>
      <div className="nv-comparison-style-grid">
        {([['background','Fond du bouton','#214a72'],['ink','Texte et pictogramme','#ffffff'],['outline','Couleur du contour','#afc6d8']] as const).map(([field,label,fallback])=>{
          const color=local?.[field]??inheritedStyle[field];
          return <label key={field}>{label}<input type="color" value={comparisonHex(color)?color:fallback} onChange={e=>patchButton({[field]:e.target.value})}/></label>;
        })}
        <label>Épaisseur du contour <input type="number" min={0} max={8} step={1} value={local?.outlineWidth??inheritedStyle.outlineWidth}
          onChange={e=>{const width=e.target.valueAsNumber;if(Number.isInteger(width)&&width>=0&&width<=8)patchButton({outlineWidth:width});}}/></label>
      </div>
      <small>Sans personnalisation, le bouton reprend la charte de la visite.</small>
      {local&&<button type="button" className="style-reset nv-comparison-reset-style" onClick={()=>onSettings({...settings,buttonStyle:undefined})}>Reprendre la charte de la visite</button>}
    </div>}
    {after&&<button type="button" className="style-reset" onClick={onRemove}><Trash2 size={15} aria-hidden="true"/> {dayNight?'Retirer la Nuit':'Retirer l’Après'}</button>}
  </section>;
}
