import {useEffect,useRef,useState,type FormEvent,type KeyboardEvent} from 'react';
import {Bot,BrainCircuit,CheckCircle2,ChevronRight,Clipboard,Lock,Palette,Send,ShieldCheck,Sparkles,X} from 'lucide-react';
import './novaAIConversation.css';

type ProviderId='openai'|'claude'|'muse';
type ProviderResult={id:ProviderId;status:'complete'|'skipped'|'error';text?:string};
type BridgeStatus={configured:boolean;providers:Record<ProviderId,boolean>};
type Result={answer:string;providers:ProviderResult[]};
type Turn={id:string;prompt:string;result?:Result;error?:string};
const endpoint='/api/agent/health?novaai-test=1';
const specialists=[
  {id:'openai' as const,name:'Nova',role:'Pilotage · OpenAI',icon:Bot},
  {id:'claude' as const,name:'Claude',role:'Audit technique',icon:BrainCircuit},
  {id:'muse' as const,name:'Muse',role:'Design & ergonomie',icon:Palette},
];
const ideas=[
  'Propose une interface plus simple pour choisir les panoramas.',
  'Analyse le bug : en aperçu, cliquer sur une sphère doit naviguer.',
  'Propose un test pour vérifier l’isolation des photos par projet.',
];

export function NovaAIConversation({onClose,onCreation}:{onClose:()=>void;onCreation:()=>void}){
  const [status,setStatus]=useState<BridgeStatus|null>(null),[statusError,setStatusError]=useState(false);
  const [secret,setSecret]=useState(''),[prompt,setPrompt]=useState(''),[turns,setTurns]=useState<Turn[]>([]);
  const [busy,setBusy]=useState(false),[copied,setCopied]=useState(''),[notice,setNotice]=useState('');
  const controller=useRef<AbortController|null>(null),dialog=useRef<HTMLElement|null>(null);
  const closeRef=useRef(onClose);closeRef.current=onClose;
  const mountActive=useRef(true),busyRef=useRef(false),reload=useRef(0);
  const [checkCount,setCheckCount]=useState(0);
  const lastResult=turns[turns.length-1]?.result;
  const chatEnd=useRef<HTMLDivElement|null>(null);
  useEffect(()=>{
    mountActive.current=true;
    const active=document.activeElement instanceof HTMLElement?document.activeElement:null;
    dialog.current?.focus();
    const key=(e:globalThis.KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(!busyRef.current)closeRef.current();}};
    document.addEventListener('keydown',key,true);
    return()=>{mountActive.current=false;controller.current?.abort();document.removeEventListener('keydown',key,true);if(active?.isConnected)active.focus();};
  },[]);
  useEffect(()=>{
    const ctl=new AbortController(),generation=++reload.current;
    setStatus(null);setStatusError(false);
    fetch(endpoint,{cache:'no-store',credentials:'same-origin',signal:ctl.signal}).then(async r=>{
      if(!r.ok)throw Error();const v=await r.json();if(typeof v.configured!=='boolean'||!v.providers||specialists.some(p=>typeof v.providers[p.id]!=='boolean'))throw Error();
      if(!ctl.signal.aborted&&reload.current===generation)setStatus(v as BridgeStatus);
    }).catch(()=>{if(!ctl.signal.aborted&&reload.current===generation)setStatusError(true);});
    return()=>ctl.abort();
  },[checkCount]);
  useEffect(()=>{if(turns.length)chatEnd.current?.scrollIntoView({block:'end',behavior:'auto'});},[turns,busy]);
  const send=async(e:FormEvent)=>{
    e.preventDefault();const message=prompt.trim();if(busyRef.current||!status?.configured||!message||message.length>3000||secret.length<32)return;
    const id=crypto.randomUUID(),ctl=new AbortController();controller.current=ctl;busyRef.current=true;setBusy(true);setNotice('');setPrompt('');
    setTurns(prev=>[...prev,{id,prompt:message}].slice(-10));
    try{
      const response=await fetch(endpoint,{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json','Authorization':`Bearer ${secret}`},body:JSON.stringify({message,requestId:id}),signal:ctl.signal});
      const value=await response.json().catch(()=>({error:'Le coordinateur a renvoyé une réponse illisible.'}));
      if(!response.ok){if(response.status===401)setSecret('');throw Error(typeof value.error==='string'?value.error:'Le coordinateur n’a pas répondu.');}
      if(typeof value.answer!=='string'||!value.answer.trim()||!Array.isArray(value.providers))throw Error('Réponse incomplète. Aucun résultat n’est simulé.');
      if(mountActive.current)setTurns(prev=>prev.map(t=>t.id===id?{...t,result:value as Result}:t));
    }catch(error){if(!ctl.signal.aborted&&mountActive.current)setTurns(prev=>prev.map(t=>t.id===id?{...t,error:error instanceof Error?error.message:'Connexion interrompue.'}:t));}
    finally{if(controller.current===ctl){busyRef.current=false;if(mountActive.current)setBusy(false);}}
  };
  const trap=(event:KeyboardEvent<HTMLElement>)=>{if(event.key!=='Tab')return;const all=[...(dialog.current?.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), textarea:not([disabled]), summary, [tabindex="0"]')??[])].filter(el=>el.offsetParent!==null);if(!all.length)return;const first=all[0],last=all[all.length-1];if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}};
  const close=()=>{setSecret('');onClose();};
  return <div className="nv-novaai-overlay"><section className="nv-novaai-dialog" role="dialog" aria-modal="true" aria-label="NovaAI — Coordinateur TEST" ref={dialog} tabIndex={-1} onKeyDown={trap}>
    <header className="nv-novaai-header"><div className="nv-novaai-mark"><Sparkles size={25}/></div><div><h2>NovaAI <span>TEST</span></h2><p>Ton équipe d’IA, au même endroit.</p></div><button type="button" className="nv-novaai-create" disabled={busy} onClick={()=>{setSecret('');onCreation();}}>Assistant de création <ChevronRight size={16}/></button><button type="button" className="nv-novaai-close" aria-label="Fermer NovaAI" disabled={busy} onClick={close}><X size={20}/></button></header>
    <div className="nv-novaai-content">
      <aside className="nv-novaai-side"><h3>Les spécialistes</h3><p>Nova choisit lesquels solliciter selon ta demande.</p>
        <div className="nv-novaai-providers">{specialists.map(({id,name,role,icon:Icon})=>{const configured=!!status?.providers[id],actual=lastResult?.providers.find(p=>p.id===id);return <article key={id}><div className="nv-novaai-provider-icon"><Icon size={20}/></div><div><strong>{name}</strong><small>{role}</small><span className={'nv-novaai-provider-status '+(configured?'ready':'')}><i/>{actual?.status==='complete'?'A répondu':actual?.status==='error'?'Erreur de réponse':!status?'À vérifier':configured?'Disponible':'Non connecté'}</span></div></article>;})}</div>
        <div className="nv-novaai-safety"><ShieldCheck size={20}/><div><strong>Analyse uniquement</strong><p>Aucun projet, fichier, panorama, client ou historique n’est envoyé automatiquement. Aucune modification ni publication.</p></div></div>
      </aside>
      <main className="nv-novaai-work"><div className="nv-novaai-connection" role="status">{status?.configured?<><CheckCircle2 size={17}/><span>Coordinateur TEST disponible</span></>:<><Lock size={17}/><span>{statusError?'Connexion au coordinateur impossible':status?'Connexion à terminer':'Vérification de la connexion…'}</span></>}{(!status?.configured||statusError)&&<button type="button" onClick={()=>setCheckCount(n=>n+1)}>Actualiser</button>}</div>
        <div className="nv-novaai-chat" aria-live="polite" aria-label="Échanges NovaAI">
          {!turns.length?<div className="nv-novaai-empty"><div className="nv-novaai-empty-icon"><Sparkles size={28}/></div><h3>Sur quoi veux-tu avancer ?</h3><p>Décris une difficulté ou une idée. Nova organise les expertises et te présente un bilan. Chaque demande est indépendante. Rien n’est modifié automatiquement.</p><div className="nv-novaai-ideas">{ideas.map(idea=><button type="button" key={idea} onClick={()=>setPrompt(idea)}>{idea}<ChevronRight size={15}/></button>)}</div></div>:turns.map(turn=><div key={turn.id} className="nv-novaai-turn"><div className="nv-novaai-request"><small>Ta demande</small><p>{turn.prompt}</p></div>{turn.result?<article className="nv-novaai-answer"><div className="nv-novaai-answer-head"><strong><Sparkles size={17}/> Bilan NovaAI</strong><button type="button" onClick={()=>{void navigator.clipboard.writeText(turn.result!.answer).then(()=>{setCopied(turn.id);setNotice('Bilan copié.');},()=>setNotice('Copie indisponible. Sélectionne le texte pour le copier.'));}}><Clipboard size={15}/> {copied===turn.id?'Copié':'Copier'}</button></div><p>{turn.result.answer}</p><div className="nv-novaai-details">{turn.result.providers.filter(p=>p.text).map(p=><details key={p.id}><summary>{specialists.find(s=>s.id===p.id)?.name} · {p.status==='complete'?'Contribution':'État'}</summary><p>{p.text}</p></details>)}</div></article>:turn.error?<div className="nv-novaai-error" role="alert">{turn.error}</div>:<p className="nv-novaai-wait"><span/> Les spécialistes analysent ta demande…</p>}</div>)}
          <div ref={chatEnd}/>
        </div>
        <form className="nv-novaai-form" onSubmit={send}>
          <label htmlFor="novaai-access"><Lock size={14}/> Code privé NovaAI</label><div className="nv-novaai-unlock"><input id="novaai-access" type="password" autoComplete="off" spellCheck={false} minLength={32} maxLength={512} value={secret} onChange={e=>setSecret(e.target.value)} disabled={busy||!status?.configured} placeholder="Ton code d’accès TEST"/><small>Conservé uniquement tant que cette fenêtre est ouverte.</small></div>
          <label htmlFor="novaai-message">Ta demande</label><textarea id="novaai-message" placeholder="Ex. : Simplifie le choix des panoramas sans changer la charte." maxLength={3000} rows={3} value={prompt} onChange={e=>setPrompt(e.target.value)} disabled={busy}/>
          <div className="nv-novaai-form-foot"><small>{prompt.length}/3000 · N’ajoute ni données client, ni identifiants, ni liens privés.</small><button type="submit" disabled={busy||!status?.configured||secret.length<32||!prompt.trim()}><Send size={17}/> {busy?'Analyse en cours…':'Envoyer la demande'}</button></div>{notice&&<p role="status" className="nv-novaai-notice">{notice}</p>}
        </form>
      </main>
    </div>
  </section></div>;
}
