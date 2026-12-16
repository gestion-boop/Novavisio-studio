import {stagingStyles,type StagingStyle} from './staging';
import {pdfPlaceholder} from './pdfMedia';
import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {ErrorBoundary,installErrorLog} from './ErrorBoundary';
import {Tour} from './tour';
import {ProgressBar} from './ProgressBar';
import {allowPanoramaPrefetch,coldPanoramas,panoramaPrefetchBudget} from './panoramaBudget';
import {choosePanoramaTarget,panoramaVariantOf,type PanoramaQualityMode} from './panoVariants';
import {BUCKET,MEDIA_PREFIX,cloudConfigured,cloudEndpoint,mediaSlots,supabase,type MediaKind} from './cloud';
import {validateProject,type StudioProject} from './storage';
import {useVisitorPrefs} from './visitorPrefs';

/**
 * Page publique d'une visite partagée : share.html?t=<jeton>.
 * Le serveur ne renvoie la visite que si le lien est valide ; passé la date, il répond « expiré » et les médias
 * ne sont plus téléchargeables. Les panoramas sont chargés progressivement (le premier s'affiche tout de suite).
 */
type Phase=
  |{kind:'loading'}
  |{kind:'invalid'}
  |{kind:'expired'}
  |{kind:'error';message:string}
  |{kind:'ok';snapshot:StudioProject;expiresAt:string|null};

const PLACEHOLDER:Record<MediaKind,string>={
  panorama:'data:image/jpeg;base64,AAAA',icon:'data:image/png;base64,AAAA',frame:'data:image/png;base64,AAAA',
  video:'data:video/mp4;base64,AAAA',audio:'data:audio/mpeg;base64,AAAA',pdf:pdfPlaceholder
};
const isRef=(v?:string):v is string=>typeof v==='string'&&v.startsWith(MEDIA_PREFIX);

function panoramaOrder(project:StudioProject,scene:StudioProject['scenes'][number]):string[]{
  const index=project.scenes.indexOf(scene);
  const ids=new Set([
    ...scene.hotspots.filter(h=>h.type==='navigation').map(h=>h.target),
    ...project.bottomBar.filter(item=>item.type==='navigation').map(item=>item.target),
    project.scenes[index+1]?.id,project.scenes[index-1]?.id,
  ]);
  ids.delete(scene.id);
  const byId=new Map(project.scenes.map(candidate=>[candidate.id,candidate.dataUrl]));
  return [...new Set([...ids].map(id=>id?byId.get(id):undefined).filter(isRef))].slice(0,4);
}

function visibleMediaOrder(project:StudioProject,scene:StudioProject['scenes'][number]):string[]{
  const visibleIconIds=new Set([
    ...scene.hotspots.flatMap(h=>[h.iconId,h.hoverIconId,h.pressedIconId]),
    ...project.bottomBar.flatMap(item=>[item.iconId,item.hoverIconId,item.pressedIconId]),
    project.settingsIconId,project.closeIconId,
  ]);
  return [
    ...scene.hotspots.map(h=>h.imageDataUrl),
    ...project.icons.filter(icon=>visibleIconIds.has(icon.id)).map(icon=>icon.dataUrl),
  ].filter(isRef);
}

function mediaOrder(project:StudioProject,scene:StudioProject['scenes'][number]):string[]{
  return [
    ...project.audioTracks.filter(track=>track.id===scene.musicTrackId||track.id===project.defaultMusicTrackId).map(track=>track.dataUrl),
    scene.video360DataUrl,scene.nightDataUrl,scene.audioDataUrl,
    ...scene.hotspots.flatMap(h=>[h.videoDataUrl,h.pdf?.data]),
    ...[project.floorPlan,...(project.floorPlans??[])].map(plan=>plan?.imageDataUrl),
    ...project.icons.map(icon=>icon.dataUrl),
    ...project.audioTracks.map(track=>track.dataUrl),
  ].filter(isRef);
}

/**
 * Médias lourds et NON nécessaires à l'entrée : photos des galeries de la
 * barre et fonds de galerie. Ils ne partent qu'après la première interaction
 * du visiteur (voir la voie différée dans Share) : avant, ils saturaient la
 * connexion et le fil principal exactement au moment où la fenêtre du son
 * attendait le clic du visiteur, qui semblait ne pas répondre.
 */
