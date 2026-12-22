import './publicationState.css';
import './cloudCards.css';
import {Cloud,Grid2X2,UserRound,Users,Link2,Clock3,List,PanelsTopLeft,Settings2,Search,Plus,ChevronDown,MoreHorizontal,BriefcaseBusiness,KeyRound,LogOut,RotateCw} from 'lucide-react';
import {confirmAsk} from './confirmDialog';
import {useEffect,useRef,useState} from 'react';
import {overlayClose} from './overlayClose';
import {cloudConfigured,supabase,signOut,listCloudProjects,listOwnedProjectRecipients,saveToCloud,saveWorking,replaceCloudPanoramaImages,regenerateCloudPanoramaVariants,openCloudProject,openCloudRevision,listCloudRevisions,listCloudSpaces,listActivePublicationIds,sameProjectName,deleteCloudProject,readLink,writeLink,type CloudProject,type CloudLink,type CloudRevision,type CloudSpace} from './cloud';
import type {StudioProject} from './storage';
import {LoginBox} from './LoginBox';
import {PasswordBox} from './PasswordBox';
import {XMark} from './XMark';
import {alwaysOverwrite,setAlwaysOverwrite} from './cloudSync';
import {checkMigrations,migrationSql,type MigrationItem} from './migrationCheck';
import {ProgressBar} from './ProgressBar';
import type {ProgressCounts} from './progress';

type Props={
  project:StudioProject;
  onClose:()=>void;
  onOpenClients?:()=>void;
  hasUnsavedChanges:boolean;
  onOpen:(project:StudioProject,link:CloudLink,spaceId?:string,intent?:'share'|'export')=>void;
  onStatus:(message:string)=>void;
  autoEnabled:boolean;
  onAutoChange:(on:boolean)=>void;
  autoLabel:string;
  /** Copie de secours dans le navigateur pour les projets Cloud (désactivée = « Cloud seulement »). */
  localDraftOn?:boolean;onLocalDraftChange?:(on:boolean)=>void;
  manualMode?:boolean;
  /** Renommage du projet OUVERT dans l'éditeur : l'éditeur détient sa copie de
   * travail, donc le renommage passe par lui (le Cloud suit à l'enregistrement). */
  onRenameOpenProject?:(name:string)=>void;
};
/** Cache local de la dernière liste affichée (métadonnées légères uniquement,
 * rattaché au compte) : à l'ouverture du panneau, les cartes de la dernière
 * fois s'affichent tout de suite, puis la liste fraîche les remplace. */
const PROJECTS_CACHE_KEY='nvstudio-cloud-projects-cache-v1';
function readProjectsCache(email:string):CloudProject[]{
  try{
    const parsed=JSON.parse(localStorage.getItem(PROJECTS_CACHE_KEY)||'null') as {email?:string;items?:CloudProject[]}|null;
    if(!parsed||parsed.email!==email||!Array.isArray(parsed.items))return [];
    return parsed.items;
  }catch{return [];}
}
function writeProjectsCache(email:string,items:CloudProject[]){
  try{localStorage.setItem(PROJECTS_CACHE_KEY,JSON.stringify({email,at:Date.now(),items}));}catch{/* stockage plein ou indisponible : le cache est facultatif */}
}
function clearProjectsCache(){
  try{localStorage.removeItem(PROJECTS_CACHE_KEY);}catch{/* idem */}
}

