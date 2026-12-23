import {atelierRequested,atelierModelAllowed} from './atelierScope';
import {useEffect,useRef,useState,type FormEvent} from 'react';
import {Bot,BrainCircuit,CheckCircle2,ChevronRight,Clipboard,Lock,Palette,Send,ShieldCheck,Sparkles,X} from 'lucide-react';
import './novaAIConversation.css';
import {assertNovaAIRequestPrivacy,buildNovaAIModelActionRequest,selectNovaAIModelCatalogue,modelActionPlan,novaAIActionCatalogue,parseNovaAIActionRequest,NovaAIUnknownRequest,type NovaAIActionPreview,type NovaAIActionPlan} from './novaAIActions';
import {NOVAAI_DOMAIN_RULES,type JournalEntry} from './novaAIJournal';
import {NovaAIAccount} from './NovaAIAccount';
import {novaAITestAccessToken,signOutNovaAITest,subscribeNovaAITestDisconnect,useNovaAITestAccount} from './novaAITestAuth';

type ProviderId='openai'|'claude'|'muse';
type ProviderResult={id:ProviderId;status:'complete'|'skipped'|'error';text?:string};
type BridgeStatus={configured:boolean;providers:Record<ProviderId,boolean>;actionProtocol?:3;registryRevision?:string};
type Result={answer:string;providers:ProviderResult[]};
type ContextStamp={document:string;scene:string;space:string|null;point:string;snapshot:unknown};
const sameContext=(a:ContextStamp|undefined,b:ContextStamp|undefined)=>!a&&!b||!!a&&!!b&&a.document===b.document&&a.scene===b.scene&&a.space===b.space&&a.point===b.point&&a.snapshot===b.snapshot;
type Turn={id:string;prompt:string;result?:Result;error?:string;candidate?:NovaAIActionPlan;planFailure?:string;context?:ContextStamp};
const endpoint='/api/agent/health?novaai-test=1'+(atelierRequested?'&atelier=1&bridge=1':'');
const specialists=[
  {id:'openai' as const,name:'Nova',role:'Pilotage · OpenAI',icon:Bot},
  {id:'claude' as const,name:'Claude',role:'Audit technique',icon:BrainCircuit},
  {id:'muse' as const,name:'Muse',role:'Design & ergonomie',icon:Palette},
];
const ideas=[
  'Mets les croix en bleu',
  'Mets le plan au centre en haut',
  'Affiche les noms sous les sphères',
  'Masque les noms des panoramas en haut',
  'Masque le bouton Paramètres en bas à droite',
  'Crée des sphères dans toute la visite',
];

