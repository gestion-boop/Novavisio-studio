import {useEffect,useRef,useState} from 'react';
import {Sparkles,Download,ExternalLink} from 'lucide-react';
import {supabase} from './cloud';
import {NOVAAI_PILOT_URL,preparePilotCopy} from './novaAIPilotCopy';
import type {StudioProject} from './storage';
export async function pilotOwnerCheck(signal?:AbortSignal):Promise<boolean>{
 try{
  const {data:{session}}=await supabase().auth.getSession();
  if(!session?.access_token||signal?.aborted)return false;
  const r=await fetch('/api/agent/health?novaai-pilot=1',{headers:{Authorization:'Bearer '+session.access_token},cache:'no-store',credentials:'same-origin',redirect:'error',signal});
  return r.ok&&(await r.json()).allowed===true;
 }catch{return false;}
}
export function NovaAIPilotMenu({userId,project,ready}:{userId:string|null|undefined;project:StudioProject;ready:boolean}){
 const [owner,setOwner]=useState<string|null>(null),[open,setOpen]=useState(false),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const current=useRef(userId);current.current=userId;
 useEffect(()=>{const ctl=new AbortController();setOwner(null);setOpen(false);if(userId)void pilotOwnerCheck(ctl.signal).then(ok=>{if(ok&&!ctl.signal.aborted&&current.current===userId)setOwner(userId);});return()=>ctl.abort();},[userId]);
 if(!userId||owner!==userId)return null;
 async function copy(){
  const id=userId;setBusy(true);setError('');try{
   if(!await pilotOwnerCheck()||current.current!==id)throw Error('Accès propriétaire expiré.');
   const {parts,filename}=preparePilotCopy(project);
   const url=URL.createObjectURL(new Blob(parts,{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
  }catch(e){setError(e instanceof Error?e.message:'Copie indisponible.');}finally{setBusy(false);}
 }
 return <><button type="button" className="nv-client-top-btn" onClick={()=>{setOpen(!open);setError('');}} aria-expanded={open}><span className="nv-drawer-item-label"><Sparkles size={17}/> Atelier NovaAI TEST · propriétaire</span></button>
 {open&&<section aria-label="Atelier NovaAI TEST isolé" className="nv-pilot-owner-panel"><p>Travaille sur une copie locale distincte. La visite active, ses liens publics et ses HTML restent intacts.</p>
 <button type="button" className="nv-client-top-btn" disabled={!ready||busy} onClick={()=>void copy()}><Download size={16}/> Télécharger une copie pour TEST</button>
 <a href={NOVAAI_PILOT_URL} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer"><ExternalLink size={16}/> Ouvrir l’atelier TEST séparé</a>
 <p>Dans TEST, importe toi-même la copie. Ne réimporte pas le brouillon dans la visite publiée. Connexion normale du compte propriétaire requise pour NovaAI externe.</p>{error&&<p role="alert">{error}</p>}</section>}</>;
}