export function CloudPanel({project,onClose,onOpenClients,hasUnsavedChanges,onOpen,onStatus,autoEnabled,onAutoChange,autoLabel,manualMode=false,localDraftOn=true,onLocalDraftChange,onRenameOpenProject}:Props){
  const [userEmail,setUserEmail]=useState<string|null>(null);
  // Chargement initial : tant que la première liste n'est pas arrivée (ni le
  // cache), le panneau affiche « Chargement… » plutôt qu'un faux « 0 visite /
  // Aucune visite cloud » (audit visuel 2026-12-14). Même chose pour le
  // compteur « Liens publics » : il dépend des publications, chargées en fin
  // de refresh — avant cela il affichait 0 alors que l'en-tête en montrait 56.
  const [loading,setLoading]=useState(cloudConfigured);
  // Liste affichée depuis le cache local en attendant la liste fraîche :
  // ses compteurs sont PROVISOIRES (ils ne doivent pas être présentés comme
  // définitifs — audit terrain : total qui changeait 93 → 99 sans explication).
  const [staleList,setStaleList]=useState(false);
  const itemsRef=useRef<CloudProject[]>([]);
  const [publishedReady,setPublishedReady]=useState(false);
  const [showPw,setShowPw]=useState(false);
  const [busy,setBusy]=useState('');
  // Compteur X/Y du chargement en cours (médias, fichiers envoyés…) : il
  // pilote la barre de progression. En cas d'échec, il RESTE affiché, figé,
  // à côté du message d'erreur — jamais un faux 100 %.
  const [loadCounts,setLoadCounts]=useState<ProgressCounts|null>(null);
  const [error,setError]=useState('');
  const [replaced,setReplaced]=useState('');
  const [items,setItems]=useState<CloudProject[]>([]);
  useEffect(()=>{itemsRef.current=items;},[items]);
  const [recipients,setRecipients]=useState<Record<string,string[]>>({});
  const [historyFor,setHistoryFor]=useState<string|null>(null);
  const [revisions,setRevisions]=useState<CloudRevision[]>([]);
  const [link,setLink]=useState<CloudLink|null>(readLink());
  const [spaces,setSpaces]=useState<CloudSpace[]>([]);
  const [spaceMenu,setSpaceMenu]=useState<string|null>(null);
  const [toDelete,setToDelete]=useState<CloudProject|null>(null);
  const [toRename,setToRename]=useState<CloudProject|null>(null);
  const [renameName,setRenameName]=useState('');
  const [migrations,setMigrations]=useState<MigrationItem[]|null>(null);
  const [copiedSql,setCopiedSql]=useState('');
  const [deleteWord,setDeleteWord]=useState('');
  const [query,setQuery]=useState('');
  const [filter,setFilter]=useState<'all'|'mine'|'shared'|'public'>('all');
  const [sort,setSort]=useState<'recent'|'name'|'panos'>('recent');
  // Affichage progressif : les cartes sont rendues par paquets (les plus
  // récentes d'abord, le tri est appliqué avant la coupe), le reste suit
  // avec le bouton « Afficher la suite » plutôt que tout d'un coup.
  const RENDER_STEP=40;
  const [renderLimit,setRenderLimit]=useState(RENDER_STEP);
  useEffect(()=>{setRenderLimit(RENDER_STEP);},[query,filter,sort]);
  const [grouped,setGrouped]=useState(true);
  const [groupOverrides,setGroupOverrides]=useState<Map<string,boolean>>(new Map());
  const [published,setPublished]=useState<Set<string>>(new Set());
  const [showInstall,setShowInstall]=useState(false);
  const [showSettings,setShowSettings]=useState(false);
  const [actionMenu,setActionMenu]=useState<string|null>(null);
  const [brokenLogos,setBrokenLogos]=useState<Set<string>>(new Set());

  // Utilisateur de la session courante (pour éviter un aller-retour Auth de
  // plus et pour rattacher le cache au bon compte) et garde anti-doublon :
  // à l'ouverture, getSession ET onAuthStateChange (événement INITIAL_SESSION
  // de supabase-js) déclenchaient chacun un chargement complet, en parallèle.
  const authUserRef=useRef<{id:string;email?:string|null}|null>(null);
  const refreshState=useRef({running:false,queued:false});
  const bootstrappedFor=useRef<string|null>(null);

  async function refresh(){
    if(refreshState.current.running){refreshState.current.queued=true;return;}
    refreshState.current.running=true;
    try{
      // Espaces et liens publics ne dépendent pas de la liste des projets :
      // ils partent en même temps qu'elle, pas après. Les cartes s'affichent
      // dès que la liste légère arrive (déjà triée, plus récentes d'abord) ;
      // les compteurs panoramas/espaces, le poste le plus lent côté Cloud,
      // sont fusionnés quand ils arrivent (onStats), sans bloquer l'affichage.
      const spacesPromise=listCloudSpaces().catch(()=>[] as CloudSpace[]);
      const publishedPromise=listActivePublicationIds().catch(()=>new Set<string>());
      const mergeStats=(withStats:CloudProject[])=>{
        const byId=new Map(withStats.map(p=>[p.id,p]));
        const merged=itemsRef.current.map(p=>{const s=byId.get(p.id);if(!s)return p;
          return {...p,
            ...(typeof s.scenes==='number'?{scenes:s.scenes}:{}),
            ...(typeof s.spaces==='number'?{spaces:s.spaces}:{})};});
        setItems(merged);
        // Le cache local est réécrit AVEC les compteurs fusionnés : avant,
        // il ne gardait que la liste légère, et la réouverture affichait des
        // totaux sans compteurs puis des compteurs différents (93 → 99).
        const email=authUserRef.current?.email;
        if(email)writeProjectsCache(email,merged);
      };
      const projects=await listCloudProjects({user:authUserRef.current??undefined,onStats:mergeStats});
      setItems(projects);
      setStaleList(false);
      const email=authUserRef.current?.email;
      if(email)writeProjectsCache(email,projects);
      const ownedIds=projects.filter(item=>!item.shared).map(item=>item.id);
      const [nextRecipients,nextSpaces,nextPublished]=await Promise.all([
        listOwnedProjectRecipients(ownedIds).catch(()=>({})),
        spacesPromise,
        publishedPromise,
      ]);
      setError('');setRecipients(nextRecipients);setSpaces(nextSpaces);setPublished(nextPublished);setPublishedReady(true);
    }
    catch(e){setError(e instanceof Error?e.message:String(e));}
    finally{
      setLoading(false);
      refreshState.current.running=false;
      if(refreshState.current.queued){refreshState.current.queued=false;void refresh();}
    }
  }
  useEffect(()=>{
    if(!cloudConfigured)return;
    const db=supabase();
    const boot=(session:{user:{id:string;email?:string|null}}|null)=>{
      setUserEmail(session?.user.email??null);
      authUserRef.current=session?.user??null;
      if(!session){bootstrappedFor.current=null;clearProjectsCache();setItems([]);setLoading(false);return;}
      if(bootstrappedFor.current===session.user.id)return;
      bootstrappedFor.current=session.user.id;
      // Premier affichage immédiat : la liste de la dernière ouverture du
      // panneau (même compte), pendant que la liste fraîche se charge.
      const cached=readProjectsCache(session.user.email??'');
      if(cached.length){setItems(cached);setStaleList(true);}
      void refresh();
    };
    void db.auth.getSession().then(({data})=>boot(data.session));
    const {data:sub}=db.auth.onAuthStateChange((_e,session)=>boot(session));
    return ()=>sub.subscription.unsubscribe();
  },[]);

  // Échap referme d'abord les menus d'actions/espaces ouverts dans le panneau.
  useEffect(()=>{
    if(!actionMenu&&!spaceMenu)return;
    const onKey=(e:KeyboardEvent)=>{if(e.key==='Escape'){setActionMenu(null);setSpaceMenu(null);}};
    document.addEventListener('keydown',onKey);
    return ()=>document.removeEventListener('keydown',onKey);
  },[actionMenu,spaceMenu]);

  /** Reçoit le message d'avancement et, quand l'opération est comptée, le X/Y qui pilote la barre. */
  const reportProgress=(msg:string,c?:ProgressCounts)=>{setBusy(msg);if(c)setLoadCounts(c);};
  async function run(label:string,task:()=>Promise<void>){
    setBusy(label);setError('');setLoadCounts(null);
    try{await task();setLoadCounts(null);}catch(e){setError(e instanceof Error?e.message:String(e));}
    finally{setBusy('');}
  }
  const send=(asNew:boolean)=>run('Envoi…',async()=>{
    const next=await saveToCloud(project,asNew?null:link,reportProgress);
    writeLink(next);setLink(next);
    onStatus('Visite enregistrée dans le cloud (révision '+next.revision+')');
    await refresh();
  });
  const open=(item:CloudProject,spaceId?:string,intent?:'share'|'export')=>run('Ouverture…',async()=>{
    if(hasUnsavedChanges&&!await confirmAsk('Des modifications du projet actuel ne sont pas encore enregistrées. Ouvrir « '+item.name+' » sans sauvegarder ces modifications ?\n\nClique sur Annuler pour utiliser la disquette avant de changer de projet.'))return;
    const loaded=await openCloudProject(item.id,reportProgress);
    writeLink(loaded.link);setLink(loaded.link);
    onOpen(loaded.project,loaded.link,spaceId,intent);
    onStatus('Visite cloud ouverte (révision '+loaded.link.revision+')');
    onClose();
  });

  const replacePhotos=(item:CloudProject,files:File[])=>run('Vérification des fichiers…',async()=>{
    setReplaced('');
    if(link?.projectId===item.id)throw new Error('Ferme la visite dans l’éditeur avant de remplacer ses images depuis le Cloud.');
    const count=await replaceCloudPanoramaImages(item.id,files,names=>confirmAsk(
      'Remplacer uniquement l’image de ces panoramas dans « '+item.name+' » ?\n\n'+names.join('\n')+
      '\n\nLes points, zones et réglages restent en place. La visite publique ne change pas.'
    ),reportProgress);
    if(!count)return;
    const message=count+' image(s) remplacée(s) dans « '+item.name+' ». Points et réglages conservés.';
    setReplaced(message);onStatus(message);await refresh();
  });
  const regenVariants=(item:CloudProject)=>run('Régénération des versions légères…',async()=>{
    setReplaced('');
    const result=await regenerateCloudPanoramaVariants(item.id,count=>confirmAsk(
      'Régénérer les versions légères des '+count+' panoramas de « '+item.name+' » ?\n\nLes panoramas pleine qualité déjà dans le Cloud servent à fabriquer les versions web et aperçu qui rendent la visite publique rapide. La visite elle-même n’est pas modifiée, rien n’est republié, et les versions déjà présentes sont laissées telles quelles.'
    ),reportProgress);
    if(!result)return;
    const message=!result.total
      ?'Aucun panorama du Cloud à régénérer dans « '+item.name+' ».'
      :'Versions légères de « '+item.name+' » : '+result.created+' créée(s), '+result.alreadyComplete+' panorama(s) déjà complet(s)'+(result.skipped?', '+result.skipped+' sans variante utile (déjà léger ou non-image)':'')+'.';
    setReplaced(message);onStatus(message);
  });
  const confirmDelete=()=>{
    const item=toDelete;
    if(!item||deleteWord.trim().toLowerCase()!=='supprimer')return;
    void run('Suppression de « '+item.name+' »…',async()=>{
      await deleteCloudProject(item.id);
      if(readLink()?.projectId===item.id){writeLink(null);setLink(null);}
      setToDelete(null);setDeleteWord('');
      onStatus('Visite « '+item.name+' » supprimée du cloud');
      await refresh();
    });
  };
  const verifyInstall=()=>run('Vérification de l’installation Supabase…',async()=>{setMigrations(await checkMigrations());});
  const copySql=async(file:string)=>{
    try{await navigator.clipboard.writeText(await migrationSql(file));setCopiedSql(file);setTimeout(()=>setCopiedSql(''),2500);}
    catch(e){setLoadCounts(null);setError('Copie impossible : '+(e instanceof Error?e.message:String(e)));}
  };
  const showHistory=(item:CloudProject)=>run('Chargement des sauvegardes…',async()=>{
    if(historyFor===item.id){setHistoryFor(null);setRevisions([]);return;}
    setRevisions(await listCloudRevisions(item.id));setHistoryFor(item.id);
  });
  const openRevision=(item:CloudProject,revision:number)=>run('Récupération de la sauvegarde…',async()=>{
    if(hasUnsavedChanges&&!await confirmAsk('Les modifications non enregistrées du projet affiché seront perdues. Ouvrir la révision '+revision+' de « '+item.name+' » ?'))return;
    const loaded=await openCloudRevision(item.id,revision,reportProgress);
    writeLink(loaded.link);setLink(loaded.link);
    onOpen(loaded.project,loaded.link);
    onStatus('Sauvegarde historique ouverte : révision '+revision+'. Pour conserver des changements, crée une nouvelle visite cloud.');
    onClose();
  });

  /** Copie une ancienne révision dans une NOUVELLE visite cloud, sans toucher au projet affiché dans l'éditeur ni à l'ancienne visite. */
  const copyRevision=(item:CloudProject,revision:number)=>run('Copie de la révision '+revision+'…',async()=>{
    if(!await confirmAsk('Créer une nouvelle visite cloud à partir de la révision '+revision+' de « '+item.name+' » ?\n\nL’ancienne visite et le projet affiché dans l’éditeur ne sont pas modifiés.'))return;
    const loaded=await openCloudRevision(item.id,revision,reportProgress);
    const next=await saveToCloud(loaded.project,null,reportProgress);
    onStatus('Nouvelle visite cloud créée : « '+loaded.project.name+' » ('+loaded.project.scenes.length+' panoramas, '+(loaded.project.spaces?.length??0)+' espaces)');
    setHistoryFor(null);setRevisions([]);
    await refresh();
    void next;
  });
  /** Duplique une visite dans une NOUVELLE visite cloud (« Copie de … »), à partir de son état le plus récent (copie de travail si elle existe). L'original et le projet affiché dans l'éditeur ne sont pas touchés. */
  const duplicate=(item:CloudProject)=>run('Duplication de « '+item.name+' »…',async()=>{
    if(!await confirmAsk('Dupliquer « '+item.name+' » ?\n\nUne nouvelle visite cloud « Copie de '+item.name+' » est créée avec tout son contenu (panoramas, points, plans, espaces). L’originale ne change pas.'))return;
    const loaded=await openCloudProject(item.id,reportProgress);
    if(loaded.missingMedia.length)throw new Error('Duplication impossible : '+loaded.missingMedia.length+' média(s) de cette visite sont introuvables dans le Cloud ('+loaded.missingMedia.map(m=>m.fileName).join(', ')+'). Ouvre la visite et répare ses médias avant de la dupliquer.');
    const copyName=('Copie de '+item.name).slice(0,200);
    await saveToCloud({...loaded.project,name:copyName},null,reportProgress);
    onStatus('Visite dupliquée : « '+copyName+' »');
    await refresh();
  });
  /** Renomme une visite. Projet ouvert dans l'éditeur : le renommage passe par l'éditeur (sa copie de travail fait foi, le Cloud suit à l'enregistrement). Autre projet : la copie de travail cloud est réenregistrée avec le nouveau nom, contenu inchangé. */
  const confirmRename=()=>{
    const item=toRename;
    const name=renameName.trim().slice(0,200);
    if(!item||!name||name===item.name)return;
    setToRename(null);setRenameName('');
    if(link?.projectId===item.id&&onRenameOpenProject){
      onRenameOpenProject(name);
      setItems(items=>items.map(i=>i.id===item.id?{...i,name}:i));
      return;
    }
    void run('Renommage de « '+item.name+' »…',async()=>{
      const loaded=await openCloudProject(item.id,reportProgress);
      if(loaded.missingMedia.length)throw new Error('Renommage impossible : '+loaded.missingMedia.length+' média(s) de cette visite sont introuvables dans le Cloud. Ouvre la visite et répare ses médias avant de la renommer.');
      await saveWorking({...loaded.project,name},loaded.link,reportProgress);
      onStatus('Visite renommée : « '+name+' »');
      await refresh();
    });
  };
  // ---- Liste affichée : recherche, filtre, tri, regroupement par client (début du nom avant « - ») ----
  const norm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const clientOf=(item:CloudProject)=>item.clientName?.trim()||item.name.split(/\s+[-–]\s+/)[0].trim()||item.name;
  const spacesByProject=new Map<string,CloudSpace[]>();
  for(const space of spaces){
    const existing=spacesByProject.get(space.project_id);
    if(existing)existing.push(space);else spacesByProject.set(space.project_id,[space]);
  }
  const terms=norm(query.trim()).split(/\s+/).filter(Boolean);
  const matchesSearch=(item:CloudProject)=>!terms.length||terms.every(term=>
    [item.name,clientOf(item),...(spacesByProject.get(item.id)??[]).map(space=>space.name)]
      .some(label=>norm(label).includes(term)));
  const counts={all:items.length,mine:items.filter(i=>!i.shared).length,shared:items.filter(i=>i.shared).length,public:items.filter(i=>published.has(i.id)).length};
  const visible=items.filter(i=>(filter==='all'||(filter==='mine'&&!i.shared)||(filter==='shared'&&i.shared)||(filter==='public'&&published.has(i.id)))&&matchesSearch(i))
    .sort((a,b)=>sort==='name'?a.name.localeCompare(b.name,'fr')||(Date.parse(b.updated_at)||0)-(Date.parse(a.updated_at)||0)
      :sort==='panos'?(b.scenes??-1)-(a.scenes??-1)||(Date.parse(b.updated_at)||0)-(Date.parse(a.updated_at)||0)
      :(Date.parse(b.updated_at)||0)-(Date.parse(a.updated_at)||0)||a.name.localeCompare(b.name,'fr'));
  const renderedVisible=visible.slice(0,renderLimit);
  type Group={key:string;items:CloudProject[]};
  const groups:Group[]=[];
  if(grouped){
    const byKey=new Map<string,Group>();
    for(const it of renderedVisible){const k=clientOf(it);let g=byKey.get(k);if(!g){g={key:k,items:[]};byKey.set(k,g);groups.push(g);}g.items.push(it);}
  }else for(const it of renderedVisible)groups.push({key:it.id,items:[it]});
  const linked=link?items.find(i=>i.id===link.projectId):undefined;
  const mismatch=!!linked&&!!project.name&&!sameProjectName(linked.name,project.name);
  const dateFr=(d:string)=>new Date(d).toLocaleString('fr-FR',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});
  const plural=(n:number,word:string)=>n+' '+word+(n>1?'s':'');
  // Vignette : logo du client en cercle quand la fiche en a un, sinon dégradé + initiales en cercle.
  const initials=(name:string)=>name.split(/[\s\-–_]+/).filter(Boolean).slice(0,2).map(w=>w[0]!.toUpperCase()).join('')||'?';
  const thumbTone=(name:string)=>' tone-'+(Array.from(name).reduce((n,c)=>n+c.charCodeAt(0),0)%4);
  const projectRow=(item:CloudProject,child:boolean)=>{
    const canReplace=!!item.autosave&&!item.shared&&link?.projectId!==item.id;
    const canRegen=!item.shared&&(!!item.autosave||item.revision>0);
    const canHistory=item.revision>0;
    const canDelete=!item.shared;
    const canDuplicate=!item.shared;
    const canRename=!item.shared;
    const hasMenu=canReplace||canRegen||canHistory||canDelete||canDuplicate||canRename;
    const menuOpen=actionMenu===item.id;
    return <div key={item.id} className={'nv-cloud2-item'+(child?' is-child':'')+(link?.projectId===item.id?' is-current':'')}>
    <div className="nv-cloud2-row">
      {item.logoUrl&&!brokenLogos.has(item.id)
        ?<div className="nv-cloud2-thumb has-logo">
          <img src={item.logoUrl} alt={'Logo '+(item.clientName||item.name)} loading="lazy" referrerPolicy="no-referrer"
            onError={()=>setBrokenLogos(prev=>new Set(prev).add(item.id))}/>
        </div>
        :<div className={'nv-cloud2-thumb'+thumbTone(item.name)} aria-hidden="true">
          <span className="nv-cloud2-initials">{initials(item.clientName||item.name)}</span>
        </div>}
      <div className="nv-cloud2-name-text">
        <div className="nv-cloud-card-title">
          <strong>{item.name}</strong>
          {link?.projectId===item.id&&<span className="nv-tag t-current">Projet ouvert</span>}
          {published.has(item.id)&&<span className="nv-tag t-pub">Lien public</span>}
          {item.shared&&<span className="nv-tag t-share">Partagé</span>}
        </div>
        <div className="nv-cloud-card-meta">
          {typeof item.scenes==='number'&&<span>{plural(item.scenes,'panorama')}</span>}
          {typeof item.spaces==='number'&&item.spaces>0&&<span>{plural(item.spaces,'espace')}</span>}
          <span>{item.autosave?'Sauvegarde auto le ':'Rév. '+item.revision+' · '}{dateFr(item.updated_at)}</span>
        </div>
        {!item.shared&&(recipients[item.id]?.length??0)>0&&<small className="nv-cloud-card-recipients" title={recipients[item.id].join(' · ')}>Partagé avec {recipients[item.id].map(email=>email.split('@')[0]).join(', ')}</small>}
      </div>
      <div className="nv-cloud2-actions">
        <button type="button" className="is-open" disabled={!!busy||(!item.revision&&!item.autosave)} onClick={()=>void open(item)}>Ouvrir</button>
        {hasMenu&&<span className="nv-cloud2-menu-wrap">
          <button type="button" className="nv-cloud2-dots" disabled={!!busy} aria-haspopup="menu" aria-expanded={menuOpen}
            aria-label={'Plus d’actions pour '+item.name} title={'Plus d’actions pour '+item.name}
            onClick={e=>{e.stopPropagation();setActionMenu(menuOpen?null:item.id);}}><MoreHorizontal size={19} aria-hidden="true"/></button>
          {menuOpen&&<span className="nv-cloud2-menu" role="menu" onClick={e=>e.stopPropagation()}>
            {canReplace&&<label className="nv-cloud2-menu-item nv-cloud2-file" role="menuitem" title="Remplacer uniquement les images des panoramas portant les mêmes noms">
              Remplacer les images
              <input aria-label={'Remplacer les images : '+item.name} type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={!!busy}
                onChange={event=>{const files=Array.from(event.currentTarget.files??[]);event.currentTarget.value='';setActionMenu(null);if(files.length)void replacePhotos(item,files);}}/>
            </label>}
            {canRegen&&<button type="button" role="menuitem" className="nv-cloud2-menu-item" disabled={!!busy} title="Fabrique les versions web et aperçu des panoramas déjà dans le Cloud, pour une visite publique rapide" onClick={()=>{setActionMenu(null);void regenVariants(item);}}>Régénérer les versions légères</button>}
            {canHistory&&<button type="button" role="menuitem" className="nv-cloud2-menu-item" disabled={!!busy} onClick={()=>{setActionMenu(null);void showHistory(item);}}>{historyFor===item.id?'Masquer les sauvegardes':'Sauvegardes'}</button>}
            {canDuplicate&&<button type="button" role="menuitem" className="nv-cloud2-menu-item" disabled={!!busy} title="Crée une nouvelle visite cloud avec tout le contenu de celle-ci, sous le nom « Copie de … »" onClick={()=>{setActionMenu(null);void duplicate(item);}}>Dupliquer</button>}
            {canRename&&<button type="button" role="menuitem" className="nv-cloud2-menu-item" disabled={!!busy} title="Change le nom de la visite partout où il s’affiche" onClick={()=>{setActionMenu(null);setRenameName(item.name);setToRename(item);}}>Renommer…</button>}
            {canDelete&&<button type="button" role="menuitem" className="nv-cloud2-menu-item is-danger" disabled={!!busy} onClick={()=>{setActionMenu(null);setDeleteWord('');setToDelete(item);}}>Supprimer…</button>}
          </span>}
        </span>}
      </div>
    </div>
    {!!spacesByProject.get(item.id)?.length&&<div className="nv-cloud-spaces">
      {spacesByProject.get(item.id)?.map(sp=>{
        const key=item.id+':'+sp.space_id,isOpen=spaceMenu===key;
        return <span key={sp.space_id} className="nv-cloud-space-chip">
          <button type="button" className={'quiet'+(isOpen?' is-picked':'')} disabled={!!busy} aria-expanded={isOpen} onClick={()=>setSpaceMenu(isOpen?null:key)}>
            ▦ {sp.name} <small>({plural(sp.panorama_count,'panorama')})</small>
          </button>
          {isOpen&&<span className="nv-cloud-space-menu" role="menu">
            <button type="button" role="menuitem" disabled={!!busy} onClick={()=>void open(item,sp.space_id)}>Ouvrir cet espace</button>
            <button type="button" role="menuitem" disabled={!!busy} onClick={()=>void open(item,sp.space_id,'share')} title="Publie un lien public qui contient uniquement cet espace : les flèches vers les autres espaces sont retirées">🔗 Lien public de l’espace</button>
            <button type="button" role="menuitem" disabled={!!busy} onClick={()=>void open(item,sp.space_id,'export')} title="Télécharge le dossier (ZIP) de cet espace seul : les flèches vers les autres espaces sont retirées">📦 Exporter l’espace</button>
          </span>}
        </span>;})}
    </div>}
    {historyFor===item.id&&<div className="nv-cloud-history">
      {revisions.map(rev=><div key={rev.revision} className="nv-cloud-rev">
        <button type="button" disabled={!!busy} onClick={()=>void openRevision(item,rev.revision)}>
          Révision {rev.revision} · {new Date(rev.created_at).toLocaleString('fr-FR')}{typeof rev.scenes==='number'&&<> · <b>{plural(rev.scenes,'panorama')}{typeof rev.spaces==='number'&&rev.spaces>0?' · '+plural(rev.spaces,'espace'):''}</b></>} · Restaurer
        </button>
        {!item.shared&&<button type="button" className="nv-cloud-rev-copy" disabled={!!busy} title="Crée une nouvelle visite cloud à partir de cette révision, sans rien écraser" onClick={()=>void copyRevision(item,rev.revision)}>Copier en nouvelle visite</button>}
      </div>)}
      {!revisions.length&&<small>Aucune révision disponible.</small>}
    </div>}
  </div>;};
  const filterBtn=(key:typeof filter,label:string,n:number,Icon:typeof Cloud)=><button type="button" className={'nv-cloud2-nav'+(filter===key?' is-on':'')} aria-pressed={filter===key} onClick={()=>setFilter(key)}><span><Icon size={16} aria-hidden="true"/>{label}</span><b>{n<0?'…':n}</b></button>;
  const sortBtn=(key:typeof sort,label:string,Icon:typeof Cloud)=><button type="button" className={'nv-cloud2-nav'+(sort===key?' is-on':'')} aria-pressed={sort===key} onClick={()=>setSort(key)}><span><Icon size={16} aria-hidden="true"/>{label}</span></button>;
  return <div className="overlay nv-cloud-overlay" {...overlayClose(onClose)}><div className="modal cloud-panel nv-cloud2 nv-cloud-cards" role="dialog" aria-modal="true" aria-labelledby="nv-cloud2-title" onClick={e=>{e.stopPropagation();setActionMenu(null);setSpaceMenu(null);}}>
    <button className="close" onClick={onClose} aria-label="Fermer Mes projets Cloud" title="Fermer"><XMark/></button>
    <header className="nv-cloud2-head">
      <div><h2 id="nv-cloud2-title"><span className="nv-cloud-brand-icon"><Cloud size={22} aria-hidden="true"/></span>Mes projets Cloud</h2>
        <small>{loading&&!counts.all?'Chargement de tes visites…':staleList?'Actualisation de tes visites…':plural(counts.all,'visite')+(counts.shared>0?' · '+counts.shared+' partagée'+(counts.shared>1?'s':'')+' avec toi':'')+(counts.public>0?' · '+counts.public+' lien'+(counts.public>1?'s':'')+' public'+(counts.public>1?'s':'')+' actif'+(counts.public>1?'s':''):'')}</small></div>
      <div className="nv-cloud2-head-actions">
        <button type="button" disabled={!!busy||!userEmail} onClick={()=>void refresh()} className="nv-cloud-refresh" title="Actualiser" aria-label="Actualiser"><RotateCw size={17} aria-hidden="true"/></button>
        {userEmail&&<button type="button" className="is-primary" disabled={!!busy||!project.scenes.length} title={project.scenes.length?undefined:'Ajoute d’abord au moins un panorama : un projet vide ne peut pas être envoyé.'} onClick={()=>void send(true)}><Plus size={18} aria-hidden="true"/> Nouvelle visite</button>}
        {userEmail&&!project.scenes.length&&<small className="nv-cloud2-empty-hint">Ajoute d’abord un panorama pour l’envoyer.</small>}
      </div>
    </header>
      {userEmail&&<div className="nv-cloud2-tools">
        <div className="nv-cloud-search-wrap"><Search size={18} aria-hidden="true"/><input className="nv-cloud2-search" type="search" value={query} onChange={e=>{setQuery(e.target.value);setGroupOverrides(new Map());}} placeholder="Rechercher un projet, un client, un espace…" aria-label="Rechercher un projet"/></div>
        <button type="button" className={'nv-cloud2-chip'+(grouped?' is-on':'')} aria-pressed={grouped} onClick={()=>setGrouped(true)}><PanelsTopLeft size={16} aria-hidden="true"/> Regrouper par client</button>
        <button type="button" className={'nv-cloud2-chip'+(!grouped?' is-on':'')} aria-pressed={!grouped} onClick={()=>setGrouped(false)}><List size={16} aria-hidden="true"/> Liste simple</button>
        <button type="button" className={'nv-cloud2-chip'+(showSettings?' is-on':'')} aria-expanded={showSettings} onClick={()=>setShowSettings(v=>!v)}><Settings2 size={16} aria-hidden="true"/> Réglages Cloud <ChevronDown size={14} aria-hidden="true"/></button>
        {link&&<button type="button" className="nv-cloud2-chip" disabled={!!busy||!project.scenes.length} onClick={()=>void send(false)}>Nouvelle révision (visite liée, rév. {link.revision})</button>}
      </div>}
    <aside className="nv-cloud2-side">
      <h4>Afficher</h4>{filterBtn('all','Tout',counts.all,Grid2X2)}{filterBtn('mine','Mes visites',counts.mine,UserRound)}{filterBtn('shared','Partagées avec moi',counts.shared,Users)}{filterBtn('public','Liens publics actifs',publishedReady?counts.public:-1,Link2)}
      <h4>Trier par</h4>{sortBtn('recent','Dernière modification',Clock3)}{sortBtn('name','Nom',List)}{sortBtn('panos','Nombre de panoramas',PanelsTopLeft)}
      <h4>Outils</h4>
      {onOpenClients&&<button type="button" className="nv-cloud2-nav" onClick={onOpenClients}><span><BriefcaseBusiness size={16} aria-hidden="true"/>Clients &amp; logos</span></button>}
      {userEmail&&<button type="button" className={'nv-cloud2-nav'+(showPw?' is-on':'')} onClick={()=>setShowPw(v=>!v)}><span><KeyRound size={16} aria-hidden="true"/>Mon mot de passe</span></button>}
      {userEmail&&<button type="button" className="nv-cloud2-nav nv-cloud-signout" onClick={()=>void signOut()}><span><LogOut size={16} aria-hidden="true"/>Se déconnecter</span></button>}
    </aside>
    <main className="nv-cloud2-main">
    {!cloudConfigured?<>
      <p className="warning">Supabase n’est pas configuré. Définis <code>NEXT_PUBLIC_SUPABASE_URL</code> et <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> (clé <b>publishable</b> uniquement) dans les variables d’environnement du déploiement, puis redéploie.</p>
    </>:!userEmail?<LoginBox intro="Connecte-toi pour sauvegarder tes visites dans Supabase, ou pour ouvrir une visite à laquelle on t’a invité."/>
    :<>
      {mismatch&&linked&&<div className="nv-cloud2-warn" role="alert">⚠ <div><b>Projet ouvert dans l’éditeur : « {project.name} »</b> — lié au Cloud « {linked.name} ». Les noms ne correspondent pas : à l’enregistrement, une confirmation te sera demandée. Pour garder deux projets séparés, utilise « Envoyer comme nouvelle visite ».</div></div>}
      {showSettings&&<section className="nv-cloud2-settings" aria-label="Réglages Cloud">
        <label className="toggle-row cloud-auto" title="Quand le Cloud a une version plus récente, ta version la remplace sans conflit. La version remplacée reste archivée dans l’historique.">
          <input type="checkbox" defaultChecked={alwaysOverwrite()} onChange={e=>setAlwaysOverwrite(e.target.checked)}/>
          <span><b>Toujours écraser la version précédente</b><small>Réglage sensible : en cas de conflit, ta version remplace celle du Cloud sans confirmation. La version remplacée reste archivée dans l’historique.</small></span>
        </label>
      {onLocalDraftChange&&<label className="toggle-row cloud-auto"><input type="checkbox" checked={localDraftOn} onChange={e=>onLocalDraftChange(e.target.checked)}/> <span><b>Copie de secours dans ce navigateur</b><small>{localDraftOn?'Un brouillon est gardé sur cet appareil entre deux enregistrements. Décoche pour passer en « Cloud seulement » (aucune écriture locale ; seule la disquette enregistre).':'« Cloud seulement » : rien n’est écrit dans le navigateur pour les projets Cloud. Enregistre avec la disquette pour ne rien perdre.'}</small></span></label>}
      {!manualMode&&<label className="toggle-row cloud-auto"><input type="checkbox" checked={autoEnabled} onChange={e=>onAutoChange(e.target.checked)}/> <span><b>Sauvegarde instantanée dans Supabase</b><small>{autoLabel}</small></span></label>}
        <div className="nv-cloud2-settings-install">
          <button type="button" className={'nv-cloud2-chip'+(showInstall?' is-on':'')} aria-expanded={showInstall} onClick={()=>{setShowInstall(v=>{if(!v&&!migrations)void verifyInstall();return !v;});}}>🛠 Installation Supabase{migrations?(migrations.some(m=>m.state==='missing')?' ⚠':' ✓'):''}</button>
          <small>Réglage technique : vérification des mises à jour de la base.</small>
        </div>
      {showInstall&&<div className="nv-install-check nv-cloud2-install">
        <p className="hint-inline">Vérifie que toutes les mises à jour de la base sont installées. Pour une mise à jour manquante : copie son SQL, ouvre l’éditeur SQL de ton projet Supabase, colle, puis exécute.</p>
        <button type="button" className="quiet" disabled={!!busy} onClick={()=>void verifyInstall()}>↻ Revérifier</button>
        {migrations&&<ul className="nv-install-list">{migrations.map(m=><li key={m.file} className={'is-'+m.state}>
          <span className="nv-install-dot">{m.state==='ok'?'✓':m.state==='missing'?'⚠':'?'}</span>
          <span><b>{m.title}</b><small>{m.state==='missing'?'À installer — '+m.why:m.state==='unknown'?'Vérification impossible : '+(m.detail??''):'Installée'}</small></span>
          {m.state==='missing'&&<button type="button" className="quiet" onClick={()=>void copySql(m.file)}>{copiedSql===m.file?'Copié ✓':'Copier le SQL'}</button>}
        </li>)}</ul>}
      </div>}
      </section>}
      {showPw&&<PasswordBox intro="Définis (ou change) le mot de passe de ton compte : tu pourras te connecter avec ton e-mail et ce mot de passe, en plus du lien magique."/>}
      <p className="nv-cloud-list-count" aria-live="polite">{loading&&!visible.length?<b>Chargement…</b>:<><b>{plural(visible.length,'projet')} affiché{visible.length>1?'s':''}</b>{visible.length!==counts.all&&<span> sur {counts.all}</span>}</>}</p>
      {!visible.length&&<div className="nv-cloud2-empty" role="status">
        <b>{loading?'Chargement de tes visites…':items.length?'Aucun projet ne correspond à ta recherche ou à ce filtre.':'Aucune visite cloud pour l’instant.'}</b>
        {items.length>0&&(query.trim()||filter!=='all')&&<button type="button" className="nv-cloud2-chip" onClick={()=>{setQuery('');setFilter('all');}}>Réinitialiser la recherche et les filtres</button>}
      </div>}
      <div className="nv-cloud-scroll nv-cloud2-list" role="region" aria-label="Liste des projets Cloud" tabIndex={0}>
        {groups.map(g=>{
          if(!grouped)return projectRow(g.items[0],false);
          const n=g.items.length;
          const open=groupOverrides.get(g.key)??(n<=3||!!query.trim()||g.items.some(i=>i.id===link?.projectId));
          return <section key={g.key} className="nv-cloud2-group">
            {n===1?<h3 className="nv-cloud-group-label">{g.key}<small>1 projet</small></h3>
              :<button type="button" className="nv-cloud2-group-head nv-cloud-group-label" aria-expanded={open} onClick={()=>setGroupOverrides(prev=>new Map(prev).set(g.key,!open))}>
                <ChevronDown size={14} aria-hidden="true"/> {g.key}<small>{plural(n,'projet')}</small>
              </button>}
            {open&&g.items.map(i=>projectRow(i,true))}
          </section>;})}
      </div>
      {visible.length>renderLimit&&<p className="nv-cloud2-scroll-hint"><button type="button" className="nv-cloud2-chip" onClick={()=>setRenderLimit(n=>n+RENDER_STEP)}>Afficher la suite ({visible.length-renderLimit} visite{visible.length-renderLimit>1?'s':''} restante{visible.length-renderLimit>1?'s':''})</button></p>}
      {visible.length>3&&visible.length<=renderLimit&&<p className="nv-cloud2-scroll-hint">Fais défiler pour voir les autres visites · {visible.length} affichée{visible.length>1?'s':''} sur {counts.all}</p>}
    </>}
    </main>
    {toDelete&&<div className="overlay nv-cloud-delete-overlay" onClick={e=>{e.stopPropagation();}}>
      <section className="modal nv-cloud-delete-dialog" role="alertdialog" aria-modal="true" aria-label="Supprimer la visite" onClick={e=>e.stopPropagation()}>
        <h2>Supprimer « {toDelete.name} » ?</h2>
        <p>La visite et toutes ses sauvegardes seront <b>définitivement supprimées du cloud</b>. Cette action est irréversible.</p>
        <label>Tape <b>supprimer</b> pour confirmer
          <input value={deleteWord} onChange={e=>setDeleteWord(e.target.value)} autoComplete="off" autoFocus placeholder="supprimer"
            onKeyDown={e=>{if(e.key==='Enter')confirmDelete();if(e.key==='Escape'){setToDelete(null);}}}/></label>
        <div className="nv-banner-actions">
          <button type="button" className="quiet" onClick={()=>{setToDelete(null);setDeleteWord('');}}>Annuler</button>
          <button type="button" className="nv-cloud-delete-go" disabled={!!busy||deleteWord.trim().toLowerCase()!=='supprimer'} onClick={confirmDelete}>Supprimer définitivement</button>
        </div>
      </section>
    </div>}
    {toRename&&<div className="overlay nv-cloud-delete-overlay" onClick={e=>{e.stopPropagation();}}>
      <section className="modal nv-cloud-delete-dialog" role="dialog" aria-modal="true" aria-label="Renommer la visite" onClick={e=>e.stopPropagation()}>
        <h2>Renommer « {toRename.name} »</h2>
        <p>Le nouveau nom s’affichera dans le Cloud, dans l’éditeur et sur la visite publiée (à la prochaine publication).</p>
        <label>Nouveau nom
          <input value={renameName} onChange={e=>setRenameName(e.target.value)} autoComplete="off" autoFocus maxLength={200}
            onKeyDown={e=>{if(e.key==='Enter')confirmRename();if(e.key==='Escape')setToRename(null);}}/></label>
        <div className="nv-banner-actions">
          <button type="button" className="quiet" onClick={()=>setToRename(null)}>Annuler</button>
          <button type="button" className="primary" disabled={!!busy||!renameName.trim()||renameName.trim()===toRename.name} onClick={confirmRename}>Renommer</button>
        </div>
      </section>
    </div>}
    {busy&&<div className="nv-progress-zone" role="status">
      <span className="nv-progress-label">{busy}</span>
      <ProgressBar done={loadCounts?.done} total={loadCounts?.total} label={busy}/>
    </div>}
    {error&&<div className="nv-progress-zone is-failed">
      {loadCounts&&<>
        <span className="nv-progress-label">Opération interrompue à {loadCounts.done}/{loadCounts.total}</span>
        <ProgressBar done={loadCounts.done} total={loadCounts.total} tone="warning" label="Opération interrompue"/>
      </>}
      <p className="warning">{error}</p>
    </div>}
    {replaced&&<p role="status">{replaced}</p>}
  </div></div>;
}
