import './shareScreen.css';
import {confirmAsk} from './confirmDialog';
import {useEffect,useMemo,useRef,useState} from 'react';
import type {Session} from '@supabase/supabase-js';
import {overlayClose} from './overlayClose';
import {cloudConfigured,supabase,readLink,writeLink,type CloudLink} from './cloud';
import {SHARE_DAYS,autoPublishOn,setAutoPublish,createShareLink,getPublication,listShares,publicationActive,publishPermanent,revokeShare,shareStatus,shareUrl,unpublish,wrapperHtml,type Publication,type ShareDays,type ShareRow} from './share';
import type {StudioProject} from './storage';
import {LoginBox} from './LoginBox';
import type {StudioSpace} from './spaces';
import {resolvePublicSpaceLink,rememberPublicSpaceLink,hasLegacyPublicSpaceLink,scopeSnapshot,verifyExistingSpaceLink,UnverifiedCachedScopeError,localPublicSpaceLink,listScopedPublicationChoices,chooseScopedPublication,verifyScopedPublicationChoice,type ScopedPublicationChoice} from './publicSpaceLink';
import {XMark} from './XMark';
import {ProgressBar} from './ProgressBar';
import type {ProgressCounts} from './progress';
import {ProjectUsers} from './ProjectUsers';
import {qrCodeMatrix,qrCodeSvg} from './qrCode';

const fmt=(iso:string)=>new Date(iso).toLocaleString('fr-FR',{weekday:'short',day:'2-digit',month:'long',hour:'2-digit',minute:'2-digit'});

export type ShareScreenFocus='permanent'|'publish'|'temporary'|'integrate'|'access';

type Props={
  project:StudioProject;
  space?:StudioSpace|null;
  /** Bloc à mettre en avant à l'ouverture (raccourcis : tuile « Publier », tuile « Intégrer », Paramètres › Utilisateurs). */
  focus?:ShareScreenFocus|null;
  /** Un accueil personnalisé ne peut actualiser le lien qu’après publication explicite. */
  explicitHomePublication?:boolean;
  /** Compteur de rafraîchissement de la carte « Qui a accès » (incrémenté quand le formulaire d'invitation se ferme). */
  accessKey?:number;
  onClose:()=>void;
  onStatus:(message:string)=>void;
  /** Flux de publication existant de la tuile « Publier » (contrôle automatique + rapport), géré par main.tsx. */
  onPublishFlow:()=>void;
  /** Ouvre le formulaire d'invitation existant (PrivatePanel, renommé « Inviter »). */
  onInvite:()=>void;
};

/** QR code du lien permanent, dessiné localement (voir qrCode.ts) : fond blanc, modules bleu nuit. */
function QrCodeView({text}:{text:string}){
  const grid=useMemo(()=>{try{return qrCodeMatrix(text);}catch{return null;}},[text]);
  if(!grid)return null;
  const n=grid.length,quiet=2,total=n+quiet*2;
  let d='';
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(grid[y][x])d+='M'+(x+quiet)+' '+(y+quiet)+'h1v1h-1z';
  return <svg className="nv-share-qr" width="132" height="132" viewBox={'0 0 '+total+' '+total} role="img" aria-label="QR code du lien permanent">
    <rect width={total} height={total} fill="#ffffff"/><path d={d} fill="#16324a"/>
  </svg>;
}

/**
 * Écran unique « Partage » (étape 5 de la refonte, maquette validée par Sylvain le 2026-12-20).
 *
 * Un seul écran pour toute la diffusion, dans l'ordre de la livraison :
 * état de la visite, lien permanent (copie, QR code), publier / mettre à jour,
 * lien temporaire (aperçu client figé), intégrer la visite (index.html, iFrame),
 * et qui a accès. Il réutilise les mêmes fonctions et confirmations que
 * l'ancienne fenêtre « Lien public » (share.ts) et le flux de publication de
 * la tuile « Publier » (contrôle automatique + rapport, via onPublishFlow) :
 * aucun comportement de publication n'est modifié. Depuis le lot P1, c'est le
 * SEUL écran de partage/publication : l'ancienne fenêtre « Lien public »
 * (SharePanel) n'est plus atteignable depuis l'interface.
 */
