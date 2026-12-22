import {isolatedTestBuild} from './testEnvironment';
import './shareScreen.css';
import {confirmAsk} from './confirmDialog';
import {useEffect,useMemo,useRef,useState} from 'react';
import {overlayClose} from './overlayClose';
import {cloudConfigured,supabase,readLink,writeLink,type CloudLink} from './cloud';
import {SHARE_DAYS,createShareLink,getPublication,listShares,publicationActive,publishPermanent,revokeShare,shareStatus,shareUrl,unpublish,wrapperHtml,type Publication,type ShareDays,type ShareRow} from './share';
import type {StudioProject} from './storage';
import {LoginBox} from './LoginBox';
import {readSpaceCloudLink,writeSpaceCloudLink,type StudioSpace} from './spaces';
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
  /** Compteur de rafraîchissement de la carte « Qui a accès » (incrémenté quand le formulaire d'invitation se ferme). */
  accessKey?:number;
  onClose:()=>void;
  onStatus:(message:string)=>void;
  /** Flux de publication existant de la tuile « Publier » (contrôle automatique + rapport), géré par main.tsx. */
  onPublishFlow:()=>void;
  /** Ouvre le formulaire d'invitation existant (PrivatePanel, renommé « Inviter »). */
  onInvite:()=>void;
  /** Bascule vers l'ancienne fenêtre « Lien public » (SharePanel), conservée telle quelle. */
  onShowLegacy:()=>void;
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
 * aucun comportement de publication n'est modifié. L'ancienne fenêtre reste
 * atteignable par la bascule « Ancienne fenêtre » dans l'en-tête.
 */