function galleryMediaOrder(project:StudioProject):string[]{
  return [
    ...project.bottomBar.flatMap(item=>[item.galleryBackgroundImage,...(item.photos??[]).map(media=>media.data)]),
  ].filter(isRef);
}

type BackgroundLane={queue:string[];attempted:Set<string>;running:boolean};
const createLane=():BackgroundLane=>({queue:[],attempted:new Set(),running:false});

/** Hydratation progressive : le panorama est visible dès qu'il est chargé, sans attendre les médias secondaires. */
function hydrate(snapshot:StudioProject,loaded:Map<string,string>):StudioProject{
  const p=structuredClone(snapshot);
  const swap=(v?:string)=>isRef(v)?loaded.get(v):v;
  // Tous les plans (floorPlan + floorPlans) : après copie, ce sont des objets distincts.
  [p.floorPlan,...(p.floorPlans??[])].forEach(plan=>{if(plan)plan.imageDataUrl=swap(plan.imageDataUrl)??'';});
  p.icons.forEach(i=>{i.dataUrl=swap(i.dataUrl)??'';});
  p.audioTracks.forEach(t=>{t.dataUrl=swap(t.dataUrl);});
  p.bottomBar?.forEach(item=>{
    item.galleryBackgroundImage=swap(item.galleryBackgroundImage);
    (item.photos??[]).forEach(media=>{media.data=swap(media.data);});
  });
  p.scenes.forEach(scene=>{
    // A 360° scene no longer waits for big framed images, videos or audio.
    scene.dataUrl=swap(scene.dataUrl)??'';
    // Photo de nuit : sans ce téléchargement, le bouton Nuit affichait « The panorama cannot be loaded » (référence non résolue).
    scene.nightDataUrl=swap(scene.nightDataUrl);
    if(scene.stagingViews)for(const style of stagingStyles(scene.stagingViews))scene.stagingViews[style]=swap(scene.stagingViews[style])??'';
    scene.audioDataUrl=swap(scene.audioDataUrl);
    scene.video360DataUrl=swap(scene.video360DataUrl);
    scene.hotspots.forEach(h=>{h.imageDataUrl=swap(h.imageDataUrl);h.videoDataUrl=swap(h.videoDataUrl);if(h.pdf)h.pdf.data=swap(h.pdf.data)??'';});
  });
  return p;
}

function Message({title,text}:{title:string;text:string}){
  return <main className="share-screen"><div className="share-card"><div className="share-logo">◉</div><h1>{title}</h1><p>{text}</p></div></main>;
}

