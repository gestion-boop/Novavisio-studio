import {confirmAsk} from './confirmDialog';
import {useMemo,useState,type ReactNode} from 'react';
import {FileText,Image as ImageIcon,Upload,Video,X,Trash2} from 'lucide-react';
import {visitMedia,type MediaKind} from './visitMedia';
import {type PointPdf} from './pdfMedia';
import {isCloudMediaRef,type StudioProject} from './storage';
import type {StudioSpace} from './spaces';

/**
 * Choisir un média : on voit d'abord les photos / vidéos déjà utilisées dans la visite ouverte.
 * « Importer depuis l'ordinateur » ouvre le sélecteur du système ; l'annuler laisse cette fenêtre ouverte.
 */
export function MediaPicker({kind,project,space,onPick,onImport,onClose,onDeleteLibrary,banner,extraImport,onRetryVideo,retryingVideo}:{
  onRetryVideo?:(ref:string)=>void;retryingVideo?:string|null;
  kind:MediaKind;project:StudioProject;space?:StudioSpace|null;onDeleteLibrary?:(id:string)=>void;
  onPick:(item:{name:string;dataUrl?:string;url?:string;pdf?:PointPdf})=>void;onImport:()=>void;onClose:()=>void;banner?:ReactNode;extraImport?:ReactNode;
}){
  const [removed,setRemoved]=useState<Set<string>>(new Set());
  const items=useMemo(()=>visitMedia(project,kind,space).filter(item=>!removed.has(item.key)),[project,kind,space,removed]);
  const label=kind==='image'?'photo':'vidéo';
  return <div className="overlay nv-mediapicker-overlay" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}}>
    <section className="nv-mediapicker" role="dialog" aria-modal="true" aria-label={'Choisir une '+label}>
      <header><div><strong>{kind==='image'?<ImageIcon size={18}/>:<Video size={18}/>} Choisir une {label}</strong>
        <small>{space?'Espace « '+space.name+' » : seuls ses médias sont proposés.':'Reprends un média de cette visite, ou importe-en un nouveau depuis ton ordinateur.'}</small></div>
        <button type="button" onClick={onClose} aria-label="Fermer"><X size={20}/></button></header>
      {banner}
      <button type="button" className="nv-mediapicker-import" onClick={onImport}><Upload size={18}/> Importer {kind==='image'?'une photo':'une vidéo'} depuis l’ordinateur</button>
      {extraImport}
      {items.length===0&&<p className="nv-mediapicker-info">{kind==='image'?'Aucune photo ni PDF pour l’instant.':'Aucune vidéo pour l’instant.'} Les imports sont réutilisables dans cette visite uniquement.</p>}
      <div className="nv-mediapicker-grid">
        {items.map(item=><div className="nv-media-tile" key={item.key}>
          <button type="button" className="nv-media-tile-main" disabled={isCloudMediaRef(item.dataUrl)} onClick={()=>onPick({name:item.name,dataUrl:item.dataUrl,url:item.url,pdf:item.pdf})} title={item.name}>
            <span className="nv-media-thumb">{item.pdf?<span className="nv-media-pdf-thumb"><FileText size={34} aria-hidden="true"/><b>PDF</b></span>:kind==='image'
              ?<img src={item.dataUrl} alt="" loading="lazy" draggable={false}/>
              :((item.dataUrl?.length??0)>20_000_000)||isCloudMediaRef(item.dataUrl)?<Video size={34} aria-hidden="true"/>:<video src={(item.dataUrl??item.url??'')+'#t=0.3'} preload="metadata" muted playsInline/>}</span>
            <strong>{item.name}</strong><small>{isCloudMediaRef(item.dataUrl)?'Média Cloud non chargé':item.origin==='bibliotheque'?'Bibliothèque de la visite':'Dans cette visite'}</small>
          </button>
          {kind==='video'&&isCloudMediaRef(item.dataUrl)&&<button type="button" disabled={!!retryingVideo} onClick={()=>onRetryVideo?.(item.dataUrl!)}>{retryingVideo===item.dataUrl?'Récupération…':'Récupérer la vidéo'}</button>}
          {item.libId&&onDeleteLibrary&&<button type="button" className="nv-media-tile-del" aria-label={'Supprimer '+item.name+' de la bibliothèque'} title="Supprimer de la bibliothèque de cette visite"
            onClick={async ()=>{if(await confirmAsk('Supprimer « '+item.name+' » de la bibliothèque de cette visite ? (Les cadres qui l’utilisent déjà la gardent.)')){onDeleteLibrary(item.libId!);setRemoved(s=>new Set(s).add(item.key));}}}><Trash2 size={15}/></button>}
        </div>)}
      </div>
    </section>
  </div>;
}