export function ShareScreen({project,space,focus,accessKey,onClose,onStatus,onPublishFlow,onInvite,onShowLegacy}:Props){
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
  const [link,setLink]=useState<CloudLink|null>(space?readSpaceCloudLink(space.id,'public'):readLink());
  const [shares,setShares]=useState<ShareRow[]>([]);
  const [pub,setPub]=useState<Publication|null>(null);
  const [pubNote,setPubNote]=useState('');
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

  async function refresh(projectId:string|undefined){
    if(!projectId){setShares([]);setPub(null);return;}
    try{setPub(await getPublication(projectId));setPubNote('');}catch(e){setPub(null);setPubNote(e instanceof Error?e.message:String(e));}
    try{setShares(await listShares(projectId));}catch(e){setError(e instanceof Error?e.message:String(e));}
  }
  useEffect(()=>{
    if(!cloudConfigured)return;
    const db=supabase();
    void db.auth.getSession().then(({data})=>{
      setUserEmail(data.session?.user.email??null);
      if(data.session)void refresh(link?.projectId);
    });
    const {data:sub}=db.auth.onAuthStateChange((_e,session)=>{
      setUserEmail(session?.user.email??null);
      if(session)void refresh((space?readSpaceCloudLink(space.id,'public'):readLink())?.projectId);else setShares([]);
    });
    return ()=>sub.subscription.unsubscribe();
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
  async function run(label:string,task:()=>Promise<void>){
    setBusy(label);setError('');setCounts(null);
    try{await task();setCounts(null);}catch(e){setError(e instanceof Error?e.message:String(e));}
    finally{setBusy('');}
  }
  const create=()=>run('Préparation…',async()=>{
    let res;
    try{res=await createShareLink(project,link,days,reportProgress,!space);}
    finally{setLink(space?readSpaceCloudLink(space.id,'public'):readLink());}
    if(space)writeSpaceCloudLink(space.id,'public',res.link);else writeLink(res.link);
    setLink(res.link);
    const url=shareUrl(res.token);
    const copied=await copy(url);
    setCreated({url,expires:res.expires_at,copied});
    onStatus('Lien temporaire créé : valable '+days+' jours');
    await refresh(res.link.projectId);
  });
  const publish=async()=>{if(!await confirmAsk('Publier uniquement « '+project.name+' » ('+project.scenes.length+' panoramas) ? Les autres visites et espaces ne seront pas modifiés.'))return;return run('Préparation…',async()=>{
    const res=await publishPermanent(project,link,reportProgress,!space);
    if(space)writeSpaceCloudLink(space.id,'public',res.link);else writeLink(res.link);
    setLink(res.link);setPub(res.publication);setPubNote('');
    onStatus('Visite publiée : l’adresse permanente est à jour');
    await refresh(res.link.projectId);
  });};
  const stopPublication=async ()=>{
    if(!link||!await confirmAsk('Arrêter la publication ? L’adresse permanente cessera de fonctionner (rien n’est supprimé : tu pourras republier).'))return;
    void run('Arrêt…',async()=>{await unpublish(link.projectId);onStatus('Publication arrêtée');await refresh(link.projectId);});
  };
  const copyIntegration=async (format:'url'|'iframe')=>{
    if(!pub||!publicationActive(pub))return;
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
  /** Fichier stable (le seul proposé en principal) : seulement la visite ; l'intro est affichée par la visite elle-même. */
  const downloadStableWrapper=()=>{
    if(!pub)return;
    const blob=new Blob([wrapperHtml(shareUrl(pub.token),project.name||'Visite 360°','',6)],{type:'text/html'});
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');a.href=url;a.download='index.html';
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
    onStatus('index.html stable téléchargé : envoie-le UNE fois à NovaTour, puis « Mettre à jour maintenant » suffit (visite, intro, noms des pièces).');
  };
  /** Variante secondaire : intro préchargée dans le fichier, à renvoyer à NovaTour quand l'adresse ou la durée de l'intro change. */
  const downloadWrapper=()=>{
    if(!pub)return;
    const blob=new Blob([wrapperHtml(shareUrl(pub.token),project.name||'Visite 360°',project.introEnabled?project.introUrl:'',project.introDuration??6)],{type:'text/html'});
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');a.href=url;a.download='index.html';
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
  };
  const downloadQr=()=>{
    if(!pub||!publicationActive(pub))return;
    const blob=new Blob([qrCodeSvg(shareUrl(pub.token))],{type:'image/svg+xml'});
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');a.href=url;a.download='qr-lien-permanent.svg';
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
    onStatus('QR code du lien permanent téléchargé (fichier SVG, pour affiches et flyers).');
  };
  const revoke=async (row:ShareRow)=>{
    if(!await confirmAsk('Désactiver ce lien tout de suite ? Les personnes qui l’ont reçu n’auront plus accès à la visite.'))return;
    void run('Désactivation…',async()=>{await revokeShare(row.id);onStatus('Lien désactivé');await refresh(link?.projectId);});
  };
  const selectLinkText=(e:React.SyntheticEvent<HTMLElement>)=>{
    const range=document.createRange();
    range.selectNodeContents(e.currentTarget);
    const sel=window.getSelection();
    sel?.removeAllRanges();sel?.addRange(range);
  };

  const active=publicationActive(pub);
  const permanentUrl=active&&pub?shareUrl(pub.token):'';
  const behind=!!(active&&link&&pub&&link.revision>pub.published_revision);
  const stateLabel=!pub?'Non publiée':!active?'Publication arrêtée':behind?'Révisions non publiées':'Lien publié · brouillon distinct';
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
        <p>{project.name||'Visite'} · {scopeLabel} · {project.scenes.length} panoramas · Publier, copier le lien, donner accès</p>
      </div>
      <div className="nv-share-switch" role="group" aria-label="Affichage du partage">
        <button type="button" className="is-on" aria-pressed="true">Nouvel écran</button>
        <button type="button" aria-pressed="false" onClick={onShowLegacy}>Ancienne fenêtre</button>
      </div>
      <button type="button" className="close" aria-label="Fermer le partage" onClick={onClose}><XMark/></button>
    </header>

    {!cloudConfigured?<p className="warning">{isolatedTestBuild?'Version TEST locale : les liens publics de production sont volontairement indisponibles.':'Supabase n’est pas configuré sur ce déploiement : les liens publics sont indisponibles.'}</p>
    :!userEmail?<LoginBox intro="Pour envoyer un lien, connecte-toi d’abord (lien magique par e-mail, ou e-mail et mot de passe)."/>
    :<div className="nv-share-grid">
      <div className="nv-share-left">
        <section className="nv-share-card nv-share-state" aria-label="État de la visite">
          <div className="nv-share-card-label">État de la visite</div>
          <p className="nv-share-state-title"><span className={'nv-share-dot'+(active?(behind?' is-late':' is-on'):'')} aria-hidden="true"/>{stateLabel}</p>
          {active&&pub&&<p className="nv-share-state-line">Révision {pub.published_revision} · {behind?'des révisions plus récentes ne sont pas publiées':'révision en ligne, indépendante du brouillon'}</p>}
          {!active&&pub&&<p className="nv-share-state-line">Adresse fermée depuis le {fmt(pub.revoked_at??pub.published_at)}.</p>}
          {!pub&&<p className="nv-share-state-line">Aucun lien permanent pour l’instant : publie la visite pour le créer.</p>}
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
          <strong>Ce que cet écran unique remplace</strong>
          <ul>
            <li>Les 2 menus « Partager » aux entrées différentes</li>
            <li>Le fichier index.html proposé à 4 endroits, sous 3 noms</li>
            <li>Les utilisateurs gérés à 3 endroits différents</li>
            <li>2 chemins pour publier, aux effets différents</li>
            <li>Le « lien privé » qui n’est pas un lien : ici, c’est « Inviter »</li>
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
          <p className="nv-share-text">Le même lien pour NovaTour, le site du client et NovaCRM. Il ne change jamais.</p>
          {pubNote&&<p className="warning-inline">{pubNote}</p>}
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
                :link&&<p className="hint-inline">La version en ligne reste indépendante du brouillon. Une égalité de numéro de révision ne confirme pas que les dernières modifications sont publiées.</p>}
            </div>
            <p className="hint-inline">✓ Sauvegarde séparée : aucun lien public ne change lors d’un enregistrement. Publie explicitement cette cible pour actualiser les visiteurs.</p>
            <div className="nv-share-qr-row">
              <QrCodeView text={permanentUrl}/>
              <div>
                <strong>QR code du lien permanent</strong>
                <p className="nv-share-text">À imprimer sur les affiches et les flyers du client : le téléphone ouvre directement la visite publiée.</p>
                <button type="button" className="quiet" onClick={downloadQr}>Télécharger le QR code</button>
              </div>
            </div>
          </>:<>
            {pub&&<p className="nv-share-text">Publication arrêtée le {fmt(pub.revoked_at??pub.published_at)}. L’adresse est fermée.</p>}
            <p className="nv-share-text">Pas encore de lien permanent : il se crée avec le bouton « Publier la visite » juste en dessous.</p>
          </>}
        </section>

        <section className="nv-share-card" ref={setBlockRef('publish')} aria-label="Publier ou mettre à jour">
          <h3>Publier / mettre à jour</h3>
          <p className="nv-share-text">{active&&pub
            ?behind
              ?'Version en ligne : révision '+pub.published_revision+' — des modifications plus récentes ne sont pas publiées. Les visiteurs voient encore l’ancienne version.'
              :'Version en ligne : révision '+pub.published_revision+' — le brouillon peut contenir des changements non publiés.'
            :'La visite n’est pas en ligne : aucun visiteur ne peut l’ouvrir.'}</p>
          <div className="nv-share-actions">
            {active
              ?<button type="button" className="primary" disabled={!!busy||!project.scenes.length} onClick={onPublishFlow}>Mettre à jour maintenant</button>
              :<button type="button" className="primary" disabled={!!busy||!project.scenes.length||!!pubNote} onClick={()=>void publish()}>{pub?'Republier la visite':'Publier la visite'}</button>}
            {active&&<button type="button" className="nv-share-stop" disabled={!!busy} onClick={()=>void stopPublication()}>Arrêter la publication</button>}
          </div>
          {active&&<p className="nv-share-text">« Mettre à jour maintenant » lance le contrôle automatique du projet, publie {space?'cet espace uniquement':'le projet complet uniquement'} et affiche le rapport — le même flux que la tuile « Publier » des Outils.</p>}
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
            <button type="button" className="primary" disabled={!!busy||!project.scenes.length} onClick={()=>void create()}>Créer le lien temporaire ({days} jours)</button>
          </div>
          {!project.scenes.length&&<p className="warning-inline">Importe au moins un panorama avant de créer un lien.</p>}
          <p className="nv-share-text">Créer un lien temporaire enregistre d’abord une nouvelle révision Cloud de la visite telle qu’elle est maintenant.</p>
          {created&&<div className="nv-share-result">
            <div className="nv-share-card-label">Lien prêt{created.copied?' · copié dans le presse-papiers':''}</div>
            <div className="nv-share-url" role="textbox" aria-readonly="true" aria-label="Lien temporaire créé (cliquer pour tout sélectionner)" tabIndex={0} onClick={selectLinkText} onFocus={selectLinkText}>{created.url}</div>
            <div className="nv-share-actions">
              <button type="button" className="primary" onClick={()=>void copy(created.url).then(ok=>setCreated(c=>c?{...c,copied:ok}:c))}>Copier le lien</button>
              <a className="quiet share-open" href={created.url} target="_blank" rel="noopener">Ouvrir</a>
            </div>
            <p className="nv-share-text">Valable jusqu’au <b>{fmt(created.expires)}</b>.</p>
          </div>}
          {shares.length>0&&<>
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
            <button type="button" className="primary" disabled={!active} title="Fichier à envoyer UNE seule fois à NovaTour : la visite affiche elle-même l’intro enregistrée, donc plus rien à renvoyer quand tu changes l’intro" onClick={downloadStableWrapper}>Télécharger index.html (NovaTour)</button>
            <button type="button" className="quiet" disabled={!active} onClick={()=>void copyIntegration('iframe')}>{iframeCopied?'Code copié ✓':'Copier le code iFrame'}</button>
          </div>
          <p className="nv-share-text">Un seul fichier, à envoyer une seule fois à NovaTour. Ensuite, « Mettre à jour » suffit.</p>
          <div className="nv-share-actions">
            <button type="button" className="quiet" disabled={!active} title="Variante avec l’intro préchargée dans le fichier : à renvoyer à NovaTour quand l’adresse ou la durée de l’intro change" onClick={downloadWrapper}>Variante avec intro intégrée</button>
          </div>
          {!active&&<p className="nv-share-text">Publie d’abord la visite : l’intégration pointe sur le lien permanent.</p>}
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
            :<div className="nv-share-preview nv-share-preview-empty">La visite n’est pas publiée : l’aperçu de ce que voit le visiteur apparaîtra ici.</div>}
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
