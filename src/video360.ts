import {useEffect,useRef,useSyncExternalStore} from 'react';
import {VideoTexture, type Texture, type MeshBasicMaterial} from 'three';
import type {Viewer} from '@photo-sphere-viewer/core';
import {readImage,readPanorama,isSafeVideoData,VIDEO360_MAX_BYTES,type Scene} from './storage';
import {useVisitorPrefs,setSound} from './visitorPrefs';

/** Vidéos 360° trop lourdes pour être embarquées dans la visite (plus de 250 Mo) : lues directement depuis le fichier de l'ordinateur,
 * pour la session en cours seulement (adresse temporaire du navigateur, jamais enregistrée dans le projet ni envoyée au Cloud).
 * La scène reste une image fixe dans le projet ; l'Aperçu et la visite lancent la vidéo tant que la page n'est pas rechargée. */
const localVideos=new Map<string,string>();
let localVersion=0;
const localListeners=new Set<()=>void>();
const notifyLocal=()=>{localVersion++;localListeners.forEach(cb=>cb())};
const subscribeLocal=(cb:()=>void)=>{localListeners.add(cb);return ()=>{localListeners.delete(cb)}};
const getLocalVersion=()=>localVersion;
/* Les fichiers vidéo lourds sont aussi gardés dans le stockage du navigateur (IndexedDB) : ils survivent au rechargement de la page,
 * sur cet ordinateur et ce navigateur uniquement. Ils ne sont jamais envoyés au Cloud ni dans la visite exportée. */
const LOCAL_DB='nvstudio-local-video360';
function localDb():Promise<IDBDatabase>{
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open(LOCAL_DB,1);
    req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('files'))req.result.createObjectStore('files')};
    req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
  });
}
async function persistLocal(sceneId:string,file:Blob){
  try{const db=await localDb();await new Promise<void>((resolve,reject)=>{const tx=db.transaction('files','readwrite');tx.objectStore('files').put(file,sceneId);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)});db.close()}catch{/* quota ou navigation privée : la lecture reste possible pour cette session */}
}
async function restoreLocal(){
  try{
    const db=await localDb();
    const all=await new Promise<[string,Blob][]>((resolve,reject)=>{
      const out:[string,Blob][]=[];const tx=db.transaction('files','readonly');const req=tx.objectStore('files').openCursor();
      req.onsuccess=()=>{const c=req.result;if(c){out.push([String(c.key),c.value as Blob]);c.continue()}else resolve(out)};req.onerror=()=>reject(req.error);
    });
    db.close();
    let added=false;
    for(const [id,blob] of all)if(!localVideos.has(id)){localVideos.set(id,URL.createObjectURL(blob));added=true}
    if(added)notifyLocal();
  }catch{/* rien de sauvegardé */}
}
if(typeof indexedDB!=='undefined')void restoreLocal();
export function registerLocalVideo(sceneId:string,file:File){
  const old=localVideos.get(sceneId);if(old)URL.revokeObjectURL(old);
  localVideos.set(sceneId,URL.createObjectURL(file));
  notifyLocal();
  void persistLocal(sceneId,file);
}
export function localVideoFor(sceneId:string){return localVideos.get(sceneId)||''}
export function isEquirectangularVideo(width:number,height:number){
  return Number.isFinite(width)&&Number.isFinite(height)&&width>0&&height>0&&Math.abs(width/height-2)<=0.04;
}
export async function readVideo360(file:File):Promise<Pick<Scene,'dataUrl'|'kind'|'video360DataUrl'|'video360Autoplay'|'video360Loop'>>{
  const type=file.type||(/\.mp4$/i.test(file.name)?'video/mp4':/\.webm$/i.test(file.name)?'video/webm':'');
  if(!['video/mp4','video/webm'].includes(type))throw Error('Exporte d’abord en MP4 360° équirectangulaire depuis Insta360 Studio.');
  if(file.size>VIDEO360_MAX_BYTES)throw Error('Vidéo 360° : 250 Mo maximum par fichier.');
  const video=document.createElement('video'),url=URL.createObjectURL(file);
  video.muted=true;video.playsInline=true;video.preload='auto';
  let poster:string;
  try{
    await new Promise<void>((resolve,reject)=>{
      const finish=(error?:Error)=>{clearTimeout(timer);video.onloadeddata=null;video.onerror=null;error?reject(error):resolve()};
      const timer=window.setTimeout(()=>finish(Error('Lecture vidéo trop longue ou codec incompatible.')),25000);
      video.onloadeddata=()=>finish();
      video.onerror=()=>finish(Error('Vidéo illisible. Exporte en MP4 H.264 depuis Insta360 Studio.'));
      video.src=url;video.load();
    });
    if(!isEquirectangularVideo(video.videoWidth,video.videoHeight))throw Error('Le fichier doit être une vidéo équirectangulaire 360° au ratio 2:1, pas une vidéo recadrée ou double fisheye.');
    const canvas=document.createElement('canvas');canvas.width=Math.min(4096,video.videoWidth);canvas.height=Math.round(canvas.width/2);
    const ctx=canvas.getContext('2d');if(!ctx)throw Error('Impossible de créer la vignette.');
    ctx.drawImage(video,0,0,canvas.width,canvas.height);poster=canvas.toDataURL('image/jpeg',.9);
  }finally{video.pause();video.removeAttribute('src');video.load();URL.revokeObjectURL(url)}
  const data=await readImage(file.type===type?file:new File([file],file.name,{type}));
  if(!isSafeVideoData(data))throw Error('Vidéo incompatible.');
  return {kind:'video360',dataUrl:poster,video360DataUrl:data,video360Autoplay:true,video360Loop:true};
}

