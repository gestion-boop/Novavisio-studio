import {PREVIEW_SCENE_MIME,readPreviewSceneDrag,type PreviewPick,type PreviewView,type PreviewSelect,type PreviewJump} from './devicePreview';
import {planButtonVars} from './planButtonTheme';
import {PanoramaComparisonControl} from './PanoramaComparisonControl';
import {comparisonScene,legacyComparison,variantView} from './panoramaComparison';
import {tipiPanoramaThumbs} from './tipiPanoramaThumbs';
import {StagingPicker} from './StagingPicker';
import {readyStagingTexture,stagingTextureFor,type StagingStyle} from './staging';
import {createPanoramaBirds,createPanoramaButterflies,type PanoramaButterflies} from './panoramaButterflies';
import {directionArrowFor,directionArrowHtml} from './directionArrow';
import {PointPdfDialog} from './PointPdfDialog';
import {inayaVisitSpanish} from './inayaVisit';
import {sphereDiameter} from './sphereMotion';
import {gtAutoPageInLanguage,localizeGtAuto} from './gtAutoLanguage';
import {InfoSettings,infoSettingsBarItem,infoSettingsTheme,infoSettingsPage,withInfoLanguage} from './InayaInfoSettings';
import {VisitorLanguageSelect} from './VisitorLanguageSelect';
import {isDirectVideoLink,type LinkPlaybackOptions} from './linkPlayback';
import {ImmersiveZoom} from './immersiveZoom';
import {immersiveOrigin} from './immersiveZoom';
import {effectHtml} from './interactiveEffects';
import {watchWebGL} from './webglRecovery';
import {useVideo360} from './video360';
import {isReturnLink,displayPitch} from './returnLink';
import {barUsesIconImage,barButtonColorVars} from './storage';
import {FloorPlanDialog,PlanMiniMap} from './FloorPlan';
import {overlayClose} from './overlayClose';
import {getFloorPlans,refusesEmbedding,roomNameVisible} from './storage';
import {EmbeddedPage} from './EmbeddedPage';
import {informationFont} from './InformationEditor';
import {projectForSpaceExport,withResolvedSpaceTargets} from './spaces';
import {isPopupMedia,popupMediaMarkerHtml} from './mediaDisplay';
import {framedPhotoSource} from './photoFrame';
import {useEffect,useRef,useState,type CSSProperties,useCallback,useMemo} from 'react';
import {ui,pick,visitLabel} from './i18n';
import {Viewer} from '@photo-sphere-viewer/core';
import {PANORAMA_MIN_FOV,PANORAMA_MAX_FOV,panoramaArrivalZoom,panoramaViewerZoomLevel,panoramaZoomFromViewerLevel,arrowImposesArrival} from './panoramaLens';
import {MarkersPlugin,type MarkerConfig} from '@photo-sphere-viewer/markers-plugin';
import {frameWorldCorners,haloMarkers,straightenFrames,frameIdsOf,visibleVideoFrames} from './sphericalFrame';
import {syncMarkers,resetMarkers} from './markerSync';
import {attachSphereLayer} from './sphereLayer';
import {setSphereNames,sphereLabelHtml,sphereNamesFor,createSphereNamesMemo} from './sphereLabel';
import {cleanNavigationTitle,displaySceneName} from './sceneDisplayName';
import {startPosterBounce} from './posterBounce';
import {hasCabanePanoramaLayout,hasKotaPanoramaLayout,hasSignaturePanoramaLayout,PanoramaGallery,hasAuBureauGallerySkin,hasNarboInfoGallerySkin,localizedGalleryEntries,localizedGalleryTitle,galleryBackgroundSrc,hasPointGallery,pointGalleryItem} from './gallery';
import {resolveVrGalleryItem,resolveVrPhotosItem} from './vrMenu';
import '@photo-sphere-viewer/core/index.css';
import '@photo-sphere-viewer/markers-plugin/index.css';
import {glyphs} from './glyphSet';
import {X,Info,Menu,Settings,Map} from 'lucide-react';
import {barIconSize,barHeightFor,defaultBarStyle,defaultFrameCorners,STUDIO_LANGUAGES,type StudioProject,type Scene,type Hotspot,type BottomBarItem,type WindowAnimation,type CustomIcon} from './storage';
import {imageMarkerHtml,responsiveFrameSize} from './imageFrame';
import {iconStateHtml,IconStateVisual,videoMarkerHtml,VideoPopup,ZoomImage,type ZoomOrigin} from './media';
import {ContinuousMusic} from './continuousMusic';
import {createPanoThumbService,fetchBlobFromUrl,type PanoThumbService} from './panoThumbs';
import {panoramaVariantOf} from './panoVariants';
import {inPhase} from './phase';
import {installPhotoGrade,type GradeHandle} from './photoGrade';
import {occluderMarkers} from './frameOcclusion';
import {PhotoGallery} from './PhotoGallery';
import {closeIconCssVars} from './closeIconVars';
import {settingsAtTopLeft,settingsBurgerAppearance,settingsButtonBarStyle,settingsFollowBar,settingsPanelStyle,settingsSize,topLeftSettingsStyle} from './settingsButton';
import {SettingsBurger} from './SettingsBurger';
import {useEffectiveBarTheme,popupThemeVars} from './barImageTheme';
import {useVisitorPrefs,setSound,setLang,effectiveLang} from './visitorPrefs';
/** Test léger de disponibilité du casque : le gros module VR (three, menus 3D) n'est chargé qu'au clic sur « Visite VR ». */
async function vrSupported():Promise<boolean>{
  try{
    const xr=(navigator as Navigator&{xr?:{isSessionSupported:(m:string)=>Promise<boolean>}}).xr;
    return !!xr&&await xr.isSessionSupported('immersive-vr');
  }catch{return false;}
}
import './visitor.css';
import {readableOn} from './brandKit';
import {NativeIntro} from './nativeIntro';
import {nativeIntroActive,introDurationSec} from './introDesign';
import './windowAnim.css';
import {initWindowAnimOrigin} from './windowAnimOrigin';
import {applyCloseColor} from './closeColor';
import {applyClosePosition,resolveClosePosition} from './closePosition';
import './closePosition.css';
import {getSceneTransition,setTransitionMs,warmPanoramas} from './transitionPrefs';
import {createSceneTransition} from './sceneTransition';
initWindowAnimOrigin();
import {createSunFlare,type SunFlareHandle} from './sunFlare';
import './media.css';