export function ShareScreen({project,space,focus,accessKey,explicitHomePublication,onClose,onStatus,onPublishFlow,onInvite}:Props){
  // Échap ferme l'écran (même garde que l'ancienne fenêtre Partager).
  useEffect(()=>{
    const onKey=(e:KeyboardEvent)=>{
      if(e.key!=='Escape'||e.defaultPrevented)return;
      if(document.querySelector('dialog[open]'))return;
      e.preventDefault();onClose();
    };
    document.addEventListener('keydown',onKey);
    return ()=>document.removeEventListener('keydown',onKey);
  },[onClose]);

  const [userEmail,setUserEmail]=useState<string|null>(null);
  const [days,setDays]=useState<ShareDays>(7);
  const [busy,setBusy]=useState('');
  const [counts,setCounts]=useState<ProgressCounts|null>(null);
  const [error,setError]=useState('');
  const masterId=useRef(readLink()?.projectId).current;
  const [scopeReady,setScopeReady]=useState(false);
  const [pubCheck,setPubCheck]=useState<'loading'|'ready'|'error'>('loading');
  const readSeq=useRef(0);
  const retryRead=useRef<()=>void>(()=>{});
  const [existingUrl,setExistingUrl]=useState('');
  const [integrationUrl,setIntegrationUrl]=useState('');
  const [recoverCached,setRecoverCached]=useState(false);const legacyProof=useRef<{url:string;projectId:string}|null>(null);
  const [link,setLink]=useState<CloudLink|null>(null);
  const [shares,setShares]=useState<ShareRow[]>([]);
  const [pub,setPub]=useState<Publication|null>(null);
  const [pubNote,setPubNote]=useState('');
  const [scopeChoices,setScopeChoices]=useState<ScopedPublicationChoice[]>([]);
  const [pubCopied,setPubCopied]=useState(false);
  const [iframeCopied,setIframeCopied]=useState(false);
  const [created,setCreated]=useState<{url:string;expires:string;copied:boolean}|null>(null);
  const [copiedId,setCopiedId]=useState('');

  const blockRefs=useRef<Partial<Record<ShareScreenFocus,HTMLElement|null>>>({});
  useEffect(()=>{
    if(!focus)return;
    const el=blockRefs.current[focus];
    if(!el)return;
    const t=window.setTimeout(()=>{
      el.scrollIntoView({block:'start',behavior:'smooth'});
      el.classList.add('is-highlight');
      window.setTimeout(()=>el.classList.remove('is-highlight'),2400);
    },80);
    return ()=>window.clearTimeout(t);
  },[focus,userEmail]);

  // Publication state is unknown until the scoped lookup and publication read both succeed.
  // Neither opening the dialog nor retrying a failed read creates a Cloud revision.
  async function refresh(projectId:string|undefined,seq=++readSeq.current){
    setPubCheck('loading');setScopeReady(false);setPubNote('');setShares([]);
    try{
      const next=projectId?await getPublication(projectId):null;
      if(seq!==readSeq.current)return;
      setPub(next);setPubCheck('ready');setScopeReady(true);
    }catch(e){if(seq===readSeq.current){setPub(null);setPubCheck('error');setPubNote(e instanceof Error?e.message:String(e));}return;}
    try{
      const rows=projectId?await listShares(projectId):[];
      if(seq===readSeq.current)setShares(rows);
    }catch(e){if(seq===readSeq.current)setError(e instanceof Error?e.message:String(e));}
  }
  useEffect(()=>{
    if(!cloudConfigured)return;
    const db=supabase();
    let closed=false,authSeen=false,lastUser:string|null|undefined;
    const load=async()=>{
      const seq=++readSeq.current;
      setScopeReady(false);setScopeChoices([]);setRecoverCached(false);legacyProof.current=null;setPubCheck('loading');setPubNote('');setPub(null);setLink(null);setShares([]);setError('');
      try{
        if(space&&!masterId)throw Error('Enregistre d’abord le projet principal dans le Cloud pour vérifier le lien de cet espace.');
        const resolved=space?await resolvePublicSpaceLink(masterId!,space.id):readLink();
        if(closed||seq!==readSeq.current)return;
        setLink(resolved);await refresh(resolved?.projectId,seq);
      }catch(e){if(!closed&&seq===readSeq.current){
        setRecoverCached(e instanceof UnverifiedCachedScopeError);setPubCheck('error');setPubNote(e instanceof Error?e.message:String(e));
        if(space&&masterId){
          try{const choices=await listScopedPublicationChoices(masterId,space.id);if(!closed&&seq===readSeq.current)setScopeChoices(choices);}
          catch(err){if(!closed&&seq===readSeq.current)setError(err instanceof Error?err.message:String(err));}
        }
      }}
    };
    const auth=(session:Session|null)=>{
      if(closed)return;
      const id=session?.user.id??null;
      setUserEmail(session?.user.email??null);
      if(lastUser===id)return;
      lastUser=id;++readSeq.current;setScopeChoices([]);setRecoverCached(false);legacyProof.current=null;
      setScopeReady(false);setPubCheck('loading');setPub(null);setShares([]);setLink(null);setCreated(null);setExistingUrl('');setIntegrationUrl('');setPubNote('');
      // Supabase's auth callback holds an internal lock; make no awaited client calls inside it.
      if(id)window.setTimeout(()=>{if(!closed&&lastUser===id)void load();},0);
    };
    retryRead.current=()=>{if(lastUser&&!closed)void load();};
    void db.auth.getSession().then(({data})=>{if(!authSeen)auth(data.session);});
    const {data:sub}=db.auth.onAuthStateChange((_e,session)=>{authSeen=true;auth(session);});
    return ()=>{closed=true;++readSeq.current;retryRead.current=()=>{};sub.subscription.unsubscribe();};
  // This component is remounted for each master/space in main.tsx.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);

  async function copy(text:string):Promise<boolean>{
    try{await navigator.clipboard.writeText(text);return true;}
    catch{
      try{
        const area=document.createElement('textarea');
        area.value=text;area.style.position='fixed';area.style.opacity='0';
        document.body.append(area);area.select();
        const ok=document.execCommand('copy');area.remove();return ok;
      }catch{return false;}
    }
  }
  const reportProgress=(msg:string,c?:ProgressCounts)=>{setBusy(msg);if(c)setCounts(c);};
  async function run(label:string,task:()=>Promise<void>,recoverOnly=false){
    if(!verified&&!(recoverOnly&&recoverCached)){setError('Vérifie d’abord le lien permanent avant de modifier le partage.');return;}
    setBusy(label);setError('');setCounts(null);
    try{await task();setCounts(null);}catch(e){setError(e instanceof Error?e.message:String(e));}
    finally{setBusy('');}
  }
  const scopedProject=()=>{
    if(!verified)throw Error('Vérifie d’abord le lien permanent avant de partager.');
    if(!space)return project;
    if(!scopeReady||!masterId||readLink()?.projectId!==masterId)throw Error('Enregistre le projet et vérifie le lien de cet espace avant de partager.');
    return scopeSnapshot(project,masterId,space.id);
  };
  const freshLink=async()=>{
    if(!space||!masterId)return link;
    let verified:CloudLink|null;
    try{verified=await resolvePublicSpaceLink(masterId,space.id);}catch(e){if(!(e instanceof UnverifiedCachedScopeError)||!legacyProof.current||!link||legacyProof.current.projectId!==link.projectId)throw e;verified=await verifyExistingSpaceLink(legacyProof.current.url,masterId,space.id,project);}
    if(link&&verified?.projectId!==link.projectId||!link&&verified)throw Error('Le lien de cet espace vient de changer. Ferme et rouvre Partage avant de publier.');
    return verified;
  };
  const retainLink=(saved:CloudLink)=>{
    if(space&&masterId)rememberPublicSpaceLink(masterId,space.id,saved);else writeLink(saved);
    setLink(saved);
  };
  const chooseExisting=async(choice:ScopedPublicationChoice)=>{
    if(!space||!masterId||busy||readLink()?.projectId!==masterId)return;
    const seq=readSeq.current;
    if(!await confirmAsk('Utiliser ce lien existant pour cet espace ? Les futures mises à jour (y compris les sauvegardes avec republication automatique activée) cibleront uniquement ce lien sur cet appareil. Les autres liens resteront actifs et inchangés.'))return;
    if(seq!==readSeq.current||readLink()?.projectId!==masterId)return;
    setBusy('Vérification du lien sélectionné…');setError('');
    try{
      const selected=await chooseScopedPublication(masterId,space.id,choice,()=>seq===readSeq.current);
      if(seq!==readSeq.current||readLink()?.projectId!==masterId)return;
      setLink(selected);setScopeChoices([]);await refresh(selected.projectId);
      onStatus('Lien choisi, aucune republication ni suppression effectuée.');
    }catch(e){setError(e instanceof Error?e.message:String(e));}
    finally{setBusy('');}
  };
  const showOtherLinks=async()=>{
    if(!space||!masterId||busy||readLink()?.projectId!==masterId)return;
    const seq=readSeq.current;setBusy('Recherche des autres liens…');setError('');
    try{const choices=await listScopedPublicationChoices(masterId,space.id);
      if(seq===readSeq.current){setScopeChoices(choices);if(!choices.length)onStatus('Aucun lien actif retrouvé.');}}
    catch(e){if(seq===readSeq.current)setError(e instanceof Error?e.message:String(e));}
    finally{setBusy('');}
  };
  const attachExisting=()=>run('Vérification du lien…',async()=>{
    if(!space||!masterId||(!scopeReady&&!recoverCached)||link)throw Error('Cet espace a déjà un lien ou n’est pas enregistré.');
    const seq=readSeq.current,url=existingUrl;const found=await verifyExistingSpaceLink(url,masterId,space.id,project);
    const cached=localPublicSpaceLink(masterId,space.id);if(cached&&cached.projectId!==found.projectId)throw Error('Le lien proposé ne correspond pas à l’association locale. Aucun lien modifié.');
    if(!await confirmAsk('Associer ce lien existant à cet espace ? Il contient les mêmes panoramas. La visite publique ne sera pas republiée.'))return;
    if(seq!==readSeq.current||readLink()?.projectId!==masterId)throw Error('Le compte ou projet actif a changé.');
    legacyProof.current={url,projectId:found.projectId};setRecoverCached(false);retainLink(found);setExistingUrl('');await refresh(found.projectId);onStatus('Lien existant associé sur cet appareil, sans republication. Il sera retrouvé dans le Cloud à sa prochaine publication.');
  },true);
  const create=()=>run('Préparation…',async()=>{
    const res=await createShareLink(scopedProject(),await freshLink(),days,reportProgress,!space);
    retainLink(res.link);
    const url=shareUrl(res.token);
    const copied=await copy(url);
    setCreated({url,expires:res.expires_at,copied});
    onStatus('Lien temporaire créé : valable '+days+' jours');
    await refresh(res.link.projectId);
  });
  const publish=()=>run('Préparation…',async()=>{
    const res=await publishPermanent(scopedProject(),await freshLink(),reportProgress,!space);
    retainLink(res.link);setPub(res.publication);setPubNote('');
    onStatus('Visite publiée : l’adresse permanente est à jour');
    await refresh(res.link.projectId);
  });
  const stopPublication=async ()=>{
    if(!verified||!link||!await confirmAsk('Arrêter la publication ? L’adresse permanente cessera de fonctionner (rien n’est supprimé : tu pourras republier).'))return;
    void run('Arrêt…',async()=>{await unpublish(link.projectId);onStatus('Publication arrêtée');await refresh(link.projectId);});
  };
  const copyIntegration=async (format:'url'|'iframe')=>{
    if(!verified||!pub||!publicationActive(pub))return;
    const url=shareUrl(pub.token);
    const esc=(v:string)=>v.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    const value=format==='url'?url:'<iframe src="'+esc(url)+'" title="'+esc(project.name||'Visite 360°')+'" style="display:block;width:100%;height:clamp(320px,65vh,700px);border:0" allow="fullscreen; autoplay; accelerometer; gyroscope; magnetometer; xr-spatial-tracking" allowfullscreen loading="lazy" referrerpolicy="no-referrer"></iframe>';
    const ok=await copy(value);
    if(!ok){setError('Copie impossible : sélectionne manuellement l’adresse permanente ci-dessus.');return;}
    setError('');
    if(format==='url'){setPubCopied(true);setTimeout(()=>setPubCopied(false),1800);}
    else{setIframeCopied(true);setTimeout(()=>setIframeCopied(false),1800);}
    onStatus(format==='url'?'Lien permanent copié':'Code iFrame permanent copié');
  };
  const downloadZipForPublication=async(publication:Publication,stillCurrent:()=>boolean)=>{
    const {createNovaTourOutputZip}=await import('./novaTourOutput');
    const blob=await createNovaTourOutputZip(shareUrl(publication.token),project.name||'Visite 360°');
    if(!stillCurrent())throw Error('Le compte ou projet actif a changé.');
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');a.href=url;a.download='NovaTour-output.zip';
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
    onStatus('Archive téléchargée : décompresse-la puis sélectionne le dossier output dans NovaTour.');
  };
  const downloadOutputZip=async(choice?:ScopedPublicationChoice)=>{
    if(busy||!userEmail)return;
    const seq=readSeq.current;const current=()=>seq===readSeq.current&&readLink()?.projectId===masterId;
    setBusy('Vérification du lien et préparation du dossier output…');setError('');
    try{
      let publication:Publication|null;
      if(choice){
        if(!space||!masterId)throw Error('Sélectionne un espace enregistré.');
        publication=(await verifyScopedPublicationChoice(masterId,space.id,choice,current)).publication;
      }else if(active&&pub&&link){
        publication=await getPublication(link.projectId);
        if(!publication||publication.token!==pub.token)throw Error('Le lien permanent a changé.');
      }else{
        if(!space||!masterId)throw Error('Sélectionne un espace enregistré.');
        const found=await verifyExistingSpaceLink(integrationUrl,masterId,space.id,project);
        publication=await getPublication(found.projectId);
        if(!publication||shareUrl(publication.token)!==integrationUrl.trim())throw Error('Le lien permanent a changé.');
      }
      if(!publication||!publicationActive(publication)||!current())throw Error('Lien actif non vérifié. Aucun fichier créé.');
      await downloadZipForPublication(publication,current);
    }catch(e){if(current())setError(e instanceof Error?e.message:String(e));}
    finally{setBusy('');}
  };
  const deactivateDuplicate=async(choice:ScopedPublicationChoice)=>{
    if(!space||!masterId||busy||scopeChoices.length<2)return;
    const seq=readSeq.current;const current=()=>seq===readSeq.current&&readLink()?.projectId===masterId;
    if(!await confirmAsk('Désactiver uniquement le lien publié le '+fmt(choice.publication.published_at)+' ? Il ne fonctionnera plus pour les personnes qui l’ont déjà reçu. Les autres liens restent actifs.'))return;
    if(!current())return;
    setBusy('Désactivation du lien sélectionné…');setError('');
    try{
      const exact=await verifyScopedPublicationChoice(masterId,space.id,choice,current);
      const others=await listScopedPublicationChoices(masterId,space.id);
      if(!current()||!others.some(x=>x.link.projectId!==exact.link.projectId))throw Error('Aucun autre lien actif confirmé : rien n’a été désactivé.');
      await unpublish(exact.link.projectId);
      const after=await getPublication(exact.link.projectId);
      if(!after?.revoked_at||after.token!==exact.publication.token)throw Error('La désactivation n’a pas été confirmée.');
      if(current()){onStatus('Lien désactivé. Choisis le lien actif restant pour les futures mises à jour.');retryRead.current();}
    }catch(e){if(current())setError(e instanceof Error?e.message:String(e));}
    finally{setBusy('');}
  };
  /** Fichier stable (le seul proposé en principal) : seulement la visite ; l'intro est affichée par la visite elle-même. */
  const downloadStableWrapper=()=>{
    if(!verified||!publicationActive(pub)||!pub)return;
    const blob=new Blob([wrapperHtml(shareUrl(pub.token),project.name||'Visite 360°','',6)],{type:'text/html'});
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');a.href=url;a.download='index.html';
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
    onStatus('index.html stable téléchargé : envoie-le UNE fois à NovaTour, puis « Mettre à jour maintenant » suffit (visite, intro, noms des pièces).');
  };
  /** Variante secondaire : intro préchargée dans le fichier, à renvoyer à NovaTour quand l'adresse ou la durée de l'intro change. */
  const downloadWrapper=()=>{
    if(!verified||!publicationActive(pub)||!pub)return;
    const blob=new Blob([wrapperHtml(shareUrl(pub.token),project.name||'Visite 360°',project.introEnabled?project.introUrl:'',project.introDuration??6)],{type:'text/html'});
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');a.href=url;a.download='index.html';
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
  };
  const downloadQr=()=>{
    if(!verified||!pub||!publicationActive(pub))return;
    const blob=new Blob([qrCodeSvg(shareUrl(pub.token))],{type:'image/svg+xml'});
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');a.href=url;a.download='qr-lien-permanent.svg';
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
    onStatus('QR code du lien permanent téléchargé (fichier SVG, pour affiches et flyers).');
  };
  const revoke=async (row:ShareRow)=>{
    if(!verified||!await confirmAsk('Désactiver ce lien tout de suite ? Les personnes qui l’ont reçu n’auront plus accès à la visite.'))return;
    void run('Désactivation…',async()=>{await revokeShare(row.id);onStatus('Lien désactivé');await refresh(link?.projectId);});
  };
  const selectLinkText=(e:React.SyntheticEvent<HTMLElement>)=>{
    const range=document.createRange();
    range.selectNodeContents(e.currentTarget);
    const sel=window.getSelection();
    sel?.removeAllRanges();sel?.addRange(range);
  };

  const verified=pubCheck==='ready'&&scopeReady;
  const active=verified&&publicationActive(pub);
  const permanentUrl=active&&pub?shareUrl(pub.token):'';
  const behind=!!(active&&link&&pub&&link.revision>pub.published_revision);
  const stateLabel=pubCheck==='loading'?'Vérification en cours…':pubCheck==='error'?'État non vérifié':!pub?'Non publiée':!active?'Publication arrêtée':behind?'Modifications non publiées':'Publiée';
  const scopeLabel=space?'Espace « '+space.name+' »':'Projet complet';
  const goBlock=(key:ShareScreenFocus)=>{
    const el=blockRefs.current[key];
    if(!el)return;
    el.scrollIntoView({block:'start',behavior:'smooth'});
    el.classList.add('is-highlight');
    window.setTimeout(()=>el.classList.remove('is-highlight'),2400);
  };
  const setBlockRef=(key:ShareScreenFocus)=>(el:HTMLElement|null)=>{blockRefs.current[key]=el;};

  return <div className="overlay nv-share-overlay" {...overlayClose(onClose)}><div className="modal nv-share-screen" role="dialog" aria-modal="true" aria-label="Partage de la visite" onClick={e=>e.stopPropagation()}>
    <header className="nv-share-head">
      <div className="nv-share-head-text">
        <h2>Partage</h2>
        <p>{project.name||'Visite'} · {scopeLabel} · Un seul écran : publier, copier le lien, donner accès</p>
      </div>
      <button type="button" className="close" aria-label="Fermer le partage" onClick={onClose}><XMark/></button>
    </header>

    {!cloudConfigured?<p className="warning">Supabase n’est pas configuré sur ce déploiement : les liens publics sont indisponibles.</p>
    :!userEmail?<LoginBox intro="Pour envoyer un lien, connecte-toi d’abord (lien magique par e-mail, ou e-mail et mot de passe)."/>
    :<div className="nv-share-grid">
      <div className="nv-share-left">
        <section className="nv-share-card nv-share-state" aria-label="État de la visite">
          <div className="nv-share-card-label">État de la visite</div>
          <p className="nv-share-state-title"><span className={'nv-share-dot'+(active?(behind?' is-late':' is-on'):'')} aria-hidden="true"/>{stateLabel}</p>
          {active&&pub&&<p className="nv-share-state-line">Révision {pub.published_revision} · {behind?'des enregistrements plus récents ne sont pas publiés':'à jour avec le dernier enregistrement'}</p>}
          {verified&&!active&&pub&&<p className="nv-share-state-line">Adresse fermée depuis le {fmt(pub.revoked_at??pub.published_at)}.</p>}
          {!verified&&<p className="nv-share-state-line">{pubCheck==='loading'?'Recherche du lien permanent : aucune publication ni changement d’adresse.':'Le lien permanent n’a pas pu être vérifié. Réessaie sans republier.'}</p>}
          {verified&&!pub&&<p className="nv-share-state-line">{space?'Aucun lien permanent associé à cet espace n’a été trouvé.':'Aucun lien permanent pour l’instant.'}</p>}
          <p className="nv-share-state-line">{scopeLabel} · {project.scenes.length} panorama{project.scenes.length>1?'s':''}</p>
          {space&&<p className="nv-share-state-warn">Tu partages uniquement cet espace. Aucun autre espace ne figure dans ces liens ; les publications du projet complet restent distinctes.</p>}
          {active&&<a className="nv-share-open-visit" href={permanentUrl} target="_blank" rel="noopener">Ouvrir la visite ↗</a>}
        </section>
        <nav className="nv-share-nav" aria-label="Blocs de l’écran Partage">
          <div className="nv-share-card-label">Dans cet écran</div>
          <button type="button" onClick={()=>goBlock('permanent')}>Lien permanent</button>
          <button type="button" onClick={()=>goBlock('publish')}>Publier / mettre à jour</button>
          <button type="button" onClick={()=>goBlock('temporary')}>Lien temporaire (aperçu)</button>
          <button type="button" onClick={()=>goBlock('integrate')}>Intégrer · NovaTour, site web</button>
          <button type="button" onClick={()=>goBlock('access')}>Qui a accès</button>
        </nav>
        <section className="nv-share-card nv-share-note">
          <strong>Un seul endroit par sujet</strong>
          <ul>
            <li>Publier la visite : le bloc « Publier / mettre à jour » de cet écran</li>
            <li>Le fichier index.html : le bloc « Intégrer la visite » de cet écran, sous ce seul nom</li>
            <li>Les utilisateurs et leurs droits : le bloc « Qui a accès à cette visite » de cet écran</li>
            <li>Donner accès à une personne : « Inviter » (le formulaire d’invitation), depuis ce même bloc</li>
          </ul>
        </section>
      </div>

      <div className="nv-share-center">
        <section className="nv-share-card" ref={setBlockRef('permanent')} aria-label="Lien permanent">
          <div className="nv-share-block-head">
            <h3>Lien permanent</h3>
            <span className="nv-share-block-sub">— celui des visites livrées</span>
            {active&&<span className="nv-share-online"><span className="nv-share-dot is-on" aria-hidden="true"/> En ligne</span>}
          </div>
          <p className="nv-share-text">{space?'Lien permanent réservé à cet espace. Les autres espaces ont leur propre lien.':'Le même lien pour NovaTour, le site du client et NovaCRM. Il ne change jamais.'}</p>
          {space&&active&&!scopeChoices.length&&<button type="button" className="quiet" disabled={!!busy} onClick={()=>void showOtherLinks()}>Voir les autres liens associés</button>}
          {pubNote&&<p className="warning-inline" role="alert">{pubNote}</p>}
          {scopeChoices.length>0&&<div className="nv-share-link-choices" style={{display:'grid',gap:12,margin:'12px 0'}}>
            <p className="nv-share-text"><strong>{scopeChoices.length} liens actifs retrouvés.</strong> Tu peux les copier immédiatement. Sélectionne celui déjà diffusé pour les prochaines mises à jour ; les autres restent inchangés.</p>
            {scopeChoices.map(choice=><article key={choice.link.projectId} style={{padding:12,border:'1px solid #cbdce7',borderRadius:12}}>
              <strong>Publié le {fmt(choice.publication.published_at)} · révision {choice.publication.published_revision}</strong>
              <div className="nv-share-url" role="textbox" aria-readonly="true" tabIndex={0} onClick={selectLinkText} onFocus={selectLinkText}>{shareUrl(choice.publication.token)}</div>
              <div className="nv-share-actions"><button type="button" className="quiet" onClick={()=>void copy(shareUrl(choice.publication.token)).then(ok=>onStatus(ok?'Lien permanent copié':'Copie impossible : sélectionne le lien'))}>Copier le lien</button>
              <button type="button" className="primary" disabled={!!busy} onClick={()=>void chooseExisting(choice)}>Utiliser ce lien</button><button type="button" className="quiet" disabled={!!busy} onClick={()=>void downloadOutputZip(choice)}>Dossier output ZIP</button>{scopeChoices.length>1&&<button type="button" className="nv-share-stop" disabled={!!busy} onClick={()=>void deactivateDuplicate(choice)}>Désactiver ce lien</button>}</div>
            </article>)}
          </div>}
          {pubCheck==='error'&&<button type="button" className="quiet" disabled={!!busy} onClick={()=>retryRead.current()}>Réessayer la vérification</button>}
          {active&&pub?<>
            <div className="nv-share-url" role="textbox" aria-readonly="true" aria-label="Lien permanent (cliquer pour tout sélectionner)" tabIndex={0} onClick={selectLinkText} onFocus={selectLinkText} title="Cliquer pour sélectionner tout le lien">{permanentUrl}</div>
            <div className="nv-share-actions">
              <button type="button" className="primary" onClick={()=>void copyIntegration('url')}>{pubCopied?'Copié ✓':'Copier le lien'}</button>
              <a className="quiet share-open" href={permanentUrl} target="_blank" rel="noopener">Ouvrir</a>
              <button type="button" className="quiet" onClick={()=>void copyIntegration('iframe')}>{iframeCopied?'Code copié ✓':'Code iFrame'}</button>
            </div>
            <div className="nv-share-state-lines">
              <div><span>Ce lien affiche</span><b>{space?'l’espace « '+space.name+' »':'le projet complet'}</b></div>
              <div><span>Version publiée</span><b>révision {pub.published_revision} · {fmt(pub.published_at)}</b></div>
              {link&&<div><span>Dernier enregistrement Cloud</span><b>révision {link.revision}</b></div>}
              {behind
                ?<p className="warning-inline">Des enregistrements plus récents ne sont <b>pas encore publiés</b> : les visiteurs voient encore la révision {pub.published_revision}. Clique sur « Mettre à jour maintenant » ci-dessous.</p>
                :link&&<p className="hint-inline">✓ La visite en ligne est à jour avec le dernier enregistrement Cloud de cet appareil.</p>}
            </div>
            {explicitHomePublication?<p className="hint-inline">Accueil personnalisé : ce lien n’est actualisé que par une publication explicite. Les enregistrements restent dans le brouillon.</p>:<label className="toggle-row"><input type="checkbox" defaultChecked={autoPublishOn()} onChange={e=>setAutoPublish(e.target.checked)}/> Mettre à jour ce lien à chaque enregistrement</label>}
            <div className="nv-share-qr-row">
              <QrCodeView text={permanentUrl}/>
              <div>
                <strong>QR code du lien permanent</strong>
                <p className="nv-share-text">À imprimer sur les affiches et les flyers du client : le téléphone ouvre directement la visite publiée.</p>
                <button type="button" className="quiet" onClick={downloadQr}>Télécharger le QR code</button>
              </div>
            </div>
          </>:<>
            {verified&&pub&&<p className="nv-share-text">Publication arrêtée le {fmt(pub.revoked_at??pub.published_at)}. L’adresse est fermée.</p>}
            <p className="nv-share-text">{pubCheck==='loading'?'Vérification du lien permanent…':pubCheck==='error'?'État du lien inconnu. Relance la vérification sans republier.':pub?'Tu peux réactiver la même adresse.':'Aucun lien permanent associé trouvé. Si un lien a déjà été distribué, réassocie-le avant de publier.'}</p>
            {space&&(verified||recoverCached)&&!link&&<div className="nv-share-actions" style={{display:'grid',gap:6}}>
              <p className="nv-share-text">{hasLegacyPublicSpaceLink(space.id)?'Un ancien lien existe dans ce navigateur, mais son projet source est ambigu. Il ne sera pas réutilisé automatiquement.':'Tu peux réassocier un lien permanent existant sans le modifier.'}</p>
              <input aria-label="Lien permanent existant" value={existingUrl} onChange={e=>setExistingUrl(e.target.value)} placeholder="Coller le lien NovaStudio…" type="url"/>
              <button type="button" className="quiet" disabled={!!busy||!existingUrl.trim()} onClick={()=>void attachExisting()}>Associer un lien existant</button>
            </div>}
          </>}
        </section>

        <section className="nv-share-card" ref={setBlockRef('publish')} aria-label="Publier ou mettre à jour">
          <h3>Publier / mettre à jour</h3>
          <p className="nv-share-text">{active&&pub
            ?behind
              ?'Version en ligne : révision '+pub.published_revision+' — des modifications plus récentes ne sont pas publiées. Les visiteurs voient encore l’ancienne version.'
              :space?'Version en ligne : révision '+pub.published_revision+' — mets à jour ce lien pour rendre les changements du brouillon visibles.':'Version en ligne : révision '+pub.published_revision+' — aucune modification en attente. Les visiteurs voient la visite à jour.'
            :!verified?'Vérification du lien avant toute publication. La visite existante reste inchangée.':'Aucune publication active trouvée pour cette visite.'}</p>
          <div className="nv-share-actions">
            {active
              ?<button type="button" className="primary" disabled={!!busy||!verified||!project.scenes.length} onClick={()=>{if(verified)onPublishFlow();}}>Mettre à jour maintenant</button>
              :<button type="button" className="primary" disabled={!!busy||!verified||!project.scenes.length||!!pubNote} onClick={()=>void publish()}>{pub?'Republier la visite':'Publier la visite'}</button>}
            {active&&<button type="button" className="nv-share-stop" disabled={!!busy} onClick={()=>void stopPublication()}>Arrêter la publication</button>}
          </div>
          {active&&<p className="nv-share-text">« Mettre à jour maintenant » lance le contrôle automatique du projet, publie {space?'cet espace':'les publications actives'} et affiche le rapport — le même flux que la tuile « Publier » des Outils.</p>}
          {!project.scenes.length&&<p className="warning-inline">Importe au moins un panorama avant de publier.</p>}
        </section>

        <section className="nv-share-card" ref={setBlockRef('temporary')} aria-label="Lien temporaire, aperçu client">
          <h3>Lien temporaire · aperçu client</h3>
          <p className="nv-share-text">Une photo figée de la visite aujourd’hui : il n’évolue pas quand tu modifies la visite. Passé le délai choisi, <b>plus rien n’est accessible</b>.</p>
          <div className="nv-share-days" role="radiogroup" aria-label="Durée du lien">
            {SHARE_DAYS.map(d=><button type="button" key={d} role="radio" aria-checked={days===d} className={'nv-share-day'+(days===d?' is-on':'')} onClick={()=>setDays(d)}>
              <strong>{d}</strong><small>jours</small></button>)}
          </div>
          <div className="nv-share-actions">
            <button type="button" className="primary" disabled={!!busy||!verified||!project.scenes.length} onClick={()=>void create()}>Créer le lien temporaire ({days} jours)</button>
          </div>
          {!project.scenes.length&&<p className="warning-inline">Importe au moins un panorama avant de créer un lien.</p>}
          <p className="nv-share-text">Créer un lien temporaire enregistre d’abord une nouvelle révision Cloud de la visite telle qu’elle est maintenant.</p>
          {verified&&created&&<div className="nv-share-result">
            <div className="nv-share-card-label">Lien prêt{created.copied?' · copié dans le presse-papiers':''}</div>
            <div className="nv-share-url" role="textbox" aria-readonly="true" aria-label="Lien temporaire créé (cliquer pour tout sélectionner)" tabIndex={0} onClick={selectLinkText} onFocus={selectLinkText}>{created.url}</div>
            <div className="nv-share-actions">
              <button type="button" className="primary" onClick={()=>void copy(created.url).then(ok=>setCreated(c=>c?{...c,copied:ok}:c))}>Copier le lien</button>
              <a className="quiet share-open" href={created.url} target="_blank" rel="noopener">Ouvrir</a>
            </div>
            <p className="nv-share-text">Valable jusqu’au <b>{fmt(created.expires)}</b>.</p>
          </div>}
          {verified&&shares.length>0&&<>
            <h4 className="nv-share-list-title">Liens temporaires déjà créés pour cette visite</h4>
            <ul className="nv-share-list">{shares.map(row=>{
              const st=shareStatus(row);
              return <li key={row.id}>
                <span><b>{st==='active'?'Actif':st==='expired'?'Expiré':'Désactivé'}</b> · {row.days} j · contenu figé du {fmt(row.created_at)}
                  <small>{st==='active'?'expire le ':st==='expired'?'a expiré le ':'désactivé · devait expirer le '}{fmt(row.expires_at)}</small></span>
                {st==='active'&&<span className="nv-share-row-actions">
                  <button type="button" className="quiet" onClick={()=>void copy(shareUrl(row.token)).then(ok=>{setCopiedId(ok?row.id:'');})}>{copiedId===row.id?'Copié ✓':'Copier'}</button>
                  <a className="quiet share-open" href={shareUrl(row.token)} target="_blank" rel="noopener">Ouvrir</a>
                  <button type="button" className="quiet" onClick={()=>void revoke(row)} disabled={!!busy}>Désactiver</button>
                </span>}
              </li>;
            })}</ul>
          </>}
        </section>

        <section className="nv-share-card" ref={setBlockRef('integrate')} aria-label="Intégrer la visite">
          <h3>Intégrer la visite</h3>
          <div className="nv-share-actions">
            <button type="button" className="primary" disabled={!active||!!busy} onClick={()=>void downloadOutputZip()}>Télécharger dossier output (ZIP)</button>
            <button type="button" className="quiet" disabled={!active} title="Fichier à envoyer UNE seule fois à NovaTour : la visite affiche elle-même l’intro enregistrée, donc plus rien à renvoyer quand tu changes l’intro" onClick={downloadStableWrapper}>Télécharger index.html (NovaTour)</button>
            <button type="button" className="quiet" disabled={!active} onClick={()=>void copyIntegration('iframe')}>{iframeCopied?'Code copié ✓':'Copier le code iFrame'}</button>
          </div>
          <p className="nv-share-text">Décompresse le ZIP et sélectionne le dossier output dans NovaTour. Le fichier index.html pointe toujours vers le même lien permanent.</p>
          <div className="nv-share-actions">
            <button type="button" className="quiet" disabled={!active} title="Le même fichier index.html, avec l’intro préchargée dedans : à renvoyer à NovaTour quand l’adresse ou la durée de l’intro change" onClick={downloadWrapper}>Télécharger index.html avec intro intégrée</button>
          </div>
          {!active&&<div className="nv-share-text">
            <p>{verified?'Publie d’abord la visite si elle ne possède aucun lien actif.':'Le lien permanent doit être vérifié. Aucun ancien lien n’est remplacé.'}</p>
            {pubNote&&<p className="warning-inline">{pubNote}</p>}
            {scopeChoices.map(choice=><div key={choice.link.projectId} className="nv-share-actions"><button type="button" className="quiet" disabled={!!busy} onClick={()=>void downloadOutputZip(choice)}>Dossier output · {fmt(choice.publication.published_at)}</button><button type="button" className="quiet" disabled={!!busy} onClick={()=>void chooseExisting(choice)}>Utiliser ce lien</button></div>)}
            {pubCheck==='error'&&<button type="button" className="quiet" disabled={!!busy} onClick={()=>retryRead.current()}>Réessayer la vérification</button>}
            {space&&masterId&&userEmail&&<div className="nv-share-actions" style={{display:'grid',gap:6,marginTop:8}}>
              <label htmlFor="nv-integration-url">Ou vérifier une adresse permanente existante, pour télécharger son HTML sans republier</label>
              <input id="nv-integration-url" type="url" value={integrationUrl} onChange={e=>setIntegrationUrl(e.target.value)} placeholder="Coller le lien NovaStudio…" />
              <button type="button" className="quiet" disabled={!!busy||!integrationUrl.trim()} onClick={()=>void downloadOutputZip()}>Vérifier et télécharger le dossier output</button>
            </div>}
          </div>}
        </section>

        {busy&&<div className="nv-progress-zone" role="status">
          <span className="nv-progress-label">{busy}</span>
          <ProgressBar done={counts?.done} total={counts?.total} label={busy}/>
        </div>}
        {error&&<div className="nv-progress-zone is-failed">
          {counts&&<>
            <span className="nv-progress-label">Opération interrompue à {counts.done}/{counts.total}</span>
            <ProgressBar done={counts.done} total={counts.total} tone="warning" label="Opération interrompue"/>
          </>}
          <p className="warning">{error}</p>
        </div>}
        <p className="nv-share-foot">Publier est l’étape de livraison : cet écran te dit ce qui est en ligne et te donne le lien à transmettre.</p>
      </div>

      <div className="nv-share-right">
        <section className="nv-share-card" aria-label="Aperçu visiteur">
          <div className="nv-share-card-label">Aperçu visiteur</div>
          {active
            ?<iframe className="nv-share-preview" title="Aperçu de la visite publiée" src={permanentUrl} loading="lazy"/>
            :<div className="nv-share-preview nv-share-preview-empty">{verified?'Aucune publication active trouvée : l’aperçu apparaîtra ici si la visite est en ligne.':pubCheck==='loading'?'Vérification de la visite publiée…':'Aperçu indisponible : vérifie d’abord le lien permanent.'}</div>}
          <p className="nv-share-text">Ce que voit le visiteur en ouvrant le lien permanent : la visite publiée, avec sa barre et ses sphères.</p>
        </section>
        <section className="nv-share-card" ref={setBlockRef('access')} aria-label="Qui a accès à cette visite">
          <h3>Qui a accès à cette visite</h3>
          <ProjectUsers key={accessKey??0} showPublishRight onStatus={onStatus} onInvite={onInvite}/>
          <p className="nv-share-text">« Inviter une personne » ouvre le formulaire actuel : espaces concernés, droits de publication, transfert d’administration, « la main » pour enregistrer.</p>
        </section>
        <section className="nv-share-card nv-share-note">
          <strong>Aucune fonction perdue</strong>
          <ul>
            <li>Liens temporaires 3, 5, 7, 10 jours, désactivables</li>
            <li>Publication par espace : l’écran suit l’espace ouvert</li>
            <li>Exports ZIP et HTML : menu Fichier, inchangés</li>
            <li>Écran partagé en direct : tuile Outils, inchangée</li>
          </ul>
        </section>
      </div>
    </div>}
  </div></div>;
}