/** Vidéo 360° trop lourde pour être stockée dans la visite (250 Mo) : on en extrait une IMAGE FIXE, qui devient un panorama normal.
 * Le fichier n'est jamais chargé en mémoire (lecture en flux par le navigateur), donc un MP4 de plusieurs Go reste utilisable. */
export async function readVideoStill(file:File,atSeconds=1):Promise<{dataUrl:string;seconds:number}>{
  const type=file.type||(/\.mp4$/i.test(file.name)?'video/mp4':/\.webm$/i.test(file.name)?'video/webm':'');
  if(!['video/mp4','video/webm'].includes(type))throw Error('Exporte d’abord en MP4 360° équirectangulaire depuis Insta360 Studio.');
  const video=document.createElement('video'),url=URL.createObjectURL(file);
  video.muted=true;video.playsInline=true;video.preload='auto';
  try{
    await new Promise<void>((resolve,reject)=>{
      const timer=window.setTimeout(()=>reject(Error('Lecture vidéo trop longue ou codec incompatible.')),45000);
      video.onloadeddata=()=>{clearTimeout(timer);resolve()};
      video.onerror=()=>{clearTimeout(timer);reject(Error('Vidéo illisible. Exporte en MP4 H.264 depuis Insta360 Studio.'))};
      video.src=url;video.load();
    });
    if(!isEquirectangularVideo(video.videoWidth,video.videoHeight))throw Error('Le fichier doit être une vidéo équirectangulaire 360° au ratio 2:1 (exporte depuis Insta360 Studio en « 360° équirectangulaire »), pas une vidéo recadrée ou double fisheye.');
    const seconds=Math.max(0,Math.min(atSeconds,Math.max(0,(video.duration||0)-.1)));
    if(seconds>0)await new Promise<void>((resolve,reject)=>{
      const timer=window.setTimeout(()=>reject(Error('Impossible de se placer dans la vidéo.')),45000);
      video.onseeked=()=>{clearTimeout(timer);resolve()};video.currentTime=seconds;
    });
    const canvas=document.createElement('canvas');canvas.width=Math.min(8192,video.videoWidth);canvas.height=Math.round(canvas.width/2);
    const ctx=canvas.getContext('2d');if(!ctx)throw Error('Impossible de créer l’image.');
    ctx.drawImage(video,0,0,canvas.width,canvas.height);
    const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/jpeg',.9));
    if(!blob)throw Error('Impossible de créer l’image.');
    const dataUrl=await readPanorama(new File([blob],file.name.replace(/\.[^.]+$/,'')+'.jpg',{type:'image/jpeg'}));
    return {dataUrl,seconds};
  }finally{video.pause();video.removeAttribute('src');video.load();URL.revokeObjectURL(url)}
}

