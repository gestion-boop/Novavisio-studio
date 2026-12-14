import {useState} from 'react';
import {Download} from 'lucide-react';
import type {StudioProject} from './storage';
import {collectProjectMedia,downloadAllMedia} from './mediaDownload';
import {ProgressBar} from './ProgressBar';
import type {ProgressCounts} from './progress';

/** Téléchargement des photos et vidéos du projet (ZIP) + autorisation donnée aux visiteurs. */
export function MediaDownloadSettings({project,onAllowVisitors,onStatus}:{project:StudioProject;onAllowVisitors:(allow:boolean)=>void;onStatus:(message:string)=>void}){
  const [withPanoramas,setWithPanoramas]=useState(false);
  const [busy,setBusy]=useState('');
  const [counts,setCounts]=useState<ProgressCounts|null>(null);
  const photos=collectProjectMedia(project).filter(e=>e.kind==='photo').length;
  const videos=collectProjectMedia(project).filter(e=>e.kind==='video').length;
  const run=async()=>{
    setBusy('Préparation…');
    try{
      const r=await downloadAllMedia(project,{panoramas:withPanoramas,onProgress:(d,t)=>{setBusy('Téléchargement '+d+'/'+t+'…');setCounts({done:d,total:t});}});
      onStatus(r.added?r.added+' fichier'+(r.added>1?'s':'')+' téléchargé'+(r.added>1?'s':'')+' dans le ZIP'+(r.failed.length?' · '+r.failed.length+' inaccessible'+(r.failed.length>1?'s':'')+' (voir LISEZ-MOI.txt)':''):'Aucune photo ni vidéo à télécharger dans ce projet.');
    }catch(e){onStatus('Téléchargement impossible : '+(e instanceof Error?e.message:String(e)));}
    finally{setBusy('');setCounts(null);}
  };
  return <>
    <p className="hint">Télécharge d’un coup toutes les photos et vidéos du projet (cadres incrustés, popups, galeries). Ce projet en contient {photos} photo{photos>1?'s':''} et {videos} vidéo{videos>1?'s':''}.</p>
    <label className="toggle-row"><input type="checkbox" checked={withPanoramas} onChange={e=>setWithPanoramas(e.target.checked)}/> Ajouter aussi les panoramas 360° (fichiers lourds)</label>
    <button type="button" className="primary" disabled={!!busy||(!photos&&!videos&&!withPanoramas)} onClick={()=>void run()}><Download size={16}/> {busy||'Télécharger les photos et vidéos (ZIP)'}</button>
    {busy&&<div className="nv-progress-inline"><ProgressBar done={counts?.done} total={counts?.total} label={busy}/></div>}
    <hr/>
    <p className="hint">Dans l’éditeur, chaque photo ou vidéo agrandie propose toujours le bouton « Télécharger ». Dans la visite publique, il n’apparaît que si tu l’autorises ici.</p>
    <label className="toggle-row"><input type="checkbox" checked={project.allowMediaDownload===true} onChange={e=>onAllowVisitors(e.target.checked)}/> Autoriser les visiteurs à télécharger les photos et vidéos</label>
  </>;
}