function Symbol({name}:{name:string}) {
  const Icon = Object.prototype.hasOwnProperty.call(glyphs,name) ? glyphs[name as keyof typeof glyphs] : Info;
  return <Icon size={28} strokeWidth={2}/>;
}
function checkedLink(raw:string):string|null {
  try{
    const parsed=new URL(raw.trim());
    return ['https:','http:','tel:','mailto:'].includes(parsed.protocol)?parsed.href:null;
  }catch{return null;}
}
/** Téléchargement de la préparation d'entrée des visites exportées (qui n'ont pas le chargeur progressif du lien public). Le rappel de progression en octets existe toujours, mais il n'est plus affiché côté visiteur (décision du 2026-12-17). */
async function fetchWithProgress(url:string,onProgress?:(loaded:number,total:number)=>void):Promise<Blob|null>{
  try{
    const res=await fetch(url);
    if(!res.ok)return null;
    const total=Number(res.headers.get('content-length')||0);
    if(!res.body||!onProgress)return await res.blob();
    const reader=res.body.getReader();
    const chunks:BlobPart[]=[];
    let loaded=0,lastPct=-1;
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      chunks.push(value);loaded+=value.byteLength;
      const pct=total>0?Math.floor(loaded/total*100):-1;
      if(pct!==lastPct){lastPct=pct;onProgress(loaded,total);}
    }
    return new Blob(chunks,{type:res.headers.get('content-type')||'image/jpeg'});
  }catch{return null;}
}
/** URL déjà locale (aucun réseau à refaire) : blob: ou data:. */
const isLocalMediaUrl=(u?:string):boolean=>!!u&&/^(data:|blob:)/i.test(u);
// Loading media have no interactive surface in the public viewer.
function publicMediaReady(h:Hotspot):boolean{
  if(h.type==='image')return !!(h.imageDataUrl||h.imageUrl||h.pdf);
  if(h.type==='video')return !!(h.videoDataUrl||h.videoUrl);
  return true;
}
function publicMarker(h:Hotspot,icons:CustomIcon[],height:number,zoom:number,lang:string='fr',all:readonly Hotspot[]=[]):MarkerConfig {
  if(h.type==='image'&&h.imageDataUrl&&!isPopupMedia(h)){
    return {id:h.id,imageLayer:framedPhotoSource(h),position:frameWorldCorners(h),hoverScale:false};
  }
  const source=h.videoDataUrl||h.videoUrl;
  if(h.type==='video'&&source&&!isPopupMedia(h)){
    return {id:h.id,videoLayer:source,position:frameWorldCorners(h),
      autoplay:h.videoAutoplay!==false,hoverScale:false};
  }
  const isMedia=(h.type==='image'||h.type==='video')&&!isPopupMedia(h);
  const size=isMedia?responsiveFrameSize(h,height,zoom):null;
  const isSphere=h.type==='navigation'&&!!h.sphere&&!!h.target;
  const back=isReturnLink(h),k=back&&!isSphere?.8:1; // Seules les flèches 2D de retour sont réduites.
  const arrow=directionArrowFor(h);
  const w=arrow?.size??k*(isSphere?sphereDiameter(h.iconSize):size?.width??(isPopupMedia(h)?Math.min(120,Math.max(16,h.iconSize??42)):Math.min(120,Math.max(16,h.iconSize??28))));
  const hh=size?.height??w;
  const custom=icons.find(icon=>icon.id===h.iconId);
  const html=arrow?directionArrowHtml(arrow):isPopupMedia(h)?popupMediaMarkerHtml(h,icons):h.type==='image'?imageMarkerHtml(undefined,h.frameCorners??defaultFrameCorners(),w,hh,pick(h.title,h.titleTranslations,lang)):
    h.type==='video'?videoMarkerHtml(h,w,hh):
    isSphere?'<span class="nv-sphere-hit"></span>'+sphereLabelHtml(h.target):
    custom&&iconStateHtml(icons,h.iconId,h.hoverIconId,h.pressedIconId,'tour-marker')||
    '<span class="tour-marker'+(back?' tour-marker-return':'')+'">'+(back?'↩':h.type==='navigation'?'➜':h.type==='lien'?'↗':'i')+'</span>';
  return {id:h.id,position:{yaw:h.yaw,pitch:displayPitch(h,all)},size:{width:w,height:hh},...(arrow&&h.type==='information'?{className:'nv-direction-passive'}:back?{className:'nv-return-marker'}:{}),
    anchor:'center center',html:isSphere||arrow?html:effectHtml(h,html),tooltip:h.type==='navigation'?cleanNavigationTitle(pick(h.title,h.titleTranslations,lang)):pick(h.title,h.titleTranslations,lang),
    ...(isSphere?{data:{nvSphere:{effect:h.interactiveEffect,size:w,target:h.target,rim:h.sphereRimColor,themeColor:h.sphereThemeColor,fill:h.sphereFillColor,accent:h.sphereAccentColor,glow:h.sphereRimIntensity,zoom:h.sphereZoom,bounce:h.sphereBounce,ripple:h.sphereRipple}}}:{})};
}
type ViewerProps={
  sphereImage:(sceneId:string)=>string|undefined;
  /** Option « Libellé sous les sphères » : nom du panorama de destination (dans la langue du visiteur) ; absent = pas de libellé. */
  sphereNames?:Record<string,string>;
  scene:Scene;
  icons:CustomIcon[];
  night:boolean;
  nightTexture?:string; stagingTexture?:string;
  navigate:(id:string,via?:Hotspot)=>void;
  arrival?:{sceneId:string;yaw:number;pitch:number;zoom:number}|null;
  info:(h:Hotspot)=>void;
  linked:(title:string,url:string,mode?:'embed'|'tab',full?:boolean,playback?:LinkPlaybackOptions)=>void;
  image:(h:Hotspot,from?:ZoomOrigin|null)=>void;
  video:(h:Hotspot,from?:ZoomOrigin|null)=>void;
  onReady:(sceneId:string)=>void;
  initialPreview?:string;onInitialError?:()=>void;
  onDisplayed:(sceneId:string)=>void;
  onView?:(view:PreviewView)=>void;
  onPickPosition?:(position:{yaw:number;pitch:number})=>void;
  dragRequest?:string;
  onDropScene?:(id:string,position:{yaw:number;pitch:number})=>void;
  /** Aperçu Studio, mode sélection : le clic sur un point signale le point au lieu de l'ouvrir. */
  onSelectHotspot?:(h:Hotspot)=>void;
  onSceneError:(sceneId:string)=>void;
};
function Pano({sphereImage,sphereNames,scene,icons,night,nightTexture,stagingTexture,arrival,navigate,info,linked,image,video,onReady,onDisplayed,onSceneError,onView,onPickPosition,onSelectHotspot,dragRequest,onDropScene,initialPreview,onInitialError,lang='fr'}:ViewerProps&{lang?:string}){
  // Un détourage (objet devant un écran) est prêt : on réaffiche les cadres pour le montrer.
  const [occTick,setOccTick]=useState(0);
  useEffect(()=>{const on=()=>setOccTick(n=>n+1);window.addEventListener('nv-occluder-ready',on);return()=>window.removeEventListener('nv-occluder-ready',on);},[]);
  const langRef=useRef(lang);langRef.current=lang;
  setSphereNames(sphereNames);
  const container=useRef<HTMLDivElement>(null);
  const lastPointer=useRef<ZoomOrigin|null>(null); // dernier clic : point de départ du zoom photo/vidéo
  useEffect(()=>{
    const root=container.current;
    if(!root)return;
    const remember=(e:PointerEvent)=>{lastPointer.current={x:e.clientX,y:e.clientY};};
    root.addEventListener('pointerdown',remember,true);
    return ()=>root.removeEventListener('pointerdown',remember,true);
  },[]);
  const viewer=useRef<Viewer|null>(null);
  const sunRef=useRef<SunFlareHandle|null>(null);
  const butterfliesRef=useRef<PanoramaButterflies|null>(null);
  const birdsRef=useRef<PanoramaButterflies|null>(null);
  const loadedScene=useRef<string|null>(null);
  const transition=useRef<ReturnType<typeof createSceneTransition>|null>(null);
  const gradeRef=useRef<GradeHandle|null>(null);
  const currentTexture=useRef(scene.dataUrl);
  const [initialPreviewReady,setInitialPreviewReady]=useState(false);
  const previewStart=useRef({texture:initialPreview,sceneId:scene.id});
  const comparisonLoad=useRef<{sceneId:string;texture:string}|null>(null);
  const reportViewRef=useRef<(committed?:boolean)=>void>();
  const handlers=useRef({sphereImage,scene,icons,arrival,navigate,info,linked,image,video,onReady,onDisplayed,onSceneError,onView,onPickPosition,onSelectHotspot,dragRequest,onDropScene,night,nightTexture,stagingTexture});
  handlers.current={sphereImage,scene,icons,arrival,navigate,info,linked,image,video,onReady,onDisplayed,onSceneError,onView,onPickPosition,onSelectHotspot,dragRequest,onDropScene,night,nightTexture,stagingTexture};
  // Mode nuit : le panorama est montré seul, en lecture, sans aucun bouton ni point.
  const nightOnly=()=>!!(handlers.current.night&&handlers.current.nightTexture);
  const dayView=useRef<{yaw:number;pitch:number;zoom:number}|null>(null);
  const refreshMarkers=(instance:Viewer)=>{
    const current=handlers.current;
    if(loadedScene.current!==current.scene.id||transition.current?.pending||comparisonLoad.current)return;
    const isNight=nightOnly();
    if((current.scene.comparison||legacyComparison(current.scene))&&
      currentTexture.current!==stagingTextureFor(current.scene,isNight,current.nightTexture,current.stagingTexture))return;
    syncMarkers(instance,visibleVideoFrames(current.scene.hotspots).filter(h=>publicMediaReady(h)&&inPhase(h,isNight)).flatMap(h=>[
      publicMarker(h,current.icons,container.current?.clientHeight||550,instance.getZoomLevel(),langRef.current,current.scene.hotspots),
      ...occluderMarkers(h,isNight?undefined:current.scene.dataUrl),...(haloMarkers(h) as unknown as MarkerConfig[]),
    ]));
  };
  useEffect(()=>{
    if(!container.current)return;
    const initialTexture=stagingTextureFor(scene,night,nightTexture,stagingTexture,initialPreview);
    const initialArrival=arrival?.sceneId===scene.id?arrival:null;
    const instance=new Viewer({
      container:container.current,
      ...(onInitialError?{}:{panorama:initialTexture}),
      navbar:[],defaultZoomLvl:panoramaViewerZoomLevel(initialArrival?.zoom??panoramaArrivalZoom(scene)),
      defaultYaw:initialArrival?.yaw??scene.arrivalYaw??0,defaultPitch:initialArrival?.pitch??scene.arrivalPitch??0,
      minFov:PANORAMA_MIN_FOV,maxFov:PANORAMA_MAX_FOV,fisheye:false,loadingTxt:'',
      defaultTransition:{effect:'fade',rotation:false,speed:260},
      plugins:[MarkersPlugin]
    });
    if(!instance.getPlugin(MarkersPlugin)){onInitialError?.();return ()=>{try{instance.destroy();}catch{/* WebGL unavailable */}};}
    viewer.current=instance;
    currentTexture.current=initialTexture;
    const sphereLayer=attachSphereLayer(instance,id=>handlers.current.sphereImage(id));
    const sceneTransition=createSceneTransition(instance,container.current,{
      prepare:d=>sphereLayer.prepareCrossfade(d),
      reveal:()=>sphereLayer.revealSpheres(),
      cancel:()=>sphereLayer.cancelCrossfade(),
    });
    transition.current=sceneTransition;
    const photoGrade=installPhotoGrade(instance);gradeRef.current=photoGrade;photoGrade.set(handlers.current.scene.grade??null);
    loadedScene.current=scene.id;
    // Notify when the first 360° texture is decoded: only then dismiss the intro.
    let ready=false;let upgradeTimer:number|undefined;let active=true,loadGeneration=0,currentFailed=false;
    if(onInitialError){
      instance.addEventListener('panorama-load',()=>{loadGeneration++;currentFailed=false;});
      instance.addEventListener('panorama-error',event=>{if(event.panorama===instance.config.panorama)currentFailed=true;else if(!currentFailed)instance.hideError();});
      instance.addEventListener('panorama-loaded',event=>{if(event.data.panorama===instance.config.panorama){currentFailed=false;instance.hideError();}});
    }
    const reportView=(committed=false)=>{
      const a=handlers.current;
      if(!ready||!a.onView||loadedScene.current!==a.scene.id||(!committed&&(transition.current?.pending||comparisonLoad.current)))return;
      const {yaw,pitch}=instance.getPosition();
      a.onView({sceneId:a.scene.id,yaw,pitch,zoom:panoramaZoomFromViewerLevel(instance.getZoomLevel()),night:!!(a.night&&a.nightTexture)});
    };
    reportViewRef.current=reportView;
    instance.addEventListener('ready',()=>{
      ready=true;
      handlers.current.onReady(scene.id);
      if(initialPreview)upgradeTimer=window.setTimeout(()=>setInitialPreviewReady(true),160);
      handlers.current.onDisplayed(scene.id);
      reportView();
    });
    instance.addEventListener('click',({data})=>{
      const a=handlers.current;
      if(ready&&!data.rightclick&&loadedScene.current===a.scene.id&&!transition.current?.pending&&!comparisonLoad.current)
        a.onPickPosition?.({yaw:data.yaw,pitch:data.pitch});
    });
    // Native HTML drag from the Studio's destination cards, including across
    // the same-origin reader iframe. Convert the *drop* pixel to true 360° yaw/pitch.
    const host=container.current;
    const validDrop=(event:DragEvent)=>{
      const a=handlers.current;
      return !!(ready&&a.dragRequest&&a.onDropScene&&loadedScene.current===a.scene.id&&!transition.current?.pending&&!comparisonLoad.current&&
        event.dataTransfer&&Array.from(event.dataTransfer.types).includes(PREVIEW_SCENE_MIME));
    };
    const dragOver=(event:DragEvent)=>{
      if(!validDrop(event))return;
      event.preventDefault();event.stopPropagation();
      if(event.dataTransfer)event.dataTransfer.dropEffect='copy';
    };
    const drop=(event:DragEvent)=>{
      if(!validDrop(event))return;
      event.preventDefault();event.stopPropagation();
      const a=handlers.current, transfer=event.dataTransfer!;
      const destination=readPreviewSceneDrag(transfer,a.dragRequest!);
      if(!destination||!host)return;
      const rect=host.getBoundingClientRect();
      const x=event.clientX-rect.left,y=event.clientY-rect.top;
      if(x<0||y<0||x>rect.width||y>rect.height||!rect.width||!rect.height)return;
      const position=instance.dataHelper.viewerCoordsToSphericalCoords({x:x*host.clientWidth/rect.width,y:y*host.clientHeight/rect.height});
      if(Number.isFinite(position.yaw)&&Number.isFinite(position.pitch))a.onDropScene?.(destination,position);
    };
    host?.addEventListener('dragover',dragOver,true);host?.addEventListener('drop',drop,true);
    instance.addEventListener('position-updated',()=>reportView());
    instance.addEventListener('zoom-updated',()=>reportView());
    const plugin=instance.getPlugin(MarkersPlugin) as MarkersPlugin;
    instance.addEventListener('before-render',()=>{
      if(loadedScene.current!==handlers.current.scene.id||transition.current?.pending)return;
      const ids=frameIdsOf(handlers.current.scene.hotspots);
      if(ids.length)straightenFrames(plugin,ids,handlers.current.scene.hotspots);
    });
    plugin.addEventListener('select-marker',({marker})=>{
      const a=handlers.current;
      const hid=marker.id.endsWith(':occ')?marker.id.slice(0,-4):marker.id;   // le calque de découpe représente son écran
      if(a.onPickPosition||loadedScene.current!==a.scene.id||transition.current?.pending||comparisonLoad.current)return;
      const h=a.scene.hotspots.find(x=>x.id===hid);
      if(!h||(h.type==='information'&&directionArrowFor(h)))return;
      // Aperçu Studio en mode sélection : le clic ÉDITE le point (le Studio ouvre
      // ses réglages), il ne l'ouvre pas comme le ferait un visiteur.
      if(a.onSelectHotspot){a.onSelectHotspot(h);return;}
      if(h.type==='navigation'){if(h.target)a.navigate(h.target,h);}
      else if(h.type==='image'&&!h.pdf&&h.url&&h.imageLinkOff!==true&&checkedLink(h.url))a.linked(h.title,h.url,h.linkMode,undefined,h);
      else if(h.type==='image'||(h.type==='information'&&h.imageDataUrl))a.image(h,!h.pdf&&h.immersiveZoom?.enabled?{...(lastPointer.current??{x:0,y:0}),immersive:immersiveOrigin(instance,container.current,h)}:lastPointer.current);
      else if(h.type==='video'&&h.url&&h.imageLinkOff!==true&&checkedLink(h.url))a.linked(h.title,h.url,h.linkMode,undefined,h);
      else if(h.type==='video' && (isPopupMedia(h)||h.videoOpenFullscreen!==false))a.video(h,lastPointer.current);
      else if(h.url && checkedLink(h.url))a.linked(h.title,h.url,h.linkMode,undefined,h);
      else if(h.type==='information')a.info(h);
    });
    let pending=0;
    instance.addEventListener('zoom-updated',()=>{
      if(pending)cancelAnimationFrame(pending);
      pending=requestAnimationFrame(()=>refreshMarkers(instance));
    });
    // Fullscreen and mobile orientation changes both resize the panorama viewport.
    const observer=new ResizeObserver(()=>refreshMarkers(instance));
    if(container.current)observer.observe(container.current);
    // Léger rebond des affiches (photos / vidéos) pour montrer qu'elles sont cliquables.
    const stopBounce=startPosterBounce(instance,()=>handlers.current.scene,()=>loadedScene.current===handlers.current.scene.id);
    const stopRecovery=watchWebGL(container.current,()=>instance.needsUpdate());
    if(onInitialError){const initialRequest=loadGeneration+1;void instance.setPanorama(initialTexture).catch(()=>{if(active&&!ready&&loadGeneration===initialRequest)onInitialError();});}
    return ()=>{active=false;window.clearTimeout(upgradeTimer);host?.removeEventListener('dragover',dragOver,true);host?.removeEventListener('drop',drop,true);stopRecovery();sceneTransition.destroy();transition.current=null;comparisonLoad.current=null;sphereLayer.detach();stopBounce();if(pending)cancelAnimationFrame(pending);observer.disconnect();viewer.current=null;loadedScene.current=null;instance.destroy();};
  },[]);
  useEffect(()=>{const instance=viewer.current;if(!instance)return;const handle=createSunFlare(instance);sunRef.current=handle;return ()=>{handle.destroy();sunRef.current=null;};},[]);
  useEffect(()=>{if(loadedScene.current===scene.id&&!transition.current?.pending)sunRef.current?.set(night?undefined:scene.sunFlare);},[scene.id,scene.sunFlare,night]);
  useEffect(()=>{
    if(!container.current)return;
    const effect=createPanoramaButterflies(container.current,()=>viewer.current);butterfliesRef.current=effect;
    const birds=createPanoramaBirds(container.current,()=>viewer.current);birdsRef.current=birds;
    return ()=>{effect.destroy();birds.destroy();birdsRef.current=null;butterfliesRef.current=null;};
  },[]);
  useEffect(()=>{
    if(loadedScene.current===scene.id&&!transition.current?.pending)butterfliesRef.current?.set(!night&&scene.ambientButterflies===true?scene.id:undefined,scene.flightZones?.butterflies);
    if(loadedScene.current===scene.id&&!transition.current?.pending)birdsRef.current?.set(!night&&scene.ambientBirds===true?scene.id:undefined,scene.flightZones?.birds);
  },[scene.id,scene.ambientButterflies,scene.ambientBirds,scene.flightZones,night]);
  useEffect(()=>{
    const instance=viewer.current;
    const controller=transition.current;
    if(!instance||!controller)return;
    const returning=loadedScene.current===scene.id;
    if(returning&&!controller.pending)return;
    if(comparisonLoad.current){
      comparisonLoad.current=null;
      container.current?.removeAttribute('aria-busy');
    }
    if(!returning)dayView.current=null;
    const arrivalFor=arrival?.sceneId===scene.id?arrival:null;
    const position=returning?instance.getPosition():{yaw:arrivalFor?.yaw??scene.arrivalYaw??0,pitch:arrivalFor?.pitch??scene.arrivalPitch??0};
    const zoom=returning?instance.getZoomLevel():panoramaViewerZoomLevel(arrivalFor?.zoom??panoramaArrivalZoom(scene));
    const texture=returning?currentTexture.current:stagingTextureFor(scene,night,nightTexture,stagingTexture);
    warmPanoramas(scene.hotspots.filter(h=>h.type==='navigation').map(h=>h.target?handlers.current.sphereImage(h.target):undefined));
    const {transitionMs,transitionStyle}=getSceneTransition(scene);
    void controller.change({texture,position,zoom},transitionMs,()=>{
      const current=handlers.current;
      const destination=current.scene.id===scene.id?current.scene:scene;
      const isNight=!!(night&&nightTexture);
      loadedScene.current=scene.id;
      currentTexture.current=texture;
      sunRef.current?.set(night?undefined:destination.sunFlare);
      butterfliesRef.current?.set(!current.night&&destination.ambientButterflies===true?destination.id:undefined,destination.flightZones?.butterflies);
      birdsRef.current?.set(!current.night&&destination.ambientBirds===true?destination.id:undefined,destination.flightZones?.birds);
      gradeRef.current?.set(destination.grade??null);
      resetMarkers(instance,visibleVideoFrames(destination.hotspots).filter(h=>publicMediaReady(h)&&inPhase(h,isNight)).flatMap(h=>[
        publicMarker(h,current.icons,container.current?.clientHeight||550,instance.getZoomLevel(),langRef.current,destination.hotspots),
        ...occluderMarkers(h,isNight?undefined:destination.dataUrl),...(haloMarkers(h) as unknown as MarkerConfig[]),
      ]));
      current.onDisplayed(scene.id);
      reportViewRef.current?.(true);
    },()=>{
      if(loadedScene.current)handlers.current.onSceneError(loadedScene.current);
    },transitionStyle);
  },[scene.id,scene.dataUrl]);
  useEffect(()=>{
    const instance=viewer.current;
    if(!instance||loadedScene.current!==scene.id)return;
    if(previewStart.current.texture&&previewStart.current.sceneId===scene.id&&transition.current?.pending)return;
    if(previewStart.current.texture&&previewStart.current.sceneId===scene.id&&!initialPreviewReady)return;
    const texture=stagingTextureFor(scene,night,nightTexture,stagingTexture);
    const comparing=!!(scene.comparison||legacyComparison(scene));
    const interrupted=comparisonLoad.current;
    if(currentTexture.current===texture&&!interrupted){reportViewRef.current?.();return;}
    // The label changes immediately, but the outgoing photo can still be on
    // screen while the new texture decodes or blends. No points may belong
    // to that mixed/pre-commit frame, including a fast reversal of the toggle.
    const request=comparing?{sceneId:scene.id,texture}:null;
    if(request){
      comparisonLoad.current=request;
      container.current?.setAttribute('aria-busy','true');
      syncMarkers(instance,[]);
    }
    let disposed=false;
    const here=instance.getPosition(),hereZoom=instance.getZoomLevel();
    const goingNight=!!(night&&nightTexture);
    // Vue enregistrée pour la nuit (si elle existe) ; au retour du jour, on retrouve la vue qu'on avait avant.
    let position=here,zoom=hereZoom;
    if(scene.stagingMode==='after'){dayView.current=null;}
    else if(goingNight){
      const target=variantView(scene);
      if((!scene.comparison||target)&&!interrupted)dayView.current={yaw:here.yaw,pitch:here.pitch,zoom:hereZoom};
      if(target){position={yaw:target.yaw,pitch:target.pitch};zoom=target.zoom??zoom;}
    }else if(dayView.current){position={yaw:dayView.current.yaw,pitch:dayView.current.pitch};zoom=dayView.current.zoom;if(!request)dayView.current=null;}
    const settled=(success:boolean)=>{
      if(disposed||loadedScene.current!==scene.id||(request&&comparisonLoad.current!==request))return;
      if(request){
        comparisonLoad.current=null;
        container.current?.removeAttribute('aria-busy');
      }
      if(success){
        currentTexture.current=texture;
        if(request){if(!goingNight)dayView.current=null;refreshMarkers(instance);}
        reportViewRef.current?.();
      }else if(request){
        // Keep only points matching the texture that actually stayed visible.
        if(currentTexture.current===texture)refreshMarkers(instance);
        instance.hideError();
      }
    };
    const upgradingPreview=!!previewStart.current.texture&&currentTexture.current===previewStart.current.texture&&!goingNight&&!request;
    void instance.setPanorama(texture,{showLoader:false,
      transition:upgradingPreview?false:currentTexture.current===texture||window.matchMedia('(prefers-reduced-motion: reduce)').matches?false:{effect:'fade',rotation:false,speed:stagingTexture?480:750},...(upgradingPreview?{}:{position,zoom})})
      .then(settled,()=>settled(false));
    return ()=>{disposed=true;};
  },[scene.id,night,nightTexture,stagingTexture,scene.dataUrl,initialPreviewReady]);
  useEffect(()=>{
    const instance=viewer.current;
    // Images, icon files and screen videos may arrive after the main panorama.
    if(instance)refreshMarkers(instance);
  },[scene.id,scene.hotspots,icons,lang,night,nightTexture,occTick,sphereNames]);
  // Retouche de la photo du panorama (exposition, contraste, couleur…), seule : les incrustations ne sont pas touchées.
  useEffect(()=>{if(loadedScene.current===scene.id)gradeRef.current?.set(scene.grade??null);},[scene.id,scene.grade]);
  useVideo360(viewer,container,loadedScene,scene,!night,true);
  return <div className="tour-panorama" ref={container} data-studio-pick={onPickPosition?'true':undefined}
    style={onPickPosition?{cursor:'crosshair'}:undefined}/>;
}
/**
 * Lecteur de visite. Deux usages :
 *  - visite exportée : le projet est lu dans <script id="nv-project-data"> ;
 *  - lien public : le projet est fourni en propriété (et peut se compléter progressivement : `onNeedScene` demande
 *    le chargement d'un panorama pas encore téléchargé).
 */