/** Explication lisible d'une erreur de lecture (le plus fréquent : vidéo H.265/HEVC ou 8K que ce navigateur ne sait pas décoder). */
function videoErrorMessage(video:HTMLVideoElement){
  const code=video.error?.code;
  if(code===4)return 'Format ou codec non pris en charge par ce navigateur (souvent H.265/HEVC). Exporte en MP4 H.264, 4K (3840×1920).';
  if(code===3)return 'Décodage impossible (vidéo trop lourde ou résolution trop élevée, ex. 8K). Exporte en MP4 H.264, 4K (3840×1920).';
  if(code===2)return 'Erreur réseau ou fichier incomplet pendant la lecture.';
  return 'Vidéo indisponible ou codec non pris en charge.';
}
type Ref<T>={current:T};
type Surface={material?:MeshBasicMaterial};
function materialFor(viewer:Viewer):MeshBasicMaterial|undefined{
  const mesh=(viewer as unknown as {renderer?:{mesh?:Surface}}).renderer?.mesh;
  const material=mesh?.material;
  return material?.isMeshBasicMaterial&&material.map?material:undefined;
}
function safeSource(scene:Scene){
  const source=scene.video360DataUrl||scene.video360Url||'';
  if(/^data:video\/(mp4|webm);base64,/.test(source)||source.startsWith('blob:')||/^media\/videos\/360-[a-zA-Z0-9_-]+\.(mp4|webm)$/.test(source))return source;
  return '';
}
/** Preserve the existing photo sphere and its marker positions; only swap the full-sphere texture.
 * The still image remains the fallback if decoding or playback fails. */
