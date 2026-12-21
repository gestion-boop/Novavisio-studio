import {useEffect,useRef,useState} from 'react';
import {Cloud,Copy,Download,X} from 'lucide-react';
import {cloudConfigured,missingCloudMedia,saveDetachedWorking,type CloudLink} from './cloud';
import {duplicateSpaceAsVisit} from './duplicateSpace';
import type {StudioSpace} from './spaces';
import {projectJsonParts,type StudioProject} from './storage';
import {localVideoFor} from './video360';

export function DuplicateSpaceDialog({space,project,onClose,onOpenCloud,onStatus,canSaveCloud}:{
  space:StudioSpace;project:StudioProject;onClose:()=>void;onOpenCloud:()=>void;onStatus:(text:string)=>void;canSaveCloud:boolean;
}){
  const dialog=useRef<HTMLDialogElement>(null);
  const draft=useRef<CloudLink|null>(null);
  const writing=useRef(false);
  const [name,setName]=useState((space.name.slice(0,142)+' – Copie'));
  const [busy,setBusy]=useState('');
  const [error,setError]=useState('');
  const [done,setDone]=useState('');
  useEffect(()=>{
    const node=dialog.current;if(!node)return;
    const trigger=document.activeElement instanceof HTMLElement?document.activeElement:null;
    node.showModal();
    return ()=>{if(node.open)node.close();if(trigger?.isConnected)trigger.focus({preventScroll:true});};
  },[]);
  const close=()=>{if(!writing.current)onClose();};
  function copiedProject(){
    if(project.scenes.some(s=>space.sceneIds.includes(s.id)&&s.kind==='video360'&&localVideoFor(s.id)&&!s.video360Url&&!s.video360DataUrl))
      throw new Error('Cet espace contient une vidéo 360° enregistrée seulement sur cet appareil. Enregistre d’abord cette vidéo dans le Cloud.');
    const copy=duplicateSpaceAsVisit(project,space,name);
    if(missingCloudMedia(copy).length)throw new Error('Certains fichiers de cet espace sont indisponibles. Rouvre la visite et vérifie ses médias avant de la dupliquer.');
    return copy;
  }
  async function createCloud(){
    if(writing.current||done||!name.trim())return;
    writing.current=true;setBusy('Préparation de la copie…');setError('');
    try{
      const copy=copiedProject();
      await saveDetachedWorking(copy,draft.current,setBusy,link=>{draft.current=link;});
      setDone(copy.name);
      onStatus('Brouillon indépendant créé : « '+copy.name+' ». Aucune visite publiée.');
    }catch(e){setError((e instanceof Error?e.message:String(e))+' Le projet ouvert n’a pas été modifié.');}
    finally{writing.current=false;setBusy('');}
  }
  function downloadCopy(){
    if(writing.current||!name.trim())return;
    setError('');
    try{
      const copy=copiedProject();
      const blob=new Blob(projectJsonParts(copy),{type:'application/json'});
      if(blob.size>450*1024*1024)throw new Error('Cette copie est trop volumineuse pour un fichier local. Utilise le brouillon Cloud.');
      const url=URL.createObjectURL(blob);
      const a=document.createElement('a');a.href=url;
      a.download=(copy.name.replace(/[^\p{L}\p{N}\-_.]+/gu,'-').slice(0,130)||'copie')+'.nvstudio.json';
      document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
      onStatus('Copie indépendante téléchargée : « '+copy.name+' ». Projet original conservé.');
      setDone(copy.name);
    }catch(e){setError(e instanceof Error?e.message:String(e));}
  }
  const online=cloudConfigured&&canSaveCloud;
  return <dialog ref={dialog} className="nv-duplicate-space" aria-labelledby="nv-duplicate-space-title" onCancel={event=>{event.preventDefault();close();}}>
    <header>
      <div><small>ESPACE · {space.name}</small><h2 id="nv-duplicate-space-title">Dupliquer l’espace</h2></div>
      <button type="button" className="nv-duplicate-close" aria-label="Fermer" disabled={!!busy} onClick={close}><X size={20}/></button>
    </header>
    {done?<div role="status" className="nv-duplicate-result">
      <strong>« {done} »</strong>
      <p>{draft.current?'Nouveau brouillon privé disponible dans Visites dans le cloud.':'Fichier prêt. Pour modifier la copie, ouvre-la dans NovaStudio après avoir enregistré ton projet en cours.'}</p>
      <p>Le projet d’origine est resté ouvert et aucun lien n’a été publié.</p>
    </div>:<>
      <p>Crée une <strong>visite indépendante</strong> avec les panoramas, les points et les plans de cet espace. Tu pourras changer ses informations sans toucher à l’original ni à ses liens publics.</p>
      <label>Nom du nouveau brouillon<input autoFocus maxLength={150} disabled={!!busy} value={name} onChange={event=>setName(event.target.value)} onKeyDown={event=>{if(event.key==='Enter'&&online){event.preventDefault();void createCloud();}}}/></label>
      {!online&&<small>Pour enregistrer directement dans le Cloud, connecte-toi ; sinon, télécharge une copie NovaStudio.</small>}
      {busy&&<p role="status">{busy}</p>}
      {error&&<p role="alert">{error}</p>}
    </>}
    <div className="nv-duplicate-actions">
      <button type="button" disabled={!!busy} onClick={close}>{done?'Fermer':'Annuler'}</button>
      {done&&draft.current&&<button type="button" className="primary" onClick={onOpenCloud}><Cloud size={16}/> Voir dans le Cloud</button>}
      {!done&&<button type="button" className={online?undefined:'primary'} disabled={!!busy||!name.trim()} onClick={downloadCopy}><Download size={16}/> Télécharger une copie</button>}
      {!done&&online&&<button type="button" className="primary" disabled={!!busy||!name.trim()} onClick={()=>void createCloud()}><Copy size={16}/> Créer le brouillon privé</button>}
    </div>
  </dialog>;
}