export function NovaAIConversation({onClose,onCreation,onPrepare,onApply,getJournal,onClearJournal,getContext,onUnknownModel,getFallbackConsent,onFallbackConsent,onCancelProposal}:{onCancelProposal?:()=>void;getFallbackConsent?:()=>boolean;onFallbackConsent?:(allowed:boolean)=>void;getContext?:()=>ContextStamp;onUnknownModel?:()=>void;getJournal?:()=>JournalEntry[];onClearJournal?:()=>void;onClose:()=>void;onCreation:()=>void;onPrepare:(request:string)=>NovaAIActionPreview;onApply:(token:string)=>void}){
  const [status,setStatus]=useState<BridgeStatus|null>(null),[statusError,setStatusError]=useState('');
  const [prompt,setPrompt]=useState(''),[turns,setTurns]=useState<Turn[]>([]);
  const [proposal,setProposal]=useState<NovaAIActionPreview|null>(null),[actionError,setActionError]=useState(''),[unknownLocal,setUnknownLocal]=useState(false),[mode,setMode]=useState<'action'|'advice'>('action');
  const [fallbackRequested,setFallbackRequested]=useState(false);
  const [fallbackConsent,setFallbackConsentState]=useState(()=>getFallbackConsent?.()??false);
  const setFallbackConsent=(allowed:boolean)=>{setFallbackConsentState(allowed);onFallbackConsent?.(allowed);};
  const localOnly=atelierRequested&&!atelierModelAllowed();
  const needsAccount=!localOnly&&(mode==='advice'||fallbackRequested||fallbackConsent);
  const account=useNovaAITestAccount(needsAccount);
  const resetConnection=()=>{
    controller.current?.abort();controller.current=null;busyRef.current=false;setBusy(false);
    setStatus(null);setStatusError('');setFallbackConsent(false);setFallbackRequested(false);setProposal(null);onCancelProposal?.();
    setActionError('');setUnknownLocal(false);setTurns(prev=>prev.map(turn=>({...turn,candidate:undefined,context:undefined})));setNotice('NovaAI déconnectée. Aucune action appliquée.');
  };
  const disconnect=()=>{resetConnection();void signOutNovaAITest();};
  const resetConnectionRef=useRef(resetConnection);resetConnectionRef.current=resetConnection;
  useEffect(()=>subscribeNovaAITestDisconnect(()=>resetConnectionRef.current()),[]);
  const [busy,setBusy]=useState(false),[copied,setCopied]=useState(''),[notice,setNotice]=useState('');
  const controller=useRef<AbortController|null>(null),dialog=useRef<HTMLElement|null>(null);
  const closeRef=useRef(onClose);closeRef.current=onClose;
  const contextRef=useRef(getContext);contextRef.current=getContext;
  const prepareRef=useRef(onPrepare);prepareRef.current=onPrepare;
  const mountActive=useRef(true),busyRef=useRef(false),reload=useRef(0);
  const [checkCount,setCheckCount]=useState(0);
  const [,refreshJournal]=useState(0);
  const lastResult=turns[turns.length-1]?.result;
  const chatEnd=useRef<HTMLDivElement|null>(null),chatArea=useRef<HTMLDivElement|null>(null);
  useEffect(()=>{
    mountActive.current=true;
    const active=document.activeElement instanceof HTMLElement?document.activeElement:null;
    dialog.current?.focus();
    const key=(e:globalThis.KeyboardEvent)=>{if(e.key==='Escape'&&dialog.current?.contains(document.activeElement)){e.preventDefault();e.stopPropagation();if(!busyRef.current)closeRef.current();}};
    document.addEventListener('keydown',key,true);
    return()=>{mountActive.current=false;controller.current?.abort();document.removeEventListener('keydown',key,true);if(active?.isConnected)active.focus();};
  },[]);
  useEffect(()=>{
    const ctl=new AbortController(),generation=++reload.current;
    setStatus(null);setStatusError('');
    if(account.kind!=='signed-in'||!needsAccount)return()=>ctl.abort();
    void (async()=>{
      try{
        const token=await novaAITestAccessToken();if(ctl.signal.aborted)return;
        const r=await fetch(endpoint,{cache:'no-store',credentials:'same-origin',redirect:'error',headers:{Authorization:'Bearer '+token},signal:ctl.signal});
        if(!r.ok){
          if(r.status===401){void signOutNovaAITest();setFallbackConsent(false);}
          throw Error(r.status===403?'Ce compte ne dispose pas de l’accès NovaAI TEST.':r.status===401?'Session NovaStudio expirée.':'Connexion au coordinateur impossible.');
        }
        const v=await r.json();if(typeof v.configured!=='boolean'||!v.providers||specialists.some(p=>typeof v.providers[p.id]!=='boolean'))throw Error('Réponse du coordinateur invalide.');
        if(!ctl.signal.aborted&&reload.current===generation)setStatus(v as BridgeStatus);
      }catch(error){if(!ctl.signal.aborted&&reload.current===generation)setStatusError(error instanceof Error?error.message:'Connexion au coordinateur impossible.');}
    })();
    return()=>ctl.abort();
  },[checkCount,account.kind,account.email,needsAccount]);
  useEffect(()=>{if(turns.length&&!proposal)chatEnd.current?.scrollIntoView({block:'end',behavior:'auto'});},[turns,busy,proposal]);
  useEffect(()=>{if(proposal||actionError)chatArea.current?.scrollTo({top:0,behavior:'auto'});},[proposal,actionError]);
  const prepare=(request:string)=>{setActionError('');setUnknownLocal(false);setProposal(null);try{const next=prepareRef.current(request);setProposal(next);}catch(error){setUnknownLocal(error instanceof NovaAIUnknownRequest);setActionError(error instanceof Error?error.message:'Action non disponible.');}};
  const apply=()=>{if(!proposal||proposal.noChange)return;try{onApply(proposal.token);setProposal(null);onClose();}catch(error){setActionError(error instanceof Error?error.message:'Action annulée.');setProposal(null);}};
  const send=async(e:FormEvent)=>{
    e.preventDefault();if(busyRef.current)return;let requestPlan=(e.nativeEvent as SubmitEvent).submitter?.getAttribute('data-novaai-plan')==='1';
    const message=prompt.trim();const automaticAction=mode==='action';if(localOnly){prepare(message);return;}
    if(automaticAction||requestPlan){
      try{parseNovaAIActionRequest(message);setMode('action');setFallbackRequested(false);prepare(message);return;}
      catch(error){
        if(!(error instanceof NovaAIUnknownRequest)){prepare(message);return;}
        if(automaticAction&&!fallbackConsent){prepare(message);return;}
        if(automaticAction){requestPlan=true;if(account.kind!=='signed-in'||status?.configured===false||statusError){setFallbackRequested(true);setNotice(account.kind==='signed-in'?'Vérifie la connexion au coordinateur.':'Connecte ton compte NovaStudio pour demander une proposition à Nova.');return;}}
      }
    }
    if(busyRef.current||(!automaticAction&&!status?.configured)||status?.configured===false||statusError||!message||message.length>3000||account.kind!=='signed-in')return;
    let sentMessage=message;const dynamic=requestPlan&&status?.actionProtocol===3&&typeof status.registryRevision==='string';
    try{if(requestPlan){const snapshot=getContext?.().snapshot as {name?:string;clientProfile?:{name?:string;address?:string;phone?:string;email?:string}}|undefined;const c=snapshot?.clientProfile;
      assertNovaAIRequestPrivacy(message,[snapshot?.name,c?.name,c?.address,c?.phone,c?.email].filter((v):v is string=>typeof v==='string'));if(!dynamic)sentMessage=buildNovaAIModelActionRequest(message);
    }}catch(error){setNotice(error instanceof Error?error.message:'Demande trop longue.');return;}
    const context=requestPlan?getContext?.():undefined;
    const id=crypto.randomUUID(),ctl=new AbortController();controller.current=ctl;busyRef.current=true;setBusy(true);setNotice('');setPrompt('');setUnknownLocal(false);setActionError('');
    setTurns(prev=>[...prev,{id,prompt:message,context}].slice(-10));
    try{
      const token=await novaAITestAccessToken();if(ctl.signal.aborted)return;
      const response=await fetch(endpoint,{method:'POST',credentials:'same-origin',cache:'no-store',redirect:'error',headers:{'Content-Type':'application/json','Authorization':`Bearer ${token}`},body:JSON.stringify({message:sentMessage,requestId:id,...(dynamic?{mode:'actions-v3'}:{})}),signal:ctl.signal});
      const value=await response.json().catch(()=>({error:'Le coordinateur a renvoyé une réponse illisible.'}));
      if(!response.ok){if(response.status===401){void signOutNovaAITest();setFallbackConsent(false);setFallbackRequested(true);setStatus(null);}throw Error(typeof value.error==='string'?value.error:'Le coordinateur n’a pas répondu.');}
      if(typeof value.answer!=='string'||!value.answer.trim()||!Array.isArray(value.providers))throw Error('Réponse incomplète. Aucun résultat n’est simulé.');
      let candidate:NovaAIActionPlan|undefined,planFailure:string|undefined;
      if(requestPlan){if(dynamic&&(value.actionProtocol!==3||value.registryRevision!==status?.registryRevision))throw Error('Catalogue modifié pendant la demande. Aucune action ; recharge la page.');const nova=(value.providers as ProviderResult[]).find(p=>p.id==='openai'&&p.status==='complete');try{candidate=modelActionPlan(nova?.text,selectNovaAIModelCatalogue(message,dynamic?3:2).map(d=>d.kind),dynamic?3:2);}catch(error){planFailure=error instanceof Error?error.message:'Aucune action.';if(mountActive.current)onUnknownModel?.();}}
      if(mountActive.current&&!ctl.signal.aborted){
        if(candidate&&!sameContext(context,contextRef.current?.())){candidate=undefined;planFailure='La visite, l’espace, le panorama ou le point a changé depuis la demande. Reformule-la dans le contexte actuel.';}
        setTurns(prev=>prev.map(t=>t.id===id?{...t,result:value as Result,candidate,planFailure}:t));
        if(candidate&&automaticAction){setFallbackRequested(false);prepare(JSON.stringify(candidate));}
      }
    }catch(error){if(!ctl.signal.aborted&&mountActive.current)setTurns(prev=>prev.map(t=>t.id===id?{...t,error:error instanceof Error?error.message:'Connexion interrompue.'}:t));}
    finally{if(controller.current===ctl){busyRef.current=false;if(mountActive.current)setBusy(false);}}
  };
  const close=()=>{onClose();};
  return <div className="nv-novaai-overlay"><section className="nv-novaai-dialog" role="dialog" aria-modal="false" aria-label="NovaAI — Coordinateur TEST" ref={dialog} tabIndex={-1}>
    <header className="nv-novaai-header"><div className="nv-novaai-mark"><Sparkles size={25}/></div><div><h2>NovaAI <span>TEST</span></h2><p>Agir sur ton brouillon ou demander conseil.</p></div><button type="button" className="nv-novaai-create" disabled={busy} onClick={()=>{onCreation();}}>Créer une visite <ChevronRight size={16}/></button><button type="button" className="nv-novaai-close" aria-label="Fermer NovaAI" disabled={busy} onClick={close}><X size={20}/></button></header>
    <div className="nv-novaai-content">
      <aside className="nv-novaai-side"><h3>Les spécialistes</h3><p>Nova choisit lesquels solliciter selon ta demande.</p>
        <div className="nv-novaai-providers">{specialists.map(({id,name,role,icon:Icon})=>{const configured=!!status?.providers[id],actual=lastResult?.providers.find(p=>p.id===id);return <article key={id}><div className="nv-novaai-provider-icon"><Icon size={20}/></div><div><strong>{name}</strong><small>{role}</small><span className={'nv-novaai-provider-status '+(configured?'ready':'')}><i/>{actual?.status==='complete'?'A répondu':actual?.status==='error'?'Erreur de réponse':!status?'À vérifier':configured?'Disponible':'Non connecté'}</span></div></article>;})}</div>
        <div className="nv-novaai-safety"><ShieldCheck size={20}/><div><strong>Actions locales contrôlées</strong><p>Local d’abord. Seulement la demande autorisée à Nova si nécessaire. Aucune publication.</p></div></div>
      <details className="nv-novaai-memory"><summary>Règles & journal local</summary><p>Mémoire métier {NOVAAI_DOMAIN_RULES.version}. Les réglages présents et la demande explicite priment. Ces règles ne sont ni appliquées automatiquement ni toutes des capacités exécutables.</p><ul>{NOVAAI_DOMAIN_RULES.rules.map(rule=><li key={rule.id}><strong>{rule.title}</strong> · {rule.scope==='global'?'Général':'Selon la visite'} · {rule.status} — {rule.text}</li>)}</ul><p>Ce brouillon seulement · événements sans texte ni identifiants client, dans cette session.</p>{(getJournal?.()??[]).slice(-8).reverse().map((entry,i)=><p key={i}>{entry.result==='applied'?'Appliqué':entry.result==='unknown'?'Demande non reconnue':'Refusé'}{entry.kinds.length?' · '+entry.kinds.join(', '):''}{entry.scopes.length?' · '+entry.scopes.join(', '):''}</p>)}{onClearJournal&&<button type="button" onClick={()=>{onClearJournal();refreshJournal(n=>n+1);}}>Effacer le journal</button>}</details><details className="nv-novaai-memory"><summary>Actions disponibles ({novaAIActionCatalogue.length})</summary><ul>{novaAIActionCatalogue.map(d=><li key={d.kind}><strong>{d.doc}</strong><br/><small>{d.scopes.join(' / ')}{!d.model?(d.dynamicModel&&status?.actionProtocol===3?' · Nova dynamique':d.dynamicModel?' · modèle dynamique non activé':' · commande locale explicite'):''}</small></li>)}</ul></details></aside>
      <main className="nv-novaai-work"><div className="nv-novaai-connection" role="status">{mode==='action'&&!fallbackRequested?<><ShieldCheck size={17}/><span>{fallbackConsent?'Local d’abord · Nova autorisée si nécessaire':'Commandes locales · sans appel IA'}</span>{fallbackConsent&&<button type="button" onClick={disconnect}>Déconnecter NovaAI</button>}</>:<>{status?.configured?<><CheckCircle2 size={17}/><span>Coordinateur TEST disponible</span></>:<><Lock size={17}/><span>{statusError|| (account.kind==='signed-out'?'Connecte ton compte NovaStudio':account.kind==='disabled'?'Connexion à terminer':status?'Connexion à terminer':'Vérification de la connexion…')}</span></>}{account.kind==='signed-in'&&(!status?.configured||statusError)&&<button type="button" onClick={()=>setCheckCount(n=>n+1)}>Actualiser</button>}</>}</div>
        <div className="nv-novaai-chat" ref={chatArea} aria-live="polite" aria-label="Échanges NovaAI">
          {proposal?<article className="nv-novaai-action-preview" aria-label="Proposition d’actions"><h3>{proposal.noChange?'Analyse terminée, aucune modification proposée':'Voilà ce que je vais modifier'}</h3><p><strong>{proposal.projectName}</strong>{proposal.sceneName?' · '+proposal.sceneName:''}</p>{proposal.lines.map((line,i)=><div className="nv-novaai-action-line" key={i}><strong>{line.label}</strong><div><span>Avant : {line.before}</span><b>Après : {line.after}</b></div>{line.warning&&<small>{line.warning}</small>}</div>)}<p>{proposal.noChange?'Aucun changement, aucune sauvegarde nécessaire.':'Sur le brouillon local uniquement. Annulable avec Ctrl+Z (⌘Z sur Mac). Les règles de sauvegarde locale habituelles restent actives.'} Aucun envoi ni publication.</p></article>:null}
          {actionError&&<div className={unknownLocal?'nv-novaai-unknown':'nv-novaai-error'} role={unknownLocal?'status':'alert'}>{actionError}{!localOnly&&mode==='action'&&unknownLocal&&<><p>Autoriser Nova seule pour les demandes non reconnues de cet onglet, sans données client. Rien ne sera envoyé avant ta prochaine demande.</p><button type="button" className="nv-novaai-action-import" onClick={()=>{setFallbackConsent(true);setFallbackRequested(true);setActionError('');}}>Demander à Nova</button></>}</div>}
          {!turns.length&&!proposal&&!actionError?<div className="nv-novaai-empty"><div className="nv-novaai-empty-icon"><Sparkles size={28}/></div><h3>Sur quoi veux-tu avancer ?</h3><p>Décris un changement concret. Les commandes locales reconnues proposent des actions exécutables, puis tu confirmes avant modification. Les IA externes donnent des avis séparés.</p><div className="nv-novaai-ideas">{ideas.map(idea=><button type="button" key={idea} onClick={()=>{setMode('action');setPrompt(idea);setProposal(null);setActionError('');}}>{idea}<ChevronRight size={15}/></button>)}</div></div>:turns.map(turn=><div key={turn.id} className="nv-novaai-turn"><div className="nv-novaai-request"><small>Ta demande</small><p>{turn.prompt}</p></div>{turn.result?<article className="nv-novaai-answer"><div className="nv-novaai-answer-head"><strong><Sparkles size={17}/> Bilan NovaAI</strong><button type="button" onClick={()=>{void navigator.clipboard.writeText(turn.result!.answer).then(()=>{setCopied(turn.id);setNotice('Bilan copié.');},()=>setNotice('Copie indisponible. Sélectionne le texte pour le copier.'));}}><Clipboard size={15}/> {copied===turn.id?'Copié':'Copier'}</button></div><p>{turn.result.answer}</p>{turn.candidate&&<button type="button" className="nv-novaai-action-import" onClick={()=>{if(!sameContext(turn.context,getContext?.())){setActionError('La visite, l’espace, le panorama ou le point a changé depuis la demande. Reformule-la dans le contexte actuel.');return;}const json=JSON.stringify(turn.candidate);setMode('action');setFallbackRequested(false);setPrompt(json);prepare(json);}}>Vérifier et préparer les actions</button>}{turn.planFailure&&<p className="nv-novaai-error">{turn.planFailure}</p>}<div className="nv-novaai-details">{turn.result.providers.filter(p=>p.text).map(p=><details key={p.id}><summary>{specialists.find(s=>s.id===p.id)?.name} · {p.status==='complete'?'Contribution':'État'}</summary><p>{p.text}</p></details>)}</div></article>:turn.error?<div className="nv-novaai-error" role="alert">{turn.error}</div>:<p className="nv-novaai-wait"><span/> Les spécialistes analysent ta demande…</p>}</div>)}
          <div ref={chatEnd}/>
        </div>
        {proposal?<div className="nv-novaai-action-buttons nv-novaai-confirm-footer"><button type="button" onClick={()=>{setProposal(null);onCancelProposal?.();}}>{proposal.noChange?'Fermer le résumé':'Annuler'}</button>{!proposal.noChange&&<button type="button" onClick={apply}>Appliquer au brouillon</button>}</div>:<form className="nv-novaai-form" onSubmit={send}>
          <div className="nv-novaai-mode" role="group" aria-label="Mode NovaAI"><button type="button" aria-pressed={mode==='action'} disabled={busy} onClick={()=>{setMode('action');setFallbackRequested(false);setProposal(null);setActionError('');}}>Agir dans l’éditeur</button><button type="button" aria-pressed={mode==='advice'} disabled={busy||atelierRequested} onClick={()=>{setMode('advice');setFallbackRequested(false);setProposal(null);setActionError('');}}>Consulter les IA</button></div>
          {(mode==='advice'||fallbackRequested)&&<NovaAIAccount account={account} unauthorized={statusError.startsWith('Ce compte')} disabled={busy} onDisconnect={disconnect}/>}
          <label htmlFor="novaai-message">Ta demande</label><textarea id="novaai-message" placeholder={mode==='action'?'Ex. : Mets les croix en bleu ; Affiche les noms sous les sphères':'Ex. : Propose une amélioration de l’interface.'} maxLength={3000} rows={3} value={prompt} onChange={e=>{setPrompt(e.target.value);setProposal(null);setActionError('');}} disabled={busy}/>
          <div className="nv-novaai-form-foot"><small>{prompt.length}/3000 · {mode==='action'?(fallbackConsent?'Local d’abord · Nova si nécessaire, sans données client.':'Proposition locale · aucun envoi.'):'Ni données client, ni identifiants, ni liens privés.'}</small><button type="submit" disabled={busy||!prompt.trim()||(mode==='advice'&&(!status?.configured||account.kind!=='signed-in'))}><Send size={17}/> {mode==='action'?(busy?'Nova prépare…':'Préparer les actions'):busy?'Analyse en cours…':'Envoyer la demande'}</button></div>{mode==='advice'&&<button type="submit" data-novaai-plan="1" className="nv-novaai-model-plan" disabled={busy||!status?.configured||account.kind!=='signed-in'||!prompt.trim()}>Proposer des actions via NovaAI</button>}{notice&&<p role="status" className="nv-novaai-notice">{notice}</p>}
        </form>}
      </main>
    </div>
  </section></div>;
}