const sphereNamesMemo=createSphereNamesMemo();
export function Tour({project:given,onNeedScene,onNeedStaging,onPreviewScenes,onSceneSettled,initialSceneId,initialView,studioInitialPreview,onPreviewView,previewPickRequest,previewDragRequest,onPreviewPick,onPreviewSelect,registerJump,pointSelect,studioPreview=false}:{project?:StudioProject;initialSceneId?:string;initialView?:PreviewView;studioInitialPreview?:{sceneId:string;source:string;url:string};onPreviewView?:(view:PreviewView)=>void;previewPickRequest?:string;previewDragRequest?:string;onPreviewPick?:(pick:PreviewPick)=>void;onPreviewSelect?:(sel:PreviewSelect)=>void;registerJump?:(fn:(jump:PreviewJump)=>void)=>void;pointSelect?:boolean;studioPreview?:boolean;onNeedScene?:(id:string)=>void;onNeedStaging?:(sceneId:string,id:StagingStyle)=>Promise<boolean>;onPreviewScenes?:(ids:string[])=>void;onSceneSettled?:(id:string,paused:boolean)=>void}){
  // Mode casque : dérivé de l'URL sans toucher au projet ni à sa publication.
  const vrEntry=new URLSearchParams(window.location.search).get('vr')==='1';
  const [vrPromptDismissed,setVrPromptDismissed]=useState(false);
  const [fromPage]=useState<StudioProject|null>(()=>{
    try{const el=document.getElementById('nv-project-data');return el?JSON.parse(el.textContent??'null'):null;}catch{return null;}
  });
  const rawProject=given??fromPage;
  const gtProject=useMemo(()=>localizeGtAuto(rawProject),[rawProject]);
  const gtAuto=!!rawProject&&gtProject!==rawProject;
  const sourceProject=useMemo(()=>gtProject?inayaVisitSpanish(gtProject):gtProject,[gtProject]);
  const [gallerySpace,setGallerySpace]=useState<string|null>(null);
  const chosenSpace=sourceProject?.spaces?.find(space=>space.id===gallerySpace);
  const baseProject=sourceProject&&chosenSpace?projectForSpaceExport(sourceProject,chosenSpace):sourceProject;
  // Destinations « espace » : le clic, les sphères et les vignettes lisent target — on le pointe
  // sur le panorama d'entrée courant de l'espace visé (repli propre si l'espace a disparu).
  const project=baseProject?withResolvedSpaceTargets(baseProject):baseProject;
  const vrAllowed=project?.vrEnabled!==false; // Compatibilité des projets publiés avant l'option VR
  const firstSceneId=project?.scenes.find(sc=>sc.id===initialSceneId)?.id??project?.scenes[0]?.id??'';
  const [staging,setStaging]=useState<{sceneId:string;id:StagingStyle}>();
  const stagingRequest=useRef(0);
  const [sceneId,setSceneId]=useState(firstSceneId);
  const [nightSceneId,setNightSceneId]=useState<string|null>(initialView?.night&&initialView.sceneId===firstSceneId?firstSceneId:null);
  const prefs=useVisitorPrefs();
  const [settingsOpen,setSettingsOpen]=useState(false);
  const [floorPlanOpen,setFloorPlanOpen]=useState(false);
  // Bouton Plan centré en haut (clé historique planHautDroite) : pilote l'affichage déplié de la mini-carte
  // (celui du survol), PAS la fenêtre plein écran — voir PlanMiniMap en mode pillMode plus bas.
  const [planPillOpen,setPlanPillOpen]=useState(false);
  const [modal,setModal]=useState<(LinkPlaybackOptions & {title:string;titleTranslations?:Partial<Record<string,string>>;url?:string;text?:string;fontFamily?:string;full?:boolean;barInfo?:BottomBarItem})|null>(null);
  const [embedSound,setEmbedSound]=useState(false); // la page intégrée ouverte joue un son
  const [openPdfId,setOpenPdfId]=useState<string|null>(null);
  const [photo,setPhoto]=useState<Hotspot|null>(null);
  const [zoomFrom,setZoomFrom]=useState<ZoomOrigin|null>(null);
  const [galleryId,setGalleryId]=useState<string|null>(null);
  const [pointGalleryId,setPointGalleryId]=useState<string|null>(null);   // point Information portant une galerie de panoramas
  const [photosId,setPhotosId]=useState<string|null>(null);
  const [arrival,setArrival]=useState<PreviewView|null>(initialView?.sceneId===firstSceneId?initialView:null);
  const previewArrivalLink=useRef(initialView?.via&&initialView.sceneId===firstSceneId?{sceneId:firstSceneId,via:initialView.via}:undefined);
  const [video,setVideo]=useState<Hotspot|null>(null);
  const [showIntro,setShowIntro]=useState(()=>!studioPreview&&(Boolean(project && nativeIntroActive(project)) || Boolean(
    project?.introEnabled && project.introUrl?.startsWith('https://') &&
    // A generated Scaleway wrapper already starts the intro at HTML first paint.
    !(window.parent!==window && new URLSearchParams(window.location.search).get('external_intro')==='1')
  )));
  const endNativeIntro=useCallback(()=>setShowIntro(false),[]);
  const [introEnding,setIntroEnding]=useState(false);
  const [introFrameReady,setIntroFrameReady]=useState(false);
  const [firstPanoramaReady,setFirstPanoramaReady]=useState(false);
  const [startupError,setStartupError]=useState(false);
  const [startupAttempt,setStartupAttempt]=useState(0);
  const [startupSlow,setStartupSlow]=useState(false);
  useEffect(()=>{
    if(!studioPreview||firstPanoramaReady||startupError)return;
    setStartupSlow(false);
    const timeout=window.setTimeout(()=>setStartupSlow(true),15000);
    return ()=>window.clearTimeout(timeout);
  },[studioPreview,firstPanoramaReady,startupAttempt,startupError]);
  const tipiThumbs=tipiPanoramaThumbs(project?.scenes);
  useEffect(()=>{
    if(!firstPanoramaReady||!tipiThumbs)return;
    for(const src of Object.values(tipiThumbs)){
      const img=new Image();img.fetchPriority='low';img.src=src;
    }
  },[firstPanoramaReady,tipiThumbs]);
  const introInitialised=useRef(Boolean(project));
  // Étape 1 du pilote Quest 3 : détection WebXR explicite et non bloquante.
  // Une visite 360° classique reste utilisable si le navigateur refuse immersive-vr.
  const [vrCapability,setVrCapability]=useState<'checking'|'available'|'unavailable'>('checking');
  const vrAvailable=vrCapability==='available';
  const [vrActive,setVrActive]=useState(false);
  // Mode d'essai temporaire, jamais sauvegardé dans le projet ni activé par défaut.
  const [vrError,setVrError]=useState('');
  const [vrSceneId,setVrSceneId]=useState<string|null>(null);
  const projectRef=useRef<StudioProject|null>(null);
  projectRef.current=project;
  const needSceneRef=useRef(onNeedScene);needSceneRef.current=onNeedScene;
  const previewScenesRef=useRef(onPreviewScenes);previewScenesRef.current=onPreviewScenes;
  const vrStop=useRef<null|(()=>void)>(null);
  useEffect(()=>{
    let alive=true;
    void vrSupported().then(ok=>{if(alive)setVrCapability(ok?'available':'unavailable');})
      .catch(()=>{if(alive)setVrCapability('unavailable');});
    return ()=>{alive=false;vrStop.current?.();};
  },[]);
  const [displayedSceneId,setDisplayedSceneId]=useState<string|null>(null);
  // Trim only after a committed 2D transition; keep full sources during gallery or VR sessions.
  useEffect(()=>{
    if(!displayedSceneId||displayedSceneId!==sceneId||vrActive||vrEntry||galleryId||pointGalleryId||floorPlanOpen||showIntro)return;
    const timer=window.setTimeout(()=>onSceneSettled?.(displayedSceneId,false),1200);
    return ()=>window.clearTimeout(timer);
  },[displayedSceneId,sceneId,vrActive,vrEntry,galleryId,pointGalleryId,floorPlanOpen,showIntro,onSceneSettled]);
  // — Vignettes légères (grille + sphères) et entrée progressive des visites
  // exportées : avant ce correctif, les petits affichages téléchargeaient les
  // panoramas pleine résolution, et l'export montrait le premier panorama sans
  // aucune progression. Le service ne sert que des dérivés légers (vignette
  // 640 stockée, sinon aperçu 2048 réduit en vignette) pour tout ce qui
  // s'affiche en petit.
  const thumbServiceRef=useRef<PanoThumbService|null>(null);
  if(!thumbServiceRef.current)thumbServiceRef.current=createPanoThumbService({fetchBlob:fetchBlobFromUrl,...(studioPreview?{concurrency:1}:{})});
  const thumbService=thumbServiceRef.current;
  const [,setThumbTick]=useState(0);
  useEffect(()=>thumbService.subscribe(()=>setThumbTick(n=>n+1)),[thumbService]);
  useEffect(()=>()=>thumbService.dispose(),[thumbService]);
  const requestThumbs=useCallback((ids:readonly string[])=>{
    const p=projectRef.current;if(!p)return;
    for(const id of ids){const sc=p.scenes.find(s=>s.id===id);if(sc?.dataUrl)thumbService.request(id,sc.dataUrl);}
    thumbService.setPriority(ids);
  },[thumbService]);
  // Les destinations des sphères de la pièce courante sont demandées en priorité.
  useEffect(()=>{
    if(!project||(studioPreview&&(!firstPanoramaReady||displayedSceneId!==sceneId)))return;
    const cur=project.scenes.find(s=>s.id===sceneId)??project.scenes[0];
    if(!cur)return;
    if(cur.dataUrl&&!studioPreview)thumbService.request(cur.id,cur.dataUrl);
    const ids=new Set<string>();
    cur.hotspots?.forEach(h=>{if(h.type==='navigation'&&h.target)ids.add(h.target);});
    project.bottomBar?.forEach(b=>{if(b.type==='navigation'&&b.target)ids.add(b.target);});
    requestThumbs([...ids]);
  },[project,sceneId,requestThumbs,thumbService,studioPreview,firstPanoramaReady,studioPreview?displayedSceneId:undefined]);
  // Vignettes de la grille « Espaces » : préparées en arrière-plan peu après l'arrivée sur le premier panorama,
  // pour qu'elles soient déjà là à l'ouverture (avant, elles n'étaient demandées qu'à l'ouverture de la grille).
  const prefetchKey=project?project.scenes.length+':'+(project.scenes[0]?.id??''):'';
  useEffect(()=>{
    if(!prefetchKey||(studioPreview&&(!firstPanoramaReady||displayedSceneId!==sceneId)))return;
    const t=window.setTimeout(()=>{
      const p=projectRef.current;if(!p)return;
      for(const sc of p.scenes)if(sc.dataUrl)thumbService.request(sc.id,sc.dataUrl);
    },studioPreview?5000:2500);
    return ()=>window.clearTimeout(t);
  },[prefetchKey,thumbService,studioPreview,firstPanoramaReady,studioPreview?displayedSceneId:undefined,studioPreview?sceneId:undefined]);
  // Visites exportées (autonomes) : le premier panorama est chargé en aperçu
  // 2048, affiché dès réception, puis remplacé en place par la pleine
  // résolution — avant, PSV attendait le fichier complet derrière un écran fixe.
  const standaloneEntry=!onNeedScene&&!studioPreview;
  const entryScene=project?.scenes.find(s=>s.id===firstSceneId)??project?.scenes[0];
  const entrySceneUrl=entryScene?.dataUrl;
  const entryNeedsFetch=standaloneEntry&&!!entrySceneUrl&&/^https?:\/\//i.test(entrySceneUrl);
  const [entryTex,setEntryTex]=useState<{sceneId:string;url:string}|null>(null);
  const entryStarted=useRef('');
  useEffect(()=>{
    if(!entryNeedsFetch||!entryScene||!entrySceneUrl)return;
    const key=entryScene.id+':'+entrySceneUrl;
    if(entryStarted.current===key)return;
    entryStarted.current=key;
    let disposed=false;
    void (async()=>{
      const previewUrl=panoramaVariantOf(entrySceneUrl,'preview');
      let blob=previewUrl?await fetchWithProgress(previewUrl):null;
      const usedPreview=!!blob;
      if(!blob)blob=await fetchWithProgress(entrySceneUrl);
      if(disposed)return;
      if(!blob){setEntryTex({sceneId:entryScene.id,url:entrySceneUrl});return;}
      setEntryTex({sceneId:entryScene.id,url:URL.createObjectURL(blob)});
      if(usedPreview){
        const full=await fetchWithProgress(entrySceneUrl);
        if(full&&!disposed)setEntryTex({sceneId:entryScene.id,url:URL.createObjectURL(full)});
      }
    })();
    return ()=>{disposed=true;};
  },[entryNeedsFetch,entryScene,entrySceneUrl]);
  // Le projet public peut arriver après le premier rendu (chargement cloud).
  // L'introduction doit alors tout de même se lancer une seule fois.
  useEffect(()=>{
    if(studioPreview||introInitialised.current||!project)return;
    introInitialised.current=true;
    if(!vrEntry&&project&&nativeIntroActive(project)){setShowIntro(true);return;}
    if(!vrEntry&&project.introEnabled&&project.introUrl?.startsWith('https://')&&
       !(window.parent!==window&&new URLSearchParams(window.location.search).get('external_intro')==='1')){
      setShowIntro(true);
    }
  },[project]);
  useEffect(()=>{
    if(!showIntro||!introFrameReady||!project?.introEnabled||!project.introUrl)return;
    // Durée stricte : le panorama se prépare derrière l'intro, mais son
    // chargement ne bloque jamais sa disparition. Une vidéo externe ne peut
    // ni raccourcir ni prolonger la durée choisie.
    setIntroEnding(false);
    const duration=Math.max(2,Math.min(60,project.introDuration??6))*1000;
    const fadeMs=Math.min(350,duration/4);
    const fade=window.setTimeout(()=>setIntroEnding(true),duration-fadeMs);
    const finish=window.setTimeout(()=>setShowIntro(false),duration);
    return ()=>{window.clearTimeout(fade);window.clearTimeout(finish);};
  },[showIntro,introFrameReady,project?.introEnabled,project?.introUrl,project?.introDuration]);
  const reportPanoramaReady=(id:string)=>{
    if(!studioPreview&&id!==firstSceneId)return;
    setStartupError(false);
    setFirstPanoramaReady(true);
    // The external wrapper can use this to know the viewer is ready;
    // the intro timer itself does not depend on this event.
    if(!studioPreview&&window.parent!==window)window.parent.postMessage({type:'novavisio:tour-ready'},'*');
  };
  const theme=project?.barStyle??defaultBarStyle();
  const viewTheme=useEffectiveBarTheme(project,theme);
  const settingsBar=useEffectiveBarTheme(project&&settingsFollowBar(project)?project:null,theme,true);
  const popupCloseIcon=project?.icons?.find(icon=>icon.id===project?.closeIconId);
  const cssVars={
    ...closeIconCssVars(project?.icons,{normal:project?.closeIconId,hover:project?.closeIconHoverId,pressed:project?.closeIconPressedId}),
    '--nv-bar-bg':theme.background,
    ...(theme.logoPalette?{'--nv-pill-ink':readableOn(theme.background),'--nv-pill-picto':readableOn(theme.background)}:{}),
    '--nv-bar-outline':theme.outline,
    '--nv-button-bg':theme.button,
    '--nv-button-outline':theme.buttonOutline,
    '--nv-icon-color':theme.icon,
    '--nv-bar-border-width':theme.outlineWidth+'px',
    '--nv-button-border-width':theme.buttonOutlineWidth+'px',
    '--nv-bar-roundness':theme.roundness+'px',
    '--nv-bar-width':theme.width?theme.width+'px':'max-content',
    '--nv-bar-height':Math.max(theme.height??82,project?.bottomBar?.length?barHeightFor(project.bottomBar):0)+'px'
  } as CSSProperties;
  // Animation d'ouverture des fenêtres : posée sur <html> pour toutes les fenêtres (info, photo, vidéo, galeries, plan).
  useEffect(()=>{applyClosePosition(project?.closeButtonPosition);},[project?.closeButtonPosition]);
  useEffect(()=>{applyCloseColor(project?.closeIconId?undefined:project?.closeButtonColor,project?.closeButtonInk);},[project?.closeButtonColor,project?.closeButtonInk,project?.closeIconId]);
  useEffect(()=>{document.documentElement.toggleAttribute('data-no-frame-halo',!!project?.hideFrameHalo);return ()=>document.documentElement.removeAttribute('data-no-frame-halo');},[project?.hideFrameHalo]);
  useEffect(()=>{setTransitionMs(project?.transitionMs,project?.transitionStyle);},[project?.transitionMs,project?.transitionStyle]);
  useEffect(()=>{document.documentElement.dataset.windowAnim=project?.windowAnimation??'fade';document.documentElement.style.setProperty('--nv-win-dur',(project?.windowAnimationMs??700)+'ms');},[project?.windowAnimation,project?.windowAnimationMs]);
  // Fluidité : on précharge en tâche de fond les panoramas atteignables depuis celui-ci (flèches, boutons de la barre, précédent / suivant).
  const warmCurrentId=(project?.scenes?.find(sc=>sc.id===sceneId)??project?.scenes?.[0])?.id;
  useEffect(()=>{
    const scenes=project?.scenes;
    if(!Array.isArray(scenes)||!warmCurrentId||(studioPreview&&(!firstPanoramaReady||displayedSceneId!==sceneId)))return;
    const cur=scenes.find(sc=>sc.id===warmCurrentId);
    if(!cur)return;
    const ids=new Set<string>();
    cur.hotspots?.forEach(h=>{if(h.type==='navigation'&&h.target)ids.add(h.target);});
    project?.bottomBar?.forEach(b=>{if(b.type==='navigation'&&b.target)ids.add(b.target);});
    const index=scenes.findIndex(sc=>sc.id===cur.id);
    [scenes[index-1],scenes[index+1]].forEach(sc=>{if(sc)ids.add(sc.id);});
    ids.delete(cur.id);
    const urls=[...ids].map(id=>scenes.find(sc=>sc.id===id)?.dataUrl);
    const t=window.setTimeout(()=>warmPanoramas(urls),studioPreview?2000:400);
    return ()=>window.clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[warmCurrentId,studioPreview,firstPanoramaReady,studioPreview?displayedSceneId:undefined,studioPreview?sceneId:undefined]);
  const vrPromptOpen=vrAllowed&&vrEntry&&!vrPromptDismissed&&!vrActive;
  // Plan is a visit control, not a control of the foreground window.
  // Unmounting it also takes it out of the keyboard tab order.
  const planSuspended=Boolean(modal||photo||video||openPdfId||galleryId||pointGalleryId||photosId||floorPlanOpen||vrPromptOpen||vrActive);
  useEffect(()=>{if(showIntro||planSuspended)setPlanPillOpen(false);},[showIntro,planSuspended]);
  if(!project || !Array.isArray(project.scenes)||!project.scenes.length)return <main className="tour-empty">Cette visite ne contient aucun panorama.</main>;
  const activeLanguages=project.languages??STUDIO_LANGUAGES.map(lang=>lang.code);
  const lang=effectiveLang(prefs,activeLanguages);
  // Libellé sous les sphères (nom du panorama de destination, dans la langue du visiteur).
  const sphereNames=sphereNamesMemo(sphereNamesFor(project.sphereLabels,project.scenes,sc=>visitLabel(sc.name,sc.nameTranslations,lang)));
  const settingsIcon=project.settingsIconId??project.settingsHoverIconId??project.settingsPressedIconId;
  const editableBurger=project.settingsBurger?.enabled?project.settingsBurger:null;
  const hasSettingsIcon=!!project.icons?.find(i=>i.id===settingsIcon&&i.dataUrl);
  const topLeftSettings=settingsAtTopLeft(project);
  const SettingsGlyph=topLeftSettings?Menu:Settings;
  const current=project.scenes.find(s=>s.id===sceneId)??project.scenes[0];
  const panoScene=current.dataUrl?current:project.scenes.find(sc=>sc.id===displayedSceneId&&sc.dataUrl);
  const startupMissing=studioPreview&&!panoScene;
  // Entrée exportée : tant que l'aperçu du premier panorama n'est pas là, le
  // masque de démarrage (avec progression) reste affiché ; ensuite la texture
  // servie est l'aperçu, remplacée en place par la pleine résolution.
  const entryBlocked=entryNeedsFetch&&panoScene?.id===entryScene?.id&&entryTex?.sceneId!==entryScene?.id;
  // Sphères (« bulles ») : vignette légère dès qu'elle existe ; repli sur
  // l'image déjà locale (lien public hydraté, aperçu studio) — jamais sur la
  // pleine résolution distante, qui saturait l'entrée des visites exportées.
  const sphereImageOf=(id:string)=>{
    const thumb=thumbService.get(id);
    if(thumb)return thumb;
    // Studio: a sphere may show its placeholder briefly; never decode each
    // neighbouring full texture while the current entry is loading.
    if(studioPreview)return undefined;
    const url=project.scenes.find(x=>x.id===id)?.dataUrl;
    return isLocalMediaUrl(url)?url:undefined;
  };
  const localSceneUrl=(id:string)=>{
    const url=project.scenes.find(s=>s.id===id)?.dataUrl;
    return isLocalMediaUrl(url)?url:undefined;
  };
  const galleryVisible=(ids:string[])=>{
    const missing=tipiThumbs?ids.filter(id=>!tipiThumbs[id]):ids;
    if(missing.length){onPreviewScenes?.(missing);requestThumbs(missing);}
  };
  const readyThumbs:Record<string,string>={};
  for(const sc of project.scenes){const t=thumbService.get(sc.id);if(t)readyThumbs[sc.id]=t;}
  const openPdfPoint=openPdfId?current.hotspots.find(h=>h.id===openPdfId&&h.type==='image'&&h.pdf):undefined;
  const nightSource=project.scenes.find(sc=>sc.id===current.nightSourceSceneId);
  const nightTexture=current.nightDataUrl??nightSource?.dataUrl;
  const nightActive=nightSceneId===current.id&&!!nightTexture;
  const stagingId=staging?.sceneId===current.id?staging.id:undefined;
  const chooseStaging=async(id?:StagingStyle)=>{
    if(current.stagingMode==='after'&&!nightActive)return false;
    const request=++stagingRequest.current;
    if(id&&!readyStagingTexture(current.stagingViews?.[id])&&!(await onNeedStaging?.(current.id,id)))return false;
    if(stagingRequest.current!==request)return false;
    setStaging(id?{sceneId:current.id,id}:undefined);
    if(current.stagingMode!=='after')setNightSceneId(null);
    return true;
  };
  const infoEntry=project.bottomBar?.find(infoSettingsBarItem);
  const infoSettingsAvailable=!!infoEntry;
  const panoNightTexture=panoScene?.nightDataUrl??project.scenes.find(sc=>sc.id===panoScene?.nightSourceSceneId)?.dataUrl;
  const move=(id:string,via?:Hotspot)=>{if(project.scenes.some(s=>s.id===id)){stagingRequest.current++;setStaging(undefined);if(id!==current.id&&(current.comparison||legacyComparison(current)))setNightSceneId(null);onNeedScene?.(id);
    if(studioPreview)previewArrivalLink.current=via?{sceneId:id,via:{fromSceneId:current.id,hotspotId:via.id}}:undefined;
    setArrival(via&&via.arrivalYaw!==undefined&&arrowImposesArrival(via,project.scenes.find(s=>s.id===id))?{sceneId:id,yaw:via.arrivalYaw,pitch:via.arrivalPitch??0,zoom:panoramaArrivalZoom(via)}:null);
    setSceneId(id);setModal(null);setPhoto(null);setVideo(null);setOpenPdfId(null);}};
  // Aperçu Studio : le panneau d'édition d'un point peut demander « aller à la
  // destination de cette sphère » — on suit EXACTEMENT le chemin du clic visiteur
  // (move + vue d'arrivée propre à la sphère + lien d'arrivée pour « Vue cible »).
  const moveRef=useRef(move);moveRef.current=move;
  const currentRef=useRef(current);currentRef.current=current;
  const jumpToPoint=useCallback((jump:PreviewJump)=>{
    const here=currentRef.current;
    if(!here||here.id!==jump.fromSceneId)return;
    const h=here.hotspots.find(x=>x.id===jump.hotspotId&&x.type==='navigation');
    if(h?.target)moveRef.current(h.target,h);
  },[]);
  useEffect(()=>{if(studioPreview)registerJump?.(jumpToPoint);},[studioPreview,registerJump,jumpToPoint]);
  /** Adresse d'une page intégrée (mini-site .vercel.app) avec la langue du visiteur au moment présent :
   *  si le visiteur change de langue pendant que la fenêtre est ouverte, la page se recharge dans la nouvelle langue. */
  const withVisitorLang=(u:string)=>{
    if(gtAuto){const localized=gtAutoPageInLanguage(u,lang,activeLanguages);if(localized!==u)return localized;}
    try{
      const parsed=new URL(u);
      if(parsed.hostname.endsWith('.vercel.app')&&!isDirectVideoLink(parsed.href)){parsed.searchParams.set('langs',activeLanguages.join(','));parsed.searchParams.set('lang',lang);}
      return parsed.toString();
    }catch{return u;}
  };
  const openLink=(title:string,url:string,mode?:'embed'|'tab',full?:boolean,playback?:LinkPlaybackOptions,titleTranslations?:Partial<Record<string,string>>,barInfo?:BottomBarItem)=>{
    const checked=checkedLink(url);
    if(!checked)return;
    if((mode==='tab'||refusesEmbedding(checked))&&/^https?:/.test(checked)){window.open(gtAuto?gtAutoPageInLanguage(checked,lang,activeLanguages):checked,'_blank','noopener,noreferrer');return;}
    if(/^https?:\/\//.test(checked)){
      const parsed=new URL(checked);
      if(parsed.hostname.endsWith('.vercel.app')&&!isDirectVideoLink(parsed.href)){parsed.searchParams.set('langs',activeLanguages.join(','));parsed.searchParams.set('lang',lang);}
      setModal({title,titleTranslations,barInfo,url:parsed.toString(),...(full?{full:true}:{}),linkAutoplay:playback?.linkAutoplay,linkMuteMusic:playback?.linkMuteMusic});
    }
    else window.location.href=checked;
  };
  /** Style d'ouverture de la fenêtre qui s'ouvre : propre au bouton ou au point, sinon réglage général. */
  const openWith=(own?:WindowAnimation)=>{document.documentElement.dataset.windowAnim=own??project.windowAnimation??'fade';};
  const information=(h:Hotspot)=>{if(hasPointGallery(h)){setModal(null);setPointGalleryId(h.id);return;}openWith(h.openAnimation);setModal({title:pick(h.title,h.titleTranslations,lang),text:lang==='fr'?h.text:(h.translations?.[lang]||h.text),fontFamily:h.fontFamily});};
  const act=(item:BottomBarItem)=>{
    openWith(item.openAnimation);
    if(item.type==='plan'){setFloorPlanOpen(true);return;}
    if(item.type==='gallery'){setGalleryId(item.id);return;}
    if(item.type==='photos'&&!(item.url&&checkedLink(item.url))){setPhotosId(item.id);return;}
    if(item.type==='navigation'){
      move(item.target||project.scenes[0].id);
    }else if(item.url && checkedLink(item.url)){
      openLink(item.title,item.url,item.linkMode,item.type==='information',item,item.titleTranslations,infoSettingsBarItem(item)?item:undefined);
    }else if(item.type==='information'){
      setModal({title:item.title,titleTranslations:item.titleTranslations,barInfo:infoSettingsBarItem(item)?item:undefined,text:lang==='fr'?item.text:(item.translations?.[lang]||item.text),fontFamily:item.fontFamily,full:true});
    }
  };
  const enterVr=async()=>{
    if(vrActive||!projectRef.current||projectRef.current.vrEnabled===false)return;
    setVrError('');
    // Le viewer public écoute cet événement : en VR, les panoramas passent en pleine résolution maître.
    window.dispatchEvent(new CustomEvent('nv-vr-enter'));
    try{
      const {startVr}=await import('./vr');
      vrStop.current=await startVr({
        getProject:()=>projectRef.current as StudioProject,
        startSceneId:current.id,
        ensureScene:id=>needSceneRef.current?.(id),
        previewScenes:ids=>previewScenesRef.current?.(ids),
        onSceneChange:id=>setVrSceneId(id),
        onOpenEmbedded:(title,url)=>{
          // Iframe de la visite classique, positionnée en absolu dans
          // .tour-overlay ; aucun nouvel onglet pour le navigateur Quest.
          setModal({title,url});
        },
        onEnd:last=>{window.dispatchEvent(new CustomEvent('nv-vr-exit'));vrStop.current=null;setVrActive(false);setVrSceneId(null);if(projectRef.current?.scenes.some(s=>s.id===last))setSceneId(last);}
      });
      setVrActive(true);
    }catch(error){window.dispatchEvent(new CustomEvent('nv-vr-exit'));setVrError(error instanceof Error?error.message:'Impossible de démarrer la VR.');}
  };
  const beforeAfterActive=!!((panoScene?.comparison||legacyComparison(panoScene))&&nightSceneId===panoScene?.id&&panoNightTexture);
  const sceneRender=panoScene?comparisonScene(panoScene,beforeAfterActive):null;
  return <main className={'tour-app'+(theme.boutonsRelief3D===true?' nv-relief-3d':'')+(theme.barrePilule===true?' nv-barre-pilule':'')+(popupCloseIcon?' nv-custom-close':'')+(window.parent!==window?' nv-tour-embedded':'')} style={{...cssVars,...popupThemeVars(viewTheme)}} data-scene={vrSceneId||current.id} data-artisan={current.stagingMode==='after'?'true':undefined} lang={lang}>
    {!showIntro&&firstPanoramaReady&&roomNameVisible(project,current,'visit')&&<div className="nv-tour-room-heading" aria-label={ui('currentArea',lang)}>
      <strong title={displaySceneName(visitLabel(current.name,current.nameTranslations,lang))}>{displaySceneName(visitLabel(current.name,current.nameTranslations,lang))}</strong>
      {current.surfaceM2!==undefined&&<span>{current.surfaceM2.toLocaleString(lang,{maximumFractionDigits:2})} m²</span>}
    </div>}
    {panoScene&&sceneRender&&!entryBlocked?<Pano key={studioPreview?startupAttempt:undefined} initialPreview={studioPreview&&!startupAttempt&&!firstPanoramaReady&&studioInitialPreview?.sceneId===panoScene.id&&studioInitialPreview.source===sceneRender.dataUrl?studioInitialPreview.url:undefined} onInitialError={studioPreview?()=>{if(studioInitialPreview&&!startupAttempt){setStartupAttempt(1);}else setStartupError(true);}:undefined} lang={lang} sphereNames={sphereNames} sphereImage={sphereImageOf} scene={entryTex&&panoScene.id===entryTex.sceneId?{...sceneRender,dataUrl:entryTex.url}:sceneRender} icons={project.icons??[]} night={nightSceneId===panoScene.id&&!!panoNightTexture} nightTexture={panoNightTexture} stagingTexture={panoScene.id===current.id&&stagingId&&(current.stagingMode!=='after'||nightActive)?current.stagingViews?.[stagingId]:undefined} arrival={arrival} navigate={move} info={information} linked={(title,url,mode,full,playback)=>openLink(title,url,mode,full,playback,gtAuto?(playback as Hotspot|undefined)?.titleTranslations:undefined)} image={(h,from)=>{openWith(h.openAnimation);if(h.pdf){setOpenPdfId(h.id);setPhoto(null);return;}setZoomFrom(from??null);setPhoto(h);}} video={(h,from)=>{openWith(h.openAnimation);setZoomFrom(from??null);setVideo(h);}} onReady={reportPanoramaReady} onDisplayed={setDisplayedSceneId} onView={onPreviewView?view=>onPreviewView({...view,spaceId:gallerySpace,via:previewArrivalLink.current?.sceneId===view.sceneId?previewArrivalLink.current.via:undefined}):undefined} onPickPosition={studioPreview&&previewPickRequest&&onPreviewPick&&panoScene.id===current.id&&!beforeAfterActive&&!vrActive&&!showIntro?
      ({yaw,pitch})=>onPreviewPick({request:previewPickRequest,sceneId:panoScene.id,spaceId:gallerySpace,yaw,pitch,night:nightSceneId===panoScene.id&&!!panoNightTexture}):undefined}
    dragRequest={studioPreview&&previewDragRequest&&panoScene.id===current.id&&!beforeAfterActive&&!vrActive&&!showIntro?previewDragRequest:undefined} onDropScene={studioPreview&&previewDragRequest&&onPreviewPick&&panoScene.id===current.id&&!beforeAfterActive&&!vrActive&&!showIntro?
      (targetId,{yaw,pitch})=>onPreviewPick({request:previewDragRequest,targetId,sceneId:panoScene.id,spaceId:gallerySpace,yaw,pitch,night:nightSceneId===panoScene.id&&!!panoNightTexture}):undefined}
    onSelectHotspot={studioPreview&&onPreviewSelect&&pointSelect===true&&!previewPickRequest&&panoScene.id===current.id&&!beforeAfterActive&&!vrActive&&!showIntro?
      (h)=>onPreviewSelect({sceneId:panoScene.id,hotspotId:h.id,spaceId:gallerySpace,night:nightSceneId===panoScene.id&&!!panoNightTexture}):undefined} onSceneError={id=>{previewArrivalLink.current=undefined;setSceneId(id);setArrival(null);}}/>:<div className="tour-loading">{ui('loadingPanorama',lang)}</div>}
    {!showIntro&&!vrActive&&current.kind!=='video360'&&(current.stagingMode!=='after'||nightActive)&&<StagingPicker key={current.id} views={current.stagingViews} current={stagingId} night={nightActive} belowNight={!!nightTexture} afterOnly={current.stagingMode==='after'} lang={lang} choose={chooseStaging}/>}
    {current.comparison&&nightTexture&&!showIntro&&!vrActive&&firstPanoramaReady&&<PanoramaComparisonControl
      settings={current.comparison} after={nightActive} lang={lang}
      onChange={after=>{stagingRequest.current++;if(current.stagingMode!=='after')setStaging(undefined);setNightSceneId(after?current.id:null);}}/>}
    {nightTexture&&legacyComparison(current)&&!showIntro&&!vrActive&&firstPanoramaReady&&
      <button type="button" className="nv-pair-toggle" aria-pressed={nightActive} onClick={()=>{stagingRequest.current++;setStaging(undefined);setNightSceneId(nightActive?null:current.id);}}>{nightActive?(current.pairBackLabel?.trim()||'Avant'):(current.pairToLabel?.trim()||'Après')}</button>}
    {nightTexture&&!current.comparison&&!legacyComparison(current)&&<div className="nv-daynight-switch" role="group" aria-label={ui('dayNight',lang)}>
      <button type="button" className={!nightActive?'is-active':''} aria-pressed={!nightActive} onClick={()=>setNightSceneId(null)}>☀ <span>{ui('day',lang)}</span></button>
      <button type="button" className={nightActive?'is-active':''} aria-pressed={nightActive} onClick={()=>setNightSceneId(current.id)}>☾ <span>{ui('night',lang)}</span></button>
    </div>}
    {vrAllowed&&vrAvailable&&!vrEntry&&<button type="button" className="tour-vr" onClick={()=>void enterVr()} disabled={vrActive} aria-label="Passer de la visite 360° à l'immersion dans le casque"><span aria-hidden="true">🥽</span><span className="nv-tour-vr-label">{vrActive?' VR en cours…':' Mode immersif VR'}</span></button>}
    {vrPromptOpen&&<div role="dialog" aria-label="Mode casque Immosphera360 VR" style={{position:'absolute',inset:0,zIndex:120,background:'rgba(4,19,28,.88)',display:'flex',alignItems:'center',justifyContent:'center',padding:20}}>
      <div style={{maxWidth:470,width:'100%',background:'#102f3d',border:'1px solid #79aab5',borderRadius:22,padding:28,textAlign:'center',color:'#f5fbfc',boxShadow:'0 16px 70px #0009'}}>
        <div style={{fontSize:44}}>🥽</div>
        <h2 style={{margin:'6px 0 14px',fontSize:26}}>Immosphera360 VR</h2>
        <p style={{lineHeight:1.5,color:'#bdd7dd'}}>Votre visite NovaStudio reste accessible en mode classique, avec sa barre et ses points interactifs. Le casque peut également ouvrir l'immersion WebXR.</p>
        {vrCapability==='checking'&&<p role="status" style={{color:'#f5d394'}}>Détection du mode immersif du casque…</p>}
        {vrCapability==='available'&&<div>
          <p role="status" style={{color:'#9ee8cb',fontWeight:700}}>✓ Mode immersif WebXR disponible</p>
          <button type="button" onClick={()=>void enterVr()} style={{background:'#e6c17c',color:'#182833',padding:'14px 22px',border:'none',borderRadius:12,fontWeight:750,cursor:'pointer'}}>🥽 Entrer en immersion 360°</button>
        </div>}
        {vrCapability==='unavailable'&&<p role="status" style={{color:'#f6d6a5'}}>Ce navigateur ne propose pas actuellement le mode immersif WebXR. La visite 360° classique reste disponible.</p>}
        <div><button type="button" onClick={()=>setVrPromptDismissed(true)} style={{marginTop:18,border:0,background:'transparent',color:'#d2e7e9',padding:10,cursor:'pointer'}}>Voir la visite classique avec sa barre NovaStudio</button></div>
        {vrError&&<p role="alert" style={{color:'#ffc1b8'}}>{vrError}</p>}
      </div>
    </div>}

    {vrError&&<div className="tour-vr-error" role="alert" onClick={()=>setVrError('')}>{vrError}</div>}
    {project.bottomBar?.length>0&&(!nightActive||infoSettingsAvailable||legacyComparison(current)||current.stagingMode==='after')&&<nav className={"tour-bottom-bar"+(project.iconPaletteSource==='project'?" nv-master-bar":"")+(theme.logoPalette?' nv-logo-palette':'')} style={project.iconPaletteSource==='project'&&!theme.logoPalette?{...cssVars,'--nv-bar-outline':theme.buttonOutline,'--nv-button-outline':theme.buttonOutline,'--nv-button-border-width':(theme.glossyOutlineWidth??0.8)+'px'} as CSSProperties:cssVars} aria-label={ui('visitNavigation',lang)}>
      {project.bottomBar.filter(item=>!nightActive||infoSettingsBarItem(item)||legacyComparison(current)||current.stagingMode==='after').map(item=>{
        const icon=barUsesIconImage(theme,item)&&project.icons?.find(i=>i.id===item.iconId);
        // État « actif/pressé » : le panneau correspondant au bouton est ouvert (plan, galerie, photos, fenêtre d'info du bouton).
        const itemActive=(item.type==='plan'&&floorPlanOpen)||(item.type==='gallery'&&galleryId===item.id)||(item.type==='photos'&&photosId===item.id)||(item.type==='information'&&!!modal?.barInfo&&modal.barInfo.id===item.id);
        return <button type="button" style={{'--nv-bar-btn':barIconSize(item)+'px',...barButtonColorVars(item.buttonColors)} as CSSProperties} className={'tour-bar-button '+(project.iconPaletteSource==='project'?'nv-no-fx ':'')+(icon?'has-custom-png':'')+(itemActive?' is-active':'')} key={item.id} onClick={()=>act(item)} aria-label={visitLabel(item.title,item.titleTranslations,lang)} title={visitLabel(item.title,item.titleTranslations,lang)} aria-pressed={itemActive||undefined}>
          <span className="tour-bar-icon">{icon?<IconStateVisual icons={project.icons??[]} normal={item.iconId} hover={item.hoverIconId} pressed={item.pressedIconId} size={barIconSize(item)} zoom={(item.iconZoom??100)/100} trim={project.barIconTrim===true}/>:<Symbol name={item.builtinIcon??'info'}/>}</span>
          {theme.barrePilule===true&&<span className="tour-bar-label">{visitLabel(item.title,item.titleTranslations,lang)}</span>}
        </button>;
      })}
    </nav>}
    {!showIntro&&firstPanoramaReady&&(project.settingsButtonVisible??!infoSettingsAvailable)&&<div className="nv-visitor-settings" style={topLeftSettings?topLeftSettingsStyle:undefined}>
      <button type="button" style={settingsButtonBarStyle(project,viewTheme)} className={'nv-visitor-settings-btn nv-no-fx'+(editableBurger?' nv-editable-burger':hasSettingsIcon?' has-custom-png':'')} aria-label={ui('settings',lang)} aria-expanded={infoEntry?!!modal?.barInfo:settingsOpen} title={ui('settingsTitle',lang)} onClick={()=>{if(infoEntry){act(infoEntry);return;}setSettingsOpen(o=>!o);}}>
        {editableBurger?<SettingsBurger {...settingsBurgerAppearance(editableBurger,settingsBar)}/>:hasSettingsIcon?<IconStateVisual icons={project.icons??[]} normal={settingsIcon} hover={project.settingsHoverIconId} pressed={project.settingsPressedIconId} size={settingsSize(project)}/>:<SettingsGlyph size={Math.round(settingsSize(project)*0.42)}/>}
      </button>
      {settingsOpen&&!infoEntry&&<div className="nv-visitor-settings-panel" style={settingsPanelStyle(project,settingsBar)} role="dialog" aria-label={ui('settings',lang)}>
        <h2 className="nv-vs-heading">{ui('settings',lang)}</h2>
        <strong>{ui('sound',lang)}</strong><div className="nv-vs-row">
          <button type="button" className={prefs.sound==='on'?'is-on':''} aria-pressed={prefs.sound==='on'} onClick={()=>setSound('on')}>🔊 {ui('soundOn',lang)}</button>
          <button type="button" className={prefs.sound==='off'?'is-on':''} aria-pressed={prefs.sound==='off'} onClick={()=>setSound('off')}>🔇 {ui('soundOff',lang)}</button>
        </div>
        <VisitorLanguageSelect label={ui('language',lang)} active={activeLanguages} language={lang} onSelect={setLang}/>
      </div>}
    </div>}
    <ContinuousMusic project={project} scene={(vrSceneId&&project.scenes.find(x=>x.id===vrSceneId))||current} paused={showIntro||!firstPanoramaReady||(!!video&&video.videoMasterSound!==false)||(!!modal?.url&&(embedSound||modal.linkMuteMusic===true))} showToggle={false}/>
    {video&&<VideoPopup canDownload={project.allowMediaDownload===true} hotspot={video} animation={video.openAnimation??project.windowAnimation} origin={zoomFrom} onClose={()=>setVideo(null)}/>}
    {modal&&<div className="tour-overlay" {...(modal.url?{}:overlayClose(()=>setModal(null)))}>{/* page intégrée (galerie, info…) : on ne la quitte qu'avec la croix du haut, pas en touchant le côté */}
      <section className={'tour-dialog'+(modal.full?' is-full':'')} onClick={e=>e.stopPropagation()} aria-label={visitLabel(modal.title,modal.titleTranslations,lang)}>
        <header><h2>{visitLabel(modal.title,modal.titleTranslations,lang)}</h2><button type="button" aria-label={ui('close',lang)} onClick={()=>setModal(null)}><X/></button></header>
        {modal.barInfo&&<InfoSettings theme={infoSettingsTheme(modal.url)??'standard'} language={lang} active={activeLanguages} sound={prefs.sound}/>}
        {modal.url?<EmbeddedPage url={modal.barInfo?withInfoLanguage(infoSettingsPage(modal.url,lang),lang,activeLanguages):withVisitorLang(infoSettingsPage(modal.url,lang))} title={visitLabel(modal.title,modal.titleTranslations,lang)} playback={modal} onSound={setEmbedSound}/>:<p className="tour-dialog-text" style={{fontFamily:informationFont(modal.fontFamily)+', Arial, sans-serif'}}>{(modal.barInfo?(lang==='fr'?modal.barInfo.text:modal.barInfo.translations?.[lang]||modal.barInfo.text):modal.text)||ui('noInfo',lang)}</p>}

      </section>
    </div>}
    {gallerySpace&&<button type="button" className="nv-return-project" onClick={()=>{setGallerySpace(null);const first=sourceProject?.scenes[0]?.id;if(first)onNeedScene?.(first);setSceneId(first??'');}}>← Projet complet</button>}
    {!showIntro&&firstPanoramaReady&&!planSuspended&&theme.planHautDroite===true&&getFloorPlans(project).some(plan=>!!plan.imageDataUrl)&&<button type="button" className={'tour-plan-pill nv-plan-palette-button'+(planPillOpen?' is-open':'')} onClick={()=>setPlanPillOpen(o=>!o)} aria-pressed={planPillOpen} aria-label={ui('plan',lang)} title={ui('plan',lang)} style={planButtonVars(viewTheme,project.bottomBar?.find(item=>item.type==='plan')?.buttonColors)}><Map size={19}/><span>{ui('plan',lang)}</span></button>}
    {!showIntro&&firstPanoramaReady&&!planSuspended&&theme.planHautDroite===true&&<PlanMiniMap pillMode expanded={planPillOpen} onExpandedChange={setPlanPillOpen} lang={lang} plans={getFloorPlans(project)} scenes={project.scenes} currentId={current.id} onPick={id=>move(id)} onExpand={()=>setFloorPlanOpen(true)}/>}
    {!showIntro&&firstPanoramaReady&&!planSuspended&&theme.planHautDroite!==true&&<PlanMiniMap lang={lang} plans={getFloorPlans(project)} scenes={project.scenes} currentId={current.id} onPick={id=>move(id)} onExpand={()=>setFloorPlanOpen(true)}/>}
    {floorPlanOpen&&<FloorPlanDialog lang={lang} shortcuts={project.planShortcuts!==false?(project.bottomBar??[]).filter(b=>b.type!=='plan').map(b=>({id:b.id,label:pick(b.title,b.titleTranslations,lang),icon:project.icons?.find(i=>i.id===b.iconId)?.dataUrl})):undefined} onShortcut={id=>{const item=project.bottomBar?.find(b=>b.id===id);if(item){setFloorPlanOpen(false);act(item);}}} plans={getFloorPlans(project)} scenes={project.scenes} currentId={current.id} onClose={()=>setFloorPlanOpen(false)} onPick={id=>{move(id);setFloorPlanOpen(false);}}/>}
    {photosId&&(()=>{
      const item=project.bottomBar?.find(b=>b.id===photosId&&b.type==='photos');
      const items=item?.photos?.length?item.photos:(resolveVrPhotosItem(project)?.photos??[]);
      return item?<PhotoGallery title={visitLabel(item.title,item.titleTranslations,lang)||ui('photos',lang)} items={items} categories={project.photoCategories} light={project.galerieClaire===true} logoUrl={project.clientProfile?.logoUrl||undefined} brandName={project.clientProfile?.name||project.name} onClose={()=>setPhotosId(null)}/>:null;
    })()}
    {galleryId&&(()=>{
      const raw=project.bottomBar?.find(b=>b.id===galleryId&&b.type==='gallery');
      if(!raw)return null;
      const item=resolveVrGalleryItem({...project,bottomBar:[raw,...(project.bottomBar??[]).filter(b=>b.id!==raw.id)]});
      return <PanoramaGallery figurottaKota={hasKotaPanoramaLayout(project.scenes)} figurottaSignature={hasSignaturePanoramaLayout(project.scenes)} figurottaCabane={hasCabanePanoramaLayout(project.scenes)} figurottaTipi={!!tipiThumbs} warmSkin={hasAuBureauGallerySkin(project.name,item)} narboInfoSkin={hasNarboInfoGallerySkin(project.name,item)} cardTheme={item.galleryCardTheme} onVisibleScenes={galleryVisible} lang={lang} title={localizedGalleryTitle(item,lang)} currentId={current.id} viewSource={id=>{if(tipiThumbs?.[id])return undefined;const sc=project.scenes.find(x=>x.id===id);if(!sc)return undefined;const light=thumbService.getLightSource(id)||localSceneUrl(id);return light?{dataUrl:light,yaw:sc.arrivalYaw,pitch:sc.arrivalPitch}:undefined;}} background={galleryBackgroundSrc(item,project.scenes,project.spaces,readyThumbs)}
        entries={localizedGalleryEntries(item,project.scenes,project.spaces,lang).map(e=>({sceneId:e.sceneId,spaceId:e.spaceId,label:e.label,thumb:(e.coverDataUrl&&!e.coverDataUrl.startsWith('nvmedia:')?e.coverDataUrl:undefined)||tipiThumbs?.[e.sceneId]||thumbService.get(e.sceneId)||localSceneUrl(e.sceneId)}))}
        onPick={(id,spaceId)=>{if(spaceId){onNeedScene?.(id);setGallerySpace(spaceId);setSceneId(id);}else move(id);setGalleryId(null);}} onClose={()=>setGalleryId(null)}/>;
    })()}
    {pointGalleryId&&(()=>{
      const point=project.scenes.flatMap(sc=>sc.hotspots).find(h=>h.id===pointGalleryId&&hasPointGallery(h));
      if(!point)return null;
      const item=pointGalleryItem(point);
      return <PanoramaGallery warmSkin={hasAuBureauGallerySkin(project.name,item)} narboInfoSkin={hasNarboInfoGallerySkin(project.name,item)} cardTheme={item.galleryCardTheme} onVisibleScenes={galleryVisible} lang={lang} title={localizedGalleryTitle(item,lang)} currentId={current.id} viewSource={id=>{if(tipiThumbs?.[id])return undefined;const sc=project.scenes.find(x=>x.id===id);if(!sc)return undefined;const light=thumbService.getLightSource(id)||localSceneUrl(id);return light?{dataUrl:light,yaw:sc.arrivalYaw,pitch:sc.arrivalPitch}:undefined;}} background={galleryBackgroundSrc(item,project.scenes,project.spaces,readyThumbs)}
        entries={localizedGalleryEntries(item,project.scenes,project.spaces,lang).map(e=>({sceneId:e.sceneId,spaceId:e.spaceId,label:e.label,thumb:(e.coverDataUrl&&!e.coverDataUrl.startsWith('nvmedia:')?e.coverDataUrl:undefined)||tipiThumbs?.[e.sceneId]||thumbService.get(e.sceneId)||localSceneUrl(e.sceneId)}))}
        onPick={(id,spaceId)=>{if(spaceId){onNeedScene?.(id);setGallerySpace(spaceId);setSceneId(id);}else move(id);setPointGalleryId(null);}} onClose={()=>setPointGalleryId(null)}/>;
    })()}
    {openPdfPoint?.pdf&&<PointPdfDialog pdf={openPdfPoint.pdf} title={pick(openPdfPoint.title,openPdfPoint.titleTranslations,lang)} variant="tour" closeLabel={ui('close',lang)} onClose={()=>setOpenPdfId(null)}/>}
    {(photo?.imageDataUrl||photo?.imageUrl)&&(zoomFrom?.immersive&&photo.immersiveZoom?.enabled?<ImmersiveZoom origin={zoomFrom.immersive} settings={photo.immersiveZoom} closePosition={resolveClosePosition(project.closeButtonPosition)} alt={pick(photo.title,photo.titleTranslations,lang)} closeTheme={{...cssVars,...popupThemeVars(viewTheme)}} customClose={!!popupCloseIcon} onClose={()=>setPhoto(null)}/>:<ZoomImage canDownload={project.allowMediaDownload===true} variant="tour" animation={photo.openAnimation??project.windowAnimation} frameStyle={photo.imageFrameStyle} closeShiftY={photo.closeShiftY} src={(photo.imageDataUrl||photo.imageUrl)!} altSrc={photo.altImageDataUrl||photo.altImageUrl||undefined} openLabel={photo.toggleOpenLabel} closeLabel={photo.toggleCloseLabel} alt={pick(photo.title,photo.titleTranslations,lang)} origin={zoomFrom} animate={photo.fadeOnClick!==false} onClose={()=>setPhoto(null)}/>)}
    {!showIntro&&!firstPanoramaReady&&<div className="nv-tour-startup-mask" role={startupError||startupMissing?"alert":"status"} aria-live="polite">
      {startupError||startupMissing?<><span>{startupMissing?"Ce panorama est indisponible. Retournez en mode Éditer pour vérifier son média.":"Impossible de charger le panorama. Vérifiez la connexion et le rendu 3D."}</span>{!startupMissing&&<button type="button" onClick={()=>{setStartupError(false);setStartupAttempt(n=>n+1);}}>Réessayer</button>}</>:<><div className="nv-tour-startup-spinner" aria-hidden="true"/>
      <span>{startupSlow?"Le chargement du panorama prend plus de temps que prévu…":ui('preparingVisit',lang)}</span>{startupSlow&&<button type="button" onClick={()=>{setStartupAttempt(n=>n+1);}}>Réessayer</button>}</>}
    </div>}
    {showIntro&&project&&nativeIntroActive(project)&&project.introDesign&&<NativeIntro design={project.introDesign} cover={current.dataUrl}
      durationSec={introDurationSec(project)} onDone={endNativeIntro}/>}
    {showIntro&&project.introUrl&&<div className={"tour-intro"+(introEnding?" is-ending":"")}>
      <iframe title={'Introduction de '+project.name} src={gtAuto?gtAutoPageInLanguage(project.introUrl,lang,activeLanguages):project.introUrl}
        onLoad={()=>setIntroFrameReady(true)}
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
        referrerPolicy="strict-origin-when-cross-origin"/>
      {!introFrameReady&&<div className="nv-intro-loading-mask" role="status" aria-live="polite">
        <div className="nv-tour-startup-spinner" aria-hidden="true"/>
        <span>Votre expérience immersive se prépare…</span>
      </div>}
    </div>}
    {/* Pendant l'introduction, la visite se prépare en dessous, sans aucun
        affichage de progression côté visiteur (décision de Sylvain du
        2026-12-17) : l'intro couvre l'écran, puis le premier panorama
        apparaît — pas de barre ni de cartouche par-dessus. */}
  </main>;
}