function Share(){
  const [phase,setPhase]=useState<Phase>({kind:'loading'});
  const [version,setVersion]=useState(0);
  const loaded=useRef(new Map<string,string>());
  const pending=useRef(new Map<string,Promise<boolean>>());
  const panoramaRefs=useRef(new Set<string>());
  const panoramaBytes=useRef(0);
  const panoramaSizes=useRef(new Map<string,number>());
  /** Qualité réellement installée par panorama : aperçu stocké, variante web ou maître. */
  const panoKind=useRef(new Map<string,'preview'|'web'|'master'>());
  /** Variantes connues absentes (projets envoyés avant les variantes) : repli maître définitif pour la session. */
  const webVariantFailed=useRef(new Set<string>());
  const previewVariantFailed=useRef(new Set<string>());
  /** 'web' = variante 4096 par défaut ; 'master' = pleine résolution 8192 (mode VR/casque). */
  const qualityMode=useRef<PanoramaQualityMode>('web');
  /** Références des panoramas des pièces déjà affichées : évincées en dernier par trimPanoramas. */
  const visitedPanoRefs=useRef(new Set<string>());
  const sharedRefs=useRef(new Set<string>());
  const retired=useRef(new Map<string,number>());
  const previewRefs=useRef(new Set<string>());
  const budget=useRef(panoramaPrefetchBudget((navigator as Navigator&{deviceMemory?:number}).deviceMemory,!!(navigator as Navigator&{connection?:{saveData?:boolean}}).connection?.saveData));
  const alive=useRef(true);
  const requests=useRef(new Set<AbortController>());
  const renderFrame=useRef(0);
  const generation=useRef(0);
  const snapshotRef=useRef<StudioProject|null>(null);
  const desiredScene=useRef('');
  const requestNumber=useRef(0);
  const loadingSelected=useRef(false);
  const panoramaLane=useRef(createLane());
  const visibleLane=useRef(createLane());
  const mediaLane=useRef(createLane());
  /** Voie différée (photos de galeries) : ne démarre qu'après la première interaction. */
  const deferredLane=useRef(createLane());
  const deferredReleased=useRef(false);
  const deferredTimer=useRef(0);
  /** Progression comptée de la préparation d'entrée (premier panorama + médias visibles de la première pièce). */
  const [entryProgress,setEntryProgress]=useState<{done:number;total:number}|null>(null);
  const entryRefs=useRef<string[]>([]);
  const entryFailed=useRef(new Set<string>());
  const entryProgressRef=useRef<{done:number;total:number}|null>(null);
  const prefs=useVisitorPrefs();

  const noteEntryProgress=useCallback(()=>{
    const refs=entryRefs.current;
    if(!refs.length)return;
    const done=refs.filter(ref=>loaded.current.has(ref)||panoKind.current.has(ref)||entryFailed.current.has(ref)).length;
    const next={done,total:refs.length};
    if(entryProgressRef.current?.done!==next.done||entryProgressRef.current?.total!==next.total){
      entryProgressRef.current=next;setEntryProgress(next);
    }
  },[]);

  const bumpRender=useCallback(()=>{
    noteEntryProgress();
    if(!renderFrame.current)renderFrame.current=requestAnimationFrame(()=>{
      renderFrame.current=0;if(alive.current)setVersion(previous=>previous+1);
    });
  },[noteEntryProgress]);

  /** Télécharge le Blob d'une référence, sans cache : URL signée via la fonction Edge si elle est activée, sinon téléchargement Storage direct. */
  const downloadBlob=useCallback(async(ref:string):Promise<Blob|null>=>{
    try{
        const path=ref.slice(MEDIA_PREFIX.length);
        let data:Blob|null=null;
        // Explicit rollout flags; sharing tokens only go to the configured backend.
        const endpoint=cloudEndpoint();
        const configuredTest=import.meta.env.VITE_NV_SIGNED_MEDIA_TEST_ENDPOINT?.replace(/\/$/,'');
        const endpointUrl=endpoint.url?.replace(/\/$/,'');
        const productionSigned=endpointUrl==='https://osgookvqxxvpnasvtjhl.supabase.co'&&import.meta.env.VITE_NV_SIGNED_MEDIA_PRODUCTION==='true';
        if(productionSigned||(configuredTest&&configuredTest!=='https://osgookvqxxvpnasvtjhl.supabase.co'&&endpointUrl===configuredTest)){
          const token=new URLSearchParams(window.location.search).get('t')?.trim()??'';
          const controller=new AbortController();
          requests.current.add(controller);
          const timeout=window.setTimeout(()=>controller.abort(),120000);
          try{
            const response=await fetch(endpoint.url.replace(/\/$/,'')+'/functions/v1/nvstudio-share-media',{
              method:'POST',headers:{'Content-Type':'application/json',apikey:endpoint.key},
              body:JSON.stringify({token,path}),signal:controller.signal,cache:'no-store',referrerPolicy:'no-referrer'
            });
            if(!response.ok)return null;
            const signed=await response.json() as {url?:string};
            if(typeof signed.url!=='string')return null;
            const url=new URL(signed.url);
            if(url.origin!==new URL(endpoint.url).origin||!url.pathname.startsWith('/storage/v1/object/sign/nvstudio-media/'))return null;
            const media=await fetch(url.href,{signal:controller.signal,referrerPolicy:'no-referrer'});
            if(!media.ok)return null;
            data=await media.blob();
          }finally{window.clearTimeout(timeout);requests.current.delete(controller);}
        }else{
          const result=await supabase().storage.from(BUCKET).download(path);
          if(result.error)return null;
          data=result.data;
        }
        if(!data||!alive.current)return null;
        return data;
    }catch{return null;}
  },[]);

  /** Installe le Blob d'un panorama comme image affichable de sa référence maître (remplace l'aperçu éventuel, comptabilité du budget à jour). */
  const installPanorama=useCallback((ref:string,data:Blob,kind:'preview'|'web'|'master')=>{
    const oldUrl=loaded.current.get(ref);
    const oldSize=panoramaSizes.current.get(ref)??0;
    const url=URL.createObjectURL(data);
    loaded.current.set(ref,url);
    panoramaSizes.current.delete(ref);panoramaSizes.current.set(ref,data.size);
    panoramaBytes.current+=data.size-oldSize;
    panoKind.current.set(ref,kind);
    if(oldUrl&&oldUrl!==url)retired.current.set(oldUrl,window.setTimeout(()=>{URL.revokeObjectURL(oldUrl);retired.current.delete(oldUrl);},30000));
    bumpRender();
  },[bumpRender]);

  /**
   * Charge un panorama en deux temps (mode web) : l'aperçu stocké 2048 s'affiche dès son
   * arrivée, puis la variante web 4096 le remplace en place. Sans variante stockée
   * (projet ancien), repli transparent sur le maître. En mode VR, le maître 8192
   * est chargé directement, sans passer par l'aperçu ni la variante web.
   */
  const fetchPanorama=useCallback((ref:string):Promise<boolean>=>{
    if(!alive.current)return Promise.resolve(false);
    const kind=panoKind.current.get(ref);
    if(kind==='master'||(kind==='web'&&qualityMode.current==='web')){
      const size=panoramaSizes.current.get(ref);if(size!==undefined){panoramaSizes.current.delete(ref);panoramaSizes.current.set(ref,size);}
      return Promise.resolve(true);
    }
    const existing=pending.current.get(ref);
    if(existing)return existing;
    const currentGeneration=generation.current;
    const job=(async()=>{
      const valid=()=>alive.current&&currentGeneration===generation.current;
      if(qualityMode.current==='web'&&!panoKind.current.has(ref)){
        const previewRef=panoramaVariantOf(ref,'preview');
        if(previewRef&&!previewVariantFailed.current.has(ref)){
          const preview=await downloadBlob(previewRef);
          if(!valid())return false;
          if(preview)installPanorama(ref,preview,'preview');
          else previewVariantFailed.current.add(ref);
        }
      }
      const target=choosePanoramaTarget(ref,qualityMode.current,webVariantFailed.current.has(ref));
      let data=await downloadBlob(target);
      let finalKind:'web'|'master'=target===ref?'master':'web';
      if(!data&&target!==ref){
        webVariantFailed.current.add(ref);
        if(!valid())return panoKind.current.has(ref);
        data=await downloadBlob(ref);
        finalKind='master';
      }
      if(!valid())return false;
      if(!data)return panoKind.current.get(ref)==='preview';
      installPanorama(ref,data,finalKind);
      // Entrée en VR pendant le chargement web : on enchaîne sur le maître.
      if(qualityMode.current==='master'&&finalKind==='web')void fetchPanorama(ref);
      return true;
    })().finally(()=>{if(pending.current.get(ref)===job)pending.current.delete(ref);});
    pending.current.set(ref,job);
    return job;
  },[downloadBlob,installPanorama]);

  const fetchRef=useCallback((ref:string):Promise<boolean>=>{
    if(!alive.current)return Promise.resolve(false);
    if(panoramaRefs.current.has(ref))return fetchPanorama(ref);
    if(loaded.current.has(ref))return Promise.resolve(true);
    const existing=pending.current.get(ref);
    if(existing)return existing;
    const currentGeneration=generation.current;
    const job=(async()=>{
      const data=await downloadBlob(ref);
      if(!data||!alive.current||currentGeneration!==generation.current)return false;
      loaded.current.set(ref,URL.createObjectURL(data));
      bumpRender();
      return true;
    })().finally(()=>{if(pending.current.get(ref)===job)pending.current.delete(ref);});
    pending.current.set(ref,job);
    return job;
  },[downloadBlob,fetchPanorama,bumpRender]);

  const drain=useCallback(async(lane:BackgroundLane)=>{
    if(lane.running)return;
    lane.running=true;
    try{
      while(alive.current&&!loadingSelected.current){
        const ref=lane.queue.shift();
        if(!ref)return;
        if(lane.attempted.has(ref))continue;
        if(lane===panoramaLane.current&&!loaded.current.has(ref)&&!allowPanoramaPrefetch(panoramaBytes.current,budget.current,previewRefs.current.has(ref)))continue;
        lane.attempted.add(ref);
        if(!await fetchRef(ref))lane.attempted.delete(ref);
      }
    }finally{lane.running=false;}
  },[fetchRef]);

  const trimPanoramas=useCallback((id:string,paused:boolean)=>{
    const project=snapshotRef.current;
    if(!project||paused||!alive.current||loadingSelected.current||desiredScene.current!==id)return;
    const scene=project.scenes.find(s=>s.id===id);if(!scene)return;
    const ids=new Set([id,project.scenes[0]?.id,scene.nightSourceSceneId,...scene.hotspots.filter(h=>h.type==='navigation').map(h=>h.target),...project.bottomBar.filter(b=>b.type==='navigation').map(b=>b.target)]);
    // Gallery backgrounds can refer to any panorama or the first panorama of a space.
    for(const item of project.bottomBar){const bg=item.galleryBackground;if(bg?.startsWith('scene:'))ids.add(bg.slice(6));else if(bg?.startsWith('space:')){const space=project.spaces?.find(s=>s.id===bg.slice(6));if(space)ids.add(project.scenes.find(s=>space.sceneIds.includes(s.id))?.id);}}
    const protectedRefs=new Set([...sharedRefs.current,...panoramaOrder(project,scene),...previewRefs.current,...pending.current.keys()]);
    for(const s of project.scenes)if(ids.has(s.id)){if(isRef(s.dataUrl))protectedRefs.add(s.dataUrl);if(isRef(s.nightDataUrl))protectedRefs.add(s.nightDataUrl);if(s.id===id)for(const ref of Object.values(s.stagingViews??{}))if(isRef(ref))protectedRefs.add(ref);}
    const removed=coldPanoramas(panoramaSizes.current,protectedRefs,Math.max(48*1024*1024,budget.current),visitedPanoRefs.current);
    for(const ref of removed){const url=loaded.current.get(ref);if(!url)continue;
      panoramaBytes.current-=panoramaSizes.current.get(ref)??0;panoramaSizes.current.delete(ref);loaded.current.delete(ref);panoKind.current.delete(ref);panoramaLane.current.attempted.delete(ref);mediaLane.current.attempted.delete(ref);
      // Give existing asynchronous image consumers time to finish before revoking the old URL.
      retired.current.set(url,window.setTimeout(()=>{URL.revokeObjectURL(url);retired.current.delete(url);},30000));
    }
    if(removed.length&&!renderFrame.current)renderFrame.current=requestAnimationFrame(()=>{renderFrame.current=0;if(alive.current)setVersion(v=>v+1);});
  },[]);

  /**
   * Aperçu seul (2048) d'un panorama, pour les vignettes de la grille : avant,
   * chaque vignette attendait l'aperçu PUIS la qualité web du panorama, un par
   * un — les tuiles lointaines restaient sombres de longues secondes. Ici on
   * s'arrête à l'aperçu (la qualité web viendra à la navigation réelle, via
   * fetchPanorama qui sait reprendre depuis l'aperçu). Sans variante stockée
   * (projet ancien), repli sur le chargement complet.
   */
  const previewPending=useRef(new Map<string,Promise<boolean>>());
  const fetchPanoramaPreview=useCallback((ref:string):Promise<boolean>=>{
    if(!alive.current)return Promise.resolve(false);
    if(panoKind.current.has(ref))return Promise.resolve(true);
    if(previewVariantFailed.current.has(ref))return fetchPanorama(ref);
    const existing=previewPending.current.get(ref);
    if(existing)return existing;
    const currentGeneration=generation.current;
    const job=(async()=>{
      const previewRef=panoramaVariantOf(ref,'preview');
      if(!previewRef){previewVariantFailed.current.add(ref);return fetchPanorama(ref);}
      const data=await downloadBlob(previewRef);
      if(!alive.current||currentGeneration!==generation.current)return false;
      if(!data){previewVariantFailed.current.add(ref);return fetchPanorama(ref);}
      installPanorama(ref,data,'preview');
      return true;
    })().finally(()=>{if(previewPending.current.get(ref)===job)previewPending.current.delete(ref);});
    previewPending.current.set(ref,job);
    return job;
  },[downloadBlob,fetchPanorama,installPanorama]);

  const previewScenes=useCallback((ids:string[])=>{
    const project=snapshotRef.current;
    if(!project||!alive.current)return;
    const byId=new Map(project.scenes.map(scene=>[scene.id,scene.dataUrl]));
    const refs=ids.map(id=>byId.get(id)).filter(isRef);
    previewRefs.current=new Set(refs);
    // An explicit gallery request may retry a failed speculative download.
    for(const ref of refs)if(!loaded.current.has(ref))panoramaLane.current.attempted.delete(ref);
    // Vignettes visibles : aperçus seuls, trois téléchargements en parallèle,
    // dans l'ordre d'affichage de la grille (les visibles d'abord).
    const wanted=[...new Set(refs)].filter(ref=>!panoKind.current.has(ref)).slice(0,24);
    let next=0;
    const worker=async()=>{
      while(alive.current&&next<wanted.length){
        const ref=wanted[next++];
        if(panoKind.current.has(ref))continue;
        await fetchPanoramaPreview(ref);
      }
    };
    for(let i=0;i<Math.min(3,wanted.length);i++)void worker();
    // Les voisines de la pièce courante continuent par la voie panoramas
    // (aperçu + qualité web) : ce sont les destinations probables.
    const selected=project.scenes.find(scene=>scene.id===desiredScene.current);
    const neighbours=selected?panoramaOrder(project,selected):[];
    panoramaLane.current.queue=[...new Set(neighbours)].filter(ref=>!loaded.current.has(ref)).slice(0,12);
    void drain(panoramaLane.current);
  },[drain,fetchPanoramaPreview]);

  /** Libère la voie différée (photos de galeries) : première interaction, choix du son, ou filet de sécurité à 20 s. */
  const releaseDeferred=useCallback(()=>{
    if(deferredReleased.current)return;
    deferredReleased.current=true;
    // Petit délai : le clic qui libère (choix du son, ouverture…) se dessine d'abord.
    window.setTimeout(()=>{if(alive.current)void drain(deferredLane.current);},600);
  },[drain]);

  useEffect(()=>{
    const go=()=>releaseDeferred();
    window.addEventListener('pointerdown',go,{once:true});
    window.addEventListener('keydown',go,{once:true});
    return ()=>{window.removeEventListener('pointerdown',go);window.removeEventListener('keydown',go);};
  },[releaseDeferred]);
  useEffect(()=>{if(prefs.sound!=='undecided')releaseDeferred();},[prefs.sound,releaseDeferred]);

  /** Téléchargement immédiat (3 à la fois) des médias visibles dès l'ouverture : logos, icônes de la barre et des points, photos incrustées. */
  const warmVisible=useCallback((project:StudioProject,scene:StudioProject['scenes'][number])=>{
    const refs=[...new Set(visibleMediaOrder(project,scene))].filter(ref=>!loaded.current.has(ref));
    let next=0;
    const worker=async()=>{
      while(alive.current&&next<refs.length){
        const ref=refs[next++];
        if(loaded.current.has(ref))continue;
        await fetchRef(ref);
      }
    };
    for(let i=0;i<Math.min(3,refs.length);i++)void worker();
  },[fetchRef]);

  const ensureScene=useCallback(async(id:string)=>{
    const project=snapshotRef.current;
    const scene=project?.scenes.find(candidate=>candidate.id===id);
    if(!project||!scene||!alive.current)return;
    if(desiredScene.current===id&&(loadingSelected.current||!isRef(scene.dataUrl)||panoKind.current.get(scene.dataUrl)==='web'||panoKind.current.get(scene.dataUrl)==='master'))return;
    desiredScene.current=id;
    previewRefs.current.clear();
    const request=++requestNumber.current;
    loadingSelected.current=true;
    const panorama=scene.dataUrl;
    let ready=!isRef(panorama);
    for(let attempt=0;!ready&&attempt<3&&alive.current&&request===requestNumber.current;attempt++){
      if(attempt>0)await new Promise(resolve=>setTimeout(resolve,500*attempt));
      if(!alive.current||request!==requestNumber.current)return;
      // A few rapid clicks may supersede a download that already started.
      // Reserve at most two extra requests beyond the background lanes.
      while(pending.current.size>=5&&!pending.current.has(panorama)&&alive.current&&request===requestNumber.current){
        await Promise.race(pending.current.values());
      }
      if(!alive.current||request!==requestNumber.current)return;
      const download=fetchRef(panorama);
      // Les logos, pictogrammes de la barre et photos visibles sont petits : on les télécharge EN MÊME TEMPS que le premier panorama
      // (avant, ils attendaient la fin du panorama, plusieurs Mo, puis arrivaient un par un).
      if(attempt===0)warmVisible(project,scene);
      ready=await download;
    }
    if(!alive.current||request!==requestNumber.current)return;
    loadingSelected.current=false;
    // Pièce affichée : ses panoramas seront évincés en dernier (pas de re-téléchargement au retour).
    if(ready)for(const ref of [scene.dataUrl,scene.nightDataUrl,...Object.values(scene.stagingViews??{})])if(isRef(ref))visitedPanoRefs.current.add(ref);
    if(!ready&&scene===project.scenes[0]&&!loaded.current.size){
      setPhase({kind:'error',message:'Le premier panorama n’a pas pu être chargé'});
      return;
    }
    // Keep fixed photos and visible icons independent of videos and galleries.
    panoramaLane.current.queue=panoramaOrder(project,scene);
    visibleLane.current.attempted.clear();
    visibleLane.current.queue=visibleMediaOrder(project,scene);
    mediaLane.current.attempted.clear();
    mediaLane.current.queue=mediaOrder(project,scene);
    // Photos de galeries : voie différée, libérée à la première interaction
    // (ou après 20 s) pour ne pas concurrencer l'entrée dans la visite.
    deferredLane.current.attempted.clear();
    deferredLane.current.queue=galleryMediaOrder(project);
    void drain(panoramaLane.current);
    void drain(visibleLane.current);
    void drain(mediaLane.current);
    if(deferredReleased.current)void drain(deferredLane.current);
    if(!deferredTimer.current)deferredTimer.current=window.setTimeout(()=>releaseDeferred(),20000);
  },[drain,fetchRef,warmVisible,releaseDeferred]);

  useEffect(()=>{
    alive.current=true;
    void (async()=>{
      try{
        const token=new URLSearchParams(window.location.search).get('t')?.trim()??'';
        if(!/^[a-f0-9]{64}$/.test(token)||!cloudConfigured){setPhase({kind:'invalid'});return;}
        const {data,error}=await supabase().rpc('nvstudio_get_share',{p_token:token});
        if(error)throw new Error('Service indisponible');
        const res=data as {status:string;snapshot?:StudioProject;expires_at?:string|null;permanent?:boolean};
        if(res.status==='expired'){setPhase({kind:'expired'});return;}
        if(res.status!=='ok'||!res.snapshot||(!res.expires_at&&!res.permanent)){setPhase({kind:'invalid'});return;}
        // Vérifie la structure avec des médias factices du bon type (les vrais ne sont pas encore téléchargés).
        const probe=structuredClone(res.snapshot);
        mediaSlots(probe).forEach(s=>{if(isRef(s.get()))s.set(PLACEHOLDER[s.kind]);});
        validateProject(probe);
        const snap=res.snapshot;
        snapshotRef.current=snap;
        panoramaRefs.current=new Set(snap.scenes.flatMap(scene=>[scene.dataUrl,scene.nightDataUrl,...Object.values(scene.stagingViews??{})]).filter(isRef));
        sharedRefs.current=new Set(mediaSlots(snap).filter(s=>s.kind!=='panorama').map(s=>s.get()).filter(isRef));
        // Show the intro NOW, before downloading the first panorama or its icons.
        // The viewer is preloaded under the intro; no intermediate loading screen.
        if(!alive.current)return;
        setPhase({kind:'ok',snapshot:snap,expiresAt:res.expires_at??null});
        const first=snap.scenes[0];
        if(first){
          // Ensemble compté de la préparation d'entrée : la barre de progression
          // du masque de démarrage suit ces médias-là (premier panorama + visibles).
          entryRefs.current=[...new Set([first.dataUrl,...visibleMediaOrder(snap,first)].filter(isRef))];
          entryFailed.current.clear();
          entryProgressRef.current=null;
          setEntryProgress(entryRefs.current.length?{done:0,total:entryRefs.current.length}:null);
          for(const ref of entryRefs.current)void fetchRef(ref).then(ok=>{if(!ok)entryFailed.current.add(ref);noteEntryProgress();});
          void ensureScene(first.id);
        }
      }catch(e){
        if(alive.current)setPhase({kind:'error',message:e instanceof Error?e.message:'Impossible de charger la visite'});
      }
    })();
    return ()=>{
      alive.current=false;
      generation.current++;
      if(deferredTimer.current){window.clearTimeout(deferredTimer.current);deferredTimer.current=0;}
      if(renderFrame.current)cancelAnimationFrame(renderFrame.current);
      renderFrame.current=0;
      pending.current.clear();
      requests.current.forEach(controller=>controller.abort());
      requests.current.clear();
      loaded.current.forEach(url=>URL.revokeObjectURL(url));
      loaded.current.clear();
      panoramaBytes.current=0;
      panoramaSizes.current.clear();
      retired.current.forEach((timer,url)=>{window.clearTimeout(timer);URL.revokeObjectURL(url);});retired.current.clear();
      previewRefs.current.clear();
      panoKind.current.clear();webVariantFailed.current.clear();previewVariantFailed.current.clear();visitedPanoRefs.current.clear();
    };
  },[ensureScene]);

  // Mode VR/casque : le viewer signale son entrée et sa sortie. En VR, les panoramas
  // sont chargés en pleine résolution maître (8192) ; la scène courante est rechargée
  // en maître si elle n'était qu'en variante web.
  useEffect(()=>{
    const enter=()=>{
      qualityMode.current='master';
      const project=snapshotRef.current;
      const scene=project?.scenes.find(s=>s.id===desiredScene.current)??project?.scenes[0];
      if(scene&&isRef(scene.dataUrl))void fetchRef(scene.dataUrl);
    };
    const exit=()=>{qualityMode.current='web';};
    window.addEventListener('nv-vr-enter',enter);
    window.addEventListener('nv-vr-exit',exit);
    return ()=>{window.removeEventListener('nv-vr-enter',enter);window.removeEventListener('nv-vr-exit',exit);};
  },[fetchRef]);

  // Une page laissée ouverte passe l'échéance : l'accès se ferme.
  useEffect(()=>{
    if(phase.kind!=='ok'||!phase.expiresAt)return; // lien permanent : pas d'échéance
    const ms=new Date(phase.expiresAt).getTime()-Date.now();
    if(!Number.isFinite(ms))return;
    let timer=0;
    const expire=()=>{
      const remaining=new Date(phase.expiresAt!).getTime()-Date.now();
      if(remaining>0){timer=window.setTimeout(expire,Math.min(remaining,2_000_000_000));return;}
      alive.current=false;
      generation.current++;
      if(renderFrame.current)cancelAnimationFrame(renderFrame.current);
      renderFrame.current=0;
      pending.current.clear();
      requests.current.forEach(controller=>controller.abort());
      requests.current.clear();
      loaded.current.forEach(url=>URL.revokeObjectURL(url));
      loaded.current.clear();
      panoramaBytes.current=0;
      panoramaSizes.current.clear();
      retired.current.forEach((timer,url)=>{window.clearTimeout(timer);URL.revokeObjectURL(url);});retired.current.clear();
      previewRefs.current.clear();
      panoKind.current.clear();webVariantFailed.current.clear();previewVariantFailed.current.clear();visitedPanoRefs.current.clear();
      setPhase({kind:'expired'});
    };
    timer=window.setTimeout(expire,Math.min(Math.max(ms,0),2_000_000_000));
    return ()=>window.clearTimeout(timer);
  },[phase]);

  const ensureStaging=useCallback(async(sceneId:string,id:StagingStyle)=>{
    const ref=snapshotRef.current?.scenes.find(scene=>scene.id===sceneId)?.stagingViews?.[id];
    return !!ref&&(!isRef(ref)||await fetchRef(ref));
  },[fetchRef]);
  const project=useMemo(()=>phase.kind==='ok'?hydrate(phase.snapshot,loaded.current):null,[phase,version]);

  if(phase.kind==='loading')return <main className="nv-share-firstpaint" role="status" aria-live="polite">
    <div className="nv-tour-startup-spinner" aria-hidden="true"/>
    <span>Votre expérience immersive se prépare…</span>
    {/* Le snapshot n'est pas encore arrivé : aucun total honnête à afficher,
        donc barre indéterminée — jamais de pourcentage inventé. La barre
        comptée prend le relais dès que les médias d'entrée sont connus. */}
    <div className="nv-tour-startup-progress"><ProgressBar label="Votre expérience immersive se prépare…"/></div>
  </main>;
  if(phase.kind==='expired')return <Message title="Ce lien a expiré" text="La durée d’accès à cette visite est terminée. Demande un nouveau lien à la personne qui te l’a envoyé."/>;
  if(phase.kind==='invalid')return <Message title="Lien invalide" text="Ce lien n’existe pas ou est incomplet. Vérifie l’adresse reçue."/>;
  if(phase.kind==='error')return <Message title="Visite indisponible" text={phase.message+'. Réessaie dans un instant.'}/>;
  return <Tour project={project??undefined} onNeedScene={ensureScene} onNeedStaging={ensureStaging} onPreviewScenes={previewScenes} onSceneSettled={trimPanoramas} startupProgress={entryProgress}/>;
}
installErrorLog();
createRoot(document.getElementById('share-root')!).render(<ErrorBoundary label="visite publique"><Share/></ErrorBoundary>);