export function useVideo360(viewerRef:Ref<Viewer|null>,hostRef:Ref<HTMLDivElement|null>,loadedRef:Ref<string|null>,scene:Scene,enabled:boolean,autoplay:boolean){
  const {sound}=useVisitorPrefs(),videoRef=useRef<HTMLVideoElement|null>(null);
  useSyncExternalStore(subscribeLocal,getLocalVersion);   // se met à jour quand une vidéo locale est retrouvée au démarrage
  const local=localVideoFor(scene.id),isVideo=scene.kind==='video360'||!!local;
  const source=safeSource(scene)||local;
  const soundRef=useRef(sound);soundRef.current=sound;
  const sceneMuted=scene.video360Muted===true,sceneVolume=Math.max(0,Math.min(100,scene.video360Volume??100))/100;
  const mutedRef=useRef(sceneMuted);mutedRef.current=sceneMuted;
  const loop=scene.video360Loop!==false;
  useEffect(()=>{const v=videoRef.current;if(v){v.muted=sceneMuted||sound!=='on';v.volume=sceneVolume}},[sound,sceneMuted,sceneVolume]);
  useEffect(()=>{
    const host=hostRef.current,viewer=viewerRef.current;
    if(!host||!viewer||!enabled||!isVideo)return;
    const panel=document.createElement('div');panel.className='nv-video360-controls';
    Object.assign(panel.style,{position:'absolute',top:'64px',left:'12px',zIndex:'17',display:'flex',gap:'6px',alignItems:'center',padding:'6px',borderRadius:'10px',background:'#071925df',color:'#fff',font:'12px system-ui',maxWidth:'calc(100% - 24px)',flexWrap:'wrap'});
    const play=document.createElement('button'),mute=document.createElement('button'),replay=document.createElement('button'),label=document.createElement('span');
    play.type=mute.type=replay.type='button';play.textContent='▶ Lire 360°';mute.textContent='Son';replay.textContent='↺';replay.title='Rejouer la vidéo';label.setAttribute('role','status');
    for(const b of [play,mute,replay])Object.assign(b.style,{border:'1px solid #527a89',color:'white',background:'#143341',borderRadius:'6px',padding:'6px 9px',cursor:'pointer'});
    const diag=document.createElement('div');Object.assign(diag.style,{flexBasis:'100%',font:'11px ui-monospace,Menlo,monospace',opacity:'.8'});diag.setAttribute('aria-hidden','true');
    panel.append(play,mute,replay,label,diag);host.append(panel);
    for(const ev of ['pointerdown','pointerup','click','wheel'])panel.addEventListener(ev,e=>e.stopPropagation());
    if(!source){label.textContent='Vidéo introuvable dans cette visite : réimporte-la (MP4 de moins de 250 Mo pour qu’elle soit enregistrée).';play.disabled=mute.disabled=replay.disabled=true;return ()=>panel.remove()}
    const video=document.createElement('video');videoRef.current=video;video.preload='auto';video.playsInline=true;video.muted=mutedRef.current||soundRef.current!=='on';video.volume=sceneVolume;video.loop=loop;
    let texture:VideoTexture|undefined,material:MeshBasicMaterial|undefined,original:Texture|null=null,raf=0,dead=false,failed=false,played=false,watchdog=0;   // played : la vidéo a réellement démarré ; avant, l'image fixe reste affichée (sinon écran noir en Édition)
    function restore(){if(material&&texture&&material.map===texture){material.map=original;material.needsUpdate=true}material=undefined;original=null}
    function fail(message:string){failed=true;video.pause();restore();texture?.dispose();texture=undefined;label.textContent=message;play.disabled=replay.disabled=true;try{viewer?.needsUpdate()}catch{}}
    function draw(){
      if(dead||failed)return;
      if(loadedRef.current===scene.id&&video.readyState>=2&&played){
        const next=materialFor(viewer!);
        if(next&&next.map!==texture){
          restore();original=next.map;material=next;
          if(!texture){texture=new VideoTexture(video);if(original){texture.colorSpace=original.colorSpace;texture.flipY=original.flipY;}}
          next.map=texture;next.needsUpdate=true;
        }
        if(!video.paused||material)try{viewer?.needsUpdate()}catch{}
      }
      if(!dead&&!failed)raf=requestAnimationFrame(draw);
    }
    // Diagnostic visible : état de lecture, temps, images décodées / perdues (envoie une capture si la vidéo reste figée).
    const diagTimer=window.setInterval(()=>{
      if(dead)return;
      const q=(video as HTMLVideoElement&{getVideoPlaybackQuality?:()=>{totalVideoFrames:number;droppedVideoFrames:number}}).getVideoPlaybackQuality?.();
      diag.textContent='état '+video.readyState+'/4 · '+(video.videoWidth?video.videoWidth+'×'+video.videoHeight:'?')+' · t='+video.currentTime.toFixed(1)+'s'+(Number.isFinite(video.duration)?'/'+video.duration.toFixed(1)+'s':'')+(video.paused?' · pause':' · lecture')+(q?' · images '+q.totalVideoFrames+' (perdues '+q.droppedVideoFrames+')':'')+(played?' · texture active':' · image fixe');
    },300);
    const update=()=>{play.textContent=video.paused?'▶ Lire 360°':'Ⅱ Pause';mute.textContent=mutedRef.current?'🔇 Vidéo sans son':video.muted?'🔇 Son':'🔊 Son';mute.disabled=mutedRef.current;mute.setAttribute('aria-pressed',String(!video.muted));};
    // Si la vidéo « joue » mais que le temps n'avance pas, on le dit au lieu de laisser une image figée sans explication.
    function watch(){window.clearTimeout(watchdog);const t0=video.currentTime;watchdog=window.setTimeout(()=>{if(dead||failed||video.paused)return;if(video.currentTime-t0<0.05)label.textContent='La vidéo ne démarre pas : codec ou résolution non pris en charge par ce navigateur (souvent H.265 ou 8K). Exporte en MP4 H.264, 4K (3840×1920).'},3500)}
    async function start(){try{await video.play();label.textContent='Vidéo 360°';update();watch()}catch(err){label.textContent=err&&(err as {name?:string}).name==='NotAllowedError'?'Clique sur Lire pour démarrer.':videoErrorMessage(video);update()}}
    play.onclick=()=>{if(video.paused)void start();else video.pause()};
    replay.onclick=()=>{try{video.currentTime=0;void start()}catch{}};
    mute.onclick=()=>{if(mutedRef.current)return;const choice=video.muted?'on':'off';setSound(choice);video.muted=choice!=='on';update()};
    video.onplay=video.onpause=video.onended=video.onvolumechange=update;
    video.onplaying=()=>{played=true};
    video.onloadeddata=()=>{if(!isEquirectangularVideo(video.videoWidth,video.videoHeight)){fail('Format 360° invalide.');return}label.textContent='Vidéo 360° prête ('+video.videoWidth+'×'+video.videoHeight+')';if(autoplay&&scene.video360Autoplay!==false)void start();};
    video.onerror=()=>fail(videoErrorMessage(video));
    label.textContent='Chargement…';video.src=source;video.load();update();raf=requestAnimationFrame(draw);
    return ()=>{dead=true;window.clearInterval(diagTimer);window.clearTimeout(watchdog);cancelAnimationFrame(raf);video.onloadeddata=video.onerror=video.onplay=video.onpause=video.onended=video.onvolumechange=video.onplaying=null;video.pause();restore();texture?.dispose();video.removeAttribute('src');video.load();if(videoRef.current===video)videoRef.current=null;panel.remove();try{viewer.needsUpdate()}catch{}};
  },[scene.id,scene.kind,source,isVideo,enabled,autoplay,scene.video360Autoplay,loop]);
}
