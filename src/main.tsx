import {atelierRequested,atelierStorageName} from './atelierScope';
import {PixabayMusicSource} from './PixabayMusicSource';
import {resolvePreviewLinkIcon} from './previewLinkIcon';
import {isMovFile,isVideoImport,prepareVideoFile,readImportedVideo,VIDEO_FILE_ACCEPT} from './videoImport';
import {CloudOpeningPreview} from './CloudOpeningPreview';
import type {OpeningPreview} from './progressiveOpening';
import {PreviewWorkspace,type PreviewPointInput,type PreviewPointPatch} from './PreviewQuickSettings';
import {lastPreviewSphere,previewSphereStyle} from './previewNavigation';
import {planButtonVars} from "./planButtonTheme";
import {PlanButtonAppearance} from './PlanButtonAppearance';
import {PanoramaComparisonSettings} from './PanoramaComparisonSettings';
import {PanoramaComparisonControl} from './PanoramaComparisonControl';
import {comparisonScene,legacyComparison} from './panoramaComparison';
import {ProgressBar} from './ProgressBar';
import type {ProgressCounts} from './progress';
import type {FlightKind,FlightZone} from './flightZone';
import {PointPdfDialog} from './PointPdfDialog';
import ProjectNameField from './ProjectNameField';
import {PointPdfSettings,PointPdfInput} from './PointPdfSettings';
import {readPointPdf,type PointPdf} from './pdfMedia';
import {libraryForVisitSpace,replaceVisitSpaceLibrary,visitMedia} from './visitMedia';
import {canRememberPointMedia,indexLegacyPointPdfs,rememberPointMedia} from './pointMediaMemory';
import {isBookPackName} from './generalIconCatalog';
import {inayaVisitSpanish} from './inayaVisit';
import './webDesktopTools.css';
import './auditWorkspace.css';
import {isolatedTestBuild} from './testEnvironment';
import {confirmNovaAITestEmailLink,startNovaAITestAuth,subscribeNovaAITestDisconnect} from './novaAITestAuth';
import {sphereDiameter} from './sphereMotion';
import {InfoSettings,infoSettingsBarItem,infoSettingsTheme,infoSettingsPage,withInfoLanguage} from './InayaInfoSettings';
import {VisitorLanguageSelect} from './VisitorLanguageSelect';
import {LinkPlaybackSettings} from './LinkPlaybackSettings';
import {isDirectVideoLink,type LinkPlaybackOptions} from './linkPlayback';
import {frameSignalFor, roomNameGlobalPatch, roomNameGlobalState} from './storage';
import {ImmersiveZoom,ImmersiveZoomSettingsPanel} from './immersiveZoom';
import {SettingsHub} from './SettingsHub';
import {InteractiveEffectsPanel} from './interactiveEffects';
import {ImageLinkSettings} from './ImageLinkSettings';
import {MediaDownloadSettings} from './MediaDownloadSettings';
import {closeIconCssVars} from './closeIconVars';
import {readVideo360,readVideoStill,registerLocalVideo,localVideoFor} from './video360';
import {barUsesIconImage, barButtonColorVars, BAR_BUTTON_COLORS, isRestaurantMenuButton} from './storage';
import {createSphereNamesMemo,sphereNamesFor} from './sphereLabel';
import {cleanNavigationTitle,displaySceneName,navigationTitleFor,visitorSceneName} from './sceneDisplayName';
import {lazyNamed} from './lazyDialog';
import {confirmAsk,ConfirmHost} from './confirmDialog';
import {inPhase,phaseOf} from './phase';
import {isReturnLink,keepReturnFlag} from './returnLink';
import {requestLoupeFull} from './FrameLoupe';
import {fitCornersToAspect} from './frameOcclusion';
import type {FrameSphericalCorners} from './storage';
import {withClientAutomation} from './clientAutomation';
import {applyAgentBarContact} from './agentBarContact';
import {AgencyDirectoryPanel,AgentBarContactPicker,AgentPicker,AgentsDialog} from './AgentsDialog';
import {applyAgent,applyAgentCard,emptyAgent,hasConflictingAgentCard} from './agents';
import {StudioPreview} from './StudioPreview';
import {BarItemSymbol} from './BarItemSymbol';
import {previewDevices,type PreviewView,type PreviewDevice} from './devicePreview';
import {GradePanel} from './GradePanel';
import {ZoomPanel} from './ZoomPanel';
import {normalizeGrade} from './photoGrade';
import {StagingPicker} from './StagingPicker';
import {STAGING_STYLES,stagingLabels,type StagingStyle} from './staging';
import {PanoramaPreviewEditor} from './PanoramaPreviewEditor';
import {overlayClose} from './overlayClose';
import {FloorPlanEditor,FloorPlanDialog,PlanMiniMap} from './FloorPlan';
import {MediaIconDefaults,MediaIconSelector} from './MediaIconSettings';
import {BarSmartCard,barKind,recommendedType} from './BarSmartCard';
import {InformationEditor,informationFont} from './InformationEditor';
import {EmbeddedPage} from './EmbeddedPage';
import {DuplicateSpaceDialog} from './DuplicateSpaceDialog';
import {SpaceCover} from './SpaceCover';
import {BarGalleryEditor,type BarGalleryTab} from './BarGalleryEditor';
import './workflow.css';
import {CreationToolbar} from './CreationToolbar';
import {reorderItems,useGripSort} from './gripSort';
import {useHorizontalSort} from './hSort';
import {isPopupMedia,MediaDisplayControl} from './mediaDisplay';
import './creation.css';
const SkinLibrary=lazyNamed(()=>import('./SkinLibrary'),'SkinLibrary');
import {cloudListSkins} from './cloudSkins';
import {applySkin} from './skins';
import {applyImmospheraDefaults,isImmospheraProject} from './immospheraDefaults';
import {resolveVrGalleryItem,resolveVrPhotosItem} from './vrMenu';
import {BarDimensions,InspectorSection} from './PreparationControls';
import './preparation.css';
import {PhotoFramePicker} from './photoFrame';
declare const __NV_BUILD_TIME__:string;
const buildLabel=new Date(__NV_BUILD_TIME__).toLocaleString('fr-FR',{timeZone:'Europe/Paris',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});

import {useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties,type ComponentType,type ReactNode} from 'react';
import {flushSync} from 'react-dom';
import {createRoot} from 'react-dom/client';
import {ErrorBoundary,installErrorLog} from './ErrorBoundary';
import {glyphs} from './glyphSet';
const BrandKitDialog=lazyNamed(()=>import('./BrandKitDialog'),'BrandKitDialog');
const NovaStudioAIAssistant=lazyNamed(()=>import('./NovaStudioAIAssistant'),'NovaStudioAIAssistant');
const NovaAIConversation=lazyNamed(()=>import('./NovaAIConversation'),'NovaAIConversation');
const NovaAIVisitBuilder=lazyNamed(()=>import('./NovaAIVisitBuilder'),'NovaAIVisitBuilder');
import {storeNewNovaAIVisit} from './novaAIVisitDraft';
import {parseNovaAIActionRequest,prepareNovaAIProjectActions,type NovaAIActionPreview,type NovaAIActionPlan,NovaAIUnknownRequest} from './novaAIActions';
import {writeNovaAIJournal,readNovaAIJournal,clearNovaAIJournal} from './novaAIJournal';
import './novaAIConversation.css';
import {NativeIntro} from './nativeIntro';
import {InterestDialog} from './InterestDialog';
import {ProjectSummaryDialog} from './ProjectSummaryDialog';
import {urlForSuggestion,type Suggestion as InterestSuggestion} from './interestPoints';
import {BRAND_ICON_SET} from './brandIconSet';
import {INTRO_STYLES,INTRO_ANIMATIONS,INTRO_LOGO_SHAPES,INTRO_DEFAULT_COLORS,introWelcomeColor,INTRO_LIMITS,DEFAULT_INTRO_DESIGN,type IntroDesign} from './introDesign';
import {EditMode,PanelTab,EmbedFrame,ensureFrameReferences,barColorFields,VISIT_MOTIFS,BarGlyph,safeLink,launchLink,startSceneId,FullscreenGalleryHoverPreview,Panorama} from './EditorPanorama';
import {FrameLoupe} from './FrameLoupe';
import {exportStaticTour} from './exportTour';
import {useLiveSession,LiveOverlay,useLiveInvites,sendLiveInvite,sendLiveShot} from './liveSession';
import {LiveShareDialog} from './LiveShareDialog';
import {WriteHand} from './WriteHand';
import {sceneForSpaceDisplay,scenesInSpace,plansInSpace,updatePlansInSpace,projectForSpaceExport,stripExcluded,safeSpaceName,spaceEntryScene,spaceEntrySceneId,resolveNavigationTarget,withResolvedSpaceTargets,type StudioSpace} from './spaces';
import {IconStateVisual,VideoPopup,ZoomImage,type ZoomOrigin} from './media';
import {ContinuousMusic,SoundChoiceAppearance} from './continuousMusic';
import {settingsGlyphs} from './settingsGlyph';
import {GlossyPackMaker,BAR_CHOICES} from './GlossyPackMaker';
import {harmonizeWithBar,applyMiozaGlossy} from './glossyThemes';
const VrMenuEditor=lazyNamed(()=>import('./VrMenuEditor'),'VrMenuEditor');
import {SceneRoomNameOptions,SpaceRoomNameOptions} from './RoomNameOptions';
import {glossyBarPacks,glyphPng} from './barGlossy';
import {glossyIconStates} from './glossyIcon';
import {autoIconZoom} from './iconFit';
import {MediaLibraryPanel} from './MediaLibraryPanel';
import {syncBarPhotoCategories} from './photoCategories';
import {PhotoGallery} from './PhotoGallery';
import {resolveLink} from './mediaLinks';
import {settingsAtTopLeft,settingsBurgerAppearance,settingsButtonBarStyle,settingsFollowBar,settingsPanelStyle,settingsSize,topLeftSettingsStyle} from './settingsButton';
import {SettingsBurger,SettingsBurgerControls} from './SettingsBurger';
import {useVisitorPrefs,setSound,setLang,effectiveLang} from './visitorPrefs';
import {ui,pick,visitLabel} from './i18n';
import {TranslationInputs} from './TranslationFields';
import {SunFlareEditor} from './SunFlareEditor';
const SunGlyph=({size=24}:{size?:number})=><svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/></svg>
import {panoramaArrivalZoom,panoramaViewerZoomLevel,arrowImposesArrival} from './panoramaLens';
import {localDraftAllowed,setLocalDraftAllowed} from './localDraftPref';
import {duplicateScene} from './duplicateScene';
const CloudPanel=lazyNamed(()=>import('./CloudPanel'),'CloudPanel');
import {ClientPanel,type ClientLink} from './ClientPanel';
const ClientsDirectory=lazyNamed(()=>import('./ClientsDirectory'),'ClientsDirectory');
import type {ImportedClientVideo} from './novagenVideos';
import {useCloudSync,type SyncState} from './cloudSync';
import {readDraft,recoveryScope,type DraftSummary} from './recoveryDraft';
import {useRecoveryDraft} from './useRecoveryDraft';
import {PasswordBox} from './PasswordBox';
import {ClientColorProposals} from './ClientSetupSteps';
import {applyLogoBarPaletteToProject} from './skinPalette';
import {BarUniformPanel} from './BarUniformPanel';
import {BarIconsPanel} from './BarIconsPanel';
import {PointGlyphIcon,PointStyleControls,ProjectPointPalette} from './PointStyleControls';
import {addPointGlyph,defaultPointGlyphs,pointPalette,setPointPalette,type PointGlyph,type PointIconPalette} from './pointIconPalette';
import './pointsPanel.css';
import {cloudConfigured,supabase,confirmEmailLink,readLink,writeLink,listCloudProjects,getWriteState,friendlyNetworkMessage,cloudProjectName,sameProjectName,missingCloudMedia,type CloudLink} from './cloud';
import {refreshActivePublication,publishPermanent,getPublication,publicationActive,shareUrl} from './share';
import {readSpaceCloudLink,writeSpaceCloudLink} from './spaces';
import {SharePanel} from './SharePanel';
import {ShareScreen,type ShareScreenFocus} from './ShareScreen';
import {PrivatePanel} from './PrivatePanel';
import {PanoramaGallery,hasCabanePanoramaLayout,hasKotaPanoramaLayout,hasSignaturePanoramaLayout,hasAuBureauGallerySkin,hasNarboInfoGallerySkin,preserveNarboGallerySkin,localizedGalleryEntries,localizedGalleryTitle,galleryBackgroundSrc,hasPointGallery,pointGalleryItem} from './gallery';
import {useSceneThumbs} from './thumbs';
import {tipiPanoramaThumbs} from './tipiPanoramaThumbs';
import {ZoomIn,SlidersHorizontal,Settings as SettingsIcon,Undo2,Redo2,MessageSquarePlus,Bell,Users,Images,LayoutGrid,Info,Home,Globe,Menu,Star,Eye,Flag,Edit3,Trash2,Plus,Copy,ChevronLeft,ChevronRight,Sparkles,Sparkle,Wand2,Download,Cloud,Link2,Layers,Maximize2,Minimize2,ChevronDown,Search,PanelLeftClose,PanelRightClose,Save,RefreshCw,X,Music,StickyNote,Play,PanelBottom,Smile,MapPin as PinIcon,Upload,Pencil,Moon,Sun,Palette,Ruler,Camera,Share2,Map as MapIcon,GripVertical,Timer,UserRound,Volume2,Monitor,Tablet,Smartphone,Video} from 'lucide-react';
import {pendingNovaAICall,pendingNovaAINavigation,checkProject,type CheckIssue} from './projectCheck';
import {autoFixProject} from './autoFix';
import {IssueCallout,IssueBanner,type IssueFocus} from './IssueCallout';
import {ProjectCheckPanel} from './ProjectCheckPanel';
import {CommentsPanel} from './CommentsPanel';
import {captureScreen,ShotEditor} from './ScreenshotTool';
import {SectionHub} from './SectionHub';
import {MediaPicker} from './MediaPicker';
import {SpacesActions} from './SpacesActions';
import {mergeImportedSpaces} from './spaceTransfer';
import {IconLibrary,buildIconSets} from './IconLibrary';
import {GeneralIconLibrary} from './GeneralIconLibrary';
import {barIconOf} from './barIconTheme';

import type {IconSetImages} from './IconSetCreator';
import {ExistingIconPackPicker} from './ExistingIconPackPicker';
import {NotesPanel} from './NotesPanel';
import {pngFromSvg} from './svgIcons';
import '@photo-sphere-viewer/core/index.css';
import '@photo-sphere-viewer/markers-plugin/index.css';
import {updateBarStyle,refusesEmbedding,getFloorPlans,loadProject,newProject,readImage,readPanorama,saveProject,projectJsonParts,readProjectFile,SaveConflictError,WINDOW_ANIMATIONS,type WindowAnimation,barIconSize,barHeightFor,withBarSize,uid,validateProject,defaultBar,isSafeIconDataUrl,isCloudMediaRef,type Hotspot,type CustomIcon,type BottomBarItem,type Scene,type StudioProject,type ProjectComment,type StudioLanguage,STUDIO_LANGUAGES,type BarStyle,defaultBarStyle,defaultFrameCorners,isSafeFrameImage,isSafeVideoData,isSafeAudioData,isSafeMediaUrl,VIDEO_MAX_BYTES} from './storage';
import {matchPanoramaReplacements,keepSceneSettings,assertReplacementPhoto,readReplacementPhoto,panoramaReplacementName} from './panoramaReplacement';
import './style.css';
import './windowAnim.css';
import {initWindowAnimOrigin} from './windowAnimOrigin';
import {applyCloseColor} from './closeColor';
import {useEffectiveBarTheme,popupThemeVars} from './barImageTheme';
import {applyTransitionToAll,resolveSceneTransition,setTransitionMs} from './transitionPrefs';
initWindowAnimOrigin();
import './media.css';
import './novastudioWhiteBlue.css';
import './editorTheme.css';
import './gallery360.css';

/** Rubriques du module panoramas (menu de gauche de l'écran « Galerie 360° », maquette validée le 2026-12-20) : clé de section, libellé, icône. L'ordre et les libellés sont ceux du menu historique. */
const PANO_TABS:ReadonlyArray<readonly[string,string,ReactNode]>=[
  ['gallery','Galerie',<LayoutGrid size={19}/>],
  ['import','Importer des panoramas',<Upload size={19}/>],
  ['name','Informations',<Info size={19}/>],
  ['arrival','Vue d’arrivée',<Flag size={19}/>],
  ['zoom','Zoom',<ZoomIn size={19}/>],
  ['grade','Retouches',<Wand2 size={19}/>],
  ['daynight','Jour / Nuit',<Moon size={19}/>],
  ['staging','Vues d’ambiance',<SlidersHorizontal size={19}/>],
  ['sun','Effets soleil',<Sun size={19}/>],
  ['ambience','Effets animés',<Sparkle size={19}/>],
  ['video360','Vidéo 360°',<Video size={19}/>],
  ['spaces','Espaces',<Layers size={19}/>],
];
import {XMark} from './XMark';
import {ChangelogDialog} from './ChangelogDialog';
import {PointNameField} from './PointNameField';

type HeaderMenu='file'|'share'|'display'|null;
type SceneFilter='all'|'with'|'without';
function readStudioLayout(){
  try{
    const raw=window.localStorage.getItem('nvstudio-sheet-v1')?window.localStorage.getItem('nvstudio-ui-layout-v1'):null;
    if(raw){const value=JSON.parse(raw) as Record<string,unknown>;return {
      leftHidden:value.leftHidden===true,rightHidden:value.rightHidden===true,
      density:value.density==='compact'?'compact' as const:'comfortable' as const
    };}
  }catch{/* Private browsing or storage disabled. */}
  return {leftHidden:false,rightHidden:true,density:'comfortable' as const}; // les réglages s'ouvrent à la demande (icône en haut à droite)
}
/** Format réel (largeur / hauteur) de la photo ou de la vidéo d'un écran incrusté, lu depuis le fichier. */
function mediaAspect(h:Hotspot):Promise<number|null>{
  return new Promise(resolve=>{
    const done=(w:number,hh:number)=>resolve(w>0&&hh>0?w/hh:null);
    if(h.type==='video'){
      const url=h.videoDataUrl||h.videoUrl;if(!url){resolve(null);return;}
      const v=document.createElement('video');v.preload='metadata';v.muted=true;
      v.onloadedmetadata=()=>done(v.videoWidth,v.videoHeight);v.onerror=()=>resolve(null);v.src=url;
    }else{
      const url=h.imageDataUrl||h.imageUrl;if(!url){resolve(null);return;}
      const i=new Image();i.onload=()=>done(i.naturalWidth,i.naturalHeight);i.onerror=()=>resolve(null);i.src=url;
    }
    window.setTimeout(()=>resolve(null),8000);
  });
}
const sphereNamesMemo=createSphereNamesMemo();
const webPointInspector=true;
/** Un point dont le média propre (photo, vidéo, PDF, fond) est un fichier du Cloud introuvable. */
const hotspotHasMissingMedia=(h:Hotspot)=>[h.imageDataUrl,h.videoDataUrl,h.pdf?.data,h.galleryBackgroundImage].some(v=>isCloudMediaRef(v));
/** Un panorama (ou l'un de ses médias propres, ou l'un de ses points) pointe encore vers un fichier du Cloud introuvable : il est marqué « Média manquant » dans l'éditeur. */
const sceneHasMissingMedia=(s:Scene)=>[s.dataUrl,s.nightDataUrl,s.video360DataUrl,s.audioDataUrl,...Object.values(s.stagingViews??{})].some(v=>isCloudMediaRef(v))||s.hotspots.some(hotspotHasMissingMedia);
function App(){
  const [editorNight,setEditorNight]=useState(()=>{
    try{return localStorage.getItem('nvstudio-editor-theme')==='night';}catch{return false;}
  });
  useLayoutEffect(()=>{
    document.documentElement.dataset.nvEditorTheme=editorNight?'night':'day';
    try{localStorage.setItem('nvstudio-editor-theme',editorNight?'night':'day');}catch{/* préférence pour cette session */}
    return ()=>{delete document.documentElement.dataset.nvEditorTheme;};
  },[editorNight]);
  const studioRef=useRef<HTMLDivElement>(null);
  const topMenusRef=useRef<HTMLDivElement>(null);
  const [openTopMenu,setOpenTopMenu]=useState<HeaderMenu>(null);
  const [navigationDrawerOpen,setNavigationDrawerOpen]=useState(false);
  const [spacesDrawerOpen,setSpacesDrawerOpen]=useState(false);
  const [spaceDelete,setSpaceDelete]=useState<{id:string;target:string}|null>(null);  // fenêtre « supprimer un espace »
  const [spaceTransferTo,setSpaceTransferTo]=useState('');
  // Écran partagé (présence en direct à deux sur le même projet Cloud)
  const [liveProjectId,setLiveProjectId]=useState<string|null>(null);
  const [liveLabel,setLiveLabel]=useState('');
  const [liveDialogOpen,setLiveDialogOpen]=useState(false);
  const [liveLeads,setLiveLeads]=useState(true); // celui qui lance le partage pilote ; celui qui rejoint suit
  // Identité (projet Cloud + e-mail) pour recevoir les invitations « partager l'écran ».
  const [inviteIdentity,setInviteIdentity]=useState<{projectId:string;email:string}|null>(null);
  useEffect(()=>{
    let dead=false;
    const read=async()=>{
      const link=readLink();
      if(!link||!cloudConfigured){if(!dead)setInviteIdentity(null);return;}
      try{
        const {supabase}=await import('./cloud');
        const {data}=await supabase().auth.getSession();
        const email=data.session?.user?.email?.toLowerCase();
        if(dead)return;
        setInviteIdentity(prev=>!email?null:prev&&prev.projectId===link.projectId&&prev.email===email?prev:{projectId:link.projectId,email});
      }catch{/* hors ligne : on réessaie */}
    };
    void read();
    const timer=window.setInterval(()=>void read(),30000);
    return ()=>{dead=true;window.clearInterval(timer);};
  },[]);
  const pendingClientSaveRef=useRef(false);
  useEffect(()=>{
    // Garder le tiroir monté pour l'animation, tout en excluant ses commandes
    // du clavier et du focus lorsqu'il est refermé.
    document.getElementById('nv-workspace-spaces')?.toggleAttribute('inert',!spacesDrawerOpen);
  },[spacesDrawerOpen]);
  const [studioFullscreen,setStudioFullscreen]=useState(false);
  const [studioFallback,setStudioFallback]=useState(false);
  const [leftHidden,setLeftHidden]=useState(()=>readStudioLayout().leftHidden);
  const [rightHidden,setRightHidden]=useState(()=>readStudioLayout().rightHidden);
  const [autoReturn,setAutoReturnState]=useState(()=>{try{return window.localStorage.getItem('nvstudio-auto-return')!=='0';}catch{return true;}});
  const setAutoReturn=(v:boolean)=>{setAutoReturnState(v);try{window.localStorage.setItem('nvstudio-auto-return',v?'1':'0');}catch{/* stockage indisponible */}};
  const [exportDialog,setExportDialog]=useState<{spaceId:string|null;confirmProvisional?:boolean}|null>(null);
  const [pendingSpaceIntent,setPendingSpaceIntent]=useState<{spaceId:string;intent:'share'|'export'}|null>(null);
  const [brandOpen,setBrandOpen]=useState(false);
  const [introPreview,setIntroPreview]=useState(false);
  const [interestOpen,setInterestOpen]=useState(false);
  const [summaryOpen,setSummaryOpen]=useState(false);
  const logoInput=useRef<HTMLInputElement>(null);
  const endIntroPreview=useCallback(()=>setIntroPreview(false),[]);
  const [pickedSceneId,setPickedSceneId]=useState<string|null>(null);
  const [inspectorVw,setInspectorVw]=useState(()=>{try{const v=Number(window.localStorage.getItem('nvstudio-inspector-vw2'));return v>=24&&v<=98?v:54;}catch{return 54;}});
  const setInspectorWidth=(v:number)=>{const n=Math.round(Math.max(24,Math.min(98,v)));setInspectorVw(n);try{window.localStorage.setItem('nvstudio-inspector-vw2',String(n));}catch{/* stockage indisponible */}};
  const startInspectorResize=(e:{preventDefault:()=>void})=>{e.preventDefault();const move=(ev:PointerEvent)=>setInspectorWidth((1-ev.clientX/window.innerWidth)*100);const up=()=>{window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',up);};window.addEventListener('pointermove',move);window.addEventListener('pointerup',up);};
  const [sceneDensity,setSceneDensity]=useState<'compact'|'comfortable'>(()=>readStudioLayout().density);
  const [sceneSearch,setSceneSearch]=useState('');
  const [sceneFilter,setSceneFilter]=useState<SceneFilter>('all');
  useEffect(()=>{
    try{window.localStorage.setItem('nvstudio-sheet-v1','1');window.localStorage.setItem('nvstudio-ui-layout-v1',JSON.stringify({leftHidden,rightHidden,density:sceneDensity}));}
    catch{/* Viewing and editing still work if local preferences cannot be saved. */}
  },[leftHidden,rightHidden,sceneDensity]);
  useEffect(()=>{
    const outside=(event:PointerEvent)=>{
      if(!topMenusRef.current?.contains(event.target as Node))setOpenTopMenu(null);
    };
    const key=(event:KeyboardEvent)=>{
      if(event.key==='Escape'){
        setOpenTopMenu(null);
        setNavigationDrawerOpen(false);
        if(studioFallback){setStudioFallback(false);setStudioFullscreen(false);}
      }
    };
    const changed=()=>{if(document.fullscreenElement!==studioRef.current && !studioFallback)setStudioFullscreen(false);};
    document.addEventListener('pointerdown',outside);
    document.addEventListener('keydown',key);
    document.addEventListener('fullscreenchange',changed);
    return ()=>{
      document.removeEventListener('pointerdown',outside);
      document.removeEventListener('keydown',key);
      document.removeEventListener('fullscreenchange',changed);
    };
  },[studioFallback]);
  async function toggleStudioFullscreen(){
    const root=studioRef.current;
    if(!root)return;
    setOpenTopMenu(null);
    if(studioFullscreen){
      if(document.fullscreenElement===root){
        try{await document.exitFullscreen();}catch{setStatus('Impossible de quitter le plein écran du Studio');}
      }else{setStudioFallback(false);setStudioFullscreen(false);}
      return;
    }
    try{
      if(document.fullscreenElement)await document.exitFullscreen();
      if(!root.requestFullscreen)throw Error('Fullscreen API unavailable');
      await root.requestFullscreen();
      setStudioFallback(false);setStudioFullscreen(true);
    }catch{
      // iOS and other browsers that do not allow the Fullscreen API.
      setStudioFallback(true);setStudioFullscreen(true);
    }
  }
  const [project,setProjectRaw]=useState<StudioProject>(newProject());
  const [recoveryDocument,setRecoveryDocument]=useState(()=>crypto.randomUUID());
  // Une lecture de fichier peut finir après l'ouverture d'une autre visite.
  const mediaVisit=useRef(0);
  const mediaVisitAtRender=mediaVisit.current;
  const invalidateMediaImports=useCallback(()=>{
    mediaVisit.current++;
    pendingMediaPlacement.current=null;
    setMediaPicker(null);setClientVideoPlacement(null);setPhotoFeedback('');
  },[]);
  const recoveryOwner=useRef<string|null>(null);
  const cloudStartup=useRef(0);
  const [recoveryBootOwner,setRecoveryBootOwner]=useState<string|null>(null);
  // Historique Annuler / Rétablir (Ctrl+Z · Ctrl+Maj+Z · Ctrl+Y) : des modifications rapprochées comptent pour une seule action.
  const histRef=useRef<{past:StudioProject[];future:StudioProject[];last:number;ops:number}>({past:[],future:[],last:0,ops:0});
  const [,setHistTick]=useState(0);
  const setProject=useCallback((update:React.SetStateAction<StudioProject>)=>{
    setProjectRaw(prev=>{
      const next=typeof update==='function'?(update as (p:StudioProject)=>StudioProject)(prev):update;
      if(next===prev)return prev;
      const h=histRef.current,now=Date.now();
      if(now-h.last>700||!h.past.length){h.past.push(prev);if(h.past.length>60)h.past.shift();h.ops++;}
      h.last=now;h.future=[];
      return next;
    });
    setHistTick(t=>t+1);
  },[]);
  /** Remplace tout le projet (ouverture, nouveau projet…) : l'historique repart de zéro. */
  const resetProject=useCallback((p:StudioProject)=>{invalidateMediaImports();setRecoveryDocument(crypto.randomUUID());histRef.current={past:[],future:[],last:0,ops:0};setProjectRaw(indexLegacyPointPdfs(p));setHistTick(t=>t+1);},[invalidateMediaImports]);
  const [ready,setReady]=useState(false);
  const [aiAssistantOpen,setAiAssistantOpen]=useState(false);
  const [novaAIConversationOpen,setNovaAIConversationOpen]=useState(false);
  const [novaAIBuilderOpen,setNovaAIBuilderOpen]=useState(false);
  const novaAIFallbackConsentRef=useRef(false); // Consent is volatile; account Auth is independent of the draft.
  useEffect(()=>subscribeNovaAITestDisconnect(()=>{novaAIFallbackConsentRef.current=false;}),[]);
  const novaAIActionRef=useRef<{token:string;documentId:string;sceneId:string;pointId:string;spaceId:string|null;snapshot:StudioProject;next:StudioProject;count:number;plan:NovaAIActionPlan}|null>(null);
  // Bien/client raccroché depuis l'annuaire vers le parcours blanc 8 étapes.
  const [assistantInitial,setAssistantInitial]=useState<{profile:NonNullable<StudioProject['clientProfile']>;visitName?:string;immosphera?:boolean}|undefined>(undefined);
  const [skinsOpen,setSkinsOpen]=useState(false);
  const [agentsOpen,setAgentsOpen]=useState(false);
  /** Détourage en cours : contour (yaw, pitch) tracé sur le panorama autour d'un objet placé devant l'écran incrusté. */
  const [maskDraw,setMaskDraw]=useState<{id:string;points:[number,number][]}|null>(null);
  /** Réglages en grande fenêtre (navigation, réglages, aperçu) ; désactivable pour revenir à l'ancienne colonne. */
  const [wideSheet,setWideSheet]=useState(()=>{try{return window.localStorage.getItem('nvstudio-wide-sheet-v2')==='1';}catch{return false;}});
  const toggleWideSheet=()=>{
    // L'interface complète n'existe pas dans l'Aperçu ni pendant la pose d'un point : on en sort pour qu'elle s'ouvre vraiment.
    if(!wideSheet){setPreview(false);setMode(null);}
    setWideSheet(v=>{const n=!v;try{window.localStorage.setItem('nvstudio-wide-sheet-v2',n?'1':'0');}catch{/* préférence non mémorisée */}return n;});
  };
  const [vrMenuOpen,setVrMenuOpen]=useState(false);
  const [informationEdit,setInformationEdit]=useState<{sceneId:string;pointId:string}|null>(null);
  const [publishConfirm,setPublishConfirm]=useState(false);
  const [publishReport,setPublishReport]=useState<{ok:boolean;text:string}[]|null>(null);
  useEffect(()=>{if(!publishConfirm)return;document.querySelector<HTMLButtonElement>('.nv-publish-warning button')?.focus();
    const close=(event:KeyboardEvent)=>{if(event.key==='Escape')setPublishConfirm(false);
      if(event.key==='Tab'){const buttons=[...document.querySelectorAll<HTMLButtonElement>('.nv-publish-warning button')];const first=buttons[0],last=buttons[buttons.length-1];if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus()}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus()}}
    };document.addEventListener('keydown',close);return ()=>document.removeEventListener('keydown',close);
  },[publishConfirm]);
  const creationPrompted=useRef(false);
  const [savingManually,setSavingManually]=useState(false);
  const [updateAvailable,setUpdateAvailable]=useState(false);
  const [changelogOpen,setChangelogOpen]=useState(false);
  const [updateSnoozeUntil,setUpdateSnoozeUntil]=useState(0);   // « Plus tard » : la bannière revient après quelques minutes
  const updateReloadApproved=useRef(false);
  const [releaseApplying,setReleaseApplying]=useState(false);
  const releaseApplyingRef=useRef(false);
  // Ne jamais recharger automatiquement : les projets Cloud sont sauvegardés
  // volontairement à la disquette. La détection est uniquement informative.
  useEffect(()=>{
    let stopped=false;
    let checking=false;
    const checkUpdate=async()=>{
      if(stopped||checking||document.visibilityState==='hidden')return;
      checking=true;
      try{
        const response=await fetch('/version.json?check='+Date.now(),{
          cache:'no-store',headers:{Accept:'application/json'}
        });
        if(!response.ok)return;
        const payload:unknown=await response.json();
        if(!payload||typeof payload!=='object'||!('buildTime' in payload))return;
        const remote=(payload as {buildTime:unknown}).buildTime;
        if(typeof remote!=='string')return;
        const publishedAt=Date.parse(remote);
        const openedAt=Date.parse(__NV_BUILD_TIME__);
        if(!stopped&&Number.isFinite(publishedAt)&&Number.isFinite(openedAt)&&publishedAt>openedAt){
          setUpdateAvailable(true);
        }
      }catch{/* Hors ligne ou publication en cours : nouvel essai plus tard. */}
      finally{checking=false;}
    };
    void checkUpdate();
    const interval=window.setInterval(()=>void checkUpdate(),30_000);
    // Fichier de l'ancienne version supprimé après un déploiement : la mise à jour est alors nécessaire.
    const onPreloadError=()=>setUpdateAvailable(true);
    window.addEventListener('vite:preloadError',onPreloadError);
    const onFocus=()=>{void checkUpdate();};
    const onVisibility=()=>{if(document.visibilityState==='visible')void checkUpdate();};
    window.addEventListener('focus',onFocus);
    window.addEventListener('online',onFocus);
    document.addEventListener('visibilitychange',onVisibility);
    return ()=>{
      stopped=true;window.clearInterval(interval);
      window.removeEventListener('focus',onFocus);
      window.removeEventListener('online',onFocus);
      document.removeEventListener('visibilitychange',onVisibility);
      window.removeEventListener('vite:preloadError',onPreloadError);
    };
  },[]);
  // Dernière position (panorama + vue) mémorisée en continu : une mise à jour OU un simple rafraîchissement ramène au même endroit.
  function rememberPosition(){
    if(!activeId)return;
    try{const cam=cameraRef.current;if(cam.sceneId!==activeId)return;localStorage.setItem(atelierStorageName('nvstudio-resume'),JSON.stringify({projectName:projectRef.current.name,sceneId:activeId,spaceId:activeSpaceId,yaw:cam.yaw,pitch:cam.pitch,zoom:cam.zoom,at:Date.now()}));}catch{/* stockage indisponible */}
  }
  async function reloadToLatestVersion(){
    if(savingManually||savingRef.current){
      setStatus('Sauvegarde en cours : actualise NovaStudio une fois terminée.');
      return;
    }
    if(hasUnsavedWork&&readLink()&&!localDraftAllowed()){
      setStatus('Cloud seulement : enregistre d’abord avec la disquette, puis actualise (aucune copie locale n’est gardée).');
      return;
    }
    if(hasUnsavedWork&&!recovery.isProtected(projectRef.current,recoveryDocument)&&!await recovery.checkpoint()){
      setStatus('Actualisation suspendue : le brouillon local n’a pas pu être écrit. Enregistre ou télécharge ton projet avant de réessayer.');
      return;
    }
    updateReloadApproved.current=true;
    // On mémorise où l'on était : après la mise à jour, on revient dans le même panorama (même vue), pas au début de la visite.
    rememberPosition();
    // La reprise caméra ne doit se produire QUE lors d'une mise à jour demandée,
    // jamais pendant l'ouverture normale d'un autre projet ni au rechargement d'une visite.
    try{sessionStorage.setItem('nvstudio-update-resume','1');}catch{/* mode privé */}
    window.location.reload();
  }
  const [activeId,setActiveId]=useState('');
  const [staging,setStaging]=useState<{sceneId:string;id:StagingStyle}>();
  const [nightSceneId,setNightSceneId]=useState<string|null>(null);
  const [infoLanguage,setInfoLanguage]=useState<StudioLanguage>('fr');
  const visitorPrefs=useVisitorPrefs();
  const [settingsOpen,setSettingsOpen]=useState(false);
  const [floorPlanOpen,setFloorPlanOpen]=useState(false);
  const [photoGalleryId,setPhotoGalleryId]=useState<string|null>(null);
  const [panoModalId,setPanoModalId]=useState<string|null>(null);
  const [panoModalFocusName,setPanoModalFocusName]=useState(false);
  const openPanoModal=(id:string,focusName=false)=>{setPanoModalFocusName(focusName);setPanoModalId(id);};
  const [panoSection,setPanoSection]=useState('gallery');
  const [comparisonFocus,setComparisonFocus]=useState(0);
  const [flightDraw,setFlightDraw]=useState<{sceneId:string;kind:FlightKind}|null>(null);
  const [panoNightPreview,setPanoNightPreview]=useState(false);
  const panoViewRef=useRef<{id:string;yaw:number;pitch:number;zoom:number}|null>(null);
  const sphereImage=(id:string)=>projectRef.current.scenes.find(sc=>sc.id===id)?.dataUrl;
  // Option « Libellé sous les sphères » (onglet Panoramas) : nom du panorama de destination affiché sous chaque sphère.
  const sphereNames=sphereNamesMemo(sphereNamesFor(project.sphereLabels,project.scenes));
  const editableBurger=project.settingsBurger?.enabled?project.settingsBurger:null;
  const settingsIconSrc=!editableBurger&&project.icons.find(i=>i.id===(project.settingsIconId??project.settingsHoverIconId??project.settingsPressedIconId))?.dataUrl;
  const [activeSpaceId,setActiveSpaceId]=useState<string|null>(null);
  async function toggleLive(){
    if(liveProjectId){setLiveProjectId(null);return;}
    const link=readLink();
    if(!link){setStatus('Écran partagé : ouvre d’abord le projet depuis le Cloud (bouton Cloud), comme la personne avec qui tu travailles.');return;}
    try{
      const {supabase}=await import('./cloud');
      const {data:{session}}=await supabase().auth.getSession();
      const email=session?.user?.email??'';
      setLiveLabel((email.split('@')[0]||'Invité').slice(0,24));
      setLiveProjectId(link.projectId);
    }catch(e){setStatus('Écran partagé indisponible : '+(e instanceof Error?e.message:String(e)));}
  }
  /** Démarre l'écran partagé et invite les personnes choisies. */
  async function startLiveWith(emails:string[],asLeader=true){
    setLiveDialogOpen(false);
    const link=readLink();
    if(!link){setStatus('Écran partagé : ouvre d’abord le projet depuis le Cloud (bouton Cloud), comme la personne avec qui tu travailles.');return;}
    try{
      const {supabase}=await import('./cloud');
      const {data:{session}}=await supabase().auth.getSession();
      const email=(session?.user?.email??'').toLowerCase();
      const label=(email.split('@')[0]||'Invité').slice(0,24);
      setLiveLabel(label);setLiveLeads(asLeader);setLiveProjectId(link.projectId);
      if(emails.length){
        await sendLiveInvite(link.projectId,label,email,emails);
        setStatus('Invitation envoyée à '+emails.map(e=>e.split('@')[0]).join(', ')+' : elle apparaît dans son NovaStudio ouvert sur ce projet.');
      }
    }catch(e){setStatus('Écran partagé indisponible : '+(e instanceof Error?e.message:String(e)));}
  }
  const [spaceManagerOpen,setSpaceManagerOpen]=useState(false);
  const [spaceDuplicationId,setSpaceDuplicationId]=useState<string|null>(null);
  const [editingSpaceId,setEditingSpaceId]=useState<string|null>(null);
  const [editingSpaceName,setEditingSpaceName]=useState('');
  const cancelSpaceEditRef=useRef(false);
  const [selectedId,setSelectedId]=useState('');
  useEffect(()=>{if(maskDraw&&maskDraw.id!==selectedId)setMaskDraw(null);},[selectedId,maskDraw]);
  const [selectedBarId,setSelectedBarId]=useState('');
  const [barGalleryTab,setBarGalleryTab]=useState<BarGalleryTab>('spaces');
  const [panel,setPanel]=useState<PanelTab>('points');
  // Préférence d'affichage propre à ce navigateur, jamais enregistrée dans les visites.
  const [galleryVerticalOffset,setGalleryVerticalOffset]=useState(()=>{
    try{return Math.max(0,Math.min(260,Number(localStorage.getItem('nvstudio-gallery-offset')||0)||0));}
    catch{return 0;}
  });
  const galleryDragStart=useRef<{y:number;offset:number}|null>(null);
  useEffect(()=>{
    try{localStorage.setItem('nvstudio-gallery-offset',String(galleryVerticalOffset));}catch{/* Préférence facultative */}
  },[galleryVerticalOffset]);
  function beginGalleryVerticalDrag(e:React.PointerEvent<HTMLButtonElement>){
    if(e.button!==0)return;
    galleryDragStart.current={y:e.clientY,offset:galleryVerticalOffset};
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function moveGalleryVerticalDrag(e:React.PointerEvent<HTMLButtonElement>){
    const start=galleryDragStart.current;
    if(!start)return;
    setGalleryVerticalOffset(Math.max(0,Math.min(260,Math.round(start.offset+e.clientY-start.y))));
  }
  function endGalleryVerticalDrag(){galleryDragStart.current=null;}
  const [mode,setMode]=useState<EditMode>(null);
  const [pointSearch,setPointSearch]=useState('');
  const [pointSection,setPointSection]=useState<string|null>(null);
  const [pointDetail,setPointDetail]=useState<string|null>(null);
  const [pointFilter,setPointFilter]=useState<Hotspot['type']|'all'>('all');
  // Assistant de navigation en chaîne : état temporaire, aucun enregistrement automatique.
  const [autoNavigation,setAutoNavigation]=useState(false);
  // Parcours guidé (Auto) : suit l'ordre des panoramas. 'forward' = poser la flèche vers le suivant, 'back' = demi-tour puis valider le retour.
  const [guide,setGuide]=useState<{phase:'forward'|'back';prevId?:string;fwdYaw:number;fwdPitch:number}|null>(null);
  // Retour au panorama en cours d'édition après une mise à jour de l'application
  const rememberRef=useRef(rememberPosition);rememberRef.current=rememberPosition;
  useEffect(()=>{if(ready)rememberRef.current();},[activeId,activeSpaceId,ready]);
  useEffect(()=>{
    const save=()=>rememberRef.current();
    const vis=()=>{if(document.visibilityState==='hidden')save();};
    window.addEventListener('pagehide',save);document.addEventListener('visibilitychange',vis);
    const t=window.setInterval(save,8000);
    return ()=>{window.removeEventListener('pagehide',save);document.removeEventListener('visibilitychange',vis);window.clearInterval(t);};
  },[]);
  const resumeDone=useRef(false);
  useEffect(()=>{
    if(!ready||resumeDone.current)return;
    resumeDone.current=true;
    let explicitUpdate=false;
    try{explicitUpdate=sessionStorage.getItem('nvstudio-update-resume')==='1';sessionStorage.removeItem('nvstudio-update-resume');}catch{/* stockage indisponible */}
    if(!explicitUpdate)return;
    let saved:{projectName?:string;sceneId?:string;spaceId?:string|null;yaw?:number;pitch?:number;zoom?:number;at?:number}|null=null;
    try{saved=JSON.parse(localStorage.getItem(atelierStorageName('nvstudio-resume'))||'null');}catch{saved=null;}
    if(!saved||saved.projectName!==projectRef.current.name||!saved.sceneId||Date.now()-(saved.at??0)>10*60_000)return;
    const sceneId=saved.sceneId;
    if(!projectRef.current.scenes.some(sc=>sc.id===sceneId))return;
    const spaceId=saved.spaceId&&(projectRef.current.spaces??[]).some(sp=>sp.id===saved!.spaceId&&sp.sceneIds.includes(sceneId))?saved.spaceId:null;
    setActiveSpaceId(spaceId);setActiveId(sceneId);setSelectedId('');
    if(Number.isFinite(saved.yaw)&&Number.isFinite(saved.pitch)&&Number.isFinite(saved.zoom)){
      const v={yaw:saved.yaw!,pitch:saved.pitch!,zoom:saved.zoom!};
      window.setTimeout(()=>{
        // N'écrase pas une nouvelle vue si l'utilisateur a changé de panorama entre-temps.
        if(cameraRef.current.sceneId===sceneId)setTurnRequest({n:Date.now(),yaw:v.yaw,pitch:v.pitch,zoom:v.zoom,fast:true});
      },1400);
    }
    setStatus('Mise à jour appliquée · vue de travail restaurée sans modifier les vues enregistrées');
  },[ready]); // eslint-disable-line react-hooks/exhaustive-deps
  const [turnRequest,setTurnRequest]=useState<{n:number;yaw:number;pitch:number;zoom?:number;fast?:boolean}|null>(null);
  const [preview,setPreview]=useState(false);
  const [previewDevice,setPreviewDevice]=useState<PreviewDevice>('desktop');
  useEffect(()=>{if(preview||panel!=='panoramas')setPanoModalId(null);},[preview,panel]);

  const [clientVideoPlacement,setClientVideoPlacement]=useState<(ImportedClientVideo&{sceneId:string})|null>(null);
  useEffect(()=>{
    if(mode!=='video'||preview||clientVideoPlacement?.sceneId!==activeId)setClientVideoPlacement(null);
  },[mode,preview,activeId,clientVideoPlacement?.sceneId]);
  const [status,setStatus]=useState('Initialisation…');
  const [mediaRestore,setMediaRestore]=useState<{label:string;counts?:ProgressCounts}|null>(null);
  const [bootOpeningPreview,setBootOpeningPreview]=useState<OpeningPreview|null>(null);
  // Notification visible : chaque message d'état s'affiche quelques secondes (les messages importants gardent leur bandeau).
  const [toast,setToast]=useState<{text:string;error:boolean}|null>(null);
  useEffect(()=>{
    if(!status||status==='Initialisation…'||status==='Prêt')return;
    if(/^(Enregistré dans le Cloud|Échec|Sauvegardé|Publication|Cloud déconnecté)/.test(status))return; // déjà affiché par le bandeau persistant
    setToast({text:status,error:/^(Impossible|Erreur|Échec|Cloud déconnecté|Format|Fichier|Panorama nuit :)/.test(status)});
    const t=window.setTimeout(()=>setToast(null),status.length>90?7000:4200);
    return ()=>window.clearTimeout(t);
  },[status]);
  const [help,setHelp]=useState(false);
  const [info,setInfo]=useState<Hotspot|null>(null);
  const [frame,setFrame]=useState<(EmbedFrame&{barInfo?:BottomBarItem})|null>(null);
  const [embedSound,setEmbedSound]=useState(false); // la page intégrée ouverte joue un son
  const [pointPdfModal,setPointPdfModal]=useState<{pdf:PointPdf;title:string}|null>(null);
  const [imageZoom,setImageZoom]=useState<Hotspot|null>(null);
  const [zoomFrom,setZoomFrom]=useState<ZoomOrigin|null>(null);
  const [videoZoom,setVideoZoom]=useState<Hotspot|null>(null);
  const [introVisible,setIntroVisible]=useState(false);
  const [introEnding,setIntroEnding]=useState(false);
  const [exporting,setExporting]=useState(false);
  const [cloudOpen,setCloudOpen]=useState(false);
  const [saveWarning,setSaveWarning]=useState<string|null>(null);
  const [authNotice,setAuthNotice]=useState<string|null>(null);
  /** Alerte « médias Cloud introuvables » masquée par l'utilisateur (signature = liste des références manquantes ; elle réapparaît si la liste change ou à la prochaine ouverture). */
  const [missingDismissed,setMissingDismissed]=useState('');
  const [recoveryPw,setRecoveryPw]=useState(false);
  useEffect(()=>{
    if(!cloudConfigured)return;
    const {data:sub}=supabase().auth.onAuthStateChange(e=>{if(e==='PASSWORD_RECOVERY')setRecoveryPw(true);});
    return ()=>sub.subscription.unsubscribe();
  },[]);
  // Lien de confirmation « à bouton » : ?token_hash=…&type=… (le jeton n'est consommé qu'au clic).
  const [emailLink,setEmailLink]=useState<{tokenHash:string;type:string;busy:boolean;error:string;done:boolean}|null>(()=>{
    const q=new URLSearchParams(window.location.search);
    const tokenHash=q.get('token_hash'),type=q.get('type');
    return tokenHash&&type&&(!isolatedTestBuild||['magiclink','email'].includes(type))?{tokenHash,type,busy:false,error:'',done:false}:null;
  });
  useEffect(()=>{
    if(!isolatedTestBuild)return;
    const hash=new URLSearchParams(window.location.hash.replace(/^#/,''));
    const query=new URLSearchParams(window.location.search);
    if(hash.has('access_token')||query.has('code'))void startNovaAITestAuth().then(()=>setNovaAIConversationOpen(true));
  },[]);
  useEffect(()=>{
    // Retour d'un lien reçu par e-mail (connexion / confirmation) : Supabase ajoute l'erreur dans l'adresse.
    const params=new URLSearchParams(window.location.hash.replace(/^#/,''));
    const code=params.get('error_code')??params.get('error');
    if(!code)return;
    setAuthNotice(code==='otp_expired'?'Le lien reçu par e-mail a expiré ou a déjà été utilisé.':
      (params.get('error_description')??'La connexion par lien a échoué.').replace(/\+/g,' '));
    window.history.replaceState(null,'',window.location.pathname+window.location.search);
  },[]);
  const [shareOpen,setShareOpen]=useState(false);
  // Écran unique « Partage » (étape 5) : bloc mis en avant à l'ouverture (raccourcis) et bascule vers l'ancienne fenêtre.
  const [shareFocus,setShareFocus]=useState<ShareScreenFocus|null>(null);
  const [shareLegacy,setShareLegacy]=useState(false);
  const [shareAccessTick,setShareAccessTick]=useState(0);
  const [clientOpen,setClientOpen]=useState(false);
  const [privateOpen,setPrivateOpen]=useState(false);
  const [photoFeedback,setPhotoFeedback]=useState('');
  const videoInput=useRef<HTMLInputElement>(null);
  const audioInput=useRef<HTMLInputElement>(null);
  const upload=useRef<HTMLInputElement>(null);
  const replacementPanoramasInput=useRef<HTMLInputElement>(null);
  const galleryImportInput=useRef<HTMLInputElement>(null);
  const galleryImportTarget=useRef<string|null>(null);
  const projectInput=useRef<HTMLInputElement>(null);
  const placedMediaInput=useRef<HTMLInputElement>(null);
  const pendingMediaPlacement=useRef<{sceneId:string;hotspotId:string;type:'image'|'video'}|null>(null);
  // Choix d'un média : la bibliothèque (déjà utilisés) s'ouvre d'abord ; l'import depuis l'ordinateur reste facultatif.
  const [mediaPicker,setMediaPicker]=useState<{sceneId:string;hotspotId:string;type:'image'|'video';fresh:boolean}|null>(null);
  useEffect(()=>{
    const input=placedMediaInput.current;if(!input)return;
    // Sélecteur du système annulé : on reste sur la bibliothèque, rien n'est supprimé.
    const cancel=()=>{pendingMediaPlacement.current=null;setStatus('Import annulé : choisis un média déjà utilisé, ou réessaie.');};
    input.addEventListener('cancel',cancel);return ()=>input.removeEventListener('cancel',cancel);
  },[]);

  const iconInput=useRef<HTMLInputElement>(null);
  const replaceIconInput=useRef<HTMLInputElement>(null);
  const replacingIconId=useRef<string|null>(null);
  const stateIconInput=useRef<HTMLInputElement>(null);
  const stateTarget=useRef<((id:string|undefined)=>void)|null>(null);
  const [libraryFor,setLibraryFor]=useState<string|null>(null);
  const [iconDraft,setIconDraft]=useState<import('./generalIconDesign').GeneralIconDesign|null>(null);
  const [iconSection,setIconSection]=useState<'general'|'packs'|'bar'|'points'|'close'|'sound'|'settings'|'spheres'|'glossy'>('general');
  const [galleryOpen,setGalleryOpen]=useState<string|null>(null);
  const [pointGalleryId,setPointGalleryId]=useState<string|null>(null);   // point Information portant une galerie de panoramas
  const sortBusy=useRef(false);
  // Vue d'arrivée PAR FLÈCHE : on retient par quelle flèche on est arrivé dans le panorama affiché.
  const [arrivedVia,setArrivedVia]=useState<{sceneId:string;hotspotId:string;fromSceneId:string}|null>(null);
  const nextArrivalRef=useRef<{sceneId:string;yaw:number;pitch:number;zoom:number}|null>(null);
  const scenesRef=useRef<HTMLDivElement>(null);
  useEffect(()=>{if(!preview)setGalleryOpen(null);},[preview]);
  const suppressClick=useRef(false);
  const viewAreaRef=useRef<HTMLDivElement>(null);
  const [creationFullscreen,setCreationFullscreen]=useState(false);
  const [fullscreenGalleryOpen,setFullscreenGalleryOpen]=useState(false);
  const [hoveredGallerySceneId,setHoveredGallerySceneId]=useState<string|null>(null);
  const [fullscreenSelectedDestinationId,setFullscreenSelectedDestinationId]=useState<string|null>(null);
  const galleryHoverTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const scheduleGalleryHover=(id:string)=>{
    if(galleryHoverTimer.current)clearTimeout(galleryHoverTimer.current);
    galleryHoverTimer.current=setTimeout(()=>setHoveredGallerySceneId(id),110);
  };
  const dismissGalleryHover=(delay=230)=>{
    if(galleryHoverTimer.current)clearTimeout(galleryHoverTimer.current);
    galleryHoverTimer.current=setTimeout(()=>setHoveredGallerySceneId(null),delay);
  };
  useEffect(()=>()=>{if(galleryHoverTimer.current)clearTimeout(galleryHoverTimer.current);},[]);
  useEffect(()=>{if(!fullscreenGalleryOpen){setHoveredGallerySceneId(null);setFullscreenSelectedDestinationId(null);}},[fullscreenGalleryOpen]);
  const [fullscreenToolsOpen,setFullscreenToolsOpen]=useState(false);
  const [navigationPickerOpen,setNavigationPickerOpen]=useState(false);
  const [navigationPickerHover,setNavigationPickerHover]=useState<string|null>(null);
  const [navigationPickerPreviewId,setNavigationPickerPreviewId]=useState<string|null>(null);
  const [navigationPickerSearch,setNavigationPickerSearch]=useState('');
  const [classicDestinationOpen,setClassicDestinationOpen]=useState(false);
  const [classicDestinationPreviewId,setClassicDestinationPreviewId]=useState<string|null>(null);
  const [classicDestinationTab,setClassicDestinationTab]=useState<'panorama'|'space'>('panorama');
  const [classicDestinationSpaceId,setClassicDestinationSpaceId]=useState<string|null>(null);
  const [galleryPreviewSceneId,setGalleryPreviewSceneId]=useState<string|null>(null);
  const [navigationDraft,setNavigationDraft]=useState<{
    sourceId:string;targetId:string;sourceYaw:number;sourcePitch:number;existingPointId?:string;
  }|null>(null);
  const [destinationEditId,setDestinationEditId]=useState<string|null>(null);
  const [galleryPreviewPinned,setGalleryPreviewPinned]=useState(false);
  const sidePreviewTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const hoverSidePreview=(id:string)=>{if(galleryPreviewPinned)return;if(sidePreviewTimer.current)clearTimeout(sidePreviewTimer.current);sidePreviewTimer.current=setTimeout(()=>setGalleryPreviewSceneId(id),180);};
  const leaveSidePreview=()=>{if(sidePreviewTimer.current)clearTimeout(sidePreviewTimer.current);if(!galleryPreviewPinned)sidePreviewTimer.current=setTimeout(()=>setGalleryPreviewSceneId(null),330);};
  useEffect(()=>()=>{if(sidePreviewTimer.current)clearTimeout(sidePreviewTimer.current);},[]);
  const [classicDestinationSearch,setClassicDestinationSearch]=useState('');
  const destinationListRef=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(!classicDestinationOpen||!classicDestinationPreviewId)return;
    const list=destinationListRef.current;
    if(!list)return;
    const selected=Array.from(list.querySelectorAll<HTMLButtonElement>('[data-destination-scene]'))
      .find(button=>button.dataset.destinationScene===classicDestinationPreviewId);
    if(!selected)return;
    const viewport=list.getBoundingClientRect(),item=selected.getBoundingClientRect();
    if(item.top<viewport.top||item.bottom>viewport.bottom){
      list.scrollBy({top:item.top-viewport.top-(viewport.height-item.height)/2,behavior:'smooth'});
    }
  },[classicDestinationOpen,classicDestinationPreviewId,classicDestinationSearch]);
  const [fullscreenCommandDrawerOpen,setFullscreenCommandDrawerOpen]=useState(false);
  const [quickLinkMode,setQuickLinkMode]=useState(true);
  const [toolsMenuOpen,setToolsMenuOpen]=useState(false);
  const [toolSearch,setToolSearch]=useState('');
  const desktopToolsDialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const dialog=desktopToolsDialog.current;
    if(!dialog)return;
    const show=toolsMenuOpen&&!creationFullscreen;
    if(show){
      dialog.classList.remove('is-closing');
      if(!dialog.open)dialog.show();
      return;
    }
    if(!dialog.open)return;
    // Fermeture « tiroir » (2026-12-14) : la fenêtre remonte avant d'être fermée
    // pour de vrai, sauf si l'utilisateur préfère les mouvements réduits.
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){dialog.close();return;}
    dialog.classList.add('is-closing');
    const timer=window.setTimeout(()=>{dialog.classList.remove('is-closing');if(dialog.open)dialog.close();},320);
    return ()=>{window.clearTimeout(timer);};
  },[toolsMenuOpen,creationFullscreen]);

  // « Retour » : quand une fenêtre s'ouvre depuis le rideau d'outils ou le menu Partager, la croix ramène à ce rideau / menu.
  const returnTo=useRef<'tools'|'share'|null>(null);
  function backFrom(){const r=returnTo.current;returnTo.current=null;if(r==='tools')setToolsMenuOpen(true);else if(r==='share')setShareMenuOpen(true);}
  function leaveTools(){returnTo.current=null;setToolsMenuOpen(false);}
  function leaveShare(){returnTo.current='share';setShareMenuOpen(false);}
  // Écran unique « Partage » : point d'entrée par défaut du partage (menus, tuiles, Paramètres).
  function openShare(focusTo:ShareScreenFocus|null=null){
    if(atelierRequested){setStatus('Atelier isolé : partage et publication désactivés.');return;}
    const snapshot=projectRef.current;
    if(isolatedTestBuild&&pendingNovaAICall(snapshot)){setCheckOpen(true);setStatus('Renseigne le numéro du bouton Appel NovaAI avant le partage.');return;}
    if(isolatedTestBuild&&pendingNovaAINavigation(snapshot)>0){
      const scope=(snapshot.spaces??[]).find(s=>s.id===activeSpaceId)??null;
      if(pendingNovaAINavigation(projectForSpaceExport(snapshot,scope,true))>0){
        setCheckOpen(true);setStatus('Vérifie les liaisons provisoires NovaAI avant tout partage. Le ZIP brouillon reste disponible.');return;
      }
    }
    setShareFocus(focusTo);setShareLegacy(false);setShareOpen(true);
  }
  async function shareFromPreview(){
    // The existing share screen is outside the panorama's fullscreen element.
    if(document.fullscreenElement===viewAreaRef.current&&document.fullscreenElement){
      try{await document.exitFullscreen();}
      catch{setStatus('Quitte le plein écran pour ouvrir le partage.');return;}
    }else if(creationFullscreenFallback){
      creationFallbackRef.current=false;
      setCreationFullscreenFallback(false);
      setCreationFullscreen(false);
    }
    returnTo.current=null;
    openShare('permanent');
  }
  function closeShare(){setShareOpen(false);setShareLegacy(false);setShareFocus(null);backFrom();}
  const [notesOpen,setNotesOpen]=useState(false);
  // Le rideau des outils descend TOUJOURS jusqu'à la ligne du haut de la barre du bas (ou du pied de page si elle est absente), quelle que soit la vue ou son contenu.
  useEffect(()=>{
    if(!toolsMenuOpen)return;
    const fit=()=>{
      // En plein écran de création, l'en-tête et le dock du mode fenêtré sont
      // hors de l'élément plein écran : leurs rectangles donnent une hauteur
      // trop courte et le rideau Outils ne se déploie pas jusqu'en bas.
      // Le rideau part sous la barre du haut du plein écran (10 + 44 + 10 px)
      // et descend jusqu'à 20 px du bas de l'écran.
      if(creationFullscreen){
        document.documentElement.style.setProperty('--nv-curtain-max',Math.max(160,Math.floor(window.innerHeight-84))+'px');
        return;
      }
      const top=document.querySelector('.topbar')?.getBoundingClientRect().bottom??0;
      const bar=document.querySelector('.nv-sortable-toolbar,.nv-dock');
      const barTop=bar&&bar.getClientRects().length?bar.getBoundingClientRect().top:null;
      const limit=barTop??document.querySelector('.nv-app-footer')?.getBoundingClientRect().top??window.innerHeight;
      document.documentElement.style.setProperty('--nv-curtain-max',Math.max(160,Math.floor(limit-top))+'px');
    };
    fit();const t=window.setTimeout(fit,450);window.addEventListener('resize',fit);
    document.addEventListener('fullscreenchange',fit);
    return ()=>{window.clearTimeout(t);window.removeEventListener('resize',fit);document.removeEventListener('fullscreenchange',fit);};
  },[toolsMenuOpen,creationFullscreen]);
  const [hubOpen,setHubOpen]=useState<Record<string,string|null>>({});
  const [barV2,setBarV2Raw]=useState(()=>{try{return localStorage.getItem('nvstudio-bar-ui-v2')==='1';}catch{return false;}});
  const setBarV2=(on:boolean)=>{setBarV2Raw(on);try{localStorage.setItem('nvstudio-bar-ui-v2',on?'1':'0');}catch{/* préférence non enregistrée */}};
  // Panneau fusionné « Barre et icônes » (maquette validée par Sylvain le 2026-12-20) : entrée par défaut du flux barre/icônes ; les anciens écrans séparés restent atteignables via la bascule.
  const [barFused,setBarFused]=useState(true);
  const [pointPaletteOpen,setPointPaletteOpen]=useState(false);
  const [panelBack,setPanelBack]=useState<{panel:PanelTab;hub:Record<string,string|null>;barId:string;pointId:string}|null>(null);
  const prevPanelRef=useRef<PanelTab>('points');
  const [toolSettings,setToolSettings]=useState<'navigation'|'information'|'lien'|'image'|'video'>('navigation');
  // Sélection multiple d'espaces : partager avec des membres, envoyer vers un autre projet
  const [spaceSelectMode,setSpaceSelectMode]=useState(false);
  const [spaceSelection,setSpaceSelection]=useState<Set<string>>(new Set());
  const [spaceAction,setSpaceAction]=useState<'share'|'transfer'|null>(null);
  const spaceImportInput=useRef<HTMLInputElement>(null);
  const spacePanoramasInput=useRef<HTMLInputElement>(null);
  const spacePanoramasTarget=useRef<string|null>(null);
  const [shareMenuOpen,setShareMenuOpen]=useState(false);
  const [bellOpen,setBellOpen]=useState(false);
  const [bellTab,setBellTab]=useState<'notifs'|'comments'>('notifs');
  const bellRef=useRef<HTMLDivElement>(null);
  const bellTrigger=useRef<HTMLButtonElement>(null);
  const bellPanel=useRef<HTMLDivElement>(null);
  function closeBellAndFocus(){setBellOpen(false);bellTrigger.current?.focus({preventScroll:true});}
  useEffect(()=>{
    bellPanel.current?.toggleAttribute('inert',!bellOpen);
    if(!bellOpen)return;
    const topbar=bellRef.current?.closest('.nv-topbar-v3');
    const align=()=>{if(topbar)bellPanel.current?.style.setProperty('--nv-bell-top',topbar.getBoundingClientRect().bottom+'px');};
    const observer=topbar?new ResizeObserver(align):null;
    if(topbar){align();observer?.observe(topbar);window.addEventListener('resize',align);}
    bellPanel.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus({preventScroll:true});
    const outside=(e:PointerEvent)=>{if(!bellRef.current?.contains(e.target as Node))setBellOpen(false);};
    const esc=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!e.defaultPrevented){e.preventDefault();closeBellAndFocus();}};
    document.addEventListener('pointerdown',outside);document.addEventListener('keydown',esc);
    return ()=>{observer?.disconnect();window.removeEventListener('resize',align);document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',esc);};
  },[bellOpen]);
  const shareMenuRef=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(!shareMenuOpen)return;
    const outside=(e:PointerEvent)=>{if(!shareMenuRef.current?.contains(e.target as Node))setShareMenuOpen(false);};
    const esc=(e:KeyboardEvent)=>{if(e.key==='Escape')setShareMenuOpen(false);};
    document.addEventListener('pointerdown',outside);document.addEventListener('keydown',esc);
    return ()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',esc);};
  },[shareMenuOpen]);
  /** Choisir des espaces (affiche la barre des espaces avec les cases), puis lancer l'action voulue. */
  function startSpaceAction(action?:'share'|'transfer'){
    setShareMenuOpen(false);
    setSpacesDrawerOpen(true);setSpaceSelectMode(true);
    if(action&&spaceSelection.size>0){setSpaceAction(action);return;}
    setStatus(action?'Coche les espaces à '+(action==='share'?'partager':'envoyer')+', puis clique sur « '+(action==='share'?'Partager avec un membre…':'Envoyer vers un autre projet…')+' » dans la barre qui s’affiche.':'Coche les espaces voulus : les actions apparaissent dans la barre sous les espaces.');
  }
  const selectedSpaces=(project.spaces??[]).filter(space=>spaceSelection.has(space.id));
  const toggleSpacePick=(id:string)=>setSpaceSelection(cur=>{const n=new Set(cur);if(n.has(id))n.delete(id);else n.add(id);return n;});
  async function importSpacesFile(file?:File){
    if(!file)return;
    if(file.size>480*1024*1024){
      setStatus('Ce fichier pèse '+Math.round(file.size/1048576)+' Mo : le navigateur ne peut pas le lire (limite ≈ 500 Mo). Dans le projet d’origine, utilise « Envoyer des espaces vers un autre projet » → « Envoyer directement ».');
      if(spaceImportInput.current)spaceImportInput.current.value='';
      return;
    }
    try{
      setStatus('Lecture du fichier d’espaces…');
      const raw=await readProjectFile(file,pct=>setStatus('Lecture du fichier d’espaces… '+pct+' %'));
      const result=mergeImportedSpaces(project,raw);
      setProject(result.project);
      setStatus(result.spaces+' espace'+(result.spaces>1?'s':'')+' importé'+(result.spaces>1?'s':'')+' ('+result.scenes+' nouveau'+(result.scenes>1?'x':'')+' panorama'+(result.scenes>1?'s':'')+'). Enregistre avec la disquette.');
    }catch(e){setStatus('Import des espaces impossible : '+(e instanceof Error?e.message:String(e)));}
    finally{if(spaceImportInput.current)spaceImportInput.current.value='';}
  }
  const [shotImage,setShotImage]=useState<{image:string;defaultTo?:string}|null>(null);
  /** Capture annotée : photo de l'écran à l'instant T, à entourer / commenter puis envoyer à un collègue. */
  async function takeShot(){
    setToolsMenuOpen(false);
    if(creationFullscreen)await toggleCreationFullscreen();
    try{
      await new Promise(resolve=>window.setTimeout(resolve,150));
      setShotImage({image:await captureScreen()});
    }catch(e){
      setStatus(e instanceof DOMException&&e.name==='NotAllowedError'?'Capture annulée.':'Capture impossible : '+(e instanceof Error?e.message:String(e)));
    }
  }
  async function sendShot(to:string[],comment:string,image:string){
    const link=readLink();
    if(!inviteIdentity||!link)throw new Error('ouvre le projet depuis le Cloud et connecte-toi.');
    await sendLiveShot(link.projectId,inviteIdentity.email.split('@')[0].slice(0,24),inviteIdentity.email,to,comment,image);
    setStatus('Capture envoyée à '+to.map(e=>e.split('@')[0]).join(', ')+'. Elle apparaît dans son NovaStudio s’il est ouvert sur ce projet.');
  }
  // Fenêtres et panneaux ouverts : envoyés à l'autre personne pour qu'elle voie les mêmes écrans s'ouvrir.
  const liveUi=JSON.stringify({
    pv:preview,g:galleryOpen,b:selectedBarId,s:selectedId,p:panel,
    tm:toolsMenuOpen,rh:rightHidden,sp:spacesDrawerOpen,nd:navigationDrawerOpen,hub:hubOpen,sk:skinsOpen,cl:clientOpen,
    i:info?.id??null,f:frame?{t:frame.title,u:frame.url}:null,im:imageZoom?.id??null,vi:videoZoom?.id??null
  });
  const liveInvite=useLiveInvites(inviteIdentity,true);
  // Historique des notifications (mémorisé sur cet ordinateur) : enregistrements, publications, échecs, notes et captures reçues.
  type NotifEntry={id:string;icon:string;text:string;at:number};
  const [notifHistory,setNotifHistory]=useState<NotifEntry[]>(()=>{try{const v=JSON.parse(localStorage.getItem('nvstudio-notif-history')||'[]');return Array.isArray(v)?v.slice(0,30):[];}catch{return [];}});
  const [sharedNotesUnread,setSharedNotesUnread]=useState(0);
  const [projectSharesUnread,setProjectSharesUnread]=useState(0);
  const pushNotif=(icon:string,text:string,id=String(Date.now())+Math.random().toString(36).slice(2,6))=>setNotifHistory(list=>{
    if(list.some(x=>x.id===id)||(list[0]&&list[0].text===text&&Date.now()-list[0].at<3000))return list;
    const next=[{id,icon,text,at:Date.now()},...list].slice(0,30);
    try{localStorage.setItem('nvstudio-notif-history',JSON.stringify(next));}catch{/* stockage indisponible */}
    return next;
  });
  useEffect(()=>{
    // Seules les erreurs entrent dans la cloche : les enregistrements et publications réussis ne sont pas notifiés.
    if(!/^(Échec|Cloud déconnecté)/.test(status))return;
    pushNotif('⚠️',status.slice(0,120));
  },[status]);
  useEffect(()=>{
    for(const n of liveInvite.notesIn)pushNotif('📝',n.fromLabel+' : '+n.body.slice(0,80),'note-'+n.id);
    for(const sh of liveInvite.shots)pushNotif('📷',sh.fromLabel+' a envoyé une capture','shot-'+sh.id);
  },[liveInvite.notesIn,liveInvite.shots]);
  // Nouveaux projets partagés : suivi par compte, sans afficher les anciens comme nouveaux.
  useEffect(()=>{
    if(!cloudConfigured)return;
    let gone=false,busy=false;
    const poll=async()=>{
      if(gone||busy||document.visibilityState==='hidden')return;
      busy=true;
      try{
        const {data:{user}}=await supabase().auth.getUser();
        if(!user||gone)return;
        const key='nvstudio-visible-shares:'+user.id;
        const projects=(await listCloudProjects()).filter(p=>p.shared);
        if(gone)return;
        const saved=localStorage.getItem(key);
        const oldIds:string[]=saved?JSON.parse(saved):[];
        const previous=new Set(oldIds);
        if(saved!==null)for(const item of projects.filter(p=>!previous.has(p.id))){
          pushNotif('👥','Nouveau projet partagé avec toi : « '+item.name+' »','project-share-'+item.id);
          setProjectSharesUnread(n=>Math.min(99,n+1));
        }
        localStorage.setItem(key,JSON.stringify([...new Set([...oldIds,...projects.map(p=>p.id)])].slice(-1000)));
      }catch{/* Réessayer à la prochaine synchronisation. */}
      finally{busy=false;}
    };
    void poll();
    const timer=window.setInterval(()=>void poll(),30000);
    window.addEventListener('focus',poll);
    return ()=>{gone=true;window.clearInterval(timer);window.removeEventListener('focus',poll);};
  },[]);
  // Boîte de réception fiable : les notes partagées sont conservées dans le
  // Cloud et reçues même lorsque le destinataire était déconnecté.
  // La lecture suit le projet Cloud ouvert, jamais un autre dossier client.
  useEffect(()=>{
    if(!cloudConfigured)return;
    let disposed=false,busy=false;
    const poll=async()=>{
      if(disposed||busy||document.visibilityState==='hidden')return;
      const link=readLink();if(!link)return;
      busy=true;
      try{
        const {data:{session}}=await supabase().auth.getSession();
        if(!session?.user||disposed)return;
        const userId=session.user.id;
        const key='nvstudio-received-notes:'+userId+':'+link.projectId;
        const saved=JSON.parse(localStorage.getItem(key)||'[]') as unknown;
        const seen=new Set(Array.isArray(saved)?saved.filter((id):id is string=>typeof id==='string'):[]);
        const {data,error}=await supabase().from('nvstudio_notes')
          .select('id,body,author_id,author_email,scene_id,created_at')
          .eq('project_id',link.projectId).eq('shared',true)
          .order('created_at',{ascending:false}).limit(80);
        if(error||disposed||readLink()?.projectId!==link.projectId)return;
        const next=(data??[]).filter(note=>note.author_id!==userId&&!seen.has(String(note.id))&&
          Date.parse(String(note.created_at))>Date.now()-7*86400000);
        for(const note of [...next].reverse().slice(-10)){
          const author=String(note.author_email||'Un collègue').split('@')[0];
          const scene=projectRef.current.scenes.find(sc=>sc.id===note.scene_id);
          const intro=scene?'Sur « '+scene.name+' » · ':'';
          pushNotif('📝',author+' : '+intro+String(note.body||'').slice(0,105),'shared-note-'+note.id);
        }
        if(next.length)setSharedNotesUnread(value=>Math.min(99,value+next.length));
        try{localStorage.setItem(key,JSON.stringify([
          ...new Set([...((data??[]).filter(note=>note.author_id!==userId).map(note=>String(note.id))),...seen])
        ].slice(0,300)));}catch{/* historique facultatif */}
      }catch{/* prochain contrôle, sans interrompre l'éditeur */}
      finally{busy=false;}
    };
    void poll();
    const interval=window.setInterval(()=>void poll(),12000);
    const onFocus=()=>void poll();
    window.addEventListener('focus',onFocus);
    return ()=>{disposed=true;window.clearInterval(interval);window.removeEventListener('focus',onFocus);};
  },[]);
  // Commentaires d'équipe accrochés à un endroit du panorama
  const [commentsOpen,setCommentsOpen]=useState(false);
  function addComment(text:string){
    const cam=cameraRef.current,sceneId=cam.sceneId||activeId;if(!sceneId)return;
    const c:ProjectComment={id:uid(),sceneId,yaw:cam.yaw,pitch:cam.pitch,text,author:inviteIdentity?inviteIdentity.email.split('@')[0].slice(0,24):'Moi',at:Date.now()};
    setProject(p=>({...p,comments:[c,...(p.comments??[])].slice(0,500)}));
    pushNotif('💬','Commentaire ajouté sur « '+(project.scenes.find(sc=>sc.id===sceneId)?.name||'panorama')+' »');
    // Notification durable envoyée sans attendre une révision complète du projet.
    // Cela évite de perdre le message si un collègue édite la même visite.
    const link=readLink();
    if(cloudConfigured&&link){
      const name=project.scenes.find(sc=>sc.id===sceneId)?.name||'panorama';
      // Renseigner explicitement l'auteur pour que la réception filtre bien
      // les notes émises par un autre compte (y compris le compte gestion).
      void supabase().auth.getSession().then(({data})=>{
        const user=data.session?.user;
        if(!user)throw new Error('Session Cloud expirée : reconnecte-toi.');
        return supabase().from('nvstudio_notes').insert({
          project_id:link.projectId,body:'Sur « '+name+' » : '+text.slice(0,3800),
          shared:true,scene_id:sceneId,yaw:cam.yaw,pitch:cam.pitch,
          author_id:user.id,author_email:user.email??null
        }).then(({error})=>{if(error)throw error;});
      }).catch(error=>{
        pushNotif('⚠️','Commentaire enregistré, mais notification non envoyée : '+String(error?.message??error).slice(0,85));
      });
    }
    setStatus('Commentaire accroché · enregistre avec la disquette pour le partager dans la visite');
  }
  function goToComment(c:ProjectComment){
    if(!project.scenes.some(sc=>sc.id===c.sceneId)){setStatus('Ce panorama n’existe plus.');return;}
    setCommentsOpen(false);
    if(currentSpace&&!visibleIds.has(c.sceneId))setActiveSpaceId(null);
    setArrivedVia(null);nextArrivalRef.current=null;setActiveId(c.sceneId);setSelectedId('');setMode(null);
    window.setTimeout(()=>setTurnRequest({n:Date.now(),yaw:c.yaw,pitch:c.pitch}),900);
  }
  const toggleComment=(id:string)=>setProject(p=>({...p,comments:(p.comments??[]).map(c=>c.id===id?{...c,done:!c.done}:c)}));
  const deleteComment=(id:string)=>setProject(p=>({...p,comments:(p.comments??[]).filter(c=>c.id!==id)}));
  // Contrôle avant publication
  const [checkOpen,setCheckOpen]=useState(false);
  const allProjectIssues=useMemo(()=>ready?checkProject(project):[],[project,ready]);
  /** Fichiers du Cloud introuvables à l'ouverture : leurs emplacements gardent la référence d'origine (voir cloud.ts). */
  const cloudMissing=useMemo(()=>missingCloudMedia(project),[project]);
  const missingSignature=cloudMissing.map(m=>m.ref).join('|');
  const autoFixChanges=useMemo(()=>ready?autoFixProject(project).changes:[],[project,ready]);
  const ignoredIds=useMemo(()=>new Set(project.ignoredChecks??[]),[project.ignoredChecks]);
  const projectIssues=useMemo(()=>allProjectIssues.filter(issue=>!ignoredIds.has(issue.id)),[allProjectIssues,ignoredIds]);
  const hiddenIssues=useMemo(()=>allProjectIssues.filter(issue=>ignoredIds.has(issue.id)),[allProjectIssues,ignoredIds]);
  // Ne pas masquer les vrais blocages dans la confirmation de publication.
  // Publication d'un espace : on ne contrôle que les panoramas de CET espace (les défauts des autres espaces ne concernent pas ce lien).
  const publishIssues=useMemo(()=>{
    const space=(project.spaces??[]).find(sp=>sp.id===activeSpaceId);
    if(!space)return allProjectIssues;
    const inSpace=new Set(space.sceneIds);
    return allProjectIssues.filter(issue=>!issue.sceneId||inSpace.has(issue.sceneId));
  },[allProjectIssues,project.spaces,activeSpaceId]);
  function ignoreCheck(id:string){
    if(id.startsWith('novaai-provisional|')){setStatus('Une liaison provisoire doit être vérifiée individuellement.');return;}
    setProject(p=>({...p,ignoredChecks:[...new Set([...(p.ignoredChecks??[]),id])].slice(-500)}));
    setIssueFocus(null);setGuided(null);
    setStatus('Contrôle ignoré pour cette visite. Enregistre pour conserver ce choix.');
  }
  function restoreCheck(id:string){
    setProject(p=>({...p,ignoredChecks:(p.ignoredChecks??[]).filter(value=>value!==id)}));
  }
  const issueErrors=projectIssues.filter(i=>i.level==='error').length;
  // Correctifs notés « à faire » : un commentaire lié au problème, résolu tout seul dès que le problème disparaît.
  const notedIds=useMemo(()=>new Set((project.comments??[]).filter(c=>c.issueId&&!c.done).map(c=>c.issueId!)),[project.comments]);
  useEffect(()=>{
    if(!ready)return;
    const present=new Set(allProjectIssues.map(i=>i.id));
    const stale=(project.comments??[]).filter(c=>c.issueId&&!c.done&&!present.has(c.issueId));
    if(stale.length)setProject(p=>({...p,comments:(p.comments??[]).map(c=>c.issueId&&!c.done&&!present.has(c.issueId)?{...c,done:true}:c)}));
  },[allProjectIssues,ready]); // eslint-disable-line react-hooks/exhaustive-deps
  const openCommentCount=(project.comments??[]).filter(c=>!c.done).length;
  // Pastille 📝 sur les vignettes des panoramas qui ont un correctif « à faire » en attente.
  const todoByScene=useMemo(()=>{const m=new Map<string,number>();for(const c of project.comments??[])if(c.issueId&&!c.done)m.set(c.sceneId,(m.get(c.sceneId)??0)+1);return m;},[project.comments]);
  const todoPin=(sceneId:string)=>{const n=todoByScene.get(sceneId);return n?<span className="nv-todo-pin" title={n+' correctif'+(n>1?'s':'')+' à faire dans ce panorama'}>📝{n>1?<b>{n}</b>:null}</span>:null;};
  function noteIssueForLater(){
    if(!issueFocus?.id)return;
    const is=projectIssues.find(x=>x.id===issueFocus.id);
    const sceneId=issueFocus.sceneId??is?.sceneId;
    const mine=noteText.trim();
    if(sceneId&&(mine||!notedIds.has(issueFocus.id))){
      const hs=project.scenes.find(sc=>sc.id===sceneId)?.hotspots.find(h=>h.id===issueFocus.hotspotId);
      const cam=cameraRef.current;
      const c:ProjectComment={id:uid(),sceneId,yaw:hs?.yaw??cam.yaw,pitch:hs?.pitch??cam.pitch,
        text:mine?mine+'\n(à corriger : '+issueFocus.text+')':'À faire : '+issueFocus.text+(issueFocus.hint?' — '+issueFocus.hint:''),
        author:inviteIdentity?inviteIdentity.email.split('@')[0].slice(0,24):'Moi',at:Date.now(),issueId:issueFocus.id};
      setProject(p=>({...p,comments:[c,...(p.comments??[])].slice(0,500)}));
      pushNotif('📝',(mine?'Note : '+mine:'Noté « à faire » : '+issueFocus.text).slice(0,90));
      setStatus('Note enregistrée dans les commentaires du panorama · enregistre pour la partager');
    }
    setNoteText('');
    if(guided){nextGuided();return;}
    setIssueFocus(null);
    if(returnToCheck.current){returnToCheck.current=false;setCheckOpen(true);}
  }
  const notifCount=sharedNotesUnread+projectSharesUnread+(liveInvite.invite?1:0)+liveInvite.notesIn.length+liveInvite.shots.length+(updateAvailable?1:0)+(issueErrors>0?1:0);
  const [issueFocus,setIssueFocus]=useState<IssueFocus|null>(null);
  // Flèche provisoire créée pour un panorama sans point : supprimée si on ferme la galerie sans choisir de destination.
  const orphanArrow=useRef<{sceneId:string;hotspotId:string;armed:boolean}|null>(null);
  useEffect(()=>{
    const o=orphanArrow.current;
    if(!o||!o.armed||classicDestinationOpen)return;
    orphanArrow.current=null;
    setProject(p=>({...p,scenes:p.scenes.map(sc=>sc.id!==o.sceneId?sc:{...sc,hotspots:sc.hotspots.filter(h=>!(h.id===o.hotspotId&&!h.target))})}));
    setSelectedId(cur=>cur===o.hotspotId?'':cur);
  },[classicDestinationOpen]); // eslint-disable-line react-hooks/exhaustive-deps
  const returnToCheck=useRef(false);
  const [guided,setGuided]=useState<{queue:CheckIssue[];i:number}|null>(null);
  const fixingRef=useRef(false);
  const [fixError,setFixError]=useState('');
  const [noteText,setNoteText]=useState('');
  async function validateFix(){
    if(fixingRef.current)return;
    fixingRef.current=true;setFixError('');
    const guidedNow=guided;
    let ok:boolean|undefined;
    try{
      // On n'attend pas indéfiniment le Cloud : après 20 s l'enregistrement continue en arrière-plan et on passe à la suite.
      ok=await Promise.race([manualSave().catch(()=>false),new Promise<undefined>(resolve=>window.setTimeout(()=>resolve(undefined),20000))]);
    }finally{fixingRef.current=false;}
    if(ok===false){setFixError('L’enregistrement n’a pas abouti : la correction n’est pas sauvegardée. Lis le message en haut de l’écran, puis réessaie.');return;}
    if(guidedNow){nextGuided();return;}
    setIssueFocus(null);setGuided(null);
    if(returnToCheck.current){returnToCheck.current=false;setCheckOpen(true);}
  }
  function startGuided(){
    const queue=[...projectIssues.filter(i=>i.level==='error'&&!notedIds.has(i.id)),...projectIssues.filter(i=>i.level==='warn'&&!notedIds.has(i.id))];
    if(!queue.length)return;
    returnToCheck.current=true;setGuided({queue,i:0});goToIssue(queue[0]);
  }
  function nextGuided(){
    if(!guided)return;
    let j=guided.i+1;
    while(j<guided.queue.length&&(!projectIssues.some(x=>x.id===guided.queue[j].id)||notedIds.has(guided.queue[j].id)))j++;
    if(j>=guided.queue.length){setGuided(null);setIssueFocus(null);setStatus('Tous les problèmes ont été passés en revue 🎉');if(returnToCheck.current){returnToCheck.current=false;setCheckOpen(true);}return;}
    setGuided({queue:guided.queue,i:j});goToIssue(guided.queue[j]);
  }
  /** Numéro de scan d'un panorama (« …-PAN034 » → 34, « Entrée 1 » → 1) : les panoramas sont normalement numérotés dans l'ordre du scan. */
  function sceneNumber(name:string):number|null{
    const m=name.match(/PAN\s*0*(\d+)/i)??name.match(/(\d+)(?!.*\d)/);
    return m?parseInt(m[1],10):null;
  }
  /** Panoramas à proposer en premier comme destination : d'abord les voisins dans la numérotation (le 14 et le 16 pour le 15, en écartant celui déjà relié),
   *  puis ceux qui ont déjà une flèche vers ce panorama, puis les voisins dans l'ordre du projet. */
  function suggestDestinations(sceneId:string):{id:string;why:string}[]{
    const out:{id:string;why:string}[]=[];
    const add=(id:string,why:string)=>{if(id!==sceneId&&visibleIds.has(id)&&!out.some(o=>o.id===id))out.push({id,why});};
    const cur=project.scenes.find(sc=>sc.id===sceneId);
    const n=cur?sceneNumber(cur.name):null;
    if(cur&&n!==null){
      const linked=new Set(cur.hotspots.filter(h=>h.type==='navigation'&&h.target).map(h=>h.target));
      const numbered=project.scenes.filter(sc=>sc.id!==sceneId&&visibleIds.has(sc.id)).map(sc=>({sc,num:sceneNumber(sc.name)})).filter((x):x is {sc:Scene;num:number}=>x.num!==null);
      const next=numbered.filter(x=>x.num>n).sort((x,y)=>x.num-y.num)[0];
      const prev=numbered.filter(x=>x.num<n).sort((x,y)=>y.num-x.num)[0];
      for(const [cand,label] of [[next,'suivant'],[prev,'précédent']] as const)
        if(cand&&!linked.has(cand.sc.id))add(cand.sc.id,'⭐ Suggéré · n°'+cand.num+' ('+label+' dans la numérotation)');
    }
    for(const sc of project.scenes)if(sc.hotspots.some(h=>h.type==='navigation'&&h.target===sceneId))add(sc.id,'⭐ Suggéré · a déjà une flèche vers ce panorama');
    const i=project.scenes.findIndex(sc=>sc.id===sceneId);
    if(i>0)add(project.scenes[i-1].id,'⭐ Suggéré · juste avant dans la liste');
    if(i>=0&&i<project.scenes.length-1)add(project.scenes[i+1].id,'⭐ Suggéré · juste après dans la liste');
    return out;
  }
  /** Ouvre la galerie 360° pour choisir le panorama d'arrivée (crée d'abord une flèche provisoire si le panorama n'a aucun point). */
  function chooseDestination(){
    const sceneId=issueFocus?.sceneId;if(!sceneId)return;
    let spotId=issueFocus?.hotspotId;
    if(issueFocus?.kind==='scene-empty'){
      const scene=project.scenes.find(sc=>sc.id===sceneId);
      if(!scene)return;
      const fav=defaultNavigationIconSet(),id=uid();
      // La flèche est posée là où on regarde (centre de la vue) pour qu'on la voie tout de suite, y compris en Aperçu.
      const cam=cameraRef.current,here=cam.sceneId===sceneId;
      const point:Hotspot={id,type:'navigation',title:'Aller vers…',text:'',target:'',yaw:here?cam.yaw:(scene.arrivalYaw??0),pitch:here?Math.max(-0.35,Math.min(0.2,cam.pitch)):(scene.arrivalPitch??0),
        ...(fav?{iconId:fav.iconId,hoverIconId:fav.hoverIconId,pressedIconId:fav.pressedIconId,iconSize:fav.iconSize}:{})};
      orphanArrow.current={sceneId,hotspotId:id,armed:true};
      setIssueFocus(f=>f?{...f,hotspotId:id}:f);
      setProject(p=>({...p,scenes:p.scenes.map(sc=>sc.id===sceneId?{...sc,hotspots:[...sc.hotspots,point]}:sc)}));
      spotId=id;
    }
    if(!spotId)return;
    setSelectedId(spotId);
    setClassicDestinationSearch('');
    setClassicDestinationTab('panorama');
    setClassicDestinationPreviewId(suggestDestinations(sceneId)[0]?.id??project.scenes.find(sc=>sc.id!==sceneId)?.id??null);
    setClassicDestinationOpen(true);
  }
  function goToIssue(is:CheckIssue){
    setCheckOpen(false);setPublishConfirm(false);
    setFixError('');setNoteText('');setIssueFocus({id:is.id,kind:is.kind,position:is.sceneId?'Scène '+(project.scenes.findIndex(sc=>sc.id===is.sceneId)+1)+' / '+project.scenes.length:undefined,sceneId:is.sceneId,hotspotId:is.hotspotId,text:is.text,level:is.level,hint:is.hint,thumb:is.sceneId?sceneThumbs[is.sceneId]:undefined,sceneName:is.sceneId?project.scenes.find(sc=>sc.id===is.sceneId)?.name:undefined});
    // Le mode Auto crée / déplace des flèches et change de panorama après chaque validation : on le coupe pour que la correction ne touche que la flèche signalée.
    if(autoNavigation){setAutoNavigation(false);setGuide(null);setNavigationDraft(null);setDestinationEditId(null);}
    setClassicDestinationOpen(false);setPreview(false);
    if(is.kind==='comments'){setCommentsOpen(true);return;}
    if(is.kind==='bar-link'||is.kind==='bar-nav'){setPanel('bar');setSelectedBarId(is.barId??'');setSelectedId('');setRightHidden(false);return;}
    if(!is.sceneId){setPanel('panoramas');setRightHidden(false);return;}
    const sceneId=is.sceneId,hs=project.scenes.find(sc=>sc.id===sceneId)?.hotspots.find(h=>h.id===is.hotspotId);
    if(currentSpace&&!visibleIds.has(sceneId))setActiveSpaceId(null);
    setArrivedVia(null);nextArrivalRef.current=null;setActiveId(sceneId);setMode(null);
    setPanel('points');setRightHidden(['nav','dup-nav','photo','video','scene-empty'].includes(is.kind)); // la feuille de réglages ne s'ouvre que si on doit y écrire
    const spotId=is.hotspotId,kind=is.kind;
    if(spotId){
      setSelectedId(spotId);
      if(kind==='nav'){
        // La galerie ne s'ouvre pas toute seule : on voit d'abord le panorama et la bulle, puis on clique sur « Choisir le panorama de destination ».
      }else if(is.kind==='photo'||is.kind==='video')setMediaPicker({sceneId,hotspotId:spotId,type:is.kind==='photo'?'image':'video',fresh:false});
      else window.setTimeout(()=>document.querySelector<HTMLElement>('aside.right input[type="url"],aside.right input[type="text"],aside.right textarea')?.focus(),500);
    }else{
      setSelectedId('');
      if(is.kind==='scene-name')setHubOpen(h=>({...h,scene:'name'}));
      else setHubOpen(h=>({...h,scene:null}));
    }
    if(hs)window.setTimeout(()=>setTurnRequest({n:Date.now(),yaw:hs.yaw,pitch:hs.pitch}),900);
  }
  // Carte « depuis ta dernière visite » (une fois par ouverture, seulement s'il y a quelque chose à dire)
  const [welcome,setWelcome]=useState<{since:number|null;notifs:number;comments:number;errors:number}|null>(null);
  const welcomeDone=useRef(false);
  useEffect(()=>{
    if(!ready||welcomeDone.current)return;
    welcomeDone.current=true;
    const key='nvstudio-lastvisit:'+(project.name||'projet');
    let since:number|null=null;try{since=Number(localStorage.getItem(key))||null;}catch{/* rien */}
    try{localStorage.setItem(key,String(Date.now()));}catch{/* rien */}
    const notifs=since?notifHistory.filter(h=>h.at>since!).length:0;
    const comments=(project.comments??[]).filter(c=>!c.done).length;
    const errors=checkProject(project).filter(i=>i.level==='error').length;
    if(notifs||comments||errors)setWelcome({since,notifs,comments,errors});
  },[ready]); // eslint-disable-line react-hooks/exhaustive-deps
  // Notes reçues en direct : on les garde dans les notes de ce projet (sur cet ordinateur), en plus de la carte affichée.
  const savedNoteIds=useRef(new Set<string>());
  useEffect(()=>{
    for(const n of liveInvite.notesIn){
      if(savedNoteIds.current.has(n.id))continue;
      savedNoteIds.current.add(n.id);
      try{
        const key='nvstudio-notes-local:'+(project.name||'projet');
        const list=JSON.parse(localStorage.getItem(key)||'[]');
        localStorage.setItem(key,JSON.stringify([{id:n.id,body:n.body,shared:true,authorEmail:n.fromEmail,mine:false,createdAt:new Date(n.at).toISOString()},...(Array.isArray(list)?list:[])].slice(0,300)));
      }catch{/* stockage indisponible */}
    }
  },[liveInvite.notesIn,project.name]);
  const live=useLiveSession({
    startAsLeader:liveLeads,projectId:liveProjectId,enabled:!!liveProjectId,label:liveLabel,
    state:{sceneId:activeId,spaceId:activeSpaceId},
    getView:()=>cameraRef.current.sceneId?cameraRef.current:null,
    ui:liveUi,
    onRemoteUi:raw=>applyRemoteUi(raw),
    onRemoteView:v=>{
      // Même panorama seulement : on reproduit l'orientation et le zoom de l'autre personne.
      if(cameraRef.current.sceneId!==v.sceneId)return;
      setTurnRequest({n:Date.now(),yaw:v.yaw,pitch:v.pitch,zoom:v.zoom,fast:true});
    },
    onRemoteState:remote=>{
      const current=projectRef.current;
      const space=remote.spaceId?(current.spaces??[]).find(sp=>sp.id===remote.spaceId):null;
      if(remote.spaceId&&!space)return;                 // espace pas (encore) présent dans ma copie
      if(!current.scenes.some(sc=>sc.id===remote.sceneId))return;
      setActiveSpaceId(space?.id??null);setActiveId(remote.sceneId);setSelectedId('');
    }
  });
  function applyRemoteUi(raw:string){
    let u:{tm?:boolean;rh?:boolean;sp?:boolean;nd?:boolean;hub?:Record<string,string|null>;sk?:boolean;cl?:boolean;pv?:boolean;g?:string|null;b?:string;s?:string;p?:PanelTab;i?:string|null;f?:{t:string;u:string}|null;im?:string|null;vi?:string|null};
    try{u=JSON.parse(raw);}catch{return;}
    const current=projectRef.current;
    const findHotspot=(id:string|null|undefined)=>id?current.scenes.flatMap(sc=>sc.hotspots).find(h=>h.id===id)??null:null;
    // Tout l'écran de l'autre : rideau des outils, feuille de réglages, rubriques ouvertes, menus…
    if(typeof u.tm==='boolean')setToolsMenuOpen(u.tm);
    if(typeof u.rh==='boolean')setRightHidden(u.rh);
    if(typeof u.sp==='boolean')setSpacesDrawerOpen(u.sp);
    if(typeof u.nd==='boolean')setNavigationDrawerOpen(u.nd);
    if(u.hub&&typeof u.hub==='object')setHubOpen(Object.fromEntries(Object.entries(u.hub).filter(([,v])=>v===null||typeof v==='string').map(([k,v])=>[k,v as string|null])));
    if(typeof u.sk==='boolean')setSkinsOpen(u.sk);
    if(typeof u.cl==='boolean')setClientOpen(u.cl);
    setPreview(!!u.pv);
    setGalleryOpen(u.pv&&u.g&&current.bottomBar.some(b=>b.id===u.g)?u.g:null);
    setSelectedBarId(u.b&&current.bottomBar.some(b=>b.id===u.b)?u.b:'');
    if(u.p&&['points','panoramas','bar','general'].includes(u.p as string))setPanel(u.p);
    // Fenêtre d'information : soit un bouton de la barre du bas, soit un point du panorama (toujours relus dans MA copie du projet).
    const bar=u.i?current.bottomBar.find(b=>b.id===u.i):null;
    if(bar)setInfo({id:bar.id,type:'information',title:bar.title,titleTranslations:bar.titleTranslations,text:bar.text,translations:bar.translations,target:'',yaw:0,pitch:0});
    else setInfo(findHotspot(u.i));
    const safe=u.f?safeLink(u.f.u):null;
    setFrame(u.f&&safe&&/^https:\/\//i.test(safe)?{title:String(u.f.t).slice(0,120),url:safe}:null);
    setImageZoom(findHotspot(u.im));
    setVideoZoom(findHotspot(u.vi));
  }
  const toolsMenuRef=useRef<HTMLDivElement>(null);
  const fsToolsRef=useRef<HTMLDivElement>(null);
  const toolOptions:Array<{key:PanelTab;label:string}>=[
    {key:'panoramas',label:'Panoramas'},
    {key:'plan',label:'Plan de la visite'},
    {key:'points',label:selectedId?'Inspecteur · Scène & Points':'Scène & Points'},
    {key:'bar',label:'Barre du bas'},
    {key:'icons',label:'Mes icônes'},
    {key:'intro',label:'Intro'},
    {key:'elements',label:'Éléments'},
    {key:'medialib',label:'Photos, vidéos et PDF'},
    {key:'music',label:'Musique'},
    {key:'settings',label:'Paramètres de la visite'},
    {key:'client',label:'Clients'}
  ];
  // Ordre des outils dans la fenêtre « quatre carrés » : réglable par glisser-déposer, mémorisé sur cet ordinateur.
  const TOOL_KEYS=['settings','plan','spaces','panoramas','points','bar','icons','skins','agents','vrmenu','intro','elements','medialib','music','client','notes','comments'];
  const [customToolsOrder,setCustomToolsOrder]=useState(false);
  const [toolOrder,setToolOrder]=useState<string[]>(()=>{
    try{
      const saved=JSON.parse(localStorage.getItem('nvstudio-tools-order')||'[]') as unknown;
      const known=Array.isArray(saved)?saved.filter((k):k is string=>typeof k==='string'&&TOOL_KEYS.includes(k)):[];
      return [...new Set([...(known.includes('settings')?[]:['settings']),...(known.includes('plan')?[]:['plan']),...known,...TOOL_KEYS])];
    }catch{return TOOL_KEYS;}
  });
  const saveToolOrder=(order:string[])=>{try{localStorage.setItem('nvstudio-tools-order',JSON.stringify(order));}catch{/* ordre non mémorisé */}};
  // Glisser-déposer des tuiles (ordinateur uniquement : pas de déplacement sur mobile / écran tactile).
  const canDragTools=typeof window!=='undefined'&&!window.matchMedia('(max-width:820px),(pointer:coarse)').matches;
  function toolMeta(key:string):{label:string;icon:ReactNode;tone:string;active:boolean;badge?:number;run:()=>void}|null{
    const ic=22;
    if(key==='spaces')return {label:'Espaces',icon:<Layers size={ic}/>,tone:'#4f7cff',active:spacesDrawerOpen,badge:(project.spaces?.length??0)+1,
      run:()=>{leaveTools();setSpacesDrawerOpen(open=>!open);}};
    if(key==='plan')return {label:'Plans',icon:<MapIcon size={ic}/>,tone:'#299b71',active:!rightHidden&&panel==='plan',badge:plansInSpace(project,(project.spaces??[]).find(sp=>sp.id===activeSpaceId)??null).length||undefined,
      run:()=>toggleToolPanel('plan' as PanelTab)};
    // Même accès que « Skins » dans le menu principal : choix des thèmes glossy et des modèles.
    if(key==='skins')return {label:'Skins',icon:<Palette size={ic}/>,tone:'#2fbf8f',active:skinsOpen,run:()=>{leaveTools();setSkinsOpen(true);}};
    // Annuaire des agents immobiliers (nom, téléphone, lien Info, intro) proposés à la création d'une visite.
    if(key==='agents')return {label:'Agents immobiliers',icon:<UserRound size={ic}/>,tone:'#d98cff',active:agentsOpen,run:()=>{leaveTools();setAgentsOpen(true);}};
    // Interface jaune du casque : boutons et actions, enregistrés avec la visite.
    if(key==='vrmenu')return {label:'Casque VR',icon:<Eye size={ic}/>,tone:'#d4a12c',active:vrMenuOpen,run:()=>{leaveTools();setVrMenuOpen(true);}};
    if(key==='notes')return {label:'Notes',icon:<StickyNote size={ic}/>,tone:'#e3b341',active:false,run:()=>{leaveTools();setRightHidden(true);setNotesOpen(true);}};
    if(key==='comments')return {label:'Commentaires',icon:<MessageSquarePlus size={ic}/>,tone:'#ff9f43',active:false,badge:(project.comments??[]).filter(c=>!c.done).length||undefined,run:()=>{leaveTools();setRightHidden(true);setCommentsOpen(true);}};
    const option=toolOptions.find(item=>item.key===key);
    if(!option)return null;
    const look:Record<string,{icon:ReactNode;tone:string}>={
      settings:{icon:<SettingsIcon size={ic}/>,tone:'#637e95'},plan:{icon:<MapIcon size={ic}/>,tone:'#299b71'},panoramas:{icon:<Globe size={ic}/>,tone:'#189dc0'},points:{icon:<PinIcon size={ic}/>,tone:'#2fbf8f'},bar:{icon:<PanelBottom size={ic}/>,tone:'#9b68e0'},
      icons:{icon:<Palette size={ic}/>,tone:'#ba64cd'},intro:{icon:<Play size={ic}/>,tone:'#ef5b7b'},elements:{icon:<Plus size={ic}/>,tone:'#2bb3d6'},
      medialib:{icon:<Images size={ic}/>,tone:'#387dc3'},music:{icon:<Music size={ic}/>,tone:'#c35d8d'},client:{icon:<Smile size={ic}/>,tone:'#7f8cff'}
    };
    const l=look[key]??{icon:<Layers size={ic}/>,tone:'#4f7cff'};
    return {label:key==='points'?'Scène & Points':option.label,icon:l.icon,tone:l.tone,active:!rightHidden&&panel===key,run:()=>toggleToolPanel(key as PanelTab)};
  }
  const deviceTransitionRef=useRef<ViewTransition|null>(null);
  const desktopPreviewToolsRef=useRef<HTMLButtonElement>(null);
  const previewEntryRef=useRef<HTMLElement|null>(null);

  const deviceTransitionRevision=useRef(0);
  function showPreview(device:PreviewDevice){
    if(!preview&&document.activeElement instanceof HTMLElement)previewEntryRef.current=document.activeElement;
    const revision=++deviceTransitionRevision.current;
    deviceTransitionRef.current?.skipTransition();
    const update=()=>{
      if(revision!==deviceTransitionRevision.current)return;
      setToolsMenuOpen(false);
      setIntroVisible(false);
      setPreviewDevice(device);
      setPreview(true);
      setMode(null);
      setSelectedId('');
      if(device==='desktop')requestAnimationFrame(()=>desktopPreviewToolsRef.current?.focus({preventScroll:true}));
    };
    if(!preview||previewDevice===device||!document.startViewTransition||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches){
      update();
      return;
    }
    const desktopTablet=(previewDevice==='desktop'&&device==='tablet')||
      (previewDevice==='tablet'&&device==='desktop');
    const root=document.documentElement;
    root.classList.toggle('nv-device-shape-soft',desktopTablet);
    const transition=document.startViewTransition(()=>flushSync(update));
    deviceTransitionRef.current=transition;
    const reset=()=>{
      if(deviceTransitionRef.current!==transition)return;
      deviceTransitionRef.current=null;
      root.classList.remove('nv-device-shape-soft');
    };
    void transition.finished.then(reset,reset);
    void transition.ready.catch(()=>{}); // Skipping an in-flight transition is normal on fast clicks.
  }
  function deviceModeSwitch(){
    return <div className="nv-device-switch" role="group" aria-label="Appareil de prévisualisation">
          {([['desktop','Ordinateur',Monitor],['tablet',previewDevices.tablet.label,Tablet],['mobile',previewDevices.mobile.label,Smartphone]] as const).map(([device,label,Icon])=>
            <button type="button" className="nv-device-icon" key={device} title={'Aperçu '+label} aria-label={'Aperçu '+label}
              aria-pressed={preview&&previewDevice===device} onClick={()=>showPreview(device)}><Icon size={16} aria-hidden="true"/></button>)}
        </div>;
  }
  // Éditer · tous les outils · Aperçu (en-tête, et en haut du plein écran de création)
  function modeSwitch(fs:boolean){
    return (
        <div className="mode-switch-group" role="group" aria-label="Mode de l'éditeur">
        <button type="button" className={'mode-btn '+(!preview?'is-active':'')}
          aria-pressed={!preview}
          onClick={()=>{if(preview)leaveDesktopPreview(false);}}>
          <Edit3 size={15}/> Éditer
        </button>
        {(fs||!active)&&<button type="button" className={'mode-btn nv-v3-grid-btn'+(toolsMenuOpen?' is-open':'')}
          aria-label="Tous les outils : panoramas, scène, barre, icônes, enregistrer, exporter" title="Tous les outils · Enregistrer · Publier · Exporter"
          aria-haspopup="dialog" aria-expanded={toolsMenuOpen} aria-controls={fs?'nv-fs-tools-options':'nv-header-tools-options'}
          onClick={()=>setToolsMenuOpen(open=>!open)}>
          <LayoutGrid size={20}/><span>Outils</span>
          {hasUnsavedWork&&<i aria-hidden="true" className="nv-unsaved-dot"/>}
        </button>}
        <button type="button" className={'mode-btn '+(preview?'is-active':'')}
          aria-pressed={preview}
          title="Visualiser la visite depuis la scène affichée"
          onClick={()=>{if(!preview||previewDevice!=='desktop')showPreview('desktop');}}>
          <Eye size={15}/> Aperçu
        </button>
        {(fs||!active)&&deviceModeSwitch()}
      </div>
    );
  }
  // Glisser-déposer des tuiles d'outils : état et références au niveau racine pour éviter tout démontage React
  const [dragTool,setDragTool]=useState<string|null>(null);
  const [justDroppedTool,setJustDroppedTool]=useState<string|null>(null);
  const latestToolOrderRef=useRef<string[]>(toolOrder);
  latestToolOrderRef.current=toolOrder;
  const hasDraggedToolRef=useRef(false);
  const disposeToolDragRef=useRef<(()=>void)|null>(null);
  useEffect(()=>()=>disposeToolDragRef.current?.(),[]);

  function handleToolPointerDown(event:React.PointerEvent<HTMLDivElement>,id:string){
    if(event.button!==0||!canDragTools||disposeToolDragRef.current)return;
    const tileWrap=event.currentTarget;
    const container=tileWrap.closest<HTMLElement>('.nv-tiles');
    if(!container)return;

    const original=[...latestToolOrderRef.current];
    let liveOrder=[...original];
    const initial=tileWrap.getBoundingClientRect();
    const startX=event.clientX;
    const startY=event.clientY;
    const offsetX=startX-initial.left;
    const offsetY=startY-initial.top;

    const items=()=>[...container.querySelectorAll<HTMLElement>(':scope > .nv-tile-wrap[data-tool-key]')];
    // Capture la géométrie fixe des cases de la grille avant tout mouvement
    let slotRects=items().map(el=>el.getBoundingClientRect());

    let moved=false;
    let ghost:HTMLElement|null=null;
    let disposed=false;
    let currentX=startX;
    let currentY=startY;

    const moveTilesToIndex=(targetIdx:number)=>{
      const currentIdx=liveOrder.indexOf(id);
      if(currentIdx<0||targetIdx<0||currentIdx===targetIdx)return;
      const targetKey=liveOrder[targetIdx];
      if(!targetKey||targetKey===id)return;

      // 1. Mesure la position visuelle exacte de chaque tuile à cet instant précis
      const beforeMap=new Map<string,DOMRect>();
      for(const it of items()){
        const k=it.dataset.toolKey;
        if(k)beforeMap.set(k,it.getBoundingClientRect());
      }

      // 2. Met à jour l'ordre de manière synchrone (sans clignotement d'image)
      liveOrder=reorderItems(liveOrder,id,targetKey,k=>k);
      latestToolOrderRef.current=liveOrder;
      flushSync(()=>{
        setToolOrder(liveOrder);
      });

      // 3. Anime en douceur (FLIP) chaque tuile déplacée depuis son ancienne position visuelle
      if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
        for(const item of items()){
          const k=item.dataset.toolKey;
          if(!k||k===id)continue;
          item.getAnimations().forEach(a=>a.cancel());
          const oldRect=beforeMap.get(k);
          if(!oldRect)continue;
          const newRect=item.getBoundingClientRect();
          const dx=oldRect.left-newRect.left;
          const dy=oldRect.top-newRect.top;
          if(Math.abs(dx)>1||Math.abs(dy)>1){
            item.animate([
              {transform:`translate3d(${dx}px,${dy}px,0)`},
              {transform:'translate3d(0,0,0)'}
            ],{
              duration:220,
              easing:'cubic-bezier(0.2,0,0,1)'
            });
          }
        }
      }
    };

    const update=()=>{
      if(!moved||disposed)return;
      if(ghost){
        ghost.style.transform=`translate3d(${currentX-offsetX}px,${currentY-offsetY}px,0) scale(1.06)`;
      }

      // Détecte dans quelle case fixe de la grille se trouve le pointeur (zone centrale 72% pour éviter toute oscillation)
      let targetIdx=-1;
      for(let i=0;i<slotRects.length;i++){
        const r=slotRects[i];
        const padX=r.width*0.14;
        const padY=r.height*0.14;
        if(
          currentX>=r.left+padX&&
          currentX<=r.right-padX&&
          currentY>=r.top+padY&&
          currentY<=r.bottom-padY
        ){
          targetIdx=i;
          break;
        }
      }

      if(targetIdx!==-1&&targetIdx!==liveOrder.indexOf(id)){
        moveTilesToIndex(targetIdx);
      }
    };

    const handlePointerMove=(e:PointerEvent)=>{
      currentX=e.clientX;
      currentY=e.clientY;

      if(!moved&&Math.hypot(currentX-startX,currentY-startY)>5){
        moved=true;
        hasDraggedToolRef.current=true;
        // Recalcule les cases au démarrage effectif du glissement
        slotRects=items().map(el=>{
          el.getAnimations().forEach(a=>a.cancel());
          return el.getBoundingClientRect();
        });

        const tileBtn=tileWrap.querySelector('.nv-app-tile') as HTMLElement;
        ghost=(tileBtn?tileBtn.cloneNode(true):tileWrap.cloneNode(true)) as HTMLElement;
        ghost.className='nv-app-tile nv-tile-ghost';
        ghost.removeAttribute('id');
        ghost.setAttribute('aria-hidden','true');
        Object.assign(ghost.style,{
          position:'fixed',
          left:'0',
          top:'0',
          width:`${initial.width}px`,
          height:`${initial.height}px`,
          transform:`translate3d(${currentX-offsetX}px,${currentY-offsetY}px,0) scale(1.06)`,
          pointerEvents:'none',
          zIndex:'99999',
          margin:'0',
          boxShadow:'0 20px 48px rgba(0,0,0,0.8), 0 0 0 2px #4bebde, 0 0 24px rgba(75,235,222,0.45)',
          borderRadius:'22px',
          willChange:'transform'
        });
        document.body.appendChild(ghost);
        document.body.classList.add('nv-is-sorting');
        setDragTool(id);
      }

      if(moved){
        e.preventDefault();
        update();
      }
    };

    const cleanup=()=>{
      disposed=true;
      disposeToolDragRef.current=null;
      window.removeEventListener('pointermove',handlePointerMove,{capture:true});
      window.removeEventListener('pointerup',handlePointerUp,true);
      window.removeEventListener('pointercancel',handlePointerCancel,true);
      window.removeEventListener('keydown',handleKeyDownGlobal,true);
      document.body.classList.remove('nv-is-sorting');
    };

    const finish=(rollback=false)=>{
      if(disposed)return;
      cleanup();

      if(!moved){
        hasDraggedToolRef.current=false;
        return;
      }

      if(rollback){
        liveOrder=[...original];
        latestToolOrderRef.current=liveOrder;
        setToolOrder(liveOrder);
        ghost?.remove();
        setDragTool(null);
        hasDraggedToolRef.current=false;
        return;
      }

      const finalIdx=liveOrder.indexOf(id);
      const finalRect=slotRects[finalIdx]??container.querySelector<HTMLElement>(`.nv-tile-wrap[data-tool-key="${id}"]`)?.getBoundingClientRect();
      if(ghost&&finalRect){
        const g=ghost;
        const land=g.animate([
          {transform:`translate3d(${currentX-offsetX}px,${currentY-offsetY}px,0) scale(1.06)`},
          {transform:`translate3d(${finalRect.left}px,${finalRect.top}px,0) scale(1)`}
        ],{
          duration:160,
          easing:'cubic-bezier(0.2,0,0,1)'
        });
        land.onfinish=()=>{
          g.remove();
          setDragTool(null);
          setJustDroppedTool(id);
          setTimeout(()=>{
            setJustDroppedTool(null);
            hasDraggedToolRef.current=false;
          },380);
        };
      }else{
        ghost?.remove();
        setDragTool(null);
        hasDraggedToolRef.current=false;
      }

      saveToolOrder(liveOrder);
    };

    const handlePointerUp=()=>finish(false);
    const handlePointerCancel=()=>finish(true);
    const handleKeyDownGlobal=(e:KeyboardEvent)=>{
      if(e.key==='Escape'){
        e.preventDefault();
        finish(true);
      }
    };

    disposeToolDragRef.current=cleanup;
    window.addEventListener('pointermove',handlePointerMove,{capture:true,passive:false});
    window.addEventListener('pointerup',handlePointerUp,true);
    window.addEventListener('pointercancel',handlePointerCancel,true);
    window.addEventListener('keydown',handleKeyDownGlobal,true);
  }

  function handleToolKeyDown(e:React.KeyboardEvent,key:string){
    if(!canDragTools)return;
    if(e.altKey||e.ctrlKey){
      let delta=0;
      if(e.key==='ArrowLeft'||e.key==='ArrowUp')delta=-1;
      else if(e.key==='ArrowRight'||e.key==='ArrowDown')delta=1;

      if(delta!==0){
        e.preventDefault();
        const currentIndex=toolOrder.indexOf(key);
        const targetIndex=currentIndex+delta;
        if(targetIndex>=0&&targetIndex<toolOrder.length){
          const targetKey=toolOrder[targetIndex];
          setToolOrder(order=>{
            const next=reorderItems(order,key,targetKey,k=>k);
            saveToolOrder(next);
            return next;
          });
          setJustDroppedTool(key);
          setTimeout(()=>setJustDroppedTool(null),450);
        }
      }
    }
  }

  // Rideau des outils (tuiles) : sous l'en-tête, ou dans le plein écran de création.
  function toolsCurtain(fs:boolean){
    const groups=[{title:'Gestion de la visite',keys:['panoramas','spaces','plan','points']},{title:'Personnalisation',keys:['icons','bar','skins','elements']},{title:'Multimédia',keys:['medialib','music','intro']},{title:'Configuration',keys:['settings','vrmenu','agents']},{title:'Clients et collaboration',keys:['client','notes','comments']}];
    const searchable=(k:string)=>{const normalize=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
      const aliases:Record<string,string>={settings:'croix fermeture couleur fenêtres plan bouton langues',plan:'étages œil repères carte',panoramas:'vues cible arrivée jour nuit avant après retouche',points:'hotspot info navigation sphère',bar:'pilule boutons palette',icons:'pictos halo icône',medialib:'import fichier média photos vidéos pdf',intro:'accueil ouverture iris',music:'audio son',spaces:'dupliquer visite espace galerie',skins:'thème modèle charte',elements:'cadre 3d vidéo lien',client:'coordonnées contact',agents:'mandat immobilier conseiller'};
      return normalize((toolMeta(k)?.label??'')+' '+k+' '+(aliases[k]??'')).includes(normalize(toolSearch.trim()));};
    const renderTiles=(keys:string[])=><div className={'nv-tiles'+(dragTool?' nv-tiles-is-dragging':'')} role="list">
              {keys.filter(searchable).map(key=>{
                const meta=toolMeta(key);
                if(!meta)return null;
                const isDragging=dragTool===key;
                const isDropped=justDroppedTool===key;
                return (
                  <div key={key} data-tool-key={key} role="listitem"
                    className={'nv-tile-wrap'+(isDragging?' is-dragging':'')+(isDropped?' is-just-dropped':'')}
                    onPointerDown={e=>{if(customToolsOrder)handleToolPointerDown(e,key);}}
                    onKeyDown={e=>{if(customToolsOrder)handleToolKeyDown(e,key);}}>
                    <button type="button" className={'nv-app-tile'+(meta.active?' is-active':'')} aria-pressed={meta.active}
                      onClick={()=>{
                        if(hasDraggedToolRef.current)return;
                        if(fs)runFromFullscreen(key,meta.run);
                        else meta.run();
                      }}
                      tabIndex={toolsMenuOpen?0:-1}
                      style={{'--tile-tone':meta.tone} as CSSProperties}
                      title={canDragTools&&customToolsOrder?`${meta.label} · Glisser pour déplacer (ou Alt+Flèches)`:meta.label}>
                      {canDragTools&&customToolsOrder&&<span className="nv-tile-drag-handle" aria-hidden="true" title="Glisser pour réorganiser"><GripVertical size={13}/></span>}
                      <span className="nv-app-tile-icon">{meta.icon}</span>
                      <span className="nv-app-tile-label">{meta.label}</span>
                      {meta.badge!==undefined&&<small className="nv-app-tile-badge">{meta.badge}</small>}
                    </button>
                  </div>
                );
              })}
            </div>;
    if(!fs)return <dialog ref={desktopToolsDialog} id="nv-header-tools-options" className="nv-pilot-tools nv-web-tools nv-tools-panel" aria-labelledby="nv-web-tools-title"
      onCancel={event=>{event.preventDefault();if(!dragTool)setToolsMenuOpen(false);}}>
      <div className="nv-tools-curtain-inner">
        <header className="nv-pilot-tools-header">
          <button type="button" className="nv-pilot-tools-close" aria-label="Fermer les outils" title="Fermer les outils (Échap)" onClick={()=>setToolsMenuOpen(false)}><X size={22} aria-hidden="true"/></button>
          <div className="nv-pilot-tools-brand"><img src="./brand/novatour-logo.png" alt="NovaTour" width={48} height={48}/><div>
            <small><LayoutGrid size={16}/> Espace outils</small><h2 id="nv-web-tools-title">Outils NovaStudio</h2><p>{project.name} · Atelier 360°</p>
          </div></div>
          <div className="nv-pilot-tools-actions">
            <button type="button" aria-pressed={customToolsOrder} onClick={()=>setCustomToolsOrder(v=>!v)}><LayoutGrid size={16}/>{customToolsOrder?'Par famille':'Mon ordre'}</button>
            <button type="button" className="nv-pilot-see" onClick={()=>{setToolsMenuOpen(false);setMode(null);setSelectedId('');setPreview(true);setIntroVisible(false);}} disabled={!active}><Eye size={16}/> Voir le panorama</button>
            <button type="button" onClick={()=>setToolsMenuOpen(false)}><Minimize2 size={16}/> Réduire</button>
          </div>
        </header>
        <label className="nv-workspace-tools-search"><Search size={16}/><input type="search" aria-label="Rechercher un outil" placeholder="Rechercher un outil ou un réglage…" value={toolSearch} onChange={e=>setToolSearch(e.target.value)}/></label>
        {customToolsOrder&&<div className="nv-tools-order"><div className="nv-tiles-title"><small>Glisse les outils pour les réorganiser (ou Alt + Flèches)</small></div>{renderTiles(toolOrder)}</div>}
        <div className="nv-tools-families">
          {!customToolsOrder&&groups.filter(group=>group.keys.some(searchable)).map(group=><section key={group.title} className="nv-tools-family"><h3>{group.title}</h3>{renderTiles(group.keys)}</section>)}
          {!toolSearch.trim()&&<section className="nv-tools-family"><h3>Fichier et équipe</h3><div className="nv-tiles">

              <div className="nv-tile-wrap"><button type="button" tabIndex={toolsMenuOpen?0:-1} className={'nv-app-tile nv-tile-save'+(hasUnsavedWork?' is-dirty':'')}
                disabled={!ready||savingManually||!!lock} onClick={()=>{setToolsMenuOpen(false);void manualSave();}} title={savingManually?'Enregistrement en cours…':hasUnsavedWork?'Des modifications ne sont pas enregistrées : enregistrer (⌘S / Ctrl+S)':'Tout est enregistré — enregistrer quand même (⌘S / Ctrl+S)'}
                style={{'--tile-tone':savingManually?'#1d6f8c':hasUnsavedWork?'#d6281f':'#1f8f4e'} as CSSProperties}>
                <span className="nv-app-tile-icon"><Save size={22}/></span><span className="nv-app-tile-label">{savingManually?'Enregistrement…':hasUnsavedWork?'Enregistrer':'Enregistré ✓'}</span>
                {!savingManually&&hasUnsavedWork&&<i aria-hidden="true" className="nv-unsaved-dot"/>}
              </button></div>
              <div className="nv-tile-wrap"><button type="button" tabIndex={toolsMenuOpen?0:-1} className="nv-app-tile" disabled={savingManually||!ready||!!lock||!project.scenes.length}
                title="Raccourci : ouvrir l’écran Partage sur le bloc « Publier / mettre à jour » (contrôle automatique et rapport inclus)"
                onClick={()=>{setToolsMenuOpen(false);openShare('publish');}} style={{'--tile-tone':'#e05d44'} as CSSProperties}>
                <span className="nv-app-tile-icon"><Upload size={22}/></span><span className="nv-app-tile-label">Publier</span></button></div>
              <div className="nv-tile-wrap"><button type="button" tabIndex={toolsMenuOpen?0:-1} className="nv-app-tile" disabled={exporting||!visibleScenes.length}
                title="Exporter un dossier HTML / ZIP : tu choisis le projet complet ou un seul espace"
                onClick={()=>{setToolsMenuOpen(false);setExportDialog({spaceId:currentSpace?.id??null});}} style={{'--tile-tone':'#3aa0d8'} as CSSProperties}>
                <span className="nv-app-tile-icon"><Download size={22}/></span><span className="nv-app-tile-label">{exporting?'Export…':'Exporter ZIP'}</span></button></div>
              <div className="nv-tile-wrap"><button type="button" tabIndex={toolsMenuOpen?0:-1} className="nv-app-tile" disabled={!ready}
                title="Raccourci : ouvrir l’écran Partage sur le bloc « Intégrer la visite » (lien permanent, code iFrame et fichier index.html pour NovaTour, au même endroit)"
                onClick={()=>{setToolsMenuOpen(false);openShare('integrate');}} style={{'--tile-tone':'#1fb5a8'} as CSSProperties}>
                <span className="nv-app-tile-icon"><Globe size={22}/></span><span className="nv-app-tile-label">Intégrer</span></button></div>
              <div className="nv-tile-wrap"><button type="button" tabIndex={toolsMenuOpen?0:-1} className={'nv-app-tile'+(liveProjectId?' is-active':'')}
                onClick={()=>{leaveTools();setRightHidden(true);if(liveProjectId)void toggleLive();else setLiveDialogOpen(true);}} style={{'--tile-tone':'#27ae60'} as CSSProperties}
                title="Travailler à deux sur le même projet : voir la souris de l’autre et se passer la main">
                <span className="nv-app-tile-icon"><Users size={22}/></span><span className="nv-app-tile-label">Écran partagé</span></button></div>
              <div className="nv-tile-wrap nv-tile-hand"><WriteHand onStatus={setStatus}/></div>
          </div></section>}
          {toolSearch.trim()&&!TOOL_KEYS.some(searchable)&&<p className="hint">Aucun outil correspondant.</p>}
        </div>
        <footer className="nv-pilot-tools-footer"><span>Atelier 360°</span><span><kbd>Échap</kbd> Revenir à l’atelier</span></footer>
      </div>
    </dialog>;
    return (
        <div id={fs?'nv-fs-tools-options':'nv-header-tools-options'} className={'nv-tools-curtain nv-tools-organized'+(toolsMenuOpen?' is-open':'')+(fs?' nv-in-fullscreen':'')} role="dialog" aria-label="Tous les outils" aria-hidden={!toolsMenuOpen}>
          <div className="nv-tools-curtain-inner">
            <div className="nv-tools-heading"><div><strong>Outils NovaStudio</strong><small>Configure et personnalise ta visite immersive</small></div><button type="button" tabIndex={toolsMenuOpen?0:-1} className="nv-tools-view-toggle" aria-pressed={customToolsOrder} onClick={()=>setCustomToolsOrder(v=>!v)}><LayoutGrid size={16}/>{customToolsOrder?'Par famille':'Mon ordre'}</button></div>
            {customToolsOrder?<><div className="nv-tiles-title"><small>{canDragTools?'Glisse les tuiles pour personnaliser ton ordre (ou Alt + Flèches)':'Ton ordre personnalisé'}</small></div>{renderTiles(toolOrder)}</>:<div className="nv-tools-families">{groups.map(group=><section key={group.title} className="nv-tools-family"><h3>{group.title}</h3>{renderTiles(group.keys)}</section>)}</div>}

          </div>
        </div>
    );
  }
  // Dans le plein écran : Panoramas, Scène & Points et Barre du bas s'ouvrent sur place ; les autres outils sortent du plein écran.
  function runFromFullscreen(key:string,run:()=>void){
    setToolsMenuOpen(false);
    if(key==='panoramas'){setFullscreenToolsOpen(false);setFullscreenCommandDrawerOpen(true);setFullscreenGalleryOpen(true);return;}
    if(key==='points'){setFullscreenToolsTab('point');setFullscreenToolsOpen(true);setFullscreenGalleryOpen(false);return;}
    if(key==='bar'){setFullscreenToolsTab('bar');setFullscreenToolsOpen(true);setFullscreenGalleryOpen(false);return;}
    void toggleCreationFullscreen().then(()=>run());
  }
  function togglePanoramaSettings(){
    if(creationFullscreen){
      const open=!(fullscreenToolsOpen&&fullscreenToolsTab==='scene');
      setFullscreenToolsTab('scene');setFullscreenToolsOpen(open);
      setFullscreenCommandDrawerOpen(false);setFullscreenGalleryOpen(false);
      setToolsMenuOpen(false);setMode(null);return;
    }
    if(!rightHidden&&panel==='panoramas'&&panoSection!=='gallery'){setRightHidden(true);return;}
    returnTo.current=null;setToolsMenuOpen(false);
    setSelectedId('');setSelectedBarId('');setMode(null);
    setPanoSection('name');setPanel('panoramas');setRightHidden(false);
  }
  function settingsBurgerControls(){
    return <SettingsBurgerControls visible={project.settingsButtonVisible??!project.bottomBar.some(infoSettingsBarItem)} hasInfo={project.bottomBar.some(infoSettingsBarItem)} onVisibilityChange={settingsButtonVisible=>setProject(p=>({...p,settingsButtonVisible}))} palette={settingsBar} value={project.settingsBurger} onChange={settingsBurger=>setProject(p=>({...p,settingsBurger}))}
      panelColor={project.settingsPanelColor} onPanelChange={settingsPanelColor=>setProject(p=>({...p,settingsPanelColor}))}/>;
  }
  function editSettingsButton(){
    const open=()=>{
      leaveTools();setSettingsOpen(false);setPanel('icons');setIconSection('settings');setLibraryFor(null);setRightHidden(false);
      setSelectedId('');setSelectedBarId('');setMode(null);
    };
    if(creationFullscreen)runFromFullscreen('settings',open);else open();
  }
  function toggleToolPanel(next:PanelTab){
    leaveTools();
    if(!rightHidden&&panel===next){setRightHidden(true);return;}
    setPanel(next);
    setRightHidden(false);
    if(next==='bar'){setMode(null);setSelectedId('');setSelectedBarId('');setHubOpen(h=>({...h,bar:null}));}
    if(next==='panoramas'){setPanoSection('gallery');setSelectedId('');setSelectedBarId('');setMode(null);}
    if(next==='icons'){setSelectedId('');setSelectedBarId('');setLibraryFor(null);setIconSection('general');setMode(null);}
  }
  useEffect(()=>{
    if(!toolsMenuOpen){setToolSearch('');return;}
    const outside=(event:PointerEvent)=>{const t=event.target as Node;if(!toolsMenuRef.current?.contains(t)&&!fsToolsRef.current?.contains(t)&&!(t instanceof Element&&t.closest('.nv-dock-tools')))setToolsMenuOpen(false);};
    const close=(event:KeyboardEvent)=>{if(event.key==='Escape')setToolsMenuOpen(false);};
    document.addEventListener('pointerdown',outside);
    document.addEventListener('keydown',close);
    return ()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',close);};
  },[toolsMenuOpen]);
  const galleryOrientationRef=useRef<Record<string,{yaw:number;pitch:number;zoom:number}>>({});
  const [fullscreenGalleryLayout,setFullscreenGalleryLayout]=useState<'grid'|'list'>(()=>{try{return localStorage.getItem('nvstudio-gallery-layout')==='list'?'list':'grid';}catch{return 'grid';}});
  const [panoramasLayout,setPanoramasLayout]=useState<'grid'|'list'>(()=>{try{return localStorage.getItem('nvstudio-panorama-layout')==='grid'?'grid':'list';}catch{return 'list';}});
  const [showArrivalCrosshair,setShowArrivalCrosshair]=useState(false);
  useEffect(()=>{try{localStorage.setItem('nvstudio-gallery-layout',fullscreenGalleryLayout);}catch{}},[fullscreenGalleryLayout]);
  useEffect(()=>{try{localStorage.setItem('nvstudio-panorama-layout',panoramasLayout);}catch{}},[panoramasLayout]);
  useEffect(()=>{if(fullscreenToolsOpen&&fullscreenCommandDrawerOpen)setFullscreenCommandDrawerOpen(false);},[fullscreenToolsOpen,fullscreenCommandDrawerOpen]);
  useEffect(()=>{if(!creationFullscreen)setShowArrivalCrosshair(false);},[creationFullscreen]);
  const [fullscreenToolsTab,setFullscreenToolsTab]=useState<'point'|'bar'|'scene'>('point');
  const [creationFullscreenFallback,setCreationFullscreenFallback]=useState(false);
  const creationFallbackRef=useRef(false);
  useEffect(()=>{
    const syncFullscreen=()=>{
      if(document.fullscreenElement===viewAreaRef.current){
        setCreationFullscreen(true);
      } else if(!creationFallbackRef.current){
        // The user pressed Escape or used the browser's own fullscreen exit.
        setCreationFullscreen(false);
        setCreationFullscreenFallback(false);
      }
    };
    const exitFallbackOnEscape=(event:KeyboardEvent)=>{
      if(event.key==='Escape'&&creationFallbackRef.current){
        creationFallbackRef.current=false;
        setCreationFullscreen(false);
        setCreationFullscreenFallback(false);
      }
    };
    document.addEventListener('fullscreenchange',syncFullscreen);
    document.addEventListener('keydown',exitFallbackOnEscape);
    return ()=>{
      document.removeEventListener('fullscreenchange',syncFullscreen);
      document.removeEventListener('keydown',exitFallbackOnEscape);
    };
  },[]);
  async function toggleCreationFullscreen(){
    const node=viewAreaRef.current;
    if(!node)return;
    if(creationFullscreen){
      if(document.fullscreenElement===node){
        try{await document.exitFullscreen();}
        catch{setStatus('Impossible de quitter le plein écran');}
      }else{
        creationFallbackRef.current=false;
        setCreationFullscreenFallback(false);
        setCreationFullscreen(false);
      }
      return;
    }
    // Only the 360° creation is expanded: no Studio header, sidebars or footer.
    // Do not force preview mode: editing handles must remain usable.
    try{
      if(!node.requestFullscreen)throw Error('Fullscreen API unavailable');
      await node.requestFullscreen();
      creationFallbackRef.current=false;
      setCreationFullscreenFallback(false);
      setCreationFullscreen(true);
    }catch{
      // CSS fallback for browsers without the Fullscreen API (some mobile Safari).
      creationFallbackRef.current=true;
      setCreationFullscreenFallback(true);
      setCreationFullscreen(true);
    }
  }
  const cameraRef=useRef({sceneId:'',yaw:0,pitch:0,zoom:60});
  const previewViewRef=useRef<PreviewView|null>(null);
  const previewDraftOnlyRef=useRef(false);
  const lastPreviewSphereRef=useRef<{visit:number;spaceId:string|null;pointId:string}>();
  const rememberPreviewView=useCallback((view:PreviewView)=>{previewViewRef.current=view;},[]);
  useLayoutEffect(()=>{if(!preview)previewViewRef.current=null;},[preview]);
  const savedRef=useRef<StudioProject|null>(null);
  const baseRef=useRef<string|null>(null);          // date de la version enregistrée que cet onglet connaît
  const projectRef=useRef<StudioProject>(project);  // dernier état du projet, sauvegardé uniquement sur demande
  const rawStoredRef=useRef<unknown>(null);          // projet enregistré tel quel, si illisible
  const savingRef=useRef(false);
  const lockRef=useRef<unknown>(null);
  const channelRef=useRef<BroadcastChannel|null>(null);
  const [lock,setLock]=useState<{kind:'unreadable';reason:string}|{kind:'conflict'}|{kind:'saveError';reason:string}|null>(null);
  // Ne pas supprimer le verrou de conflit : les sessions Cloud sont isolées
  // de la sauvegarde locale, mais un conflit local réel reste bloquant.
  projectRef.current=project;
  // Enregistrement automatique discret : dès la 5e modification non enregistrée, on sauvegarde en arrière-plan (sans fenêtre ni blocage).
  const autoSaveBlock=useRef(0);
  useEffect(()=>{
    if(!ready||lock||savingManually)return;
    if(histRef.current.ops<5||project===savedRef.current||Date.now()<autoSaveBlock.current)return;
    const t=window.setTimeout(async()=>{
      if(projectRef.current===savedRef.current)return;
      const ok=await manualSave(false,true,!preview);
      if(!ok)autoSaveBlock.current=Date.now()+90_000;
    },2500);
    return ()=>window.clearTimeout(t);
  },[project,ready,savingManually,preview]); // eslint-disable-line react-hooks/exhaustive-deps
  function applyHistory(target:StudioProject,label:string){
    setProjectRaw(target);setHistTick(t=>t+1);histRef.current.last=0;
    if(!target.scenes.some(sc=>sc.id===activeId))setActiveId(startSceneId(target.scenes));
    if(selectedId&&!target.scenes.some(sc=>sc.hotspots.some(h=>h.id===selectedId)))setSelectedId('');
    setStatus(label);
  }
  function undo(){const h=histRef.current,prev=h.past.pop();if(!prev)return;h.future.push(projectRef.current);applyHistory(prev,'Action annulée · Ctrl+Maj+Z pour la rétablir');}
  function redo(){const h=histRef.current,nxt=h.future.pop();if(!nxt)return;h.past.push(projectRef.current);applyHistory(nxt,'Action rétablie');}
  const undoRef=useRef(undo),redoRef=useRef(redo);undoRef.current=undo;redoRef.current=redo;
  useEffect(()=>{
    const onKey=(e:KeyboardEvent)=>{
      if(!(e.ctrlKey||e.metaKey)||e.altKey)return;
      const t=e.target as HTMLElement|null;
      if(t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.tagName==='SELECT'||t.isContentEditable))return;
      if(document.querySelector('.nv-shot-overlay'))return;
      const k=e.key.toLowerCase();
      if(k==='z'&&!e.shiftKey){e.preventDefault();undoRef.current();}
      else if((k==='z'&&e.shiftKey)||k==='y'){e.preventDefault();redoRef.current();}
    };
    window.addEventListener('keydown',onKey);return ()=>window.removeEventListener('keydown',onKey);
  },[]);
  lockRef.current=lock;
  function adopt(p:StudioProject,stamp:string|null){
    
    setActiveSpaceId(null);setSpaceManagerOpen(false);
    const upgraded=indexLegacyPointPdfs(ensureFrameReferences(inayaVisitSpanish(validateProject(p)),viewAreaRef.current?.clientHeight||550));
    savedRef.current=upgraded;baseRef.current=stamp;
    resetProject(upgraded);setActiveId(startSceneId(upgraded.scenes));setSelectedId('');setMode(null);
  }
  useEffect(()=>{
    const startup=++cloudStartup.current;
    const superseded=()=>startup!==cloudStartup.current;
    const restore=async()=>{
      // A linked cloud project always takes precedence over the older "current"
      // IndexedDB project; otherwise refreshing reopens an unrelated customer.
      const link=readLink();
      if(link){
        setMediaRestore({label:'Ouverture de la visite'});
        try{
          const {supabase,openCloudProject,cloudConfigured}=await import('./cloud');
          if(!cloudConfigured)throw new Error('Cloud non configuré');
          const {data:{session},error}=await supabase().auth.getSession();
          if(superseded())return;
          if(error)throw error;
          if(!session){
            setStatus('Connecte-toi au Cloud pour retrouver ton dernier projet · bouton Cloud.');
            setReady(true);
            return;
          }
          recoveryOwner.current=session.user.id;
          setRecoveryBootOwner(session.user.id);
          // Juste après une mise à jour le réseau / la session peut mettre un instant : on réessaie seul avant d'afficher une erreur.
          let loaded:Awaited<ReturnType<typeof openCloudProject>>|null=null,lastError:unknown=null;
          for(let attempt=0;attempt<3&&!loaded;attempt++){
            if(attempt>0){setMediaRestore({label:'Nouvel essai de connexion'});await new Promise(r=>window.setTimeout(r,1500*attempt));if(superseded())return;}
            try{
              setBootOpeningPreview(null);
              loaded=await openCloudProject(link.projectId,(message,counts)=>{
                if(superseded())return;
                setMediaRestore({label:counts&&counts.total>0?'Chargement des médias':message.startsWith('Vérification')?'Vérification de la visite':'Préparation de la visite',counts});
              },{onPreview:p=>{if(!superseded())setBootOpeningPreview(p);},cancelled:superseded});
            }catch(err){lastError=err;}
          }
          if(!loaded)throw lastError??new Error('Réouverture impossible');
          if(superseded())return;
          adopt(loaded.project,null);
          writeLink(loaded.link);
          setStatus('Projet Cloud restauré : '+loaded.project.name);
          setReady(true);
          return;
        }catch(e){
          if(superseded())return;
          // Never silently switch to an unrelated locally stored project.
          setStatus('Impossible de rouvrir le dernier projet Cloud : '+(e instanceof Error?e.message:String(e))+' · Ouvre Cloud pour choisir une sauvegarde.');
          setReady(true);
          return;
        }finally{
          if(!superseded()){setMediaRestore(null);setBootOpeningPreview(null);}
        }
      }
      try{
        const p=await loadProject();
        if(superseded())return;
        if(p){
          rawStoredRef.current=p;
          try{adopt(p,p.updatedAt??null);rawStoredRef.current=null;}
          catch(e){
            setLock({kind:'unreadable',reason:e instanceof Error?e.message:String(e)});
            setReady(true);setStatus('Projet local illisible — enregistrement suspendu');return;
          }
        }
        setReady(true);setStatus('Prêt');
      }catch(e){
        if(superseded())return;
        setLock({kind:'unreadable',reason:'Stockage du navigateur indisponible ('+(e instanceof Error?e.message:String(e))+')'});
        setReady(true);setStatus('Stockage indisponible — enregistrement suspendu');
      }
    };
    void restore();
    return ()=>{cloudStartup.current++;};
  },[]);
  // Enregistrement : jamais pendant un verrou, jamais en écrasant le travail d'un autre onglet.
  async function persist(snapshot:StudioProject,force=false):Promise<boolean>{
    if(savingRef.current)return false;
    savingRef.current=true;
    setStatus('Sauvegarde…');
    try{
      const stamp=await saveProject(snapshot,baseRef.current,force);
      baseRef.current=stamp;
      if(!readLink()){
        savedRef.current=snapshot;
        recovery.confirmSaved(snapshot,recoveryDocument,projectRef.current===snapshot);
      }
      setStatus('Sauvegardé localement');
      setLock(l=>l&&l.kind!=='unreadable'?null:l);
      try{channelRef.current?.postMessage({type:'saved',stamp});}catch{/* ignoré */}
      // Une modification pendant l'écriture reste non enregistrée.
      // L'utilisateur décide du prochain enregistrement avec la disquette.
      return true;
    }catch(e){
      if(e instanceof SaveConflictError){setLock({kind:'conflict'});setStatus('Modifié dans une autre fenêtre');}
      else{setLock({kind:'saveError',reason:e instanceof Error?e.message:String(e)});setStatus('Erreur de sauvegarde');}
      return false;
    }finally{savingRef.current=false;}
  }
  // Plusieurs onglets : on est prévenu dès qu'un autre onglet enregistre.
  async function reloadFromStore(){
    try{
      const p=await loadProject();
      if(p){adopt(p,p.updatedAt??null);rawStoredRef.current=null;}
      setLock(null);setStatus('Projet rechargé depuis la version enregistrée');
    }catch(e){setLock({kind:'unreadable',reason:e instanceof Error?e.message:String(e)});}
  }
  useEffect(()=>{
    if(typeof BroadcastChannel==='undefined')return;
    const channel=new BroadcastChannel(atelierStorageName('novavisio-studio-project'));
    channelRef.current=channel;
    channel.onmessage=ev=>{
      // Local changes belong to a different project while a Cloud project is open.
      if(readLink())return;
      if(ev.data?.type!=='saved'||ev.data.stamp===baseRef.current)return;
      if(projectRef.current===savedRef.current)void reloadFromStore(); // aucun travail en cours ici : on se met simplement à jour
      else setLock({kind:'conflict'});                                 // travail non enregistré ici ET modifs ailleurs : on demande
    };
    return ()=>{channel.close();channelRef.current=null;};
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);
  // Cloud en mode manuel : aucun envoi au fil des modifications.
  const cloud=useCloudSync(project,ready&&!lock,(remote,by)=>{
    const up=ensureFrameReferences(remote,viewAreaRef.current?.clientHeight||550);
    resetProject(up);
    setActiveId(id=>up.scenes.some(sc=>sc.id===id)?id:startSceneId(up.scenes));
    setStatus('Projet cloud ouvert : '+(by??'version distante'));
    return up;
  },true);
  const draftLink=readLink();
  const sessionOwner=cloud.userId??(!ready?recoveryBootOwner:null);
  const draftOwner=draftLink&&recoveryOwner.current===sessionOwner?sessionOwner:null;
  const draftScope=lock?.kind==='unreadable'||(!ready&&!draftOwner)?null:recoveryScope(draftOwner,draftLink);
  // Source UNIQUE de l'état « modifications non enregistrées » : la disquette,
  // la tuile Enregistrer des Outils et l'avertissement du panneau Cloud lisent
  // tous cette valeur (audit 2026-12-14 : le panneau Cloud recevait avant la
  // comparaison brute projectRef!==savedRef, qui contredisait la disquette
  // verte sur un brouillon vide jamais enregistré).
  const hasUnsavedWork=ready&&project!==savedRef.current&&(!!savedRef.current||project.scenes.length>0||histRef.current.ops>0||!!project.preparationComplete);
  // « Cloud seulement » : pour un projet relié au Cloud, aucune copie de secours n'est écrite dans le navigateur.
  const [localDraftOn,setLocalDraftOn]=useState(localDraftAllowed);
  const changeLocalDraft=(on:boolean)=>{setLocalDraftAllowed(on);setLocalDraftOn(on);setStatus(on?'Copie de secours locale réactivée pour les projets Cloud.':'Cloud seulement : plus aucune copie n’est écrite dans le navigateur pour les projets Cloud. Enregistre avec la disquette.');};
  const recovery=useRecoveryDraft({
    project,documentId:recoveryDocument,enabled:!!draftScope&&!(draftLink&&!localDraftOn),dirty:hasUnsavedWork,scope:draftScope,cloudVersion:draftLink?.version,
    context:()=>({owner:draftOwner,link:draftLink,base:baseRef.current}),
  });
  const resumingDraft=useRef(false);
  async function resumeDraft(summary:DraftSummary){
    // Un seul « Reprendre » à la fois : les clics répétés ne doivent pas multiplier les brouillons.
    if(resumingDraft.current)return;
    resumingDraft.current=true;
    const openProject=projectRef.current;
    try{
      const draft=await readDraft(summary);
      if(!draft||draft.scope!==draftScope||projectRef.current!==openProject){setStatus('Impossible de reprendre ce brouillon dans le projet actuel.');return;}
      if(hasUnsavedWork&&!await recovery.checkpoint()){
        setStatus('Télécharge le projet actuellement ouvert avant de reprendre le brouillon.');
        return;
      }
      if(projectRef.current!==openProject)return;
      const recovered=ensureFrameReferences(validateProject(draft.project),viewAreaRef.current?.clientHeight||550);
      // On garde l'identifiant du brouillon repris : l'enregistrement automatique le remplace au lieu d'en créer un nouveau à chaque « Reprendre ».
      const documentId=draft.id as ReturnType<typeof crypto.randomUUID>;
      cloudStartup.current++;setMediaRestore(null);setReady(true);
      recoveryOwner.current=draft.owner;
      cloud.unlink();writeLink(draft.link);
      baseRef.current=draft.base;
      savedRef.current=null;
      invalidateMediaImports();setRecoveryDocument(documentId);recovery.adopt(draft,documentId);
      histRef.current={past:[],future:[],last:0,ops:1};
      setProjectRaw(recovered);setHistTick(t=>t+1);
      setActiveSpaceId(null);setSpaceManagerOpen(false);setActiveId(startSceneId(recovered.scenes));
      setSelectedId('');setMode(null);setPreview(false);setLock(null);
      setStatus('Brouillon récupéré : '+recovered.name+' · Utilise la disquette pour enregistrer.');
    }catch(error){setStatus('Brouillon impossible à lire : '+(error instanceof Error?error.message:String(error)));}
    finally{resumingDraft.current=false;}
  }
  // Prevent closing only while there is work that has not reached durable storage.
  useEffect(()=>{
    const onBeforeUnload=(event:BeforeUnloadEvent)=>{
      if(!updateReloadApproved.current&&((hasUnsavedWork&&!recovery.isProtected(projectRef.current,recoveryDocument))||savingRef.current)){
        event.preventDefault();
        event.returnValue='';
      }
    };
    window.addEventListener('beforeunload',onBeforeUnload);
    return ()=>window.removeEventListener('beforeunload',onBeforeUnload);
  },[hasUnsavedWork,recoveryDocument,recovery.isProtected]);
  const nameGuardOk=useRef(new Set<string>());
  async function manualSave(publishing=false,silent=false,_refreshPublished=true):Promise<boolean>{
    if(!ready||savingManually||savingRef.current)return false;
    if(lock?.kind==='unreadable'||lock?.kind==='conflict'){
      setStatus('Enregistrement bloqué : vérifie le conflit ou récupère le projet');
      return false;
    }
    const snapshot=projectRef.current;
    if(atelierRequested){if(publishing){setStatus('Atelier isolé : aucune publication.');return false;}return persist(snapshot);}
    // Une sélection d’espace obsolète ne doit jamais retomber sur le projet complet.
    const selectedSpace=activeSpaceId?(snapshot.spaces??[]).find(sp=>sp.id===activeSpaceId):undefined;
    if(publishing&&activeSpaceId&&!selectedSpace){setStatus('Publication annulée : l’espace choisi n’existe plus. Sélectionne à nouveau la cible.');return false;}
    // Un projet sans panorama n'est jamais envoyé au Cloud (cloudSync) : on le dit clairement au lieu d'afficher « Sauvegarde impossible ».
    if(!snapshot.scenes.length){
      if(hasUnsavedWork)await recovery.checkpoint();
      if(!silent)setStatus('Rien à enregistrer dans le Cloud pour l’instant : ajoute au moins un panorama, puis enregistre. Ton brouillon reste conservé sur cet appareil.');
      return false;
    }
    setSavingManually(true);
    try{
      if(cloud.signedIn||await cloud.ensureSignedIn()){
        const link=readLink();
        if(!link)recoveryOwner.current=cloud.getUserId();
        const draftProtected=hasUnsavedWork&&await recovery.checkpoint();
        if(link){
          // Garde-fou : une visite ne doit pas être enregistrée sur le lien Cloud d'un autre projet (nom différent).
          const cloudName=await cloudProjectName(link.projectId);
          const guardKey=link.projectId+'|'+project.name;
          if(cloudName&&!sameProjectName(cloudName,project.name)&&!nameGuardOk.current.has(guardKey)){
            const go=await confirmAsk('Attention : cette visite s’appelle « '+project.name+' », mais elle est liée dans le Cloud à « '+cloudName+' ».\n\nL’enregistrer ici mélangerait deux projets : la nouvelle sauvegarde deviendrait la version la plus récente de « '+cloudName+' ».\n\nSi ce sont deux projets différents, annule puis utilise « Envoyer comme nouvelle visite » dans le panneau Cloud.\n\nEnregistrer quand même sur « '+cloudName+' » ?');
            if(!go){setStatus('Enregistrement annulé : utilise « Envoyer comme nouvelle visite » dans le panneau Cloud.');return false;}
            nameGuardOk.current.add(guardKey);
          }
          const hand=await getWriteState(link.projectId);
          if(!hand){
            const message='Impossible de vérifier les droits de sauvegarde de cette visite. Par sécurité, aucune modification ne sera envoyée au Cloud.';
            setSaveWarning(message);setStatus(message);return false;
          }
          if(!hand.canWrite){
            const message='Attention, vous n’avez pas la main. '+(hand.holderEmail??'Le propriétaire du projet')+' est la seule personne autorisée à enregistrer cette visite. Demandez la main avant de sauvegarder.';
            setStatus(message);
            window.dispatchEvent(new CustomEvent('nv-write-denied',{detail:{holderEmail:hand.holderEmail}}));
            return false;
          }
        }
        setStatus('Sauvegarde dans Supabase…');
        const synced=await cloud.syncNow(snapshot);
        if(!synced){
          const reason=cloud.getLastError();
          const message='Échec de la sauvegarde Cloud : '+(reason?friendlyNetworkMessage(reason):'synchronisation non confirmée. Vérifie la connexion, les droits et le panneau Cloud.')+(draftProtected?' · Brouillon conservé sur cet appareil.':' · Télécharge ta copie avant de fermer cet onglet.');
          setStatus(message);setSaveWarning(message);
          return false;
        }
        savedRef.current=snapshot;
        recoveryOwner.current??=cloud.getUserId();
        recovery.confirmSaved(snapshot,recoveryDocument,projectRef.current===snapshot);
        // Enregistrer ne publie jamais. Seul le geste explicite Publier atteint ce bloc.
        if(projectRef.current===snapshot)previewDraftOnlyRef.current=false;
        if(publishing){
          const target={name:selectedSpace?selectedSpace.name:'Projet complet',space:selectedSpace??null,link:selectedSpace?readSpaceCloudLink(selectedSpace.id,'public'):readLink()};
          const report:{ok:boolean;text:string}[]=[];
          // Une seule cible : aucune révision publiée pour les autres espaces, même depuis l'onglet projet complet.
          try{
            const scoped=projectForSpaceExport(snapshot,target.space,true);
            if(!scoped.scenes.length)throw new Error('Cet espace ne contient aucun panorama publiable.');
            if(target.space&&!target.link)throw new Error('Aucun lien public enregistré : ouvre Partage pour publier précisément cet espace.');
            const progress=(message:string)=>setStatus('Publication '+target.name+' · '+message);
            const result=target.space?await refreshActivePublication(scoped,target.link,progress):await publishPermanent(scoped,target.link,progress);
            if(!result)throw new Error('Aucune publication active : utilise « Publier la visite » dans Partage.');
            if(target.space)writeSpaceCloudLink(target.space.id,'public',result.link);
            else writeLink(result.link);
            report.push({ok:true,text:target.name+' : publié · révision '+result.link.revision+' · '+shareUrl(result.publication.token)});
            setStatus('Brouillon enregistré · seule la cible « '+target.name+' » a été publiée');
          }catch(error){
            const msg=error instanceof Error?error.message:String(error);
            report.push({ok:false,text:target.name+' : publication non confirmée · '+msg});
            setStatus('Brouillon enregistré · aucune nouvelle publication confirmée : '+msg);
          }
          setPublishReport(report);
        }else setStatus('Enregistré dans le Cloud · Cliquez sur Publier pour actualiser la visite en ligne');
      }else{
        if(!publishing&&!readLink()&&!silent){
          const localOk=await persist(snapshot);
          if(localOk){if(projectRef.current===snapshot)previewDraftOnlyRef.current=false;histRef.current.ops=0;setHistTick(t=>t+1);}
          return localOk;
        }
        if(!silent){
          const protectedLocally=await recovery.checkpoint();
          setStatus(protectedLocally?'Cloud déconnecté · Brouillon conservé sur cet appareil.':'Cloud déconnecté : reconnecte-toi pour enregistrer ou publier.');
        }
        return false;
      }
      if(silent)setStatus('Enregistrement automatique effectué');
      histRef.current.ops=0;setHistTick(t=>t+1);
      return true;
    }catch(error){
      const message='Échec de sauvegarde : '+(error instanceof Error?error.message:String(error))+'. Les modifications locales ne sont pas supprimées.';
      setStatus(message);setSaveWarning(message);return false;
    }finally{setSavingManually(false);}
  }
  useEffect(()=>{
    const onSaveShortcut=(event:KeyboardEvent)=>{
      if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='s'){
        event.preventDefault();
        void manualSave(false,false,!preview);
      }
    };
    window.addEventListener('keydown',onSaveShortcut);
    return ()=>window.removeEventListener('keydown',onSaveShortcut);
  });
  const cloudLabel=(st:SyncState):string=>
    st.kind==='off'?'':st.kind==='login'?'Non connecté':st.kind==='idle'?'Connecté':st.kind==='paused'?'En pause':
    st.kind==='pending'?'Envoi…':st.kind==='saving'?st.progress:st.kind==='saved'?'Enregistré':
    st.kind==='error'?'Échec — nouvel essai':'À installer';

  // Subspaces are non-destructive views over the master panorama library.
  useEffect(()=>{
    if(!creationFullscreen){setFullscreenGalleryOpen(false);setFullscreenToolsOpen(false);setFullscreenCommandDrawerOpen(false);setNavigationPickerOpen(false);}
  },[creationFullscreen]);
  const currentSpace:StudioSpace|null=(project.spaces??[]).find(sp=>sp.id===activeSpaceId)??null;
  const visibleScenes=useMemo(()=>scenesInSpace(project,currentSpace),[project.scenes,currentSpace]);
  const tipiThumbs=tipiPanoramaThumbs(visibleScenes);
  const sceneThumbs=useSceneThumbs(visibleScenes,preview,tipiThumbs);
  const filteredScenes=visibleScenes.filter(scene=>{
    const normalize=(v:string)=>v.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLocaleLowerCase('fr');
    if(sceneSearch.trim()&&!normalize(scene.name).includes(normalize(sceneSearch.trim())))return false;
    if(sceneFilter==='with'&&!scene.hotspots.length)return false;
    if(sceneFilter==='without'&&scene.hotspots.length)return false;
    return true;
  });
  // Existing drag order works on the complete master list only.
  const sceneSortEnabled=!currentSpace&&!sceneSearch.trim()&&sceneFilter==='all';
  const visibleIds=new Set(visibleScenes.map(scene=>scene.id));
  const active=visibleScenes.find(s=>s.id===activeId) ?? null;
  const editingFlightZones=!preview&&((panel==='panoramas'&&panoSection==='ambience')||(panel==='points'&&hubOpen.scene==='ambience'));
  useEffect(()=>{
    if(flightDraw&&(!editingFlightZones||flightDraw.sceneId!==activeId))setFlightDraw(null);
  },[editingFlightZones,activeId,flightDraw]);

  const hasDeviceFrame=preview;
  const devicePreviewProject=useMemo(()=>{
    if(!hasDeviceFrame||!active)return null;
    const scoped=projectForSpaceExport(project,currentSpace,true);
    return {...scoped,scenes:scoped.scenes.map(scene=>{
      const local=localVideoFor(scene.id);
      return local?{...scene,kind:'video360' as const,video360DataUrl:local}:scene;
    })};
  },[hasDeviceFrame,active,project,currentSpace]);
  const devicePreviewData=useMemo(()=>{
    if(!devicePreviewProject)return null;
    const remembered=previewViewRef.current;
    const sceneId=remembered&&devicePreviewProject.scenes.some(s=>s.id===remembered.sceneId)?remembered.sceneId:activeId;
    const camera:PreviewView=remembered?.sceneId===sceneId?remembered:{...cameraRef.current,night:nightSceneId===sceneId,via:arrivedVia?.sceneId===sceneId?{fromSceneId:arrivedVia.fromSceneId,hotspotId:arrivedVia.hotspotId}:undefined};
    return {project:devicePreviewProject,sceneId,entryId:activeId,view:camera.sceneId===sceneId?camera:undefined};
  },[devicePreviewProject,activeId,nightSceneId,arrivedVia]);
  const tourActive=useMemo(()=>active?sceneForSpaceDisplay(project,active,currentSpace,preview):null,[active,currentSpace,preview,project]);
  useEffect(()=>{
    if(activeSpaceId && !(project.spaces??[]).some(sp=>sp.id===activeSpaceId)){
      setActiveSpaceId(null);setSpaceManagerOpen(false);return;
    }
    if(activeSpaceId && !visibleIds.has(activeId)){
      setActiveId(startSceneId(visibleScenes));setSelectedId('');
      setArrivedVia(null);nextArrivalRef.current=null;
    }else if(!activeSpaceId && visibleScenes.length && !visibleIds.has(activeId)){
      // Des panoramas existent mais aucun n'est actif (ex. visite créée par
      // l'assistant avec des panoramas importés) : ouvrir le premier au lieu
      // de rester sur l'écran d'accueil « Importer les panoramas ».
      setActiveId(startSceneId(visibleScenes));setSelectedId('');
      setArrivedVia(null);nextArrivalRef.current=null;
    }
  },[activeSpaceId,project.spaces,project.scenes,activeId]);
  const selected=active?.hotspots.find(h=>h.id===selectedId) ?? null;
  const viaFrom=arrivedVia?project.scenes.find(sc=>sc.id===arrivedVia.fromSceneId):undefined;
  const viaHotspot=active&&arrivedVia&&arrivedVia.sceneId===active.id?
    viaFrom?.hotspots.find(h=>h.id===arrivedVia.hotspotId&&h.type==='navigation'&&
      (h.target===active.id||!!h.targetSpaceId))??null:null;
  useEffect(()=>{
    if(!introVisible||!project.introEnabled||!project.introUrl)return;
    // Ne pas rediriger vers le premier panorama du projet complet :
    // l'espace et sa première scène ont déjà été choisis au lancement.
    setIntroEnding(false);
    const duration=Math.max(2,Math.min(60,project.introDuration??6))*1000;
    const fadeMs=Math.min(350,duration/4);
    const fade=window.setTimeout(()=>setIntroEnding(true),duration-fadeMs);
    const finish=window.setTimeout(()=>setIntroVisible(false),duration);
    return ()=>{window.clearTimeout(fade);window.clearTimeout(finish);};
  },[introVisible,project.introEnabled,project.introUrl,project.introDuration]);
  const totalPoints=project.scenes.reduce((n,s)=>n+s.hotspots.length,0);
  const navigationPointCount=project.scenes.reduce((n,s)=>n+s.hotspots.filter(h=>h.type==='navigation').length,0);
  const nightSource=project.scenes.find(sc=>sc.id===active?.nightSourceSceneId);
  const nightTexture=active?.nightDataUrl??nightSource?.dataUrl;
  const nightActive=nightSceneId===activeId && !!nightTexture;
  const renderScene=useMemo(()=>tourActive?comparisonScene(tourActive,nightActive):active?comparisonScene(active,nightActive):null,[tourActive,active,nightActive]);
  useEffect(()=>{
    if(nightSceneId&&nightSceneId!==activeId&&projectRef.current.scenes.some(scene=>scene.id===nightSceneId&&(scene.comparison||legacyComparison(scene))))setNightSceneId(null);
  },[activeId,nightSceneId]);
  const selectedBar=project.bottomBar.find(b=>b.id===selectedBarId) ?? null;
  useEffect(()=>{
    if(!selectedBarId||panel!=='bar')return;
    const frame=requestAnimationFrame(()=>document.getElementById('nv-bar-button-settings')?.scrollIntoView({block:'start'}));
    return ()=>cancelAnimationFrame(frame);
  },[selectedBarId,panel]);
  useEffect(()=>{
    if(!selectedId||panel!=='points')return;
    const frame=requestAnimationFrame(()=>document.getElementById('nv-selected-point')?.scrollIntoView({block:'start'}));
    return ()=>cancelAnimationFrame(frame);
  },[selectedId,panel]);
  const closeIcon=project.icons.find(icon=>icon.id===project.closeIconId);
  const popupThemeClass=closeIcon?' nv-custom-close':'';
  useEffect(()=>{
    if(ready&&!lock&&!creationPrompted.current){
      creationPrompted.current=true;
      if(!project.preparationComplete&&project.scenes.length===0&&!readLink())setAiAssistantOpen(true);
    }
  },[ready,lock,project.preparationComplete,project.scenes.length]);
  const barSort=useGripSort('visit-bar',project.bottomBar.map(item=>item.id),(from,to)=>setProject(p=>({...p,bottomBar:reorderItems(p.bottomBar,from,to,item=>item.id)})));
  const liveBarSort=useHorizontalSort(project.bottomBar.map(item=>item.id),(from,to)=>setProject(p=>({...p,bottomBar:reorderItems(p.bottomBar,from,to,item=>item.id)})));
  const spaceSort=useHorizontalSort((project.spaces??[]).map(sp=>sp.id),(from,to)=>setProject(p=>({...p,spaces:reorderItems(p.spaces??[],from,to,sp=>sp.id)})));
  // Couleurs RÉELLES de la barre du bas (images du pack d'icônes comprises), pas seulement barStyle.
  const effectiveBar=useEffectiveBarTheme(project,project.barStyle);
  const settingsBar=useEffectiveBarTheme(settingsFollowBar(project)?project:null,project.barStyle,true);
  const barCss = {
    ...closeIconCssVars(project.icons,{normal:project.closeIconId,hover:project.closeIconHoverId,pressed:project.closeIconPressedId}),
    '--nv-bar-bg':project.barStyle.background,
    '--nv-daynight-color':project.barStyle.dayNightColor??'#2f72b4',
    '--nv-bar-outline':project.barStyle.outline,
    '--nv-button-bg':effectiveBar.button,
    '--nv-button-outline':effectiveBar.buttonOutline,
    '--nv-icon-color':effectiveBar.icon,
    ...popupThemeVars(effectiveBar),
    '--nv-bar-border-width':project.barStyle.outlineWidth+'px',
    '--nv-button-border-width':project.barStyle.buttonOutlineWidth+'px',
    '--nv-bar-roundness':project.barStyle.roundness+'px',
    '--nv-bar-width':project.barStyle.width?project.barStyle.width+'px':'max-content',
    '--nv-bar-height':Math.max(project.barStyle.height??82,project.bottomBar.length?barHeightFor(project.bottomBar):0)+'px'
  } as CSSProperties;
  // Variables de la barre du bas disponibles partout dans l'éditeur (fenêtres et panneaux rendus hors de l'application compris).
  const barCssKey=JSON.stringify(barCss);
  useEffect(()=>{
    const root=document.documentElement;
    for(const [name,value] of Object.entries(JSON.parse(barCssKey) as Record<string,string>))root.style.setProperty(name,String(value));
  },[barCssKey]);
  // NovaAI : un catalogue fermé produit un instantané proposé, puis une seule action d'historique.
  function prepareNovaAIAction(request:string):NovaAIActionPreview {
    novaAIActionRef.current=null;
    if(!isolatedTestBuild||!ready||lock||savingManually||savingRef.current||readLink())throw Error('NovaAI peut agir uniquement sur le brouillon local TEST prêt.');
    const snapshot=projectRef.current;let plan:NovaAIActionPlan;
    try{plan=parseNovaAIActionRequest(request);}catch(error){writeNovaAIJournal(recoveryDocument,error instanceof NovaAIUnknownRequest?'unknown':'refused');throw error;}
    let next:StudioProject,lines:NovaAIActionPreview['lines'];
    const last=lastPreviewSphereRef.current;
    try{({next,lines}=prepareNovaAIProjectActions(snapshot,plan,{effectiveBar,spaceId:activeSpaceId,sceneId:activeId,pointId:selectedId,lastSphereId:last?.visit===mediaVisit.current&&last.spaceId===activeSpaceId?last.pointId:undefined}));}catch(error){writeNovaAIJournal(recoveryDocument,'refused',plan);throw error;}
    const token=uid(),noChange=next===snapshot;
    if(!noChange)novaAIActionRef.current={token,documentId:recoveryDocument,sceneId:activeId,pointId:selectedId,spaceId:activeSpaceId,snapshot,next,count:plan.actions.length,plan};
    return {token,projectName:snapshot.name,sceneName:snapshot.scenes.find(sc=>sc.id===activeId)?.name,lines,noChange};
  }
  function applyNovaAIAction(token:string){
    const planned=novaAIActionRef.current;novaAIActionRef.current=null;
    if(!isolatedTestBuild||!ready||lock||savingManually||savingRef.current||readLink()||!planned||planned.next===planned.snapshot||planned.token!==token||planned.documentId!==recoveryDocument||planned.snapshot!==projectRef.current||planned.sceneId!==activeId||planned.pointId!==selectedId||planned.spaceId!==activeSpaceId)throw Error('La visite, l’espace ou le panorama a changé depuis la proposition. Prépare à nouveau les actions. Aucun changement appliqué.');
    previewDraftOnlyRef.current=true;histRef.current.last=0;
    flushSync(()=>setProject(current=>current===planned.snapshot?planned.next:current));
    if(projectRef.current!==planned.next)throw Error('La visite a changé ; aucune action n’a été appliquée.');
    writeNovaAIJournal(recoveryDocument,'applied',planned.plan);
    setStatus('NovaAI : '+planned.count+' action'+(planned.count>1?'s':'')+' appliquée'+(planned.count>1?'s':'')+' au brouillon local · Ctrl+Z (⌘Z) pour annuler. Enregistre avec la disquette.');
  }
  async function applyNovaAIVisitDraft(visit:StudioProject){
    if(!isolatedTestBuild||!ready||lock||savingManually||savingRef.current||readLink())throw Error('La création NovaAI est réservée au brouillon TEST local prêt.');
    const previous=projectRef.current,expected=baseRef.current;
    const draft=validateProject(visit);savingRef.current=true;setSavingManually(true);
    try{
      const {stamp,archives}=await storeNewNovaAIVisit({draft,previous,expected,previousDirty:hasUnsavedWork,stillCurrent:()=>projectRef.current===previous&&baseRef.current===expected&&!readLink()&&!lockRef.current});
      // Tous les octets sont déjà écrits : aucun projet antérieur n'a été remplacé sans archive.
      cloud.unlink();setPreview(false);setPickedSceneId(null);setNightSceneId(null);setSelectedBarId('');setStaging(undefined);
      adopt({...draft,updatedAt:stamp},stamp);setLock(null);previewDraftOnlyRef.current=true;
      try{channelRef.current?.postMessage({type:'saved',stamp});}catch{/* stockage local confirmé */}
      setStatus('NovaAI : '+draft.scenes.length+' panoramas et '+draft.scenes.reduce((n,sc)=>n+sc.hotspots.length,0)+' sphères créés dans le brouillon local. '+(archives.length?'Projet précédent archivé. ':'')+'Aucune publication.');
    }catch(error){if(error instanceof SaveConflictError)throw Error('Le stockage local a changé dans une autre fenêtre. Création annulée, aucun projet remplacé.');throw error;}
    finally{savingRef.current=false;setSavingManually(false);}
  }
  function changeBarStyle(update:Partial<BarStyle>) {
    setProject(p=>({...p,barStyle:updateBarStyle(p.barStyle,update)}));
  }
  function openLinkInTour(title:string,raw:string,mode?:'embed'|'tab',full?:boolean,playback?:LinkPlaybackOptions,barInfo?:BottomBarItem) {
    const link=safeLink(raw);
    if (!link) {setStatus('Lien invalide : utilise https://, tel: ou mailto:');return;}
    setInfo(null);
    if(mode==='tab'||refusesEmbedding(link)){launchLink(link);return;}
    if (/^https?:\/\//i.test(link)){
      let url=link;
      // Les pages Figurotta prennent en charge ?langs=fr,es,de,en,nl.
      // La page intégrée affiche seulement les langues choisies dans le projet.
      try{
        const parsed=new URL(link);
        // Tous les mini-sites d'information hébergés sur Vercel reçoivent les langues du projet (?langs=) et la langue choisie par le visiteur (?lang=).
        if(parsed.hostname.endsWith('.vercel.app')&&!isDirectVideoLink(parsed.href)){
          const codes=project.languages??['fr','es','de','en','nl'];
          parsed.searchParams.set('langs',codes.join(','));
          parsed.searchParams.set('lang',effectiveLang(visitorPrefs,codes));
          url=parsed.toString();
        }
      }catch{/* Conserver le lien original si l'URL ne peut pas être analysée. */}
      setFrame({title,url,barInfo,...(full?{full:true}:{}),linkAutoplay:playback?.linkAutoplay,linkMuteMusic:playback?.linkMuteMusic});
    }else launchLink(link);
  }
  /** Exporte un dossier HTML. `spaceId` : un espace précis, `null` : projet complet, absent : l'espace actuellement ouvert. */
  async function exportTour(spaceId?:string|null,confirmProvisional=false){
    const space=spaceId===undefined?currentSpace:(spaceId?(project.spaces??[]).find(sp=>sp.id===spaceId)??null:null);
    const scoped=projectForSpaceExport(project,space,true);
    if(pendingNovaAICall(scoped)){setCheckOpen(true);setStatus('Renseigne le numéro du bouton Appel NovaAI avant l’export HTML.');return;}
    if(pendingNovaAINavigation(scoped)>0&&!confirmProvisional){setExportDialog({spaceId:space?.id??null});return;}
    if(!scoped.scenes.length){setStatus('Cet espace ne contient aucun panorama à exporter');return;}
    setExporting(true);
    setStatus('Préparation du dossier HTML…');
    try {
      await exportStaticTour(scoped,atelierRequested);
      const nights=scoped.scenes.filter(sc=>sc.nightDataUrl).length;
      setStatus((space?'Espace « '+space.name+' » exporté':'Projet complet exporté')+' : '+scoped.scenes.length+' panorama'+(scoped.scenes.length>1?'s':'')+(nights?' · '+nights+' avec mode nuit':' · sans mode nuit')+' — archive ZIP téléchargée');
    }catch(err){setStatus('Échec de l’export : '+(err instanceof Error?err.message:String(err)));}
    finally{setExporting(false);}
  }
  // Fenêtre « Que veux-tu exporter ? » : le contenu du dossier est choisi explicitement (jamais deviné).
  const exportChoices=useMemo(()=>{
    if(!exportDialog)return [];
    const count=(space:StudioSpace|null)=>{const p=projectForSpaceExport(project,space,true);return {n:p.scenes.length,night:p.scenes.filter(sc=>sc.nightDataUrl).length,provisional:pendingNovaAINavigation(p)};};
    return [{id:null as string|null,label:'Projet complet',...count(null)},...(project.spaces??[]).map(sp=>({id:sp.id as string|null,label:'Espace « '+sp.name+' »',...count(sp)}))];
  },[exportDialog,project]);
  const exportPending=exportChoices.find(c=>c.id===exportDialog?.spaceId)?.provisional??0;
  // Depuis « Mes projets Cloud » : après l'ouverture d'un espace, lance tout de suite son lien public ou son export.
  useEffect(()=>{
    if(!pendingSpaceIntent||activeSpaceId!==pendingSpaceIntent.spaceId||!currentSpace)return;
    const {intent}=pendingSpaceIntent;setPendingSpaceIntent(null);
    if(intent==='share')openShare();else void exportTour();
  });
  const hasMediaTarget=(p:StudioProject,sceneId:string,pointId:string)=>
    p.scenes.some(scene=>scene.id===sceneId&&scene.hotspots.some(point=>point.id===pointId));
  async function addVideo(file?:File,placement?:{sceneId:string;hotspotId:string}){
    const visit=mediaVisit.current;
    const sceneId=placement?.sceneId??activeId,hotspotId=placement?.hotspotId??selectedId;
    if(!file||!sceneId||!hotspotId)return;
    try{
      const data=await readImportedVideo(file,percent=>{if(visit===mediaVisit.current)setStatus('Conversion MOV… '+percent+' %');});
      if(visit!==mediaVisit.current||!hasMediaTarget(projectRef.current,sceneId,hotspotId))return;
      if(!canRememberPointMedia(projectRef.current,'video',data)){setStatus('Bibliothèque pleine (300 médias). Libère une place avant l’import.');return;}
      setProject(p=>visit!==mediaVisit.current||!hasMediaTarget(p,sceneId,hotspotId)?p:({...rememberPointMedia(p,'video',file.name,data),scenes:p.scenes.map(scene=>scene.id===sceneId?{...scene,hotspots:scene.hotspots.map(h=>h.id===hotspotId?{...h,videoDataUrl:data,videoUrl:'',...(placement?{title:file.name.replace(/\.[^.]+$/,'').slice(0,120)}:{})}:h)}:scene)}));
      setStatus('Vidéo ajoutée à l’écran');
      {const added=project.scenes.find(sc=>sc.id===sceneId)?.hotspots.find(h=>h.id===hotspotId);if(!added||!isPopupMedia(added))requestLoupeFull(hotspotId);}   // incrustation : loupe en plein écran tout de suite
      setMediaPicker(null);
    }catch(error){if(visit===mediaVisit.current)setStatus(error instanceof Error?error.message:'Impossible de lire la vidéo');}
    if(videoInput.current)videoInput.current.value='';
  }
  async function addAudio(file?:File){
    if(!file)return;
    if(!['audio/mpeg','audio/mp3','audio/ogg','audio/wav','audio/x-wav','audio/webm','audio/mp4'].includes(file.type)||
      file.size>14*1024*1024){setStatus('Audio : MP3, WAV, OGG ou WebM · 14 Mo maximum');return;}
    try{
      const data=await readImage(file);
      if(!isSafeAudioData(data))throw Error('Fichier audio incompatible');
      const id=uid(),name=file.name.replace(/\\.[^.]+$/,'').slice(0,120);
      setProject(p=>({...p,
        audioTracks:[...(p.audioTracks??[]),{id,name,dataUrl:data,volume:50,loop:true}],
        scenes:p.scenes.map(sc=>sc.id===activeId?{...sc,musicTrackId:id}:sc)
      }));
      setPanel('music');
      setStatus('Musique ajoutée à la bibliothèque, assignée au panorama actuel');
    }catch{setStatus('Impossible de lire ce son');}
    if(audioInput.current)audioInput.current.value='';
  }
  function assignMusic(trackId:string,sceneId:string,checked:boolean){
    setProject(p=>({...p,scenes:p.scenes.map(sc=>sc.id===sceneId?
      {...sc,musicTrackId:checked?trackId:undefined,audioEnabled:checked?false:sc.audioEnabled}:sc)}));
  }
  /** Tout intégrer / tout retirer : applique (ou retire) cette piste sur tous les panoramas, sans toucher aux autres pistes. */
  function assignMusicAll(trackId:string,checked:boolean){
    setProject(p=>({...p,scenes:p.scenes.map(sc=>checked?{...sc,musicTrackId:trackId,audioEnabled:false}:
      (sc.musicTrackId===trackId?{...sc,musicTrackId:undefined}:sc))}));
    setStatus(checked?'Musique appliquée à tous les panoramas · Enregistre avec la disquette.':'Musique retirée de tous les panoramas.');
  }
  async function removeTrack(trackId:string){
    if(!await confirmAsk('Supprimer cette musique et ses affectations aux panoramas ?'))return;
    setProject(p=>({...p,
      audioTracks:p.audioTracks.filter(track=>track.id!==trackId),
      defaultMusicTrackId:p.defaultMusicTrackId===trackId?undefined:p.defaultMusicTrackId,
      scenes:p.scenes.map(sc=>sc.musicTrackId===trackId?{...sc,musicTrackId:undefined}:sc)
    }));
  }
  // Décode une photo choisie par l'utilisateur et la convertit en data URL légère (WebP, repli JPEG).
  // Utilise le décodage natif du navigateur : accepte aussi les HEIC/HEIF lorsque le navigateur les décode.
  async function decodePointPhoto(file:File):Promise<string>{
    const imageUrl=URL.createObjectURL(file);
    let img:HTMLImageElement;
    try {
      img=new Image();
      img.decoding='async';
      await new Promise<void>((resolve,reject)=>{
        img.onload=()=>resolve();
        img.onerror=()=>reject(new Error('Image incompatible avec ce navigateur. Utilise JPG, PNG ou WebP.'));
        img.src=imageUrl;
      });
    } finally {URL.revokeObjectURL(imageUrl);}
    if(!img.naturalWidth||!img.naturalHeight)throw Error('Dimensions d’image incorrectes');
    const scale=Math.min(1,2560/Math.max(img.naturalWidth,img.naturalHeight));
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
    canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
    const ctx=canvas.getContext('2d');
    if(!ctx)throw Error('Conversion de la photo non disponible');
    ctx.drawImage(img,0,0,canvas.width,canvas.height);
    // WebP préserve les transparences des PNG et réduit sensiblement le poids du projet.
    let data=canvas.toDataURL('image/webp',0.88);
    if(!isSafeFrameImage(data)||data.length>12_000_000){
      data=canvas.toDataURL('image/jpeg',0.78);
    }
    if(!isSafeFrameImage(data)||data.length>12_000_000)throw Error('Image trop lourde après conversion. Réduis sa résolution.');
    return data;
  }
  // Photo alternative (« ouverte ») du point Photo sélectionné : bascule Ouvrir/Fermer côté visiteur.
  // Quick inspector shares the project draft; only the currently visible point is editable.
  function updatePreviewPoint(view:PreviewView,id:string,patch:PreviewPointPatch):boolean{
    const p=projectRef.current,v=previewViewRef.current,baseScope=currentSpace?.id??null;
    const scopeId=view.spaceId??baseScope;
    if(lockRef.current||!preview||!v||v.sceneId!==view.sceneId||!!v.night!==!!view.night||(v.spaceId??baseScope)!==scopeId)return false;
    const scope=scopeId?p.spaces?.find(s=>s.id===scopeId):null;
    const sc=p.scenes.find(s=>s.id===view.sceneId&&!s.excluded);
    if(!sc||(scopeId&&!scope?.sceneIds.includes(sc.id))||(view.night&&(sc.comparison||legacyComparison(sc))))return false;
    const point=sceneForSpaceDisplay(p,sc,scope??null,true).hotspots.find(h=>h.id===id&&inPhase(h,!!view.night));
    if(!point)return false;
    const update:Partial<Hotspot>={title:patch.title.slice(0,120)};
    if(point.type==='information'&&typeof patch.text==='string')update.text=patch.text.slice(0,8000);
    if(point.type==='lien'&&typeof patch.url==='string'){const url=safeLink(patch.url);if(!url)return false;update.url=url;}
    if(typeof patch.iconSize==='number'&&Number.isFinite(patch.iconSize)&&(point.type!=='image'&&point.type!=='video'||isPopupMedia(point)))update.iconSize=Math.max(16,Math.min(120,patch.iconSize));
    previewDraftOnlyRef.current=true;
    setProject(current=>{
      if(mediaVisit.current!==mediaVisitAtRender||lockRef.current)return current;
      if(scopeId&&!current.spaces?.some(s=>s.id===scopeId&&s.sceneIds.includes(sc.id)))return current;
      return {...current,scenes:current.scenes.map(s=>s.id===sc.id&&!s.excluded?{...s,hotspots:s.hotspots.map(h=>h.id===id&&h.type===point.type&&inPhase(h,!!view.night)?{...keepReturnFlag(h,update.title!),...update}:h)}:s)};
    });
    return true;
  }
  async function addPreviewPoint({type,title,text,url,file,mediaKey,targetId,placement,linkIcon,onConversionProgress}:PreviewPointInput){
    const visit=mediaVisit.current;
    const spaceId=placement.spaceId??currentSpace?.id??null;
    const scope=(p:StudioProject)=>p.spaces?.find(sp=>sp.id===spaceId)??null;
    const validScene=(p:StudioProject)=>p.scenes.some(sc=>sc.id===placement.sceneId&&!sc.excluded)&&
      (!spaceId||!!scope(p)?.sceneIds.includes(placement.sceneId));
    if(!validScene(projectRef.current))throw Error('Ce panorama ne fait plus partie de cet espace.');
    const matchesPreview=()=>{
      const v=previewViewRef.current;
      return v&&v.sceneId===placement.sceneId&&!!v.night===placement.night&&
        (v.spaceId??currentSpace?.id??null)===spaceId;
    };
    if(!matchesPreview())throw Error('Le panorama a changé. Choisis à nouveau l’emplacement.');
    if(type==='navigation'){
      let importedScene:Scene|undefined;
      if(file){
        if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>40*1024*1024)
          throw Error('Panorama : JPG, PNG ou WebP, 40 Mo maximum.');
        const bitmap=await createImageBitmap(file).catch(()=>{throw Error('Cette photo 360° n’a pas pu être lue.');});
        try{if(bitmap.width!==2*bitmap.height)throw Error('Choisis une photo 360° au format 2:1 (deux fois plus large que haute).');}
        finally{bitmap.close();}
        const dataUrl=await readPanorama(file);
        if(!isSafeFrameImage(dataUrl))throw Error('Impossible d’importer ce panorama.');
        importedScene={id:uid(),name:file.name.replace(/\.[^.]+$/,'').slice(0,100).trim()||'Nouveau panorama',dataUrl,hotspots:[]};
      }
      const p=projectRef.current;
      if(visit!==mediaVisit.current||!validScene(p)||!matchesPreview())throw Error('Le panorama a changé. Aucun point n’a été ajouté.');
      const currentScenes=scenesInSpace(p,scope(p)).filter(s=>!s.excluded);
      const destination=importedScene??currentScenes.find(s=>s.id===targetId&&s.id!==placement.sceneId);
      if(!destination)throw Error('Choisis un autre panorama de cet espace.');
      const last=lastPreviewSphereRef.current;
      const style=previewSphereStyle(lastPreviewSphere(currentScenes,placement.sceneId,last?.visit===visit&&last.spaceId===spaceId?last.pointId:undefined));
      const sphere:Hotspot={...style,id:uid(),type:'navigation',title:title.trim()||navigationTitleFor(destination.name),text:'',
        target:destination.id,yaw:placement.yaw,pitch:placement.pitch,...(placement.night?{phase:'night' as const}:{})};
      previewDraftOnlyRef.current=true;
      lastPreviewSphereRef.current={visit,spaceId,pointId:sphere.id};
      setProject(current=>{
        if(visit!==mediaVisit.current||!validScene(current))return current;
        if(!importedScene&&!scenesInSpace(current,scope(current)).some(s=>s.id===destination.id&&!s.excluded))return current;
        const scenes=current.scenes.map(s=>s.id===placement.sceneId?{...s,hotspots:[...s.hotspots,sphere]}:s);
        return importedScene?{...current,scenes:[...scenes,{...importedScene,musicTrackId:current.defaultMusicTrackId}],
          spaces:spaceId?current.spaces?.map(sp=>sp.id===spaceId?{...sp,sceneIds:[...sp.sceneIds,destination.id]}:sp):current.spaces}:{...current,scenes};
      });
      return;
    }
    const point:Hotspot={id:uid(),type,title,text:'',target:'',yaw:placement.yaw,pitch:placement.pitch,
      ...(placement.night?{phase:'night' as const}:{}),
    };
    let imported:string|undefined;
    const kind=type==='video'?'video':'photo';
    if(type==='information'){
      const content=text?.trim();
      if(!content)throw Error('Écris le texte du point d’information.');
      point.text=content.slice(0,8000);
    }else if(type==='lien'){
      const checked=safeLink(url??'');
      if(!checked)throw Error('Indique une adresse valide.');
      point.url=checked;point.linkMode='embed';
    }else{
      const favorite=type==='image'?projectRef.current.defaultPhotoIcon:projectRef.current.defaultVideoIcon;
      if(favorite)Object.assign(point,{iconId:favorite.iconId,hoverIconId:favorite.hoverIconId,pressedIconId:favorite.pressedIconId,iconSize:favorite.iconSize});
      Object.assign(point,{mediaDisplay:'popup',...(type==='video'?{videoOpenFullscreen:true,videoAutoplay:false,videoLoop:false}:{})});
      if(file){
        if(type==='image'){
          if(file.size>40*1024*1024)throw Error('Photo : 40 Mo maximum.');
          imported=await decodePointPhoto(file);point.imageDataUrl=imported;
        }else{
          imported=await readImportedVideo(file,onConversionProgress);
          point.videoDataUrl=imported;
        }
      }else{
        const chosen=visitMedia(projectRef.current,type,scope(projectRef.current)).find(item=>item.key===mediaKey&&!item.pdf);
        if(!chosen)throw Error('Choisis un média de cet espace.');
        if(type==='image'&&chosen.dataUrl&&(isSafeFrameImage(chosen.dataUrl)||isCloudMediaRef(chosen.dataUrl)))point.imageDataUrl=chosen.dataUrl;
        else if(type==='video'&&chosen.dataUrl&&(isSafeVideoData(chosen.dataUrl)||isCloudMediaRef(chosen.dataUrl)))point.videoDataUrl=chosen.dataUrl;
        else if(type==='video'&&chosen.url&&isSafeMediaUrl(chosen.url))point.videoUrl=chosen.url;
        else throw Error('Ce média ne peut pas être utilisé ici.');
      }
    }
    const p=projectRef.current;
    if(visit!==mediaVisit.current||!validScene(p)||!matchesPreview())throw Error('Le panorama a changé. Aucun point n’a été ajouté.');
    if(imported&&!canRememberPointMedia(p,kind,imported))throw Error('La bibliothèque est pleine (300 médias).');
    const previewIcon=type==='lien'&&linkIcon?resolvePreviewLinkIcon(p,point,linkIcon):null;
    previewDraftOnlyRef.current=true;
    setProject(current=>{
      if(visit!==mediaVisit.current||!validScene(current))return current;
      const withMedia=imported?rememberPointMedia(current,kind,file?.name??title,imported):current;
      let nextPoint=previewIcon?.point??point,icons=previewIcon?.icons??withMedia.icons;
      if(!previewIcon&&!point.iconId){try{const styled=addPointGlyph(withMedia,point,defaultPointGlyphs[point.type]);nextPoint=styled.point;icons=styled.icons;}catch{/* Full icon libraries retain the existing fallback. */}}
      return {...withMedia,icons,scenes:current.scenes.map(s=>s.id===placement.sceneId?{...s,hotspots:[...s.hotspots,nextPoint]}:s)};
    });
  }
  async function addAltFrameImage(file?:File){
    const visit=mediaVisit.current;
    if(!file)return;
    const sceneId=activeId,hotspotId=selectedId;
    if(!sceneId||!hotspotId){setPhotoFeedback('Sélectionne un point Photo avant d’importer la photo « ouverte ».');return;}
    setPhotoFeedback('Import de la photo « ouverte »…');
    if(file.size>40*1024*1024){
      setPhotoFeedback('Photo trop volumineuse (40 Mo maximum).');
      return;
    }
    try {
      const data=await decodePointPhoto(file);
      if(visit!==mediaVisit.current||!hasMediaTarget(projectRef.current,sceneId,hotspotId))return;
      if(!canRememberPointMedia(projectRef.current,'photo',data))throw Error('Bibliothèque pleine (300 médias). Libère une place avant l’import.');
      setProject(p=>({...rememberPointMedia(p,'photo',file.name,data),scenes:p.scenes.map(sc=>sc.id!==sceneId?sc:{
        ...sc,hotspots:sc.hotspots.map(h=>h.id===hotspotId?{...h,altImageDataUrl:data,altImageUrl:undefined}:h)
      })}));
      setPhotoFeedback('Photo « ouverte » importée avec succès.');
      setStatus('Photo « ouverte » ajoutée au point');
    }catch(e){
      const message=e instanceof Error?e.message:'Impossible de lire cette photo.';
      setPhotoFeedback(message);
      setStatus('Import photo « ouverte » : '+message);
    }
  }
  async function addFrameImage(file?:File,placement?:{sceneId:string;hotspotId:string}){
    const visit=mediaVisit.current;
    if(!file)return;
    const sceneId=placement?.sceneId??activeId,hotspotId=placement?.hotspotId??selectedId;
    if(!sceneId||!hotspotId){setPhotoFeedback('Sélectionne un cadre photo ou un point Information avant d’importer une image.');return;}
    setPhotoFeedback('Import de la photo…');
    if(file.size>40*1024*1024){
      setPhotoFeedback('Photo trop volumineuse (40 Mo maximum).');
      return;
    }
    try {
      const data=await decodePointPhoto(file);
      if(visit!==mediaVisit.current||!hasMediaTarget(projectRef.current,sceneId,hotspotId))return;
      if(!canRememberPointMedia(projectRef.current,'photo',data))throw Error('Bibliothèque pleine (300 médias). Libère une place avant l’import.');
      setProject(p=>visit!==mediaVisit.current||!hasMediaTarget(p,sceneId,hotspotId)?p:({...rememberPointMedia(p,'photo',file.name,data),scenes:p.scenes.map(sc=>sc.id!==sceneId?sc:{
        ...sc,hotspots:sc.hotspots.map(h=>h.id===hotspotId?{...h,imageDataUrl:data,...(placement?{title:file.name.replace(/\.[^.]+$/,'').slice(0,120)}:{})}:h)
      })}));
      setPhotoFeedback('Photo importée avec succès.');
      setStatus('Photo ajoutée au panorama');
      {const added=project.scenes.find(sc=>sc.id===sceneId)?.hotspots.find(h=>h.id===hotspotId);if(!added||!isPopupMedia(added))requestLoupeFull(hotspotId);}   // incrustation : loupe en plein écran tout de suite
      setMediaPicker(null);
    }catch(e){
      if(visit!==mediaVisit.current)return;
      const message=e instanceof Error?e.message:'Impossible de lire cette photo.';
      setPhotoFeedback(message);
      setStatus('Import photo : '+message);
    }
  }
  async function attachPointPdf(file:File,sceneId:string,pointId:string){
    const visit=mediaVisit.current;
    const pdf=await readPointPdf(file);
    if(visit!==mediaVisit.current||!hasMediaTarget(projectRef.current,sceneId,pointId))return;
    if(!canRememberPointMedia(projectRef.current,'pdf',pdf.data))throw Error('Bibliothèque pleine (300 médias). Libère une place avant l’import.');
    applyPointPdf(pdf,sceneId,pointId,true);
  }
  function applyPointPdf(pdf:PointPdf,sceneId:string,pointId:string,remember=false){
    setProject(p=>{
      if(!p.scenes.some(sc=>sc.id===sceneId&&sc.hotspots.some(h=>h.id===pointId&&h.type==='image')))return p;
      const stored=remember?rememberPointMedia(p,'pdf',pdf.name,pdf.data):p;
      return {...stored,scenes:p.scenes.map(sc=>sc.id!==sceneId?sc:{...sc,hotspots:sc.hotspots.map(h=>h.id===pointId&&h.type==='image'?{...h,pdf}:h)})};
    });
    setMediaPicker(current=>current?.sceneId===sceneId&&current.hotspotId===pointId?null:current);
    setStatus('PDF « '+pdf.name+' » ajouté au point Photo'+(remember?' et à la bibliothèque.':'.'));
  }
  function pointPdfSettings(h:Hotspot){
    return <PointPdfSettings key={h.id} pdf={h.pdf} onImport={file=>attachPointPdf(file,activeId,h.id)}
      onPreview={()=>{if(h.pdf){setImageZoom(null);setPointPdfModal({pdf:h.pdf,title:h.title});}}}
      onRemove={()=>{patchPoint({pdf:undefined});setStatus('PDF retiré du point Photo.');}}/>;
  }
  function importFromPicker(){
    if(!mediaPicker)return;
    pendingMediaPlacement.current={sceneId:mediaPicker.sceneId,hotspotId:mediaPicker.hotspotId,type:mediaPicker.type};
    const input=placedMediaInput.current;
    if(input){input.accept=mediaPicker.type==='image'?'image/*,.heic,.heif':VIDEO_FILE_ACCEPT;input.value='';input.click();}
  }
  function pickFromLibrary(item:{name:string;dataUrl?:string;url?:string;pdf?:PointPdf}){
    const target=mediaPicker;if(!target)return;
    if(item.pdf&&target.type==='image'){applyPointPdf(item.pdf,target.sceneId,target.hotspotId);return;}
    setProject(p=>({...p,scenes:p.scenes.map(sc=>sc.id!==target.sceneId?sc:{...sc,hotspots:sc.hotspots.map(h=>h.id!==target.hotspotId?h:{
      ...h,
      ...(target.type==='image'?{imageDataUrl:item.dataUrl}:item.dataUrl?{videoDataUrl:item.dataUrl,videoUrl:''}:{videoUrl:item.url??'',videoDataUrl:undefined}),
      ...(target.fresh?{title:item.name.slice(0,120)}:{})
    })})}));
    setMediaPicker(null);
    setStatus((target.type==='image'?'Photo':'Vidéo')+' « '+item.name+' » ajoutée depuis la bibliothèque.');
  }
  function closeMediaPicker(){
    const target=mediaPicker;setMediaPicker(null);
    if(!target)return;
    // Le point reste placé et sélectionné : on retrouve ses réglages (icône, taille…) et on pourra choisir le média plus tard.
    setSelectedId(target.hotspotId);setPanel('points');setMode(null);setRightHidden(false);
    setStatus((target.type==='image'?'Point photo':'Point vidéo')+' créé sans média : choisis-le avec « '+(target.type==='image'?'Choisir une photo déjà utilisée':'Choisir une vidéo déjà utilisée')+' », ou règle son icône et sa taille.');
  }
  function mediaPickerEl(){
    return mediaPicker?<MediaPicker key={mediaVisitAtRender+':'+(currentSpace?.id??'all')} kind={mediaPicker.type} project={project} space={currentSpace?.sceneIds.includes(mediaPicker.sceneId)?currentSpace:null} onPick={pickFromLibrary} onDeleteLibrary={id=>setProject(p=>{if(mediaVisitAtRender!==mediaVisit.current)return p;const scope=currentSpace?(p.spaces??[]).find(sp=>sp.id===currentSpace.id):null;if(currentSpace&&(!scope||!libraryForVisitSpace(p,scope).some(m=>m.id===id)))return p;return {...p,mediaLibrary:(p.mediaLibrary??[]).filter(m=>m.id!==id)};})} onImport={importFromPicker} extraImport={mediaPicker.type==='image'?<PointPdfInput label="Importer un PDF depuis l’ordinateur" onImport={file=>attachPointPdf(file,mediaPicker.sceneId,mediaPicker.hotspotId)}/>:undefined} onClose={closeMediaPicker} banner={issueFocus?<IssueBanner focus={issueFocus}/>:undefined}/>:null;
  }
  const [splitTargetId,setSplitTargetId]=useState<string>('');
  const defaultSplitTarget=(sourceId:string):Scene|undefined=>{
    const idx=visibleScenes.findIndex(sc=>sc.id===sourceId);
    if(idx>=0&&visibleScenes[idx+1])return visibleScenes[idx+1];
    const sg=suggestDestinations(sourceId).find(s=>s.id!==sourceId);
    return (sg?visibleScenes.find(sc=>sc.id===sg.id):undefined)??visibleScenes.find(sc=>sc.id!==sourceId);
  };
  function cycleSplitTarget(delta:number){
    if(!active)return;
    const others=visibleScenes.filter(sc=>sc.id!==active.id);
    if(!others.length)return;
    const curIdx=others.findIndex(sc=>sc.id===splitTargetId);
    const next=others[((curIdx<0?0:curIdx)+delta+others.length)%others.length];
    if(next)setSplitTargetId(next.id);
  }
  function placeSplitArrow(yaw:number,pitch:number,advance:boolean){
    if(!active)return;
    const dest=visibleScenes.find(sc=>sc.id===splitTargetId&&sc.id!==active.id)??defaultSplitTarget(active.id);
    if(!dest){stopAutoNavigation();return;}
    const arrival=galleryOrientationRef.current[dest.id]??{
      yaw:dest.arrivalYaw??0,pitch:dest.arrivalPitch??0,zoom:panoramaArrivalZoom(dest)
    };
    const favorite=defaultNavigationIconSet();
    const twoPi=2*Math.PI;
    const norm=(v:number)=>((v%twoPi)+twoPi)%twoPi;
    const forward:Hotspot={
      id:uid(),type:'navigation',title:navigationTitleFor(dest.name),text:'',
      target:dest.id,yaw,pitch,
      arrivalYaw:arrival.yaw,arrivalPitch:arrival.pitch,arrivalZoom:arrival.zoom,
      arrivalZoomModel:'wide',arrivalCustom:true,
      ...(favorite?{iconId:favorite.iconId,hoverIconId:favorite.hoverIconId,pressedIconId:favorite.pressedIconId,iconSize:favorite.iconSize}:{})
    };
    const makeReturn=autoReturn&&!dest.hotspots.some(h=>h.type==='navigation'&&h.target===active.id);
    const backPoint:Hotspot|null=makeReturn?{
      id:uid(),type:'navigation',title:'Aller vers…',isReturn:true,text:'',target:active.id,
      yaw:norm(arrival.yaw+Math.PI),pitch:-0.12,
      arrivalYaw:norm(yaw+Math.PI),arrivalPitch:0,arrivalZoom:panoramaArrivalZoom(active),arrivalZoomModel:'wide',arrivalCustom:true,
      ...(favorite?{iconId:favorite.iconId,hoverIconId:favorite.hoverIconId,pressedIconId:favorite.pressedIconId,iconSize:favorite.iconSize}:{})
    }:null;
    setProject(p=>({...p,scenes:p.scenes.map(sc=>{
      if(backPoint&&sc.id===dest.id)return {...sc,hotspots:[...sc.hotspots,backPoint]};
      if(sc.id!==active.id)return sc;
      return {...sc,hotspots:[...sc.hotspots,forward]};
    })}));
    if(advance){
      nextArrivalRef.current={sceneId:dest.id,yaw:arrival.yaw,pitch:arrival.pitch,zoom:arrival.zoom};
      setArrivedVia({sceneId:dest.id,hotspotId:forward.id,fromSceneId:active.id});
      setActiveId(dest.id);setSelectedId('');setSelectedBarId('');
      setSplitTargetId(defaultSplitTarget(dest.id)?.id??'');
      setStatus('✓ Flèche vers « '+dest.name+' »'+(makeReturn?' + retour 180°':'')+' · Panorama suivant prêt.');
    }else{
      cycleSplitTarget(1);
      setStatus('✓ Flèche vers « '+dest.name+' » posée'+(makeReturn?' + retour 180°':'')+' · Vise une autre porte.');
    }
  }
  function stopAutoNavigation(){
    setAutoPending(null);setAutoNavigation(false);setGuide(null);setNavigationDraft(null);setDestinationEditId(null);
    setClassicDestinationOpen(false);setFullscreenGalleryOpen(false);
    setFullscreenCommandDrawerOpen(false);setGalleryPreviewSceneId(null);
    setGalleryPreviewPinned(false);setMode(null);setSelectedId('');setSplitTargetId('');
    setStatus('Mode Auto arrêté · Modifications non enregistrées à sauvegarder avec la disquette.');
  }
  function toggleAutoNavigation(){
    if(autoNavigation){stopAutoNavigation();return;}
    if(!active||preview)return;
    setAutoNavigation(true);setMode('navigation');setClassicDestinationOpen(false);
    setDestinationEditId(null);setNavigationDraft(null);
    setSplitTargetId(defaultSplitTarget(active.id)?.id??'');
    setGuide({phase:'forward',fwdYaw:cameraRef.current.yaw,fwdPitch:cameraRef.current.pitch});
    setStatus('Double affichage Auto · Vise à gauche, vérifie la destination à droite, puis clique Poser & Passer au suivant.');
  }
  function selectScene(id:string){
    if(currentSpace&&!visibleIds.has(id)){setStatus('Ce panorama n’appartient pas à l’espace sélectionné');return;}
    // Navigation directe : toujours revenir à la vue d'arrivée par défaut du panorama.
    // Une arrivée personnalisée PAR FLÈCHE ne s'applique qu'au clic sur cette flèche.
    setArrivedVia(null);nextArrivalRef.current=null;setActiveId(id);setPointPdfModal(null);
    setSelectedId('');setMode(null);
  }
  // Réutiliser le jeu Navigation réellement employé par le projet.
  // Ainsi Figurotta reprend ses trois PNG et sa taille 50px.
  function defaultNavigationIconSet(){
    if(project.defaultNavigationIcon&&project.icons.some(icon=>icon.id===project.defaultNavigationIcon!.iconId))return project.defaultNavigationIcon;
    if(project.iconPackId==='classic')return null;
    const valid=new Set(project.icons.map(icon=>icon.id));
    const counts=new Map<string,{iconId:string;hoverIconId?:string;pressedIconId?:string;iconSize:number;count:number}>();
    for(const scene of project.scenes)for(const point of scene.hotspots){
      if(point.type!=='navigation'||!point.iconId||!valid.has(point.iconId))continue;
      const iconSize=point.iconSize??28;
      const hoverIconId=point.hoverIconId&&valid.has(point.hoverIconId)?point.hoverIconId:undefined;
      const pressedIconId=point.pressedIconId&&valid.has(point.pressedIconId)?point.pressedIconId:undefined;
      const key=[point.iconId,hoverIconId??'',pressedIconId??'',iconSize].join('|');
      const old=counts.get(key);
      counts.set(key,old?{...old,count:old.count+1}:{iconId:point.iconId,hoverIconId,pressedIconId,iconSize,count:1});
    }
    const favorite=project.favoriteNavigationIconSet;
    if(favorite&&counts.has(favorite))return counts.get(favorite)!;
    return [...counts.values()].sort((a,b)=>b.count-a.count)[0]??null;
  }
  // Une seule procédure pour l'éditeur et la création plein écran :
  // mémoriser la direction de départ, orienter le panorama d'arrivée, puis valider.
  function createNavigationFromGallery(targetId:string){
    const source=project.scenes.find(scene=>scene.id===activeId);
    const destination=visibleScenes.find(scene=>scene.id===targetId);
    if(!source||!destination||source.id===destination.id)return;
    const camera=cameraRef.current;
    setNavigationDraft({
      sourceId:source.id,targetId:destination.id,
      sourceYaw:camera.sceneId===source.id?camera.yaw:source.arrivalYaw??0,
      sourcePitch:camera.sceneId===source.id?camera.pitch:source.arrivalPitch??0,
      existingPointId:destinationEditId??undefined
    });
    setFullscreenGalleryOpen(false);setFullscreenCommandDrawerOpen(false);
    setFullscreenToolsOpen(false);setHoveredGallerySceneId(null);
    setGalleryPreviewSceneId(null);setGalleryPreviewPinned(false);
    setClassicDestinationOpen(false);
    setStatus('Oriente le panorama '+destination.name+' puis clique sur Valider la direction.');
  }
  function confirmNavigationDirection(draftOverride?:{
    sourceId:string;targetId:string;sourceYaw:number;sourcePitch:number;existingPointId?:string;
    arrivalOverride?:{yaw:number;pitch:number;zoom:number};
    /** false : arrivée automatique (pas visée) ; sinon la vue de la flèche est une vue propre. */
    arrivalCustom?:boolean;
    /** Destination « espace » : id de l'espace visé ; null = repasser en destination panorama (efface l'espace) ; absent = ne pas toucher. */
    spaceId?:string|null;
  }){
    const draft=draftOverride??navigationDraft;
    if(!draft)return;
    const source=project.scenes.find(scene=>scene.id===draft.sourceId);
    const destination=project.scenes.find(scene=>scene.id===draft.targetId);
    if(!source||!destination){setNavigationDraft(null);return;}
    const arrival=(draftOverride?.arrivalOverride)??galleryOrientationRef.current[destination.id]??{
      yaw:destination.arrivalYaw??0,pitch:destination.arrivalPitch??0,zoom:panoramaArrivalZoom(destination)
    };
    const favorite=defaultNavigationIconSet();
    const id=draft.existingPointId??uid();
    const point:Hotspot={
      id,type:'navigation',title:navigationTitleFor(destination.name),text:'',
      target:destination.id,yaw:draft.sourceYaw,pitch:draft.sourcePitch,
      ...(draftOverride?.spaceId?{targetSpaceId:draftOverride.spaceId}:{}),
      arrivalYaw:arrival.yaw,arrivalPitch:arrival.pitch,arrivalZoom:arrival.zoom,
      arrivalZoomModel:'wide',arrivalCustom:draftOverride?.arrivalCustom??true,
      ...(favorite?{iconId:favorite.iconId,hoverIconId:favorite.hoverIconId,
        pressedIconId:favorite.pressedIconId,iconSize:favorite.iconSize}:{})
    };
    // Retour automatique B → A : la flèche est derrière nous à l'arrivée (cap + 180°) et, en revenant, on regarde à
    // l'opposé de l'aller (cap de départ + 180°). Seulement pour une NOUVELLE flèche, sans retour déjà présent, hors parcours Auto
    // (qui pose son retour lui-même, avec validation).
    const twoPi=2*Math.PI;
    const norm=(v:number)=>((v%twoPi)+twoPi)%twoPi;
    const makeReturn=autoReturn&&!draft.existingPointId&&!autoNavigation&&!destination.hotspots.some(h=>h.type==='navigation'&&h.target===source.id);
    const backPoint:Hotspot|null=makeReturn?{
      id:uid(),type:'navigation',title:'Aller vers…',isReturn:true,text:'',target:source.id,
      yaw:norm(arrival.yaw+Math.PI),pitch:-0.12,
      arrivalYaw:norm(draft.sourceYaw+Math.PI),arrivalPitch:0,arrivalZoom:panoramaArrivalZoom(source),arrivalZoomModel:'wide',arrivalCustom:true,
      ...(favorite?{iconId:favorite.iconId,hoverIconId:favorite.hoverIconId,pressedIconId:favorite.pressedIconId,iconSize:favorite.iconSize}:{})
    }:null;
    setProject(p=>({...p,scenes:p.scenes.map(sc=>{
      if(backPoint&&sc.id===destination.id)return {...sc,hotspots:[...sc.hotspots,backPoint]};
      if(sc.id!==source.id)return sc;
      return {
      ...sc,hotspots:draft.existingPointId?
        sc.hotspots.map(h=>h.id===draft.existingPointId?{
          ...h,target:destination.id,arrivalYaw:arrival.yaw,arrivalPitch:arrival.pitch,
          arrivalZoom:arrival.zoom,arrivalZoomModel:'wide' as const,arrivalCustom:draftOverride?.arrivalCustom??true,
          ...(draftOverride&&'spaceId' in draftOverride?{targetSpaceId:draftOverride.spaceId??undefined}:{})
        }:h):[...sc.hotspots,point]
      };
    })}));
    // Arriver automatiquement au panorama de destination avec l'orientation choisie.
    nextArrivalRef.current={sceneId:destination.id,yaw:arrival.yaw,pitch:arrival.pitch,zoom:arrival.zoom};
    setArrivedVia({sceneId:destination.id,hotspotId:id,fromSceneId:source.id});
    setActiveId(destination.id);setSelectedId('');setSelectedBarId('');
    setMode(autoNavigation?'navigation':null);setPreview(false);setPanel('panoramas');
    setNavigationDraft(null);setDestinationEditId(null);
    setNavigationPickerOpen(false);setClassicDestinationOpen(false);
    setFullscreenGalleryOpen(false);setFullscreenCommandDrawerOpen(false);
    setGalleryPreviewSceneId(null);setGalleryPreviewPinned(false);
    setStatus('Flèche '+(draft.existingPointId?'mise à jour':'créée')+' vers '+destination.name+(backPoint?' · retour créé (vue à 180°)':'')+(autoNavigation?' · Auto : place la flèche suivante.':' · Enregistre avec la disquette.'));
  }
  // ── Parcours guidé ──────────────────────────────────────────────────────────
  // Aller : la flèche part vers le panorama SUIVANT dans l'ordre, on y arrive en regardant dans le même sens (on avance).
  // Retour : dans ce panorama on fait demi-tour (180°), on valide la vue, la flèche retour est posée, puis on repart en avant.
  // Mode Auto : le clic sur la cible ouvre la galerie 360° pour choisir le panorama d'arrivée (suggestion par numéro de scan).
  const arrivalDraftRef=useRef<{id:string;yaw:number;pitch:number;zoom:number}|null>(null);
  const [autoPending,setAutoPending]=useState<{yaw:number;pitch:number}|null>(null);
  function openAutoGallery(yaw:number,pitch:number){
    if(!active||!autoNavigation||preview)return;
    const index=visibleScenes.findIndex(sc=>sc.id===active.id);
    if(visibleScenes.length<2){setStatus('Il faut au moins deux panoramas pour créer une flèche.');return;}
    setAutoPending({yaw,pitch});
    setFullscreenGalleryOpen(false);setNavigationPickerOpen(false);
    setClassicDestinationSearch('');
    setClassicDestinationTab('panorama');
    setClassicDestinationPreviewId(suggestDestinations(active.id)[0]?.id??visibleScenes[index+1]?.id??visibleScenes.find(sc=>sc.id!==active.id)?.id??null);
    setClassicDestinationOpen(true);
  }
  /** Bascule entre les onglets « Panorama » et « Espace » de la galerie de destination :
   * l'aperçu central montre toujours le panorama qui recevra la vue d'arrivée. */
  function switchClassicDestinationTab(tab:'panorama'|'space'){
    setClassicDestinationTab(tab);
    setClassicDestinationSearch('');
    if(tab==='space'){
      const spaces=(project.spaces??[]).filter(sp=>spaceEntrySceneId(project,sp));
      const chosen=spaces.find(sp=>sp.id===classicDestinationSpaceId)??spaces.find(sp=>sp.id===selected?.targetSpaceId)??spaces[0]??null;
      setClassicDestinationSpaceId(chosen?.id??null);
      if(chosen)setClassicDestinationPreviewId(spaceEntrySceneId(project,chosen)??null);
    }else if(active&&classicDestinationPreviewId&&!visibleScenes.some(sc=>sc.id===classicDestinationPreviewId)){
      setClassicDestinationPreviewId(selected?.target||suggestDestinations(active.id)[0]?.id||visibleScenes.find(sc=>sc.id!==active.id)?.id||null);
    }
  }
  /** Validation de l'onglet « Espace » : la destination du point devient l'espace choisi,
   * et la vue d'arrivée réglée au centre est celle de son panorama d'entrée. */
  function confirmClassicSpaceDestination(){
    const space=(project.spaces??[]).find(sp=>sp.id===classicDestinationSpaceId);
    if(!space||!active)return;
    const entryId=spaceEntrySceneId(project,space);
    if(!entryId){setStatus('Cet espace ne contient aucun panorama disponible.');return;}
    if(entryId===active.id){setStatus('Le panorama d’entrée de cet espace est déjà celui de départ.');return;}
    if(autoNavigation&&autoPending){
      const p=autoPending;setAutoPending(null);setClassicDestinationOpen(false);
      if(space.id!==activeSpaceId)setActiveSpaceId(space.id);
      confirmNavigationDirection({sourceId:active.id,targetId:entryId,sourceYaw:p.yaw,sourcePitch:p.pitch,spaceId:space.id});
      return;
    }
    if(!selected||selected.type!=='navigation')return;
    if(!autoNavigation){setNavigationDestination(entryId,space.id);return;}
    if(space.id!==activeSpaceId)setActiveSpaceId(space.id);
    confirmNavigationDirection({sourceId:active.id,targetId:entryId,sourceYaw:selected.yaw,sourcePitch:selected.pitch,existingPointId:selected.id,spaceId:space.id});
  }
  function guidedForward(yaw:number,pitch:number,destinationId?:string){
    if(!active)return;
    const index=visibleScenes.findIndex(sc=>sc.id===active.id);
    const next=destinationId?visibleScenes.find(sc=>sc.id===destinationId):visibleScenes[index+1];
    if(!next){stopAutoNavigation();setStatus('Dernier panorama atteint · le parcours est terminé. Enregistre avec la disquette.');return;}
    const existing=active.hotspots.find(h=>h.type==='navigation'&&h.target===next.id);
    const prevId=active.id;
    const alreadyBack=next.hotspots.some(h=>h.type==='navigation'&&h.target===prevId);
    // Vue d'arrivée = la vue réellement visée dans l'aperçu de destination (cible + inclinaison), sinon le cap de la flèche.
    const aim=destinationId?galleryOrientationRef.current[destinationId]:undefined;
    const arrival=aim?{yaw:aim.yaw,pitch:aim.pitch,zoom:aim.zoom??panoramaArrivalZoom(next)}:{yaw:existing?.yaw??yaw,pitch:0,zoom:panoramaArrivalZoom(next)};
    confirmNavigationDirection({
      sourceId:active.id,targetId:next.id,sourceYaw:existing?.yaw??yaw,sourcePitch:existing?.pitch??pitch,
      existingPointId:existing?.id,arrivalOverride:arrival,arrivalCustom:!!aim
    });
    const fwdYaw=existing?.yaw??yaw,fwdPitch=existing?.pitch??pitch;
    if(alreadyBack){setGuide({phase:'forward',fwdYaw,fwdPitch});return;}
    // On arrive déjà tourné à 180° : il ne reste qu'à valider la vue pour le retour.
    const half=(fwdYaw+Math.PI)%(2*Math.PI);
    nextArrivalRef.current={sceneId:next.id,yaw:half,pitch:0,zoom:panoramaArrivalZoom(next)};
    setGuide({phase:'back',prevId,fwdYaw,fwdPitch});
    setStatus('Retour · '+next.name+' : tourne la vue vers l’arrière (180°) puis clique sur « Valider le retour ».');
  }
  function guidedBack(){
    if(!active||!guide||guide.phase!=='back'||!guide.prevId)return;
    const origin=project.scenes.find(sc=>sc.id===guide.prevId);
    const camera=cameraRef.current;
    if(!origin||camera.sceneId!==active.id)return;
    const favorite=defaultNavigationIconSet();
    const point:Hotspot={
      id:uid(),type:'navigation',title:'Aller vers…',isReturn:true,text:'',target:origin.id,
      yaw:camera.yaw,pitch:camera.pitch,
      // En revenant, on regarde à l'opposé de l'aller : on remonte l'allée.
      arrivalYaw:(guide.fwdYaw+Math.PI)%(2*Math.PI),arrivalPitch:0,arrivalZoom:panoramaArrivalZoom(origin),arrivalZoomModel:'wide',
      ...(favorite?{iconId:favorite.iconId,hoverIconId:favorite.hoverIconId,pressedIconId:favorite.pressedIconId,iconSize:favorite.iconSize}:{})
    };
    patchScene(sc=>({...sc,hotspots:[...sc.hotspots,point]}));
    setTurnRequest({n:Date.now(),yaw:guide.fwdYaw,pitch:guide.fwdPitch});
    setGuide({phase:'forward',fwdYaw:guide.fwdYaw,fwdPitch:guide.fwdPitch});
    setStatus('Retour créé vers '+origin.name+' · Continue : vise la suite et clique sur +.');
  }
  function guidedSkipBack(){
    if(!guide||guide.phase!=='back')return;
    setTurnRequest({n:Date.now(),yaw:guide.fwdYaw,pitch:guide.fwdPitch});
    setGuide({phase:'forward',fwdYaw:guide.fwdYaw,fwdPitch:guide.fwdPitch});
    setStatus('Pas de retour ici · Continue : vise la suite et clique sur +.');
  }
  function validateFullscreenDestination(targetId:string){
    if(!active||targetId===active.id)return;
    // The source arrow position is preserved if a navigation marker was just placed.
    // Otherwise the crosshair on the source panorama is its current camera center.
    const existing=destinationEditId?active.hotspots.find(h=>h.id===destinationEditId&&h.type==='navigation'):undefined;
    const camera=cameraRef.current;
    const view=camera.sceneId===active.id?camera:{
      yaw:active.arrivalYaw??0,pitch:active.arrivalPitch??0
    };
    confirmNavigationDirection({
      sourceId:active.id,targetId,
      sourceYaw:existing?.yaw??view.yaw,
      sourcePitch:existing?.pitch??view.pitch,
      existingPointId:existing?.id
    });
    setFullscreenSelectedDestinationId(null);
  }
  function chooseFullscreenScene(id:string){
    if(!visibleIds.has(id))return;
    selectScene(id);
    setFullscreenGalleryOpen(true);
    setFullscreenCommandDrawerOpen(true);
  }
  function stepFullscreenScene(direction:-1|1){
    if(!visibleScenes.length)return;
    const idx=visibleScenes.findIndex(sc=>sc.id===activeId);
    const next=visibleScenes[(idx+direction+visibleScenes.length)%visibleScenes.length];
    if(next)chooseFullscreenScene(next.id);
  }
  function goThroughArrow(h:Hotspot,fromSceneId:string){
    const space=h.targetSpaceId?(project.spaces??[]).find(item=>item.id===h.targetSpaceId):null;
    // Le panorama d'entrée de l'espace est recalculé lors de chaque navigation :
    // pas de copie de médias, et le choix reste valide si l'espace est réorganisé.
    const destination=resolveNavigationTarget(project,h);
    if(!destination||!project.scenes.some(sc=>sc.id===destination&&!sc.excluded))return;
    if(space)setActiveSpaceId(space.id);
    else if(!visibleIds.has(destination))setActiveSpaceId(null);
    nextArrivalRef.current=h.arrivalYaw!==undefined&&arrowImposesArrival(h,project.scenes.find(sc=>sc.id===destination))?{sceneId:destination,yaw:h.arrivalYaw,pitch:h.arrivalPitch??0,zoom:panoramaArrivalZoom(h)}:null;
    setArrivedVia({sceneId:destination,hotspotId:h.id,fromSceneId});
    setActiveId(destination);setSelectedId('');setMode(null);
  }
  function setArrowArrival(fromSceneId:string,hotspotId:string,view:{yaw:number;pitch:number;zoom:number}|null){
    setProject(p=>({...p,scenes:p.scenes.map(sc=>sc.id!==fromSceneId?sc:{...sc,hotspots:sc.hotspots.map(h=>h.id!==hotspotId?h:
      view?{...h,arrivalYaw:view.yaw,arrivalPitch:view.pitch,arrivalZoom:view.zoom,arrivalZoomModel:'wide' as const,arrivalCustom:true}:{...h,arrivalYaw:undefined,arrivalPitch:undefined,arrivalZoom:undefined,arrivalZoomModel:undefined})})}));
  }
  function saveArrivalForArrow(){
    if(!active||!viaHotspot)return;
    const view=cameraRef.current;
    if(view.sceneId!==active.id){setStatus('Oriente d’abord le panorama puis réessaie');return;}
    setArrowArrival(arrivedVia!.fromSceneId,viaHotspot.id,{yaw:view.yaw,pitch:view.pitch,zoom:view.zoom});
    setStatus('Vue d’arrivée enregistrée pour cette flèche');
  }
  async function importStaging(sceneId:string,id:StagingStyle,file?:File){
    if(!file)return;
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>40*1024*1024){
      setStatus('Ambiance : JPG, PNG ou WebP, 40 Mo maximum');return;
    }
    const original=projectRef.current.scenes.find(sc=>sc.id===sceneId)?.dataUrl;
    try{
      const image=await createImageBitmap(file);
      const is360=image.width===2*image.height;
      image.close();
      if(!is360){setStatus('Choisis un panorama 360° au format 2:1 (largeur = 2 × hauteur).');return;}
      const data=await readPanorama(file);
      setProject(p=>({...p,scenes:p.scenes.map(sc=>sc.id===sceneId&&sc.dataUrl===original?{...sc,stagingViews:{...sc.stagingViews,[id]:data}}:sc)}));
      setStatus('Ambiance importée. Vérifie en Aperçu, puis enregistre le projet.');
    }catch{setStatus('Impossible de lire ce panorama d’ambiance.');}
  }
  function stagingControls(scene:Scene,expanded=false){
    if(scene.kind==='video360')return null;
    const ids=STAGING_STYLES;
    return <details className="nv-staging-uploads" open={expanded||undefined}><summary>Ambiances déco · {Object.keys(scene.stagingViews??{}).length}/5</summary>
      <p className="hint">Ajoute une variante 360° (2:1) prise du même point de vue. Seules les ambiances importées s’affichent aux visiteurs. L’original et les points sont conservés.</p>
      {ids.map((id,i)=><div className="nv-staging-upload" key={id}>
        <strong>{stagingLabels()[2+i]}{scene.stagingViews?.[id]?' · ✓':''}</strong>
        {scene.stagingViews?.[id]&&<button type="button" aria-label={'Retirer '+stagingLabels()[2+i]} onClick={()=>setProject(p=>({...p,scenes:p.scenes.map(sc=>{
          if(sc.id!==scene.id)return sc;const next={...sc.stagingViews};delete next[id];return {...sc,stagingViews:Object.keys(next).length?next:undefined};
        })}))}>Retirer</button>}
        <input aria-label={'Importer '+stagingLabels()[2+i]} type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{void importStaging(scene.id,id,e.target.files?.[0]);e.target.value='';}}/>
      </div>)}
    </details>;
  }
  function nightSceneControls(scene:Scene,open=false){
    const source=project.scenes.find(other=>other.id===scene.nightSourceSceneId);
    const configured=!!(scene.nightDataUrl||source);
    if(scene.kind==='video360')return <p className="hint">Les variantes Jour / Nuit et Avant / Après utilisent des photos 360°.</p>;
    const legacy=legacyComparison(scene);
    const settings=scene.comparison??(legacy?{showAfter:scene.pairToLabel,showBefore:scene.pairBackLabel}:undefined);
    const variantChoice=<div className="nv-variant-mode" role="group" aria-label="Type de comparaison panoramique">
      <button type="button" aria-pressed={!settings} onClick={()=>{patchScene(s=>({...s,comparison:undefined,pairMode:'daynight'}));setNightSceneId(null);}}>Jour / Nuit</button>
      <button type="button" aria-pressed={!!settings} onClick={()=>{if(!settings)patchScene(s=>({...s,comparison:s.comparison??{}}));setNightSceneId(null);}}>Avant / Après</button>
    </div>;
    return <InspectorSection title={settings?'Mode Avant / Après':'Mode Jour / Nuit'} initiallyOpen={open}><div className="nv-night-settings">
      {variantChoice}
      <PanoramaComparisonSettings mode={settings?'beforeAfter':'dayNight'} key={mediaVisitAtRender+':'+scene.id+':'+(settings?'after':'night')} scene={legacy?{...scene,comparison:{...settings,...(scene.nightYaw!==undefined&&scene.nightPitch!==undefined?{afterView:{yaw:scene.nightYaw,pitch:scene.nightPitch,zoom:scene.nightZoom??60}}:{})}}:scene} after={scene.nightDataUrl??source?.dataUrl}
        thumb={sceneThumbs[scene.id]} afterThumb={source?sceneThumbs[source.id]:undefined}
        focusSignal={comparisonFocus} inheritedStyle={{background:effectiveBar.button,ink:effectiveBar.icon,outline:effectiveBar.buttonOutline,outlineWidth:effectiveBar.buttonOutlineWidth??1}}
        afterChoices={visibleScenes.filter(other=>other.id!==scene.id&&other.kind!=='video360'&&!!other.dataUrl)}
        onChoose={id=>{if(!visibleScenes.some(other=>other.id===id&&id!==scene.id&&other.kind!=='video360'&&!!other.dataUrl))return;if(scene.nightSourceSceneId===id&&!scene.nightDataUrl)return;patchScene(s=>({...s,nightSourceSceneId:id,nightDataUrl:undefined,nightYaw:undefined,nightPitch:undefined,nightZoom:undefined,comparison:s.comparison?{...s.comparison,afterView:undefined}:undefined}));setNightSceneId(null);}}
        onRemove={()=>{patchScene(s=>({...s,nightDataUrl:undefined,nightSourceSceneId:undefined,nightYaw:undefined,nightPitch:undefined,nightZoom:undefined,comparison:s.comparison?{...s.comparison,afterView:undefined}:undefined}));setNightSceneId(null);}}
        onSaveView={view=>{
          patchScene(s=>s.comparison?{...s,comparison:{...s.comparison,afterView:view}}:{...s,nightYaw:view.yaw,nightPitch:view.pitch,nightZoom:view.zoom});
          setStatus('Cadrage de destination défini · enregistre le projet.');
        }}
        onResetView={()=>patchScene(s=>s.comparison?{...s,comparison:{...s.comparison,afterView:undefined}}:{...s,nightYaw:undefined,nightPitch:undefined,nightZoom:undefined})}
        onSettings={comparison=>patchScene(s=>({...s,comparison:legacy&&s.nightYaw!==undefined&&s.nightPitch!==undefined&&!comparison.afterView?{...comparison,afterView:{yaw:s.nightYaw,pitch:s.nightPitch,zoom:s.nightZoom??60}}:comparison}))}/>
      {!settings&&configured&&<>
        <p className="hint-inline">En mode Nuit, seul le choix Jour / Nuit reste affiché.</p>
        <label className="nv-night-color-picker">Couleur du bouton Nuit
          <input type="color" aria-label="Couleur du bouton Nuit" value={project.barStyle.dayNightColor??'#2f72b4'} onChange={e=>changeBarStyle({dayNightColor:e.target.value})}/>
        </label>
        <div className="nv-daynight-preview">
          <button type="button" className={nightSceneId===scene.id?'':'is-active'} onClick={()=>setNightSceneId(null)}>☀ Jour</button>
          <button type="button" className={nightSceneId===scene.id?'is-active':''} onClick={()=>setNightSceneId(scene.id)}>☾ Nuit</button>
        </div>
      </>}
      <small className="hint-inline">Pour un fondu parfaitement aligné, utilise deux photos prises depuis le même point et orientées de la même façon.</small>
    </div></InspectorSection>;
  }
  function saveArrivalView(){
    if(!active)return;
    const view=cameraRef.current;
    if(view.sceneId!==active.id){setStatus('Oriente d’abord le panorama puis réessaie');return;}
    setOpenTopMenu(null);
    setNavigationDrawerOpen(false);
    patchScene(sc=>({...sc,arrivalYaw:view.yaw,arrivalPitch:view.pitch,arrivalZoom:view.zoom,arrivalZoomModel:'wide'}));
    setStatus('Vue d’arrivée définie pour '+active.name+' · Enregistre le projet avec la disquette.');
  }
  async function saveTargetViewFromDock(){
    if(!active||preview||mode||autoNavigation||savingManually||savingRef.current||lock)return;
    const view=cameraRef.current;
    if(view.sceneId!==active.id||![view.yaw,view.pitch,view.zoom].every(Number.isFinite)){
      setStatus('Attends le chargement du panorama avant d’enregistrer la vue cible.');
      return;
    }
    previewDraftOnlyRef.current=true;
    flushSync(()=>{
      if(nightActive){
        const zoom=panoramaViewerZoomLevel(view.zoom);
        patchScene(sc=>sc.comparison?{...sc,comparison:{...sc.comparison,afterView:{yaw:view.yaw,pitch:view.pitch,zoom}}}:
          {...sc,nightYaw:view.yaw,nightPitch:view.pitch,nightZoom:zoom});
      }else if(viaHotspot&&arrivedVia){
        setArrowArrival(arrivedVia.fromSceneId,viaHotspot.id,view);
      }else{
        patchScene(sc=>({...sc,arrivalYaw:view.yaw,arrivalPitch:view.pitch,arrivalZoom:view.zoom,arrivalZoomModel:'wide'}));
      }
    });
    if(await manualSave(false,false,false))setStatus(nightActive?'Cadrage de la variante enregistré dans le brouillon.':
      viaHotspot?'Vue cible de cette flèche enregistrée dans le brouillon.':'Vue d’arrivée de ce panorama enregistrée dans le brouillon.');
  }
  async function savePreviewTargetView(view:PreviewView){
    if(!preview||savingManually||savingRef.current||lock||previewViewRef.current!==view)return false;
    const draft=projectRef.current;
    const scene=draft.scenes.find(s=>s.id===view.sceneId&&!s.excluded);
    const spaceId=view.spaceId??currentSpace?.id;
    if(!scene||(spaceId&&!draft.spaces?.find(space=>space.id===spaceId)?.sceneIds.includes(scene.id)))return false;
    if(view.night&&!scene.nightDataUrl&&!draft.scenes.some(s=>s.id===scene.nightSourceSceneId))return false;
    const via=!view.night&&view.via;
    if(via){
      const hotspot=draft.scenes.find(s=>s.id===via.fromSceneId&&!s.excluded)?.hotspots.find(h=>h.id===via.hotspotId);
      if(!hotspot||resolveNavigationTarget(draft,hotspot)!==view.sceneId)return false;
    }
    const zoom=panoramaViewerZoomLevel(view.zoom);
    previewDraftOnlyRef.current=true;
    flushSync(()=>{
      if(via){
        // Comme dans l’éditeur : une arrivée par sphère modifie cette liaison.
        // La vue par défaut et les autres chemins vers le panorama restent intacts.
        setArrowArrival(via.fromSceneId,via.hotspotId,view);
        return;
      }
      setProject(p=>({...p,scenes:p.scenes.map(s=>{
        if(s.id!==view.sceneId)return s;
        if(!view.night)return {...s,arrivalYaw:view.yaw,arrivalPitch:view.pitch,arrivalZoom:view.zoom,arrivalZoomModel:'wide'};
        return s.comparison?{...s,comparison:{...s.comparison,afterView:{yaw:view.yaw,pitch:view.pitch,zoom}}}:
          {...s,nightYaw:view.yaw,nightPitch:view.pitch,nightZoom:zoom};
      })}));
    });
    return manualSave(false,false,false);
  }
  // Deleting an item is not a request to open the panorama settings sheet.
  function dismissDeletedPoint(id:string){
    if(selectedId!==id)return;
    setRightHidden(true);setSelectedId('');setPointDetail(null);setMaskDraw(null);
    setDestinationEditId(null);setClassicDestinationOpen(false);setNavigationPickerOpen(false);
    setFullscreenToolsOpen(false);setMode(null);
  }
  function removeAutoNavigationArrow(id:string){
    if(!active||!active.hotspots.some(h=>h.id===id))return;
    patchScene(sc=>({...sc,hotspots:sc.hotspots.filter(h=>h.id!==id)}));
    dismissDeletedPoint(id);
    setStatus('Élément supprimé du panorama · Enregistre avec la disquette.');
  }
  function moveHotspot(id:string,yaw:number,pitch:number){
    // Une flèche de retour déplacée à la main garde exactement la hauteur choisie (sinon elle est abaissée automatiquement près d'une flèche d'avancée).
    patchScene(sc=>({...sc,hotspots:sc.hotspots.map(h=>h.id===id?{...h,yaw,pitch,...(isReturnLink(h)?{pitchFixed:true}:{})}:h)}));
  }
  function dropIcon(payload:string,yaw:number,pitch:number){
    if(payload.startsWith('media:')){
      if(!active)return;
      const mediaId=payload.slice(6);
      const item=(project.mediaLibrary??[]).find(m=>m.id===mediaId);
      if(!item||item.kind==='pdf')return;
      const r=resolveLink(item);
      if(r.problem)return;
      const h:Hotspot=item.kind==='photo'
        ?{id:uid(),type:'image',title:item.name,text:'',target:'',yaw,pitch,mediaDisplay:'popup',
          ...(item.provider==='local'&&item.data?{imageDataUrl:item.data}:{imageUrl:r.image})}
        :{id:uid(),type:'video',title:item.name,text:'',target:'',yaw,pitch,mediaDisplay:'popup',videoOpenFullscreen:true,
          ...(item.provider==='local'&&item.data?{videoDataUrl:item.data}:r.video?{videoUrl:r.video}:{videoEmbed:r.embed,videoUrl:''})};
      patchScene(sc=>({...sc,hotspots:[...sc.hotspots,h]}));
      setPanel('points');setSelectedId(h.id);setMode(null);
      setStatus((item.kind==='photo'?'Photo':'Vidéo')+' « '+item.name+' » positionnée dans le panorama');
      return;
    }
    // `payload` = identifiant d'une icône seule, ou JSON d'un jeu complet (normal + survol + clic).
    let set:{iconId:string;hoverIconId?:string;pressedIconId?:string;size?:number}|null=null;
    if(payload.startsWith('{')){
      try{
        const v=JSON.parse(payload) as Record<string,unknown>;
        if(typeof v.iconId==='string')set={iconId:v.iconId,
          hoverIconId:typeof v.hoverIconId==='string'?v.hoverIconId:undefined,
          pressedIconId:typeof v.pressedIconId==='string'?v.pressedIconId:undefined,
          size:typeof v.size==='number'&&Number.isFinite(v.size)?Math.max(16,Math.min(120,v.size)):undefined};
      }catch{/* payload invalide : ignoré */}
    }else set={iconId:payload};
    const exists=(id?:string)=>!!id&&project.icons.some(i=>i.id===id);
    if(!active||!set||!exists(set.iconId))return;
    const icon=project.icons.find(i=>i.id===set!.iconId)!;
    const h:Hotspot={id:uid(),type:'information',title:icon.name,text:'',target:'',yaw,pitch,iconId:set.iconId,
      ...(exists(set.hoverIconId)?{hoverIconId:set.hoverIconId}:{}),
      ...(exists(set.pressedIconId)?{pressedIconId:set.pressedIconId}:{}),
      ...(set.size?{iconSize:set.size}:{})};
    patchScene(sc=>({...sc,hotspots:[...sc.hotspots,h]}));
    setPanel('points');setSelectedId(h.id);setMode(null);
    setStatus('Icône positionnée : déplace-la dans le panorama pour l’ajuster');
  }
  function patchScene(patch:(s:Scene)=>Scene){
    setProject(p=>({...p,scenes:p.scenes.map(s=>s.id===activeId?patch(s):s)}));
  }
  function finishFlightZone(zone:FlightZone|null){
    if(!flightDraw)return;
    setFlightDraw(null);
    if(!zone)return;
    const {sceneId,kind}=flightDraw;
    setProject(p=>({...p,scenes:p.scenes.map(s=>s.id===sceneId?{...s,flightZones:{...s.flightZones,[kind]:zone}}:s)}));
    setStatus('Zone de vol tracée. Enregistre le projet pour la conserver.');
  }
  // Glisser-déposer des scènes (1D liste et 2D grille) : suit le pointeur en direct en 2D (aucun rendu React pendant le glissement),
  // décale les autres scènes sur les axes X/Y avec une animation fluide, et fait défiler la liste près des bords.
  function startSceneDrag(e:React.PointerEvent<HTMLDivElement>,index:number){
    if(e.button!==0||sortBusy.current)return;
    const targetEl=e.target as HTMLElement;
    if(targetEl.closest('.nv-scene-include,.nv-scene-360-preview-btn,.nv-space-exclude,.nv-scene-delete-project,.nv-scene-duplicate'))return;
    if(e.pointerType==='touch'&&!targetEl.closest('.scene-grip'))return;
    const container=scenesRef.current;
    if(!container)return;
    const slots=Array.from(container.querySelectorAll<HTMLElement>(':scope > .scene-slot'));
    const el=slots[index];
    const id=project.scenes[index]?.id;
    if(!el||!id)return;
    const pointerId=e.pointerId,startX=e.clientX,startY=e.clientY,startScroll=container.scrollTop;
    const lefts=slots.map(n=>n.offsetLeft),tops=slots.map(n=>n.offsetTop);
    const widths=slots.map(n=>n.offsetWidth),heights=slots.map(n=>n.offsetHeight);
    const crect=container.getBoundingClientRect();
    let started=false,to=index,lastX=startX,lastY=startY,raf=0,zoneSince=0;
    const layout=()=>{
      const dx=lastX-startX;
      const dy=lastY-startY+(container.scrollTop-startScroll);
      el.style.transform=`translate3d(${dx}px,${dy}px,0) scale(1.04)`;

      const curRect=container.getBoundingClientRect();
      const curX=lastX-curRect.left+container.scrollLeft;
      const curY=lastY-curRect.top+container.scrollTop;

      for(let k=0;k<slots.length;k++){
        const padX=widths[k]*0.12;
        const padY=heights[k]*0.12;
        if(
          curX>=lefts[k]+padX&&
          curX<=lefts[k]+widths[k]-padX&&
          curY>=tops[k]+padY&&
          curY<=tops[k]+heights[k]-padY
        ){
          to=k;
          break;
        }
      }

      slots.forEach((n,j)=>{
        if(j===index)return;
        let destIdx=j;
        if(index<to&&j>index&&j<=to)destIdx=j-1;
        else if(index>to&&j>=to&&j<index)destIdx=j+1;
        if(destIdx!==j){
          const sx=lefts[destIdx]-lefts[j];
          const sy=tops[destIdx]-tops[j];
          n.style.transform=`translate3d(${sx}px,${sy}px,0)`;
        }else{
          n.style.transform='';
        }
      });
    };
    const tick=(now:number)=>{
      const edge=30;
      const depth=lastY<crect.top+edge?crect.top+edge-lastY:lastY>crect.bottom-edge?lastY-(crect.bottom-edge):0;
      if(!depth)zoneSince=0;
      else{
        if(!zoneSince)zoneSince=now;
        if(now-zoneSince>140){
          const ratio=Math.min(1,depth/edge);
          const v=Math.max(1,Math.round(13*ratio*ratio))*(lastY<crect.top+edge?-1:1);
          container.scrollTop+=v;
          layout();
        }
      }
      raf=requestAnimationFrame(tick);
    };
    const move=(ev:PointerEvent)=>{
      if(ev.pointerId!==pointerId)return;
      lastX=ev.clientX;
      lastY=ev.clientY;
      if(!started){
        if(Math.hypot(ev.clientX-startX,ev.clientY-startY)<5)return;
        started=true;
        el.classList.add('is-dragging');
        container.classList.add('is-sorting');
        document.body.classList.add('nv-is-sorting');
        raf=requestAnimationFrame(tick);
      }
      ev.preventDefault();
      layout();
    };
    const finish=(commit:boolean)=>{
      document.removeEventListener('pointermove',move);
      document.removeEventListener('pointerup',up);
      document.removeEventListener('pointercancel',cancel);
      document.removeEventListener('keydown',key);
      document.body.classList.remove('nv-is-sorting');
      cancelAnimationFrame(raf);
      if(!started)return;
      suppressClick.current=true;
      window.setTimeout(()=>{suppressClick.current=false;},0);
      sortBusy.current=true;
      const apply=commit&&to!==index;
      const finalX=apply?lefts[to]-lefts[index]:0;
      const finalY=apply?tops[to]-tops[index]:0;
      el.classList.add('is-settling');
      el.style.transform=`translate3d(${finalX}px,${finalY}px,0) scale(1)`;
      if(!apply)slots.forEach(n=>{if(n!==el)n.style.transform='';});
      window.setTimeout(()=>{
        if(apply)flushSync(()=>moveScene(id,to>index?to+1:to));
        slots.forEach(n=>{n.style.transition='none';n.style.transform='';n.classList.remove('is-dragging','is-settling');});
        container.classList.remove('is-sorting');
        requestAnimationFrame(()=>{slots.forEach(n=>{n.style.transition='';});sortBusy.current=false;});
      },170);
    };
    const up=(ev:PointerEvent)=>{if(ev.pointerId===pointerId)finish(true);};
    const cancel=(ev:PointerEvent)=>{if(ev.pointerId===pointerId)finish(false);};
    const key=(ev:KeyboardEvent)=>{if(ev.key==='Escape')finish(false);};
    document.addEventListener('pointermove',move,{passive:false});
    document.addEventListener('pointerup',up);
    document.addEventListener('pointercancel',cancel);
    document.addEventListener('keydown',key);
  }
  // Réordonne les scènes. `insertAt` = position d'insertion (0..n) dans l'ordre actuel.
  // Les liens de navigation utilisent les identifiants : aucun lien n'est cassé par le changement d'ordre.
  function moveScene(id:string,insertAt:number){
    setProject(p=>{
      const from=p.scenes.findIndex(sc=>sc.id===id);
      if(from<0)return p;
      const target=Math.max(0,Math.min(p.scenes.length,insertAt));
      const to=target>from?target-1:target;
      if(to===from)return p;
      const scenes=[...p.scenes];
      const [moved]=scenes.splice(from,1);
      scenes.splice(to,0,moved);
      return {...p,scenes};
    });
  }
  /** Place un point proposé à la position actuelle de la caméra. Lien/téléphone seulement si l'information est vérifiée. */
  function placeInterestPoint(s:InterestSuggestion){
    const cam=cameraRef.current;
    if(!activeId||cam.sceneId!==activeId){setStatus('Ouvre un panorama et oriente la vue avant de placer le point.');return;}
    const label=BRAND_ICON_SET.find(i=>i.key===s.icon)?.label;
    const icon=label?project.icons.find(i=>i.name===label+' · Normal'):undefined;
    const url=urlForSuggestion(s,project.interestInfo??{});
    const h:Hotspot={id:uid(),type:url?'lien':'information',title:s.title,text:'',target:'',yaw:cam.yaw,pitch:cam.pitch,
      ...(url?{url}:{}),...(icon?{iconId:icon.id}:{})} as Hotspot;
    patchScene(sc=>({...sc,hotspots:[...sc.hotspots,h]}));
    setStatus(s.title+' placé dans le panorama'+(url?' (lien vérifié)':'')+' · enregistre avec la disquette.');
  }
  function patchIntroDesign(patch:Partial<IntroDesign>){
    setProject(p=>({...p,introDesign:{backgroundColor:INTRO_DEFAULT_COLORS.background,buttonColor:INTRO_DEFAULT_COLORS.button,...(p.introDesign??DEFAULT_INTRO_DESIGN),...patch}}));
  }
  async function importIntroLogo(file?:File){
    if(!file)return;
    if(!['image/png','image/jpeg','image/webp'].includes(file.type)){setStatus('Logo : PNG, JPG ou WebP');return;}
    try{
      const data=await readImage(file);
      if(data.length>INTRO_LIMITS.logoChars){setStatus('Logo trop lourd (1 Mo maximum)');return;}
      patchIntroDesign({logoDataUrl:data});setStatus('Logo de l’introduction ajouté · enregistre avec la disquette.');
    }catch{setStatus('Impossible de lire ce logo');}
  }
  function patchBar(update:Partial<BottomBarItem>){
    setProject(p=>{
      const bottomBar=p.bottomBar.map(b=>b.id===selectedBarId?{...b,...preserveNarboGallerySkin(p.name,b,update)}:b);
      // Locked proportions: the bar height always follows the biggest button.
      return 'iconSize' in update?{...p,bottomBar,barStyle:{...p.barStyle,height:barHeightFor(bottomBar)}}:{...p,bottomBar};
    });
  }
  function addBar(type:BottomBarItem['type']='information'){
    if(project.bottomBar.length>=20){setStatus('20 boutons maximum');return;}
    const newItem:BottomBarItem={id:uid(),title:type==='navigation'?'Nouvelle navigation':type==='lien'?'Nouveau lien':'Nouvelle information',type,target:'',text:'',url:'',builtinIcon:type==='navigation'?'arrow':type==='lien'?'web':'info'};
    setProject(p=>({...p,bottomBar:[...p.bottomBar,newItem]}));setSelectedBarId(newItem.id);setPanel('bar');
  }
  function moveBar(direction:number){
    if(!selectedBarId)return;
    setProject(p=>{
      const items=[...p.bottomBar];const i=items.findIndex(b=>b.id===selectedBarId);const j=i+direction;
      if(i<0||j<0||j>=items.length)return p;
      [items[i],items[j]]=[items[j],items[i]];
      return {...p,bottomBar:items};
    });
  }
  function chooseBarAction(type:BottomBarItem['type'],tab?:BarGalleryTab){
    if(tab)setBarGalleryTab(tab);
    // Keep existing selections and content when changing the button's action.
    if(type==='plan'){patchBar({type,builtinIcon:'map'});return;}
    patchBar(type==='gallery'?{type,gallery:selectedBar?.gallery??[]}:type==='photos'?{type,photos:selectedBar?.photos??[]}:{type});
  }
  const activeLanguages:StudioLanguage[]=project.languages??STUDIO_LANGUAGES.map(lang=>lang.code);
  const visitorLang=effectiveLang(visitorPrefs,activeLanguages);
  const infoEntry=project.bottomBar.find(infoSettingsBarItem);
  const showSettingsButton=project.settingsButtonVisible??!infoEntry;
  const bottomInfo=info&&preview&&project.bottomBar.some(b=>b.id===info.id&&infoSettingsBarItem(b));
  const [windowDemo,setWindowDemo]=useState(false);
  useEffect(()=>{applyCloseColor(project.closeIconId?undefined:(project.closeButtonColor??effectiveBar.button),project.closeButtonInk??(project.closeButtonColor?undefined:effectiveBar.icon));},[project.closeButtonColor,project.closeButtonInk,project.closeIconId,effectiveBar.button,effectiveBar.icon]);
  useEffect(()=>{document.documentElement.toggleAttribute('data-no-frame-halo',!!project.hideFrameHalo);return ()=>document.documentElement.removeAttribute('data-no-frame-halo');},[project.hideFrameHalo]);
  useEffect(()=>{setTransitionMs(project.transitionMs,project.transitionStyle);},[project.transitionMs,project.transitionStyle]);
  useEffect(()=>{document.documentElement.dataset.windowAnim=project.windowAnimation??'fade';document.documentElement.style.setProperty('--nv-win-dur',(project.windowAnimationMs??700)+'ms');},[project.windowAnimation,project.windowAnimationMs]);
  // La langue choisie dans « Paramètres » s'applique d'office à chaque fenêtre d'information qui s'ouvre (comme un clic sur le drapeau).
  useEffect(()=>{if(info)setInfoLanguage(effectiveLang(visitorPrefs,activeLanguages));},[info?.id,visitorPrefs.lang]); // eslint-disable-line react-hooks/exhaustive-deps
  /** Lien d'un bouton de la barre dans l'espace ouvert : chaque espace garde son propre lien (sinon celui de la barre commune). */
  /** Espace qui porte les liens : l'espace ouvert, sinon celui du panorama affiché (jamais le lien commun quand il y a plusieurs espaces : chaque espace est cloisonné). */
  const linkSpace:StudioSpace|null=currentSpace??((project.spaces??[]).length>=2?(project.spaces??[]).find(sp=>sp.sceneIds.includes(activeId))??null:null);
  function barUrlHere(item:BottomBarItem){return linkSpace?.barUrls?.[item.id]??item.url;}
  function setBarUrlHere(item:BottomBarItem,url:string){
    if(!linkSpace||(project.spaces??[]).length<2){patchBar({url});return;}
    setProject(p=>({...p,spaces:(p.spaces??[]).map(sp=>sp.id===linkSpace.id?{...sp,barUrls:{...(sp.barUrls??{}),[item.id]:url}}:sp)}));
  }
  function agentContactControls(item:BottomBarItem){
    if(item.type!=='information'&&!(item.type==='lien'&&barKind(item)==='info'))return null;
    const hasCall=project.bottomBar.some(button=>button.id!==item.id&&button.type==='lien'&&barKind({...button,url:barUrlHere(button)})==='phone');
    return <AgentBarContactPicker key={item.id+':'+(currentSpace?.id??'')} hasCall={hasCall}
      onPick={agent=>setProject(p=>applyAgentBarContact(p,item.id,currentSpace?.id,agent))}/>;
  }
  function triggerBar(item:BottomBarItem){
    const own=linkSpace?.barUrls?.[item.id];if(own!==undefined)item={...item,url:own};
    if(!preview){
      // Un clic sur une icône de la barre ouvre directement ses réglages (section « Boutons et actions » dépliée, bouton sélectionné).
      setSelectedBarId(item.id);setHubOpen(h=>({...h,bar:'buttons'}));setPanel('bar');setSelectedId('');setRightHidden(false);
      // Bouton encore vide : on règle tout de suite le bon type d'action d'après son titre (panorama, appel, site, infos…).
      const rec=recommendedType(barKind(item));
      if(item.type!=='plan'&&!isRestaurantMenuButton(item)&&rec&&rec!==item.type&&!item.url&&!item.text&&!(item.gallery?.length))setProject(p=>({...p,bottomBar:p.bottomBar.map(b=>b.id===item.id?{...b,type:rec,...(rec==='gallery'?{gallery:b.gallery??[]}:{})}:b)}));
      if(creationFullscreen){setFullscreenToolsTab('bar');setFullscreenToolsOpen(true);setFullscreenGalleryOpen(false);}
      return;
    }
    document.documentElement.dataset.windowAnim=item.openAnimation??project.windowAnimation??'fade';
    if(item.type==='plan'){setFloorPlanOpen(true);return;}
    if(item.type==='gallery'){setGalleryOpen(item.id);return;}
    if(item.type==='photos'&&!(item.url&&safeLink(item.url))){setPhotoGalleryId(item.id);return;}
    if(item.type==='photos'){openLinkInTour(item.title,item.url,item.linkMode,undefined,item);return;}
    if(item.type==='navigation'){
      const dest=item.target && visibleIds.has(item.target)?item.target:visibleScenes[0]?.id;
      if(dest)selectScene(dest);
    }else if(item.type==='information') {
      if (item.url && safeLink(item.url)) openLinkInTour(item.title,item.url,item.linkMode,true,item,infoSettingsBarItem(item)?item:undefined);
      else {setFrame(null);setInfoLanguage(activeLanguages[0]??'fr');setInfo({id:item.id,type:'information',title:item.title,titleTranslations:item.titleTranslations,text:item.text,translations:item.translations,target:'',yaw:0,pitch:0});}
    }
    else if(item.url)openLinkInTour(item.title,item.url,item.linkMode,undefined,item,infoSettingsBarItem(item)?item:undefined);
  }
  // Crée les 6 icônes Son (activé / coupé × normal, survol, clic) aux couleurs de la barre et les ajoute à « Mes icônes ».
  async function addSoundIcons(){
    try{
      const bs=project.barStyle;
      const base={primary:bs?.button||'#146d84',secondary:bs?.icon||'#ffffff',accent:bs?.buttonOutline||'#58dfd0',gradient:true,shape:'circle' as const};
      const states=[{k:'Normal',d:base},{k:'Survol',d:{...base,primary:'#b98558',accent:'#e0b07a',secondary:'#ffffff'}},{k:'Clic',d:{...base,primary:'#4a2c15',accent:'#8d5f36',secondary:'#ffffff'}}];
      const made:{on:CustomIcon[];off:CustomIcon[]}={on:[],off:[]};
      for(const kind of ['on','off'] as const)for(const st of states)
        made[kind].push({id:uid(),name:(kind==='on'?'Son activé · ':'Son coupé · ')+st.k,dataUrl:await pngFromSvg(kind==='on'?'sound-on':'sound-off',st.d)});
      setProject(p=>({...p,icons:[...p.icons,...made.on,...made.off].slice(0,150),
        soundOnIconId:made.on[0].id,soundOnHoverIconId:made.on[1].id,soundOnPressedIconId:made.on[2].id,
        soundOffIconId:made.off[0].id,soundOffHoverIconId:made.off[1].id,soundOffPressedIconId:made.off[2].id}));
      setStatus('Icônes Son ajoutées à « Mes icônes » et appliquées (activé et coupé, avec survol et clic). Enregistre avec la disquette.');
    }catch{setStatus('Impossible de créer les icônes Son');}
  }
  async function addIconFiles(list:FileList|null){
    if(!list?.length)return;
    const incoming:CustomIcon[]=[];
    for(const file of Array.from(list)){
      if(!['image/png','image/jpeg','image/webp','image/gif'].includes(file.type)){setStatus('Format autorisé : PNG, JPG, WebP ou GIF');continue;}
      if(file.size > 1_500_000){setStatus('Icône trop lourde (1,5 Mo maximum)');continue;}
      try {
        const dataUrl=await readImage(file);
        if(!isSafeIconDataUrl(dataUrl))throw new Error('Format de fichier non reconnu');
        incoming.push({id:uid(),name:file.name.replace(/\\.[^/.]+$/,'').slice(0,100),dataUrl});
      }catch{setStatus('Icône non reconnue : '+file.name);}
    }
    if(incoming.length){
      setProject(p=>({...p,icons:[...p.icons,...incoming].slice(0,150)}));
      setStatus(incoming.length+' icône(s) ajoutée(s)');
      if(panel==='points' && selectedId)patchPoint({iconId:incoming[0].id});
      if(panel==='bar' && selectedBarId)patchBar({iconId:incoming[0].id});
    }
    if(iconInput.current)iconInput.current.value='';
  }
  function requestReplaceIcon(id:string){
    replacingIconId.current=id;
    replaceIconInput.current?.click();
  }
  async function replaceIconEverywhere(file?:File){
    const id=replacingIconId.current;
    if(!file||!id)return;
    replacingIconId.current=null;
    if(!['image/png','image/jpeg','image/webp','image/gif'].includes(file.type) || file.size>1_500_000){
      setStatus('Icône incompatible (PNG, JPG, WebP, GIF ; maximum 1,5 Mo)');return;
    }
    try {
      const dataUrl=await readImage(file);
      if(!isSafeIconDataUrl(dataUrl))throw Error('Format invalide');
      setProject(p=>({...p,icons:p.icons.map(icon=>icon.id===id?{...icon,dataUrl}:icon)}));
      setStatus('Icône remplacée partout : barre et points de tous les panoramas');
    }catch{setStatus('Impossible de remplacer cette icône');}
    if(replaceIconInput.current)replaceIconInput.current.value='';
  }
  // Supprimer les trois états en une seule mise à jour : aucun état intermédiaire
  // ne doit laisser de référence vers une icône supprimée dans le projet.
  async function deleteIcons(ids:string[],confirmed=false){
    const removed=new Set(ids);
    if(!removed.size)return;
    if(!confirmed&&!await confirmAsk('Supprimer ces icônes et les retirer des boutons et points qui les utilisent ?'))return;
    const keep=(id?:string)=>id&&!removed.has(id)?id:undefined;
    setProject(p=>({
      ...p,
      icons:p.icons.filter(icon=>!removed.has(icon.id)),
      defaultPhotoIcon:p.defaultPhotoIcon&&!removed.has(p.defaultPhotoIcon.iconId)?{
        ...p.defaultPhotoIcon,hoverIconId:keep(p.defaultPhotoIcon.hoverIconId),pressedIconId:keep(p.defaultPhotoIcon.pressedIconId)
      }:undefined,
      defaultVideoIcon:p.defaultVideoIcon&&!removed.has(p.defaultVideoIcon.iconId)?{
        ...p.defaultVideoIcon,hoverIconId:keep(p.defaultVideoIcon.hoverIconId),pressedIconId:keep(p.defaultVideoIcon.pressedIconId)
      }:undefined,
      defaultNavigationIcon:p.defaultNavigationIcon&&!removed.has(p.defaultNavigationIcon.iconId)?{
        ...p.defaultNavigationIcon,hoverIconId:keep(p.defaultNavigationIcon.hoverIconId),pressedIconId:keep(p.defaultNavigationIcon.pressedIconId)
      }:undefined,
      buttonSets:p.buttonSets?.filter(set=>!removed.has(set.iconId)).map(set=>({
        ...set,hoverIconId:keep(set.hoverIconId),pressedIconId:keep(set.pressedIconId)
      })),
      closeIconId:keep(p.closeIconId),closeIconHoverId:keep(p.closeIconHoverId),closeIconPressedId:keep(p.closeIconPressedId),
      soundOnIconId:keep(p.soundOnIconId),soundOnHoverIconId:keep(p.soundOnHoverIconId),soundOnPressedIconId:keep(p.soundOnPressedIconId),
      soundOffIconId:keep(p.soundOffIconId),soundOffHoverIconId:keep(p.soundOffHoverIconId),soundOffPressedIconId:keep(p.soundOffPressedIconId),
      settingsIconId:keep(p.settingsIconId),settingsHoverIconId:keep(p.settingsHoverIconId),settingsPressedIconId:keep(p.settingsPressedIconId),
      hiddenAvailableIcons:p.hiddenAvailableIcons?.filter(id=>!removed.has(id)),
      hiddenIconSets:p.hiddenIconSets?.filter(key=>!ids.some(id=>key.includes(id))),
      favoriteNavigationIconSet:p.favoriteNavigationIconSet&&ids.some(id=>p.favoriteNavigationIconSet!.includes(id))?undefined:p.favoriteNavigationIconSet,
      scenes:p.scenes.map(scene=>({...scene,hotspots:scene.hotspots.map(point=>({
        ...point,iconId:keep(point.iconId),hoverIconId:keep(point.hoverIconId),pressedIconId:keep(point.pressedIconId)
      }))})),
      bottomBar:p.bottomBar.map(button=>({
        ...button,iconId:keep(button.iconId),hoverIconId:keep(button.hoverIconId),pressedIconId:keep(button.pressedIconId)
      }))
    }));
  }
  function deleteIcon(id:string,confirmed=false){deleteIcons([id],confirmed);}

  type GeneralIconTarget={barId:string}|{sceneId:string;pointId:string}|{close:true}|{settings:true}|{soundOn:true}|{soundOff:true};

  // Création d'un pack depuis la bibliothèque générale ou directement depuis n'importe quel onglet/sélecteur.
  // L'import et l'application se font dans UNE mise à jour du projet.
  async function createLibraryIconSet(
    name:string,images:IconSetImages,applyTo?:{sceneId:string;pointId:string},
    generalTarget?:GeneralIconTarget
  ):Promise<void>{
    const rawLabel=name.trim().replace(/[\\/]/g,' ').trim();
    if(!rawLabel||rawLabel.length>100)throw Error('Donne un nom au pack (100 caractères maximum).');
    if(project.icons.length+3>150)throw Error('La bibliothèque est pleine (150 icônes maximum). Supprime un ancien pack avant de continuer.');
    if(applyTo&&!project.scenes.some(sc=>sc.id===applyTo.sceneId&&sc.hotspots.some(h=>h.id===applyTo.pointId&&(h.type==='image'||h.type==='video')))){
      throw Error('Le point photo ou vidéo sélectionné est introuvable.');
    }
    const existingNames=new Set(buildIconSets(project.icons).map(set=>set.name.toLocaleLowerCase('fr')));
    let label=rawLabel,n=2;
    while(existingNames.has(label.toLocaleLowerCase('fr'))){
      label=`${rawLabel} ${n++}`;
    }
    const suffixes=[['normal','Normal'],['hover','Survol'],['pressed','Pressé']] as const;
    const added:CustomIcon[]=suffixes.map(([state,suffix])=>({
      id:uid(),name:label+' · '+suffix,dataUrl:images[state]
    }));
    const patch={iconId:added[0].id,hoverIconId:added[1].id,pressedIconId:added[2].id};
    const point=applyTo??(generalTarget&&'pointId' in generalTarget?generalTarget:undefined);
    const apply=(p:StudioProject):StudioProject=>({...p,icons:[...p.icons,...added],
      scenes:point?p.scenes.map(sc=>sc.id!==point.sceneId?sc:{
        ...sc,hotspots:sc.hotspots.map(h=>h.id===point.pointId?{...h,...patch}:h)
      }):p.scenes,
      bottomBar:generalTarget&&'barId' in generalTarget?p.bottomBar.map(item=>item.id===generalTarget.barId?
        {...item,...patch,useCustomIcon:true}:item):p.bottomBar,
      ...(generalTarget&&'close' in generalTarget?{
        closeIconId:patch.iconId,closeIconHoverId:patch.hoverIconId,closeIconPressedId:patch.pressedIconId
      }:{}),
      ...(generalTarget&&'settings' in generalTarget?{
        settingsIconId:patch.iconId,settingsHoverIconId:patch.hoverIconId,settingsPressedIconId:patch.pressedIconId,
        settingsBurger:p.settingsBurger?{...p.settingsBurger,enabled:false}:undefined
      }:{}),
      ...(generalTarget&&'soundOn' in generalTarget?{
        soundOnIconId:patch.iconId,soundOnHoverIconId:patch.hoverIconId,soundOnPressedIconId:patch.pressedIconId
      }:{}),
      ...(generalTarget&&'soundOff' in generalTarget?{
        soundOffIconId:patch.iconId,soundOffHoverIconId:patch.hoverIconId,soundOffPressedIconId:patch.pressedIconId
      }:{})
    });
    validateProject(apply(project));
    setProject(apply);
    const applied=!!(applyTo||generalTarget);
    setStatus('Pack « '+label+' » créé avec Normal, Survol et Pressé'+(applied?' et appliqué':'')+'. Enregistre avec la disquette.');
  }
  /** Bibliothèque générale disponible partout : ajoute les icônes au projet (avec le thème de la barre) et les applique si demandé. */
  function generalLibraryBlock(target?:GeneralIconTarget,applyLabel?:string){
    return <details className="nv-icons-library">
      <summary>Bibliothèque générale d’icônes (thème de la barre)</summary>
      <GeneralIconLibrary applyLabel={applyLabel??''} barTheme={project.barStyle} barIcon={barIconOf(project)}
        onAdd={(name,images,apply)=>createLibraryIconSet(name,images,undefined,apply?target:undefined)}/>
    </details>;
  }
  function popupIconSettings(hotspot:Hotspot,kind:'image'|'video'){
    const target={sceneId:activeId,pointId:hotspot.id};
    const iconData=(id?:string)=>project.icons.find(icon=>icon.id===id)?.dataUrl;
    const currentBook=isBookPackName(project.icons.find(icon=>icon.id===hotspot.iconId)?.name)
      ?{normal:iconData(hotspot.iconId),hover:iconData(hotspot.hoverIconId),pressed:iconData(hotspot.pressedIconId)}
      :undefined;
    return <>
      <MediaIconSelector project={project} value={hotspot} kind={kind} label="Icône du popup" onChange={patchPoint}
        onCreateGeneral={(name,images,apply)=>createLibraryIconSet(name,images,apply?target:undefined)}/>
      <details className="nv-icons-library" key={target.sceneId+':'+target.pointId}>
        <summary>Bibliothèque générale d’icônes (thème de la barre)</summary>
        <GeneralIconLibrary applyLabel="à ce popup" barTheme={project.barStyle} barIcon={barIconOf(project)} currentBook={currentBook}
          onAdd={(name,images,apply)=>createLibraryIconSet(name,images,apply?target:undefined)}/>
      </details>
    </>;
  }
  // Jeux d'icônes déjà utilisés dans le projet (barre + points) : la même combinaison normal / survol / clic n'apparaît qu'une fois.
  type IconSet={key:string;iconId:string;hoverIconId?:string;pressedIconId?:string;size:number;users:string[]};
  function allIconSets():IconSet[]{
    const known=(id?:string)=>id&&project.icons.some(i=>i.id===id)?id:undefined;
    const map=new Map<string,IconSet>();
    const add=(user:string,size:number,i?:string,h?:string,pr?:string)=>{
      const iconId=known(i);
      if(!iconId)return;
      const hoverIconId=known(h),pressedIconId=known(pr);
      const key=iconId+'|'+(hoverIconId??'')+'|'+(pressedIconId??'')+'|'+size; // même PNG mais taille différente = jeu différent
      const entry=map.get(key)??{key,iconId,hoverIconId,pressedIconId,size,users:[]};
      if(entry.users.length<4&&!entry.users.includes(user))entry.users.push(user);
      map.set(key,entry);
    };
    project.buttonSets?.forEach(set=>add('Bouton : '+set.name,set.iconSize,set.iconId,set.hoverIconId,set.pressedIconId));
    project.bottomBar.forEach(b=>add('Barre : '+b.title,barIconSize(b),b.iconId,b.hoverIconId,b.pressedIconId));
    if(project.defaultNavigationIcon){const nav=project.defaultNavigationIcon;add('Flèche par défaut',nav.iconSize,nav.iconId,nav.hoverIconId,nav.pressedIconId);}
    add('Fermeture des popups',42,project.closeIconId,project.closeIconHoverId,project.closeIconPressedId);
    add('Son activé',42,project.soundOnIconId,project.soundOnHoverIconId,project.soundOnPressedIconId);
    add('Son coupé',42,project.soundOffIconId,project.soundOffHoverIconId,project.soundOffPressedIconId);
    project.scenes.forEach(sc=>sc.hotspots.forEach(h=>{
      if(h.type!=='image'&&h.type!=='video')add(sc.name+' : '+h.title,h.iconSize??28,h.iconId,h.hoverIconId,h.pressedIconId);
    }));
    return [...map.values()];
  }
  // Jeux visibles : ceux que l'utilisateur n'a pas retirés de la liste.
  function setNavigationIconFavorite(key:string){
    const chosen=allIconSets().find(set=>set.key===key);
    setProject(p=>({...p,favoriteNavigationIconSet:p.favoriteNavigationIconSet===key?undefined:key,
      defaultNavigationIcon:p.favoriteNavigationIconSet===key||!chosen?undefined:{iconId:chosen.iconId,hoverIconId:chosen.hoverIconId,pressedIconId:chosen.pressedIconId,iconSize:Math.max(16,Math.min(120,chosen.size))}}));
  }
  function collectIconSets():IconSet[]{
    const hidden=new Set(project.hiddenIconSets??[]);
    return allIconSets().filter(set=>!hidden.has(set.key));
  }
  function hiddenIconSetCount():number{
    const hidden=new Set(project.hiddenIconSets??[]);
    return allIconSets().filter(set=>hidden.has(set.key)).length;
  }
  // Retirer un jeu de la liste ne modifie AUCUN bouton ni point : c'est seulement un rangement des suggestions.
  function hideIconSet(key:string){
    setProject(p=>({...p,hiddenIconSets:[...new Set([...(p.hiddenIconSets??[]),key])]}));
    setStatus('Jeu retiré de la liste (tes boutons et points ne changent pas)');
  }
  function showAllIconSets(){
    setProject(p=>({...p,hiddenIconSets:undefined}));
    setStatus('Tous les jeux d’icônes sont de nouveau affichés');
  }
  const restoreHiddenLink=()=>hiddenIconSetCount()>0&&<button type="button" className="icon-set-restore" onClick={showAllIconSets}>{hiddenIconSetCount()} jeu{hiddenIconSetCount()>1?'x':''} masqué{hiddenIconSetCount()>1?'s':''} · Tout réafficher</button>;
  function iconSetCells(set:IconSet){
    const src=(id?:string)=>project.icons.find(i=>i.id===id)?.dataUrl;
    const normal=src(set.iconId),hover=src(set.hoverIconId)??normal,pressed=src(set.pressedIconId)??hover;
    return [['Normal',normal],['Survol',hover],['Clic',pressed]] as const;
  }
  function iconSetPicker(current:{iconId?:string;hoverIconId?:string;pressedIconId?:string;size:number},apply:(set:{iconId:string;hoverIconId?:string;pressedIconId?:string;size:number})=>void){
    const sets=collectIconSets().filter(set=>!(set.iconId===current.iconId&&set.hoverIconId===current.hoverIconId&&set.pressedIconId===current.pressedIconId&&set.size===current.size));
    if(!sets.length)return hiddenIconSetCount()>0?<div className="icon-set-picker">{restoreHiddenLink()}</div>:null;
    return <div className="icon-set-picker">
      <div className="icon-state-label">RÉUTILISER UN JEU D’ICÔNES DÉJÀ CRÉÉ</div>
      <small className="hint-inline">Un clic applique d’un coup le PNG normal, survol, clic <b>et la taille</b> d’un autre bouton ou point. Tu peux ensuite modifier la taille. La croix ✕ retire un jeu de cette liste sans rien changer à tes boutons.</small>
      <div className="icon-set-grid">{sets.map(set=><div className="icon-set-wrap" key={set.key}>
        <button type="button" className="icon-set"
          title={'Utilisé par : '+set.users.join(', ')}
          onClick={()=>{apply(set);setStatus('Jeu d’icônes appliqué : normal, survol, clic et taille ('+set.size+' px)');}}>
          {iconSetCells(set).map(([label,url])=><span className="icon-set-cell" key={label}><img src={url} alt=""/><small>{label}</small></span>)}
          <span className="icon-set-size">{set.size} px</span>
        </button>
        <button type="button" className={'nv-icon-set-favorite'+(project.favoriteNavigationIconSet===set.key?' is-active':'')} title="Flèche favorite du projet" aria-pressed={project.favoriteNavigationIconSet===set.key} onClick={()=>setNavigationIconFavorite(set.key)}>{project.favoriteNavigationIconSet===set.key?'★':'☆'}</button>
        <button type="button" className="icon-set-hide" title="Retirer ce jeu de la liste (aucun bouton ni point n'est modifié)" aria-label="Retirer ce jeu de la liste" onClick={()=>hideIconSet(set.key)}><XMark/></button>
      </div>)}</div>
      {restoreHiddenLink()}
    </div>;
  }
  /** Packs de la bibliothèque (PNG nommés …_normal / …_hover / …_pressed) : un clic applique les trois états d'un coup. */
  function libraryPackPicker(currentIconId:string|undefined,apply:(patch:{iconId:string;hoverIconId?:string;pressedIconId?:string})=>void){
    const packs=buildIconSets(project.icons).filter(g=>g.normal||g.hover||g.pressed);
    if(!packs.length)return null;
    return <div className="icon-set-picker nv-library-pack-picker">
      <div className="icon-state-label">PACK DE LA BIBLIOTHÈQUE</div>
      <small className="hint-inline">Un clic applique d’un coup normal, survol et clic de ce pack.</small>
      <div className="icon-set-grid">{packs.map(g=>{
        const main=(g.normal??g.hover??g.pressed) as CustomIcon;
        const active=currentIconId===main.id;
        return <button type="button" key={g.key} className={'icon-set'+(active?' is-active':'')} title={'Pack « '+g.name+' »'}
          onClick={()=>{apply({iconId:main.id,hoverIconId:g.hover?.id,pressedIconId:g.pressed?.id});setStatus('Pack « '+g.name+' » appliqué (normal, survol, clic)');}}>
          {([['Normal',g.normal],['Survol',g.hover],['Clic',g.pressed]] as const).map(([label,icon])=><span className="icon-set-cell" key={label}>
            {icon?<img src={icon.dataUrl} alt=""/>:<i className="icon-set-empty"/>}<small>{label}</small></span>)}
          <span className="icon-set-size">{g.name}</span>
        </button>;})}</div>
    </div>;
  }
  // Choix rapide d'un jeu complet, identique à l'inspecteur principal :
  // une sélection applique normal + survol + clic + taille en une seule opération.
  function fullscreenIconSetPicker(
    current:{iconId?:string;hoverIconId?:string;pressedIconId?:string;size:number},
    apply:(set:{iconId:string;hoverIconId?:string;pressedIconId?:string;size:number})=>void
  ){
    const sets=collectIconSets();
    return <div className="nv-quick-icon-pack">
      <div className="nv-quick-section-title">JEUX D’ICÔNES COMPLETS</div>
      <p className="nv-quick-hint">Choisis un groupe : les trois états (normal, survol, clic) et la taille sont appliqués ensemble.</p>
      {sets.length>0?<div className="nv-quick-icon-packs">
        {sets.map(set=>{
          const isCurrent=set.iconId===current.iconId&&
            set.hoverIconId===current.hoverIconId&&
            set.pressedIconId===current.pressedIconId&&set.size===current.size;
          return <button type="button" key={set.key}
            className={'nv-quick-icon-pack-choice'+(isCurrent?' is-active':'')}
            title={'Utilisé par : '+set.users.join(', ')}
            aria-pressed={isCurrent}
            onClick={()=>{apply(set);setStatus('Jeu appliqué : normal, survol, clic et taille ('+set.size+' px)');}}>
            <span className="nv-quick-icon-pack-icons">
              {iconSetCells(set).map(([label,url])=><span key={label} className="nv-quick-icon-pack-state">
                {url?<img src={url} alt={label}/>:<span className="nv-quick-icon-pack-empty">◎</span>}
                <small>{label}</small>
              </span>)}
            </span>
            <span className="nv-quick-icon-pack-caption">{set.size} px{isCurrent?' · Actuel':''}</span>
          </button>;
        })}
      </div>:<p className="nv-quick-hint">Aucun pack enregistré. Crée un jeu dans le panneau classique ; il apparaîtra automatiquement ici.</p>}
      {hiddenIconSetCount()>0&&<button type="button" className="nv-quick-icon-pack-restore" onClick={showAllIconSets}>
        Réafficher les {hiddenIconSetCount()} jeux masqués
      </button>}
    </div>;
  }
  // Un seul état à la fois : on voit l'icône de CE bouton, avec accès direct à la bibliothèque du projet ET à la bibliothèque générale.
  function iconStateEditor(key:string,label:string,iconId:string|undefined,apply:(value:string|undefined)=>void,fallback:string){
    const icon=project.icons.find(i=>i.id===iconId);
    const openProject=libraryFor===key;
    const openGeneral=libraryFor===key+':general';
    const open=openProject||openGeneral;
    return <div className="icon-state">
      <div className="icon-state-label">{label}</div>
      <div className="icon-state-row">
        <div className="icon-state-preview" title={icon?.name??fallback}>{icon?<img src={icon.dataUrl} alt={icon.name}/>:<span>{fallback}</span>}</div>
        <div className="icon-state-actions">
          <button type="button" className="tool" onClick={()=>{stateTarget.current=apply;stateIconInput.current?.click();}}>{icon?'Remplacer par un fichier…':'Importer un fichier…'}</button>
          <button type="button" className="tool" onClick={()=>setLibraryFor(openProject?null:key)}>{openProject?'Fermer ma bibliothèque':'Choisir dans ma bibliothèque'}</button>
          <button type="button" className="tool" onClick={()=>setLibraryFor(openGeneral?null:key+':general')}>{openGeneral?'Fermer la bibliothèque générale':'Bibliothèque générale (thème barre)'}</button>
          {icon&&<button type="button" className="tool" onClick={()=>apply(undefined)}>Retirer</button>}
        </div>
      </div>
      {open&&<>
        <div className="nv-general-tab-bar" role="tablist" aria-label="Source de l'icône">
          <button type="button" role="tab" aria-selected={openProject} aria-pressed={openProject} className={openProject?'is-on':''} onClick={()=>setLibraryFor(key)}>
            Icônes du projet ({project.icons.length})
          </button>
          <button type="button" role="tab" aria-selected={openGeneral} aria-pressed={openGeneral} className={openGeneral?'is-on':''} onClick={()=>setLibraryFor(key+':general')}>
            Bibliothèque générale
          </button>
        </div>
        {openGeneral?<GeneralIconLibrary
          barTheme={project.barStyle} barIcon={barIconOf(project)}
          applyLabel={'à « '+label+' »'}
          onAdd={async(name,images,shouldApply)=>{
            const rawLabel=name.trim().replace(/[\\/]/g,' ').trim()||'Icône';
            if(project.icons.length+3>150)throw Error('La bibliothèque est pleine (150 icônes maximum).');
            const existingNames=new Set(buildIconSets(project.icons).map(set=>set.name.toLocaleLowerCase('fr')));
            let packLabel=rawLabel,n=2;
            while(existingNames.has(packLabel.toLocaleLowerCase('fr')))packLabel=`${rawLabel} ${n++}`;
            const added:CustomIcon[]=[
              {id:uid(),name:packLabel+' · Normal',dataUrl:images.normal},
              {id:uid(),name:packLabel+' · Survol',dataUrl:images.hover},
              {id:uid(),name:packLabel+' · Pressé',dataUrl:images.pressed}
            ];
            setProject(p=>({...p,icons:[...p.icons,...added].slice(0,150)}));
            if(shouldApply){
              const chosenId=key.includes('hover')?added[1].id:key.includes('pressed')?added[2].id:added[0].id;
              apply(chosenId);
              setLibraryFor(null);
            }
          }}
        />:<div className="icon-choice-row">
          {[...project.icons].sort((a,b)=>a.name.localeCompare(b.name,'fr',{sensitivity:'base'})).map(i=><span key={i.id} className="icon-choice-wrap">
            <button type="button" title={i.name} className={i.id===iconId?'icon-choice chosen':'icon-choice'} onClick={()=>{apply(i.id);setLibraryFor(null);}}>
              <img src={i.dataUrl} alt={i.name}/></button>
            <button type="button" className="icon-delete" title={'Supprimer « '+i.name+' » de la bibliothèque'} aria-label={'Supprimer '+i.name} onClick={()=>deleteIcon(i.id)}><XMark/></button>
          </span>)}
          <button type="button" className="icon-choice icon-upload" title="Ajouter un nouveau PNG" onClick={()=>{stateTarget.current=apply;stateIconInput.current?.click();}}>＋</button>
        </div>}
      </>}
    </div>;
  }
  async function importStateIcon(file?:File){
    const apply=stateTarget.current;
    stateTarget.current=null;
    if(stateIconInput.current)stateIconInput.current.value='';
    if(!file||!apply)return;
    if(!['image/png','image/jpeg','image/webp','image/gif'].includes(file.type)||file.size>1_500_000){
      setStatus('Icône incompatible (PNG, JPG, WebP, GIF ; maximum 1,5 Mo)');return;
    }
    try{
      const dataUrl=await readImage(file);
      if(!isSafeIconDataUrl(dataUrl))throw Error('Format invalide');
      const created:CustomIcon={id:uid(),name:file.name.replace(/\.[^/.]+$/,'').slice(0,100),dataUrl};
      setProject(p=>({...p,icons:[...p.icons,created].slice(0,150)}));
      apply(created.id);
      setStatus('PNG appliqué à cet état du bouton uniquement');
    }catch{setStatus('Impossible de lire cette icône');}
  }
  // Upload directly within the native fullscreen element, so the user never
  // needs to leave the panorama or click a hidden input outside fullscreen.
  async function uploadFullscreenIcon(file:File|undefined,field:'iconId'|'hoverIconId'|'pressedIconId'){
    if(!file)return;
    if(!['image/png','image/jpeg','image/webp','image/gif'].includes(file.type)||file.size>1_500_000){
      setStatus('Icône invalide : PNG/JPG/WebP/GIF, 1,5 Mo max');return;
    }
    try{
      const url=await readImage(file);
      if(!isSafeIconDataUrl(url))throw Error('Format non pris en charge');
      const id=uid();
      const icon:CustomIcon={id,name:file.name.replace(/\.[^.]+$/,'').slice(0,100),dataUrl:url};
      const pointId=selectedId,barId=selectedBarId,sceneId=activeId,tab=fullscreenToolsTab;
      setProject(p=>({
        ...p,icons:[...p.icons,icon].slice(0,150),
        scenes:tab==='point'?p.scenes.map(sc=>sc.id!==sceneId?sc:{...sc,
          hotspots:sc.hotspots.map(h=>h.id===pointId?{...h,[field]:id}:h)}):p.scenes,
        bottomBar:tab==='bar'?p.bottomBar.map(b=>b.id===barId?{...b,[field]:id}:b):p.bottomBar
      }));
      setStatus('Icône importée et appliquée');
    }catch{setStatus('Erreur pendant l’import de l’icône');}
  }
  function selectPointForEditing(id:string){
    setPointDetail(null);setPointPaletteOpen(false);
    if(autoNavigation)stopAutoNavigation();
    setSelectedId(id);setSelectedBarId('');setPanel('points');setMode(null);setRightHidden(false);
    setDestinationEditId(null);setClassicDestinationOpen(false);setNavigationPickerOpen(false);
    setFullscreenGalleryOpen(false);setFullscreenCommandDrawerOpen(false);
    if(creationFullscreen){setFullscreenToolsTab('point');setFullscreenToolsOpen(true);}
    // Flèche sans destination : on ouvre directement la galerie 360° pour choisir le panorama d'arrivée.
    const hs=active?.hotspots.find(h=>h.id===id);
    if(hs)setToolSettings(hs.type);
    if(!creationFullscreen&&!preview&&active&&hs?.type==='navigation'&&(!hs.target||!project.scenes.some(sc=>sc.id===hs.target))){
      setClassicDestinationSearch('');
      setClassicDestinationTab('panorama');
      setClassicDestinationPreviewId(suggestDestinations(active.id)[0]?.id??project.scenes.find(sc=>sc.id!==active.id)?.id??null);
      setClassicDestinationOpen(true);
    }
  }
  /** Applique l'icône (normal / survol / clic) et la taille du point sélectionné à tous les points du même type de la visite, et en fait le choix par défaut des prochains points. */
  const TYPE_LABELS:Record<string,string>={navigation:'toutes les flèches',image:'tous les points photo',video:'tous les points vidéo',information:'tous les points information',lien:'tous les liens'};
  /** Réglette de taille de l'icône du point sélectionné (16 à 80 px). */
  function iconSizeControl(){
    if(!selected)return null;
    if(selected.type==='navigation'&&selected.sphere){
      const d=sphereDiameter(selected.iconSize);
      return <label className="nv-size-control">Diamètre de la sphère : <b>{d} px</b>
        <input type="range" min="40" max="120" step="2" value={d} onChange={e=>patchPoint({iconSize:Number(e.target.value)})}/></label>;
    }
    const current=selected.iconSize??(isPopupMedia(selected)?42:28);
    return <label className="nv-size-control">Taille de l’icône : <b>{current} px</b>
      <input type="range" min="16" max="120" step="2" value={current} onChange={e=>patchPoint({iconSize:Number(e.target.value)})}/></label>;
  }
  async function applyIconToAll(){
    if(!selected)return;
    const type=selected.type,{iconId,hoverIconId,pressedIconId}=selected,iconSize=selected.iconSize;
    const n=project.scenes.reduce((sum,sc)=>sum+sc.hotspots.filter(h=>h.type===type).length,0);
    if(!await confirmAsk('Appliquer cette icône (et sa taille) à '+(TYPE_LABELS[type]??'tous les points du même type')+' de la visite ? '+n+' point'+(n>1?'s':'')+' '+(n>1?'seront':'sera')+' modifié'+(n>1?'s':'')+'. Tu peux annuler avec Ctrl+Z.'))return;
    setProject(p=>{
      const def=iconId?{iconId,hoverIconId,pressedIconId,iconSize:iconSize??28}:undefined;
      return {...p,
        ...(type==='navigation'?{defaultNavigationIcon:def}:type==='image'?{defaultPhotoIcon:def}:type==='video'?{defaultVideoIcon:def}:{}),
        scenes:p.scenes.map(sc=>({...sc,hotspots:sc.hotspots.map(h=>h.type!==type?h:{...h,iconId,hoverIconId,pressedIconId,iconSize})}))};
    });
    setStatus('Icône appliquée à '+n+' point'+(n>1?'s':'')+' · enregistre pour conserver');
  }
  function applyAllButton(){
    if(!selected)return null;
    const n=project.scenes.reduce((sum,sc)=>sum+sc.hotspots.filter(h=>h.type===selected.type).length,0);
    return <button type="button" className="nv-apply-all" onClick={applyIconToAll} title="Remplace l'icône de tous les points du même type de la visite">
      ⟳ Remplacer {TYPE_LABELS[selected.type]??'tous les points du même type'} par cette icône <b>({n})</b></button>;
  }
  // « Retour » en haut à gauche de la colonne de droite : on revient toujours à l'écran précédent quand il existe.
  const CHILD_PANELS:PanelTab[]=['icons','plan','music','medialib','tool'];
  useEffect(()=>{
    const prev=prevPanelRef.current;
    if(prev!==panel){
      if(CHILD_PANELS.includes(panel)&&!CHILD_PANELS.includes(prev))setPanelBack({panel:prev,hub:hubOpen,barId:selectedBarId,pointId:selectedId});
      else if(!CHILD_PANELS.includes(panel))setPanelBack(null);
      prevPanelRef.current=panel;
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[panel]);
  function inspectorBack():(()=>void)|null{
    if(CHILD_PANELS.includes(panel)){
      const b=panelBack;
      return ()=>{setPanelBack(null);setLibraryFor(null);if(b){setPanel(b.panel);setHubOpen(b.hub);setSelectedBarId(b.barId);setSelectedId(b.pointId);}else setPanel('points');};
    }
    if(panel==='bar'){
      if(selectedBarId)return ()=>setSelectedBarId('');
      if(hubOpen.bar)return ()=>setHubOpen(h=>({...h,bar:null}));
    }
    if(panel==='points'){
      if(selected)return ()=>{setToolSettings(selected.type);setSelectedId('');setPanel('tool');setMode(null);};
      if(hubOpen.scene)return ()=>setHubOpen(h=>({...h,scene:null}));
    }
    return null;
  }
  /** Couleur des croix de fermeture : couleurs de la barre, sélecteur libre, pipette. Choisir une couleur remplace une icône de croix personnalisée. */
  function setCloseColor(color?:string,ink?:string){
    setProject(p=>({...p,closeButtonColor:color,closeButtonInk:color?ink:undefined,...(color?{closeIconId:undefined,closeIconHoverId:undefined,closeIconPressedId:undefined}:{})}));
  }
  function closeColorControls(){
    const eyedropper=typeof window!=='undefined'&&'EyeDropper' in window;
    const barColor=/^#[0-9a-f]{6}$/i.test(effectiveBar.button)?effectiveBar.button:undefined;
    const barInk=/^#[0-9a-f]{6}$/i.test(effectiveBar.icon)?effectiveBar.icon:undefined;
    return <div className="nv-close-config">
      <p className="hint">Une seule couleur pour les croix des photos, vidéos, informations, galeries et pages intégrées de tout le projet. Au survol, la croix s’éclaircit.</p>
      <button type="button" className="nv-close-barcolors" disabled={!barColor} onClick={()=>{setCloseColor(barColor,barInk);setStatus('Croix de fermeture : couleurs réelles des boutons de la barre appliquées (fond et pictogramme). Enregistre avec la disquette.');}}>
        <i style={{background:barColor??'#888'}}/> Appliquer les couleurs de la barre du bas</button>
      <div className="nv-close-colors">
        {([['Jaune','#f5b324'],['Blanc','#ffffff'],['Orange','#e18533'],['Rouge','#d93b3b'],['Bleu','#2f9fd8'],['Noir','#1c1c1c']] as const).map(([name,c])=>
          <button type="button" key={c} className={project.closeButtonColor?.toLowerCase()===c?'is-on':''} title={name} aria-label={'Croix '+name} style={{background:c}} onClick={()=>setCloseColor(c)}/>)}
        <input type="color" aria-label="Choisir une couleur" title="Choisir une couleur" value={project.closeButtonColor??barColor??'#f5b324'} onChange={e=>setCloseColor(e.target.value)}/>
        {eyedropper&&<button type="button" className="nv-close-pipette" title="Pipette : prendre une couleur n’importe où à l’écran" onClick={()=>{
          const Dropper=(window as unknown as {EyeDropper:new()=>{open:()=>Promise<{sRGBHex:string}>}}).EyeDropper;
          void new Dropper().open().then(r=>setCloseColor(r.sRGBHex)).catch(()=>{/* annulé */});
        }}>💧 Pipette</button>}
        <button type="button" className="quiet" disabled={!project.closeButtonColor} onClick={()=>setCloseColor(undefined)}>Retirer la couleur</button>
      </div>
      {project.closeIconId&&<small className="hint-inline">Une icône de croix personnalisée (pack) est active : elle remplace la couleur. Choisir une couleur ci-dessus la désactive.</small>}
    </div>;
  }
  /** Vue d'arrivée : de simples tuiles-icônes, un toucher = l'action (plus de paragraphes ni de longs boutons). */
  function arrivalTiles(){
    if(!active)return null;
    const deg=(y?:number)=>y===undefined?'':Math.round(y*180/Math.PI)+'°';
    const tile=(key:string,title:string,hint:string,icon:ReactNode,tone:string,onClick:()=>void)=>
      <button type="button" key={key} className="nv-app-tile nv-hub-tile" style={{'--tile-tone':tone} as CSSProperties} onClick={onClick}>
        <span className="nv-app-tile-icon">{icon}</span><span className="nv-app-tile-label">{title}</span><small className="nv-hub-hint">{hint}</small>
      </button>;
    const defHint=active.arrivalYaw!==undefined?'✓ '+deg(active.arrivalYaw)+' · zoom '+Math.round(active.arrivalZoom??60)+'%':'Pas encore définie';
    return <>
      <small className="nv-arrival-caption">Glisse dans le panorama pour choisir la direction, ajuste le zoom, puis enregistre la vue ci-dessous. Termine par la disquette pour sauvegarder le projet.</small>
      <div className="nv-hub-tiles">
        {viaHotspot&&viaFrom?<>
          {tile('arrow','Pour cette flèche',viaHotspot.arrivalYaw!==undefined?'✓ '+deg(viaHotspot.arrivalYaw)+' · zoom '+Math.round(viaHotspot.arrivalZoom??60)+'%':'« '+(viaHotspot.title||'Navigation')+' »',<Eye size={26}/>,'#2fbf8f',saveArrivalForArrow)}
          {tile('back','Retour',visitorSceneName(viaFrom.name,'Panorama précédent'),<Undo2 size={26}/>,'#4f7cff',()=>selectScene(viaFrom.id))}
          {viaHotspot.arrivalYaw!==undefined&&tile('reset','Réinitialiser','Cette flèche',<RefreshCw size={26}/>,'#e0645c',()=>{setArrowArrival(viaFrom.id,viaHotspot.id,null);nextArrivalRef.current=null;setStatus('Vue d’arrivée de la flèche réinitialisée');})}
          {tile('default','Vue par défaut',defHint,<Home size={26}/>,'#ff8a3d',saveArrivalView)}
        </>:tile('default','Enregistrer la vue actuelle',defHint,<Eye size={26}/>,'#2fbf8f',saveArrivalView)}
      </div>
    </>;
  }
  /** Transforme toutes les flèches de la visite en sphères du même diamètre que la flèche sélectionnée. */
  function applySphereToAll(){
    if(!selected||selected.type!=='navigation')return;
    const size=sphereDiameter(selected.iconSize);
    setProject(p=>({...p,scenes:p.scenes.map(sc=>({...sc,hotspots:sc.hotspots.map(h=>h.type==='navigation'?{...h,sphere:true,iconSize:size,sphereRimColor:selected.sphereRimColor,sphereThemeColor:selected.sphereThemeColor,sphereFillColor:selected.sphereFillColor,sphereAccentColor:selected.sphereAccentColor,sphereRimIntensity:selected.sphereRimIntensity,sphereZoom:selected.sphereZoom,sphereBounce:selected.sphereBounce,sphereRipple:selected.sphereRipple}:h)}))}));
    setStatus('Sphère de '+size+' px appliquée à toutes les flèches de la visite');
  }
  function sphereMotionControls(){
    if(!selected?.sphere||selected.type!=='navigation')return null;
    const size=sphereDiameter(selected.iconSize);
    return <fieldset style={{display:'grid',gap:8,border:'1px solid #ffffff25',borderRadius:10,padding:10}}>
      <legend>Repérage de la sphère</legend>
      {([{key:'sphereBounce',label:'Léger rebond avant et arrière',amount:'Amplitude du rebond',initial:50},{key:'sphereRipple',label:'Onde douce autour de la sphère',amount:'Intensité de l’onde',initial:50}] as const).map(({key,label,amount,initial})=>{
        const level=selected[key]??0;
        return <div key={key}><label className="toggle-row"><input type="checkbox" checked={level>0} onChange={e=>patchPoint({[key]:e.target.checked?initial:0})}/> {label}</label>
          {level>0&&<label>{amount} : {level} %<input type="range" min="5" max="100" step="1" value={level} onChange={e=>patchPoint({[key]:Number(e.target.value)})}/></label>}</div>;
      })}
      <small>Les effets se jouent dans l’aperçu à droite. Clique sur la sphère pour les rejouer. En visite, le halo reste visible même si l’appareil réduit les animations.</small>
      <button type="button" className="tool" onClick={()=>{setProject(p=>({...p,scenes:p.scenes.map(sc=>({...sc,hotspots:sc.hotspots.map(h=>h.sphere&&h.type==='navigation'?{...h,iconSize:size}:h)}))}));setStatus('Diamètre de '+size+' px appliqué à toutes les sphères, sans changer leurs couleurs ni leurs effets.');}}>Uniformiser le diamètre à {size} px</button>
    </fieldset>;
  }
  function destinationNameField(id:string){
    const scene=project.scenes.find(sc=>sc.id===id);
    if(!scene)return null;
    return <label className="nv-context-rename"><span><Edit3 size={15}/> Nom du panorama de destination</span><input maxLength={150} value={scene.name} onChange={e=>{const name=e.target.value;setProject(p=>({...p,scenes:p.scenes.map(sc=>sc.id===id?{...sc,name}:sc)}));}}/><small>Renomme le panorama dans tout le projet, sans modifier les noms des points.</small></label>;
  }
  function navigationEditor(fused=false){
    if(!selected||selected.type!=='navigation')return null;
    const target=project.scenes.find(sc=>sc.id===selected.target);
    const canGo=!!selected.target&&(selected.targetSpaceId
      ?!!(project.spaces??[]).find(sp=>sp.id===selected.targetSpaceId&&sp.sceneIds.some(id=>project.scenes.some(sc=>sc.id===id&&!sc.excluded)))
      :visibleIds.has(selected.target));
    const hasBack=!!project.scenes.find(sc=>sc.id===resolveNavigationTarget(project,selected))?.hotspots.some(h=>h.type==='navigation'&&h.target===activeId);
    const openDestination=(tab:'panorama'|'space')=>{
      if(!active)return;
      setClassicDestinationSearch('');
      setClassicDestinationTab(tab);
      if(tab==='space'){
        const spaces=(project.spaces??[]).filter(sp=>spaceEntrySceneId(project,sp));
        const chosen=spaces.find(sp=>sp.id===selected.targetSpaceId)??spaces[0]??null;
        setClassicDestinationSpaceId(chosen?.id??null);
        setClassicDestinationPreviewId(chosen?spaceEntrySceneId(project,chosen)??null:null);
      }else{
        setClassicDestinationPreviewId(selected.target||suggestDestinations(active.id)[0]?.id||visibleScenes.find(sc=>sc.id!==active.id)?.id||null);
      }
      setClassicDestinationOpen(true);
    };
    const destSpace=selected.targetSpaceId?(project.spaces??[]).find(sp=>sp.id===selected.targetSpaceId):undefined;
    const destEntryId=destSpace?spaceEntrySceneId(project,destSpace):undefined;
    const goIcon=()=>{if(fused){document.getElementById('nv-point-appearance')?.scrollIntoView({behavior:'smooth',block:'center'});return;}if(webPointInspector){setPointDetail('appearance');return;}document.querySelector<HTMLElement>('aside.right')?.querySelectorAll('.section-title').forEach(el=>{if(el.textContent?.includes('ICÔNE'))el.scrollIntoView({behavior:'smooth',block:'center'});});};
    return <div className="nv-navigation-edit-card">
      <strong>Flèche{selected.targetSpaceId?' → espace « '+((project.spaces??[]).find(sp=>sp.id===selected.targetSpaceId)?.name??'introuvable')+' »':target?' → '+target.name:' · sans destination'}</strong>
      {target&&!selected.targetSpaceId&&destinationNameField(target.id)}
      <div className="nv-action-tiles" role="toolbar" aria-label="Actions sur la flèche">
        <button type="button" className={'nv-act'+(selected.target&&!selected.targetSpaceId?'':' is-todo')} onClick={()=>openDestination('panorama')} title="Choisir le panorama d’arrivée dans la galerie 360°">
          {target&&!selected.targetSpaceId&&sceneThumbs[target.id]?<img src={sceneThumbs[target.id]} alt=""/>:<Images size={26}/>}<span>Panorama</span></button>
        <button type="button" className={'nv-act'+(selected.targetSpaceId?'':' is-todo')} onClick={()=>openDestination('space')} title="Choisir un espace : la flèche mènera à son panorama d’entrée">
          {destEntryId&&sceneThumbs[destEntryId]?<img src={sceneThumbs[destEntryId]} alt=""/>:<LayoutGrid size={26}/>}<span>Espace</span></button>
        <button type="button" className="nv-act" disabled={!canGo} onClick={()=>{if(active&&selected.target){goThroughArrow(selected,active.id);
          // Le test montre le panorama d'arrivée tel que le verra le visiteur : le grand panneau de réglages ne doit pas le recouvrir.
          returnTo.current=null;setRightHidden(true);
          setStatus('Test : arrivée dans « '+((resolveNavigationTarget(project,selected)?project.scenes.find(sc=>sc.id===resolveNavigationTarget(project,selected))?.name:target?.name)??'le panorama')+' »');}}} title="Tester : aller au panorama d’arrivée"><Play size={26}/><span>Tester</span></button>
        <button type="button" className="nv-act" disabled={!canGo} onClick={()=>reverseNavigation(selected)} title={hasBack?'Ouvrir la flèche retour existante':'Créer la flèche retour vers ce panorama'}><Undo2 size={26}/><span>{hasBack?'Voir le retour':'Créer le retour'}</span></button>
        <button type="button" className="nv-act" disabled={!canGo} onClick={()=>{if(fused){const card=document.getElementById('nv-point-arrival-card');const parent=card?.closest('details');if(parent)parent.open=true;card?.scrollIntoView({block:'nearest'});}else{setPointDetail(null);setPanel('points');setStatus('Ouvre « Vue d’arrivée » sous le contenu du point.');}}} title="Régler la vue d’arrivée dans l’inspecteur du point"><Eye size={26}/><span>Vue d’arrivée</span></button>
        <button type="button" className="nv-act" onClick={goIcon} title="Changer l’icône et la taille"><Star size={26}/><span>Icône</span></button>
        <button type="button" className={'nv-act'+(selected.sphere?' is-on':'')} aria-pressed={!!selected.sphere} onClick={()=>patchPoint({sphere:!selected.sphere,iconSize:selected.iconSize&&selected.iconSize>=40?selected.iconSize:90})} title={selected.target?'Remplacer la flèche par une sphère 3D qui montre le panorama de destination et tourne sur elle-même':'Choisis d’abord la destination : la sphère affiche ce panorama'}><Globe size={26}/><span>{selected.sphere?'Sphère : oui':'Sphère 3D'}</span></button>
        <button type="button" className="nv-act is-danger" onClick={()=>removeAutoNavigationArrow(selected.id)} title="Supprimer cette flèche"><Trash2 size={26}/><span>Supprimer</span></button>
      </div>
      {iconSizeControl()}
      {selected.sphere&&<div style={{display:'grid',gap:8}}>
        <span>Couleur de la sphère · thème du projet</span>
        <div style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:8}}>
          {([{key:'button',label:'Fond'},{key:'buttonOutline',label:'Contour'},{key:'icon',label:'Pictogramme'}] as const).map(({key,label})=><button key={key} type="button" aria-pressed={selected.sphereThemeColor===key} className={selected.sphereThemeColor===key?'primary':'tool'} onClick={()=>patchPoint({sphereThemeColor:key,sphereRimColor:effectiveBar[key],sphereFillColor:undefined,sphereAccentColor:undefined})} style={{display:'grid',gap:5,textAlign:'center',padding:8}}><span style={{display:'block',height:22,borderRadius:4,background:effectiveBar[key],border:'1px solid #ffffff50'}}/>{selected.sphereThemeColor===key?'🔒 ':''}{label}</button>)}
        </div>
        {selected.sphereThemeColor?<><small>Couleur verrouillée sur le thème du projet. Elle suit les modifications de la barre.</small><button type="button" className="tool" onClick={()=>patchPoint({sphereRimColor:effectiveBar[selected.sphereThemeColor!],sphereThemeColor:undefined})}>Déverrouiller la couleur</button></>:<small>Choisis une couleur du thème pour la verrouiller, ou une couleur libre ci-dessous.</small>}
        <span>Couleurs libres du contour</span>
        <div style={{display:'flex',gap:6,flexWrap:'wrap',alignItems:'center'}}>
          {['#9fe3ff','#e6c17c','#ffffff','#ff6fa8','#7fe08a','#ff9f43'].map(c=><button key={c} type="button" aria-label={'Contour '+c} title={c} onClick={()=>patchPoint({sphereRimColor:c,sphereThemeColor:undefined,sphereFillColor:undefined,sphereAccentColor:undefined})} style={{width:28,height:28,borderRadius:'50%',background:c,cursor:'pointer',border:(selected.sphereRimColor??'#9fe3ff')===c?'3px solid #111':'1px solid #0004'}}/>)}
          <input type="color" className="nv-rim-color" aria-label="Couleur personnalisée du contour" value={selected.sphereRimColor??'#9fe3ff'} onChange={e=>patchPoint({sphereRimColor:e.target.value,sphereThemeColor:undefined,sphereFillColor:undefined,sphereAccentColor:undefined})}/>
        </div>
        <label>Zoom vers nous : <b>{selected.sphereZoom??25}</b>
          <input type="range" min="0" max="100" step="1" value={selected.sphereZoom??25} onChange={e=>patchPoint({sphereZoom:Number(e.target.value)})}/>
          <small>La sphère grossit et s’avance vers le visiteur quand il la survole (0 = aucun effet, 100 = très fort).</small></label>
        <label>Intensité du contour : <b>{selected.sphereRimIntensity??7}</b>
          <input type="range" min="0" max="100" step="1" value={selected.sphereRimIntensity??7} onChange={e=>patchPoint({sphereRimIntensity:Number(e.target.value)})}/></label>
      </div>}
      {sphereMotionControls()}
      {selected.sphere&&<button type="button" className="style-reset" onClick={applySphereToAll} title="Toutes les flèches de la visite deviennent des sphères de ce diamètre, avec ce contour et cette intensité">Appliquer à toute la visite</button>}
      <small>✥ Glisse la poignée à côté de la flèche pour la déplacer.</small>
    </div>;
  }
  function frameLoupe(h:Hotspot){
    if(!active||isPopupMedia(h))return null;
    const hasMedia=h.type==='image'?!!h.imageDataUrl:h.type==='video'?!!(h.videoDataUrl||h.videoUrl):false;
    if(!hasMedia)return null;
    return <FrameLoupe hotspot={h} sceneUrl={active.dataUrl}
      onShape={shape=>patchPoint({frameShape:shape})}
      onFit={anchor=>{void (async()=>{
        const aspect=await mediaAspect(h);
        const fitted=aspect?fitCornersToAspect(h,aspect,anchor):null;
        if(!aspect||!fitted){setStatus('Format du média introuvable : impossible de remettre les coins au bon format.');return;}
        const c=fitted as FrameSphericalCorners;
        const ref=c[0].yaw;
        const yaw=c.reduce((n,p)=>n+p.yaw+2*Math.PI*Math.round((ref-p.yaw)/(2*Math.PI)),0)/4;
        patchPoint({frameSphericalCorners:c,yaw,pitch:c.reduce((n,p)=>n+p.pitch,0)/4});
        setStatus('Coins remis au format réel du média ('+aspect.toFixed(2).replace('.',',')+' : 1).');
      })();}}
      onAdjusting={on=>window.dispatchEvent(new CustomEvent('nv-frame-dim',{detail:{id:h.id,opacity:on?0.03:0.3}}))}
      onCorners={c=>{
        const ref=c[0].yaw;
        const yaw=c.reduce((n,p)=>n+p.yaw+2*Math.PI*Math.round((ref-p.yaw)/(2*Math.PI)),0)/4;
        patchPoint({frameSphericalCorners:c,yaw,pitch:c.reduce((n,p)=>n+p.pitch,0)/4});
      }}/>;
  }
  function duplicateInteractivePoint(h:Hotspot){
    if(!active||preview)return;
    const sceneId=active.id;
    const copy:Hotspot={...JSON.parse(JSON.stringify(h)),id:uid(),title:(h.title||'Point')+' (copie)'};
    setProject(p=>({...p,scenes:p.scenes.map(sc=>sc.id===sceneId?{...sc,hotspots:[...sc.hotspots,copy]}:sc)}));
    if(autoNavigation)stopAutoNavigation();
    setSelectedId(copy.id);setPanel('points');setMode(null);setRightHidden(false);
    setStatus('Point dupliqué au même emplacement · déplace la copie dans le panorama.');
  }
  async function deleteInteractivePoint(h:Hotspot){
    if(!active||preview)return;
    const sceneId=active.id;
    if(!await confirmAsk('Supprimer le point « '+(h.title||'Sans titre')+' » ?'))return;
    setProject(p=>({...p,scenes:p.scenes.map(sc=>sc.id===sceneId?{...sc,hotspots:sc.hotspots.filter(x=>x.id!==h.id)}:sc)}));
    dismissDeletedPoint(h.id);setStatus('Point supprimé');
  }
  function patchPoint(update:Partial<Hotspot>){
    patchScene(s=>({...s,hotspots:s.hotspots.map(h=>{if(h.id!==selectedId)return h;const next=update.title!==undefined?keepReturnFlag(h,update.title):h;const adjusted=hasPointGallery(h)?preserveNarboGallerySkin(projectRef.current.name,pointGalleryItem(h),update as Partial<BottomBarItem>):update;return {...next,...update,...('galleryFrameSkin' in adjusted?{galleryFrameSkin:adjusted.galleryFrameSkin}:{})};})}));
  }
  /** Donne le même nom à tous les points du même type (flèches de navigation) dans tout le projet. */
  function applyPointNameToAll(title:string,type:Hotspot['type']){
    setProject(p=>({...p,scenes:p.scenes.map(sc=>({...sc,hotspots:sc.hotspots.map(h=>h.type===type?keepReturnFlag(h,title):h)}))}));
  }
  // Le choix d'une destination ne crée JAMAIS un point de retour implicitement.
  // L'utilisateur peut créer ce retour volontairement via reverseNavigation.
  function setNavigationDestination(targetId:string,spaceId?:string){
    if(!active||!selected||selected.type!=='navigation'||(targetId&&(!project.scenes.some(sc=>sc.id===targetId&&!sc.excluded)||targetId===active.id)))return;
    const fromId=active.id,pointId=selected.id;
    setProject(p=>({...p,scenes:p.scenes.map(sc=>sc.id===fromId?
      {...sc,hotspots:sc.hotspots.map(h=>h.id===pointId?
        {...h,target:targetId,targetSpaceId:spaceId,arrivalYaw:galleryOrientationRef.current[targetId]?.yaw??(h.target===targetId?h.arrivalYaw:undefined),
          arrivalPitch:galleryOrientationRef.current[targetId]?.pitch??(h.target===targetId?h.arrivalPitch:undefined),
          arrivalZoom:galleryOrientationRef.current[targetId]?.zoom??(h.target===targetId?h.arrivalZoom:undefined),
          arrivalZoomModel:'wide' as const,
          // La vue choisie dans l'aperçu de la destination est bien la vue d'arrivée de CETTE flèche.
          ...(galleryOrientationRef.current[targetId]?{arrivalCustom:true}:{})}:h)}:sc)}));
    setNavigationPickerOpen(false);
    setClassicDestinationOpen(false);
    setNavigationPickerHover(null);
    setNavigationPickerPreviewId(null);
    setStatus(targetId?(spaceId?'Espace sélectionné · arrivée sur son panorama d’entrée':'Destination sélectionnée · aucun retour créé automatiquement'):'Destination retirée');
  }
  function setNavigationSpace(spaceId:string){
    const space=(project.spaces??[]).find(s=>s.id===spaceId);
    if(!space){setStatus('Espace introuvable');return;}
    const first=spaceEntrySceneId(project,space);
    if(!first){setStatus('Cet espace ne contient aucun panorama disponible.');return;}
    if(first===activeId){setStatus('Le panorama d’entrée de cet espace est déjà celui de départ.');return;}
    setNavigationDestination(first,space.id);
  }
  // Une connexion A → B peut créer sa flèche retour B → A en un seul clic.
  // Le point est placé devant la caméra à l'arrivée sur B ; ajustable ensuite.
  function reverseNavigation(h:Hotspot){
    if(!active||h.type!=='navigation'||!h.target||h.target===active.id)return;
    const originId=active.id;
    // Destination « espace » : le retour se crée sur le panorama d'entrée de l'espace.
    const destination=project.scenes.find(sc=>sc.id===resolveNavigationTarget(project,h));
    if(!destination){setStatus('Panorama de destination introuvable');return;}
    if(currentSpace&&!visibleIds.has(destination.id)){setStatus('Destination hors de cet espace');return;}
    const existing=destination.hotspots.find(point=>point.type==='navigation'&&point.target===originId);
    if(existing){
      setActiveId(destination.id);setSelectedId(existing.id);setPanel('points');setFullscreenToolsTab('point');
      setFullscreenToolsOpen(true);setMode(null);
      setStatus('Le retour existe déjà : point sélectionné dans '+destination.name);
      return;
    }
    const newId=uid();
    const reverse:Hotspot={
      id:newId,type:'navigation',title:'Aller vers…',isReturn:true,text:'',target:originId,
      yaw:(((h.arrivalYaw??destination.arrivalYaw??0)+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI),
      pitch:-0.12,
      arrivalYaw:(((h.yaw)+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI),arrivalPitch:0,arrivalZoom:panoramaArrivalZoom(active),arrivalZoomModel:'wide',arrivalCustom:true,
      ...(h.iconId?{iconId:h.iconId}:{}),
      ...(h.hoverIconId?{hoverIconId:h.hoverIconId}:{}),
      ...(h.pressedIconId?{pressedIconId:h.pressedIconId}:{}),
      ...(h.iconSize?{iconSize:h.iconSize}:{})
    };
    setProject(p=>({...p,scenes:p.scenes.map(sc=>sc.id===destination.id?
      {...sc,hotspots:sc.hotspots.some(point=>point.type==='navigation'&&point.target===originId)?
        sc.hotspots:[...sc.hotspots,reverse]}:sc)}));
    setActiveId(destination.id);setSelectedId(newId);setPanel('points');setFullscreenToolsTab('point');
    setFullscreenToolsOpen(true);setMode(null);
    setStatus('Retour créé dans '+destination.name+' : déplace la flèche si nécessaire puis enregistre.');
  }
  async function replacePanoramaImages(files:File[]){
    if(!files.length)return;
    const before=projectRef.current;
    try{
      if(files.length>20)throw new Error('Choisis 20 panoramas au maximum par envoi.');
      const matched=matchPanoramaReplacements(before.scenes,files.map(file=>file.name));
      if(matched.some(scene=>scene.kind==='video360'))throw new Error('Un fichier correspond à un panorama vidéo.');
      await Promise.all(files.map(assertReplacementPhoto));
      const allowed=await confirmAsk('Remplacer uniquement l’image de ces panoramas dans « '+before.name+' » ?\n\n'+
        matched.map(scene=>scene.name).join('\n')+'\n\nLes points, les vues d’arrivée et les réglages seront conservés.');
      if(!allowed)return;
      const data=await Promise.all(files.map(readReplacementPhoto));
      const urls=new Map(matched.map((scene,i)=>[scene.id,data[i]]));
      if(projectRef.current!==before)throw new Error('Le projet a changé pendant l’import. Relance le remplacement.');
      flushSync(()=>setProject(current=>current!==before?current:{...current,scenes:keepSceneSettings(current.scenes,urls)}));
      if(matched.some(scene=>projectRef.current.scenes.find(current=>current.id===scene.id)?.dataUrl!==urls.get(scene.id)))
        throw new Error('Le projet a changé pendant l’import. Relance le remplacement.');
      setStatus(files.length+' image(s) remplacée(s). Points et réglages conservés. Enregistre avec la disquette.');
    }catch(error){setStatus('Aucun panorama remplacé : '+(error instanceof Error?error.message:String(error)));}
  }
  async function importOrReplacePanoramas(files:File[],spaceId:string|null){
    const names=new Set(projectRef.current.scenes.map(scene=>panoramaReplacementName(scene.name)));
    const existing=files.filter(file=>names.has(panoramaReplacementName(file.name)));
    if(existing.length&&existing.length!==files.length){
      setStatus('Aucun changement : sélectionne séparément les nouveaux panoramas et les fichiers de remplacement.');
      return;
    }
    if(existing.length)await replacePanoramaImages(files);
    else await addImages(files,spaceId);
  }
  async function addImages(list:FileList|File[]|null,targetSpaceId?:string|null){
    if(!list?.length)return;
    const visit=mediaVisit.current;
    const next:Scene[]=[];
    const errors:string[]=[];
    const stills:string[]=[];
    let imported=0;
    for(const file of Array.from(list)){
      if(visit!==mediaVisit.current)return;
      if(isVideoImport(file)){
        imported++;setStatus('Préparation de la vidéo 360° '+imported+'/'+list.length+' : '+file.name+'…');
        try{
          if(file.size>VIDEO_MAX_BYTES&&!isMovFile(file)){
            // Trop lourde pour être embarquée : image fixe extraite (devient un panorama normal), la vidéo n'est pas chargée en mémoire.
            const still=await readVideoStill(file,1);
            if(visit!==mediaVisit.current)return;
            const id=uid();
            registerLocalVideo(id,file);   // la vidéo se lance au clic sur Aperçu, depuis le fichier (cette session)
            next.push({id,name:file.name.replace(/\.[^.]+$/,'').slice(0,100),hotspots:[],dataUrl:still.dataUrl});
            stills.push(file.name+' ('+Math.round(file.size/1048576)+' Mo)');
          }else next.push({id:uid(),name:file.name.replace(/\.[^.]+$/,'').slice(0,100),hotspots:[],...await readVideo360(await prepareVideoFile(file,percent=>{if(visit===mediaVisit.current)setStatus('Vidéo 360° : conversion MOV… '+percent+' %');}))});
        }catch(e){errors.push(file.name+' : '+(e instanceof Error?e.message:'lecture impossible'));}
        continue;
      }
      if(!['image/jpeg','image/png','image/webp'].includes(file.type)){
        errors.push(file.name+' : utiliser JPG, PNG, WebP ou MP4 360°. INSV/LRV doivent être exportés depuis Insta360 Studio.');
        continue;
      }
      imported++;
      setStatus('Préparation du panorama '+imported+'/'+list.length+' : '+file.name+'…');
      if(file.size>40*1024*1024){errors.push(file.name+' : limite 40 Mo par panorama.');continue;}
      try {
        next.push({id:uid(),name:file.name.replace(/\.[^.]+$/,'').slice(0,100),dataUrl:await readPanorama(file),hotspots:[]});
      } catch(e) { errors.push(file.name+' : '+(e instanceof Error?e.message:'lecture impossible')); }
    }
    if(visit!==mediaVisit.current)return;
    if(next.length){
      const spaceId=targetSpaceId===undefined?activeSpaceId:targetSpaceId;
      setProject(p=>visit!==mediaVisit.current?p:({...p,scenes:[...p.scenes,...next.map(scene=>({...scene,musicTrackId:p.defaultMusicTrackId}))],
        spaces:spaceId?(p.spaces??[]).map(space=>space.id===spaceId?{
          ...space,sceneIds:[...space.sceneIds,...next.map(scene=>scene.id)]
        }:space):p.spaces
      }));
      if(!activeId)setActiveId(next[0].id);
      setStatus(next.length+' panorama(s) importé(s)'+(stills.length?' · '+stills.length+' vidéo(s) de plus de 250 Mo ('+stills.slice(0,2).join(', ')+') : elle se lance au clic sur Aperçu tant que cette page reste ouverte ; pour l’enregistrer et la publier, exporte-la plus légère (4K, moins de 250 Mo)':'')+(errors.length?' · '+errors.length+' échec(s) : '+errors.slice(0,2).join(' ; '):''));
    }
    if(!next.length&&errors.length)setStatus('Import impossible : '+errors.slice(0,2).join(' ; '));
    if(upload.current)upload.current.value='';
    if(spacePanoramasInput.current)spacePanoramasInput.current.value='';
  }
  function newPoint(yaw:number,pitch:number){
    if(!active||!mode)return;
    const importedVideo=mode==='video'&&clientVideoPlacement?.sceneId===active.id?clientVideoPlacement:null;
    const favorite=mode==='navigation'?defaultNavigationIconSet():mode==='image'?project.defaultPhotoIcon:mode==='video'?project.defaultVideoIcon:null;
    // Taille par défaut = celle de la plupart des points du même type déjà posés (sinon celle de l'icône favorite).
    const sizes=new Map<number,number>();
    for(const sc of project.scenes)for(const x of sc.hotspots)if(x.type===mode&&typeof x.iconSize==='number')sizes.set(x.iconSize,(sizes.get(x.iconSize)??0)+1);
    const commonSize=[...sizes.entries()].sort((a,b)=>b[1]-a[1])[0]?.[0];
    const h:Hotspot={
      id:uid(),type:mode,title:mode==='navigation'?'Aller vers…':mode==='lien'?'Ouvrir un lien':mode==='image'?'Photo':mode==='video'?'Vidéo':'Informations',
      text:'',target:'',yaw,pitch,
      ...(nightActive?{phase:'night' as const}:{}),
      ...(favorite?{iconId:favorite.iconId,hoverIconId:favorite.hoverIconId,
        pressedIconId:favorite.pressedIconId,iconSize:favorite.iconSize}:{}),
      ...(commonSize!==undefined?{iconSize:commonSize}:{}),
      ...(['image','video'].includes(mode)?{mediaDisplay:'popup' as const,frameWidth:320,frameHeight:200,frameReferenceHeight:Math.max(100,viewAreaRef.current?.clientHeight||550),frameReferenceZoom:cameraRef.current.zoom,frameCorners:defaultFrameCorners(),fadeOnClick:true}:{}),
      ...(mode==='lien'?{linkMode:'embed' as const}:{}),
      ...(mode==='video'?{videoAutoplay:true,videoLoop:true,videoOpenFullscreen:true}:{}),
      ...(importedVideo?{videoDataUrl:importedVideo.dataUrl,title:importedVideo.name.replace(/\.[^.]+$/,'').slice(0,120)}:{})
    };
    const sceneId=active.id;
    setProject(p=>{
      let point=h,icons=p.icons;
      if(!h.iconId&&h.type!=='navigation'){try{const styled=addPointGlyph(p,h,defaultPointGlyphs[h.type]);point=styled.point;icons=styled.icons;}catch{/* Existing full libraries can still create points. */}}
      return {...p,icons,scenes:p.scenes.map(sc=>sc.id===sceneId?{...sc,hotspots:[...sc.hotspots,point]}:sc)};
    });
    setSelectedId(h.id);setPointDetail(null);setPointPaletteOpen(false);setPanel('points');setMode(null);
    if(mode==='information'){setRightHidden(false);setInformationEdit({sceneId:active.id,pointId:h.id});}
    if(mode==='lien')setRightHidden(false);
    if(importedVideo){setClientVideoPlacement(null);setRightHidden(false);setStatus('Vidéo NovaGen placée · Enregistre la visite pour conserver le fichier');}
    if(mode==='image'||(mode==='video'&&!importedVideo)){
      setRightHidden(false);
      setMediaPicker({sceneId:active.id,hotspotId:h.id,type:mode,fresh:true});
    }
    if(mode==='navigation'){
      const sceneIndex=visibleScenes.findIndex(sc=>sc.id===active.id);
      const suggestion=visibleScenes[(sceneIndex+1)%visibleScenes.length];
      setDestinationEditId(h.id);
      setClassicDestinationPreviewId(suggestion&&suggestion.id!==active.id?suggestion.id:null);
      setClassicDestinationSearch('');
      setClassicDestinationTab('panorama');
      if(creationFullscreen){
        setFullscreenToolsOpen(false);setFullscreenCommandDrawerOpen(true);setFullscreenGalleryOpen(true);
      }else setClassicDestinationOpen(true);
    }else if(creationFullscreen){
      setFullscreenToolsTab('point');setFullscreenToolsOpen(true);setFullscreenGalleryOpen(false);
    }
  }
  // « Enregistrer » depuis le répertoire Clients : on attend que la fiche soit bien dans le projet, puis on enregistre.
  useEffect(()=>{
    if(!pendingClientSaveRef.current)return;
    pendingClientSaveRef.current=false;
    void manualSave();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[project.clientProfile]);
  /** Réglages d'une scène vidéo 360° : lecture auto, boucle, son coupé (la musique reste), volume. */
  function video360Settings(scene:Scene){
    return <div className="nv-video360-settings" style={{display:'grid',gap:10,padding:8}}><strong>🎬 Vidéo immersive 360°</strong><label style={{display:'flex',flexDirection:'row',alignItems:'center',justifyContent:'flex-start',textAlign:'left',gap:10,fontSize:14,cursor:'pointer'}}><input style={{width:'auto',flex:'none'}} type="checkbox" checked={scene.video360Autoplay!==false} onChange={e=>patchScene(s=>({...s,video360Autoplay:e.target.checked}))}/> Lecture automatique</label><label style={{display:'flex',flexDirection:'row',alignItems:'center',justifyContent:'flex-start',textAlign:'left',gap:10,fontSize:14,cursor:'pointer'}}><input style={{width:'auto',flex:'none'}} type="checkbox" checked={scene.video360Loop!==false} onChange={e=>patchScene(s=>({...s,video360Loop:e.target.checked}))}/> Boucle</label><label style={{display:'flex',flexDirection:'row',alignItems:'center',justifyContent:'flex-start',textAlign:'left',gap:10,fontSize:14,cursor:'pointer'}}><input style={{width:'auto',flex:'none'}} type="checkbox" checked={scene.video360Muted===true} onChange={e=>patchScene(s=>({...s,video360Muted:e.target.checked}))}/> Couper le son de la vidéo (la musique reste)</label>{scene.video360Muted!==true&&<label>Volume de la vidéo : {scene.video360Volume??100} %<input type="range" min="0" max="100" step="5" value={scene.video360Volume??100} onChange={e=>patchScene(s=>({...s,video360Volume:Number(e.target.value)}))}/></label>}</div>;
  }
  function selectSpace(spaceId:string|null){
    const space=spaceId?(project.spaces??[]).find(item=>item.id===spaceId):null;
    if(spaceId&&!space)return;
    setMediaPicker(null);pendingMediaPlacement.current=null;
    const first=space?(spaceEntryScene(project,space)??scenesInSpace(project,space)[0]):project.scenes[0];
    setActiveSpaceId(space?.id??null);
    setActiveId(first?.id??'');
    setSceneSearch('');setSceneFilter('all');setGalleryOpen(null);setPointGalleryId(null);
    setSelectedId('');setMode(null);setPreview(false);
    setArrivedVia(null);nextArrivalRef.current=null;
    setSpaceManagerOpen(false);
  }
  function createSpace(){
    if((project.spaces??[]).length>=80){setStatus('Limite de 80 espaces atteinte');return;}
    const id=uid(),count=(project.spaces??[]).length+1;
    const name='Espace '+count;
    // Start with the complete visit; the user deselects any unwanted panoramas.
    // The original master project remains untouched.
    setProject(p=>({...p,spaces:[...(p.spaces??[]),{
      id,name,sceneIds:p.scenes.map(scene=>scene.id)
    }]}));
    setActiveSpaceId(id);setSelectedId('');setPreview(false);setMode(null);
    setSpaceManagerOpen(true);
    setStatus('Espace créé sans dupliquer ni supprimer aucun panorama');
  }
  function startSpaceRename(spaceId:string,name:string){
    cancelSpaceEditRef.current=false;
    setEditingSpaceId(spaceId);
    setEditingSpaceName(name);
  }
  function finishSpaceRename(spaceId:string){
    if(!cancelSpaceEditRef.current){
      const name=safeSpaceName(editingSpaceName).trim();
      if(name&&spaceId==='__project__')setProject(p=>({...p,name:name.slice(0,150)}));
      else if(name)renameSpace(spaceId,name);
    }
    cancelSpaceEditRef.current=false;
    setEditingSpaceId(null);
  }
  function renameSpace(spaceId:string,name:string){
    if(!safeSpaceName(name).trim())return;
    setProject(p=>({...p,spaces:(p.spaces??[]).map(space=>
      space.id===spaceId?{...space,name:safeSpaceName(name)}:space)}));
  }
  function setSceneInSpace(spaceId:string,sceneId:string,include:boolean){
    if(!project.scenes.some(scene=>scene.id===sceneId))return;
    setProject(p=>{
      const next={...p,spaces:(p.spaces??[]).map(space=>{
        if(space.id!==spaceId)return space;
        const ids=space.sceneIds.filter(id=>id!==sceneId);
        if(include)ids.push(sceneId);
        return {...space,sceneIds:ids};
      })};
      // L'entrée de l'espace a pu changer (panorama ajouté ou retiré) : repointer les destinations « espace ».
      return withResolvedSpaceTargets(next);
    });
    if(!include&&activeId===sceneId){
      const alternative=visibleScenes.find(scene=>scene.id!==sceneId);
      setActiveId(alternative?.id??'');setSelectedId('');setMode(null);
    }
  }
  /** Désigne le panorama d'entrée d'un espace : les destinations « espace » y mènent le visiteur.
   * Les panoramas enregistrés (target) des flèches concernées sont repointés aussitôt. */
  function setSpaceEntryScene(spaceId:string,sceneId:string){
    const space=(project.spaces??[]).find(sp=>sp.id===spaceId);
    const scene=project.scenes.find(sc=>sc.id===sceneId);
    if(!space||!scene||!space.sceneIds.includes(sceneId))return;
    setProject(p=>withResolvedSpaceTargets({...p,spaces:(p.spaces??[]).map(sp=>sp.id===spaceId?{...sp,entrySceneId:sceneId}:sp)}));
    setStatus('Panorama d’entrée de l’espace « '+space.name+' » : '+scene.name);
  }
  /** Supprime un panorama du projet (avec nettoyage des espaces, de la galerie, des flèches qui y menaient). Annulable avec Ctrl+Z. */
  async function duplicatePanorama(id:string){
    const source=projectRef.current.scenes.find(sc=>sc.id===id);
    if(!source)return;
    if(projectRef.current.scenes.length>=500){setStatus('Limite de 500 panoramas atteinte.');return;}
    if(source.kind==='video360'&&localVideoFor(id)&&!source.video360Url&&!source.video360DataUrl){setStatus('Enregistre d’abord la vidéo dans le Cloud avant de la dupliquer.');return;}
    // Copie indépendante : hors de tout espace, sur aucun plan, sans lien avec l'original (voir duplicateScene).
    const made=duplicateScene(projectRef.current,id,uid);
    if(!made)return;
    const copyId=made.copy.id;
    setProject(p=>({...p,scenes:p.scenes.flatMap(sc=>sc.id===id?[sc,made.copy]:[sc])}));
    // La copie n'est dans aucun espace : si on regardait un espace, on revient au projet complet pour la voir et la sélectionner.
    if(currentSpace)setActiveSpaceId(null);
    setActiveId(copyId);setPickedSceneId(copyId);setSelectedId('');setMode(null);setArrivedVia(null);nextArrivalRef.current=null;setPanoNightPreview(false);setSceneSearch('');setSceneFilter('all');
    setStatus('Panorama dupliqué : la copie est indépendante (aucun espace, aucun lien avec l’original). Vérifie les destinations des flèches puis enregistre.');
  }
  async function deleteScene(id:string){
    const sc=project.scenes.find(x=>x.id===id);
    if(!sc)return;
    if(project.scenes.length<=1){setStatus('Impossible de supprimer le seul panorama du projet.');return;}
    const incoming=project.scenes.reduce((n,x)=>n+x.hotspots.filter(h=>h.type==='navigation'&&h.target===id).length,0);
    if(!await confirmAsk('Supprimer « '+sc.name+' » du projet ?\n'+(incoming?incoming+' flèche'+(incoming>1?'s qui y mènent seront':' qui y mène sera')+' à reconfigurer.\n':'')+'Tu pourras annuler avec le bouton Annuler (Ctrl+Z).',{title:'Supprimer le panorama ?',danger:true,confirmLabel:'Supprimer'}))return;
    const remaining=project.scenes.filter(x=>x.id!==id);
    setProject(p=>withResolvedSpaceTargets({...p,
      floorPlan:p.floorPlan?{...p.floorPlan,points:p.floorPlan.points.filter(point=>point.sceneId!==id)}:undefined,
      floorPlans:p.floorPlans?.map(plan=>({...plan,points:plan.points.filter(point=>point.sceneId!==id)})),
      scenes:p.scenes.filter(x=>x.id!==id).map(x=>({...x,
        nightSourceSceneId:x.nightSourceSceneId===id?undefined:x.nightSourceSceneId,
        hotspots:x.hotspots.map(h=>h.type==='navigation'&&h.target===id?{...h,target:'',arrivalYaw:undefined,arrivalPitch:undefined,arrivalZoom:undefined}:h)})),
      spaces:(p.spaces??[]).map(sp=>({...sp,sceneIds:sp.sceneIds.filter(sid=>sid!==id)})),
      bottomBar:p.bottomBar.map(b=>({...b,target:b.target===id?'':b.target,
        ...(b.gallery?{gallery:b.gallery.filter(g=>g.sceneId!==id)}:{}),
        galleryBackground:b.galleryBackground==='scene:'+id?undefined:b.galleryBackground})),
      comments:(p.comments??[]).filter(c=>c.sceneId!==id)}));
    if(activeId===id){setActiveId(startSceneId(currentSpace?remaining.filter(sc=>currentSpace.sceneIds.includes(sc.id)):remaining));setSelectedId('');setMode(null);setArrivedVia(null);nextArrivalRef.current=null;setPanoNightPreview(false);}
    if(pickedSceneId===id)setPickedSceneId(null);
    if(galleryPreviewSceneId===id){setGalleryPreviewSceneId(null);setGalleryPreviewPinned(false);}
    if(panoModalId===id)setPanoModalId(null);
    setStatus('« '+sc.name+' » supprimé du projet.');
  }
  function removeSceneFromSpace(spaceId:string,sceneId:string){
    const sc=project.scenes.find(item=>item.id===sceneId);
    if(!sc)return;
    setSceneInSpace(spaceId,sceneId,false);
    setStatus('« '+sc.name+' » retiré de cet espace uniquement. Original conservé.');
  }
  /** Ajoute (copie) ou déplace tous les panoramas d'un espace vers un autre. Les panoramas originaux ne sont jamais touchés. */
  function transferSpaceScenes(fromId:string,toId:string,move:boolean){
    const from=(project.spaces??[]).find(item=>item.id===fromId),to=(project.spaces??[]).find(item=>item.id===toId);
    if(!from||!to||from.id===to.id)return;
    const moved=from.sceneIds.filter(id=>project.scenes.some(sc=>sc.id===id));
    const added=moved.filter(id=>!to.sceneIds.includes(id)).length;
    setProject(p=>({...p,spaces:(p.spaces??[]).map(sp=>{
      if(sp.id===toId)return {...sp,sceneIds:[...sp.sceneIds,...moved.filter(id=>!sp.sceneIds.includes(id))]};
      if(sp.id===fromId&&move)return {...sp,sceneIds:[]};
      return sp;
    })}));
    if(move){setActiveId('');setSelectedId('');}
    setStatus(added+' panorama(s) '+(move?'déplacé(s)':'ajouté(s)')+' vers « '+to.name+' ». Les originaux sont conservés.');
  }
  /** Supprime un espace ; ses panoramas peuvent d'abord être transférés vers un autre espace. */
  function deleteSpace(spaceId:string,transferTo?:string){
    const space=(project.spaces??[]).find(item=>item.id===spaceId);
    if(!space)return;
    const target=transferTo?(project.spaces??[]).find(item=>item.id===transferTo&&item.id!==spaceId):undefined;
    const moved=target?space.sceneIds.filter(id=>project.scenes.some(sc=>sc.id===id)):[];
    setProject(p=>({...p,
      spaces:(p.spaces??[]).filter(item=>item.id!==spaceId).map(sp=>
        target&&sp.id===target.id?{...sp,sceneIds:[...sp.sceneIds,...moved.filter(id=>!sp.sceneIds.includes(id))]}:sp),
      // Les plans de l'espace supprimé restent conservés seulement s'ils
      // ont été explicitement transférés vers un autre espace.
      floorPlans:getFloorPlans(p).filter(plan=>plan.spaceId!==spaceId||!!target).map(plan=>
        plan.spaceId===spaceId&&target?{...plan,spaceId:target.id}:plan),
      floorPlan:getFloorPlans(p).find(plan=>plan.spaceId!==spaceId)??undefined
    }));
    if(target){
      setActiveSpaceId(target.id);
      setActiveId(moved[0]??target.sceneIds[0]??'');
    }else{
      setActiveSpaceId(null);setActiveId(startSceneId(project.scenes));
    }
    setSelectedId('');setPreview(false);setMode(null);setSpaceManagerOpen(false);setSpaceDelete(null);
    setStatus(target?'Espace supprimé · panoramas transférés vers « '+target.name+' ». Rien n\'est perdu.':'Espace supprimé. Tous les panoramas du projet principal sont conservés.');
  }
  function download(){
    const blob=new Blob(projectJsonParts(project),{type:'application/json'}); // par morceaux : pas de limite de ~512 Mo
    const url=URL.createObjectURL(blob);
    const link=document.createElement('a');
    link.href=url;link.download=(project.name.replace(/[^a-zA-Z0-9-]/g,'_')||'visite')+'.nvstudio.json';
    document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
  }
  async function openProject(file?:File){
    if(!file)return;
    try {
      setStatus('Lecture du fichier… 0 %');
      const raw=await readProjectFile(file,pct=>setStatus('Lecture du fichier… '+pct+' %'));
      const validated=validateProject(raw);const {publicScope:_scope,...detached}=validated as StudioProject&{publicScope?:unknown};const imported=ensureFrameReferences(atelierRequested?{...detached,name:validated.name.includes('Brouillon NovaAI TEST')?validated.name:validated.name+' · Brouillon NovaAI TEST'}:validated,viewAreaRef.current?.clientHeight||550);
      if(!await confirmAsk('Remplacer le projet actuellement ouvert par ce fichier ?'))return;
      setActiveSpaceId(null);setSpaceManagerOpen(false);resetProject(imported);setActiveId(startSceneId(imported.scenes));setSelectedId('');setMode(null);setPreview(false);
      cloud.unlink(); // un autre projet : il aura sa propre visite dans le cloud (l'ancienne reste intacte)
      setStatus('Projet importé');
    }catch(e){window.alert('Impossible d’ouvrir ce projet : '+String(e));}
    finally {if(projectInput.current)projectInput.current.value='';}
  }
  function downloadRawStored(){
    const raw=rawStoredRef.current;
    if(!raw){window.alert('Aucune donnée brute à télécharger.');return;}
    const url=URL.createObjectURL(new Blob(projectJsonParts(raw),{type:'application/json'}));
    const link=document.createElement('a');link.href=url;link.download='projet-enregistre-brut.json';
    document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
  }
  async function startEmptyOverUnreadable(){
    if(!await confirmAsk('Repartir d’un projet vide REMPLACE définitivement le projet enregistré dans ce navigateur. As-tu téléchargé les données brutes ?'))return;
    baseRef.current=(rawStoredRef.current as {updatedAt?:string}|null)?.updatedAt??null;
    const fresh=newProject();
    setProject(fresh);setActiveId('');setSelectedId('');setLock(null);setAiAssistantOpen(true);
    void persist(fresh,true);
  }
  function startFresh(){
    // Parcours unique blanc 8 étapes : le projet en cours n'est remplacé qu'à la
    // création finale (avec point de contrôle si du travail n'est pas enregistré).
    setAssistantInitial(undefined);setAiAssistantOpen(true);
  }
  function addClientLink(item:ClientLink){
    const next:BottomBarItem={id:uid(),title:item.label,type:item.kind==='info'?'information':'lien',target:'',text:'',url:item.url,builtinIcon:item.label==='Appeler'?'phone':item.label==='Itinéraire'?'grid':'info'};
    setProject(p=>({...p,bottomBar:[...p.bottomBar,next]}));
    setSelectedBarId(next.id);setPanel('bar');setStatus('Bouton « '+item.label+' » ajouté à la barre du bas · Enregistre la visite');
  }
  function placeClientVideo(video:ImportedClientVideo){
    if(!active||mediaVisitAtRender!==mediaVisit.current)return;
    if(autoNavigation)stopAutoNavigation();
    setClientOpen(false);setPreview(false);setSelectedId('');setSelectedBarId('');
    setPanel('points');setMode('video');setRightHidden(false);
    setClientVideoPlacement({...video,sceneId:active.id});
    setStatus('Clique dans le panorama pour placer « '+video.name+' »');
  }
  const clientView=<ClientPanel key={mediaVisitAtRender} value={project.clientProfile}
    onChange={clientProfile=>{
      const previousLogo=projectRef.current.clientProfile?.logoUrl;
      setProject(p=>withClientAutomation({...p,clientProfile}));
      // Le logo ne change JAMAIS les couleurs tout seul : on propose seulement, au choix (Barre → Couleurs et contours).
      if(clientProfile.logoUrl&&clientProfile.logoUrl!==previousLogo)setStatus('Logo mis à jour. Les couleurs de la barre ne changent pas : pour reprendre celles du logo, ouvre Barre → Couleurs et contours.');
    }}
    onAddLink={addClientLink} canPlaceVideo={!!active} onPlaceVideo={placeClientVideo}
    onImportPhotos={items=>setProject(p=>mediaVisitAtRender!==mediaVisit.current?p:({...p,mediaLibrary:[...items.slice(0,Math.max(0,300-(p.mediaLibrary?.length??0))).map(item=>currentSpace?{...item,spaceId:currentSpace.id}:item),...(p.mediaLibrary??[])]}))}
    libraryNames={(project.mediaLibrary??[]).map(item=>item.name)} libraryRoom={Math.max(0,300-(project.mediaLibrary??[]).length)}/>;
  /** La grande fenêtre cache le panorama : dès qu'un point est sélectionné (poignées des coins, contour à tracer…) on garde la colonne étroite. */
  const liveTuning=panel==='points'&&!selectedId&&(hubOpen.scene==='zoom'||hubOpen.scene==='grade');   // zoom et retouche : on doit voir le panorama bouger
  const wideNow=wideSheet&&!preview&&panel!=='points'&&!mode&&!autoNavigation&&!maskDraw&&!liveTuning;
  const desktopPreview=preview&&previewDevice==='desktop';
  const leaveDesktopPreview=useCallback((returnToCanvas:boolean)=>{
    ++deviceTransitionRevision.current;
    deviceTransitionRef.current?.skipTransition();
    const view=previewViewRef.current??(cameraRef.current.sceneId===activeId?{...cameraRef.current,night:nightSceneId===activeId,spaceId:null}:null);
    const currentProject=projectRef.current;
    if(view&&currentProject.scenes.some(scene=>scene.id===view.sceneId)){
      const scopes=currentProject.spaces??[];
      const requested=view.spaceId?scopes.find(space=>space.id===view.spaceId&&space.sceneIds.includes(view.sceneId)):undefined;
      setActiveSpaceId(id=>requested?.id??(scopes.some(space=>space.id===id&&space.sceneIds.includes(view.sceneId))?id:null));
      nextArrivalRef.current=view;
      setArrivedVia(view.via?{sceneId:view.sceneId,...view.via}:null);
      setActiveId(view.sceneId);
      setNightSceneId(view.night?view.sceneId:null);
      setSelectedId('');
      setMode(null);
    }
    setPreview(false);
    setIntroVisible(false);
    setSettingsOpen(false);
    setToolsMenuOpen(false);
    if(returnToCanvas){
      setRightHidden(true);
      setNavigationDrawerOpen(false);
      setSpacesDrawerOpen(false);
      setMode(null);
    }
    requestAnimationFrame(()=>{
      if(previewEntryRef.current?.isConnected)previewEntryRef.current.focus({preventScroll:true});
    });
  },[activeId,nightSceneId]);
  useEffect(()=>{
    if(!desktopPreview)return;
    const escape=(event:KeyboardEvent)=>{
      if(event.key!=='Escape'||event.defaultPrevented||event.isComposing)return;
      // Give existing gallery, plan and native dialog handlers first refusal.
      if(shareOpen||floorPlanOpen||photoGalleryId||galleryOpen||pointGalleryId||pointPdfModal||
        document.querySelector('dialog[open]'))return;
      event.preventDefault();
      if(videoZoom)setVideoZoom(null);
      else if(imageZoom)setImageZoom(null);
      else if(frame)setFrame(null);
      else if(info)setInfo(null);
      else if(settingsOpen)setSettingsOpen(false);
      else if(windowDemo)setWindowDemo(false);
      else if(introVisible)setIntroVisible(false);
      else leaveDesktopPreview(false);
    };
    window.addEventListener('keydown',escape);
    return ()=>window.removeEventListener('keydown',escape);
  },[desktopPreview,shareOpen,floorPlanOpen,photoGalleryId,galleryOpen,pointGalleryId,pointPdfModal,videoZoom,imageZoom,frame,info,settingsOpen,windowDemo,introVisible,leaveDesktopPreview]);
  // Blocs JSX extraits tels quels de l'écran « Boutons et actions » historique :
  // ils alimentent à la fois les anciens écrans (SectionHub ci-dessous) et le
  // panneau fusionné « Barre et icônes », sans dupliquer la logique d'édition.
  const barButtonList=(<>
<div className="bar-items-list" data-sort-scope="visit-bar">{project.bottomBar.map(item=><div key={item.id} {...barSort.itemProps(item.id)}><div className="nv-bar-list-sort">{barSort.grip(item.id,item.title)}<button className={'bar-item-row '+(selectedBarId===item.id?'current':'')} aria-expanded={selectedBarId===item.id} onClick={()=>{setHubOpen(h=>({...h,bar:'buttons'}));setSelectedBarId(current=>current===item.id?'':item.id);}}>
            <span className="bar-item-symbol"><BarItemSymbol style={project.barStyle} item={item} icons={project.icons}/></span>
            <span>{item.title}</span><small>{isRestaurantMenuButton(item)?'Carte':item.type==='plan'?'Plan':item.type==='navigation'?'Scène':item.type==='information'?'Info':item.type==='gallery'?'Galerie':'Lien'}</small>
          </button><button type="button" className="nv-bar-row-delete" title={'Supprimer le bouton '+item.title} aria-label={'Supprimer le bouton '+item.title} onClick={()=>{setProject(p=>({...p,bottomBar:p.bottomBar.filter(b=>b.id!==item.id)}));if(selectedBarId===item.id)setSelectedBarId('');setStatus('Bouton « '+item.title+' » supprimé de la barre.');}}><Trash2 size={15}/></button></div></div>)}</div>
          <div className="nv-qe-row"><button className="import" onClick={()=>addBar('information')}>＋ Ajouter un bouton</button>
          <button className="preset-button" title="Remplacer la barre par le modèle par défaut à 5 icônes" onClick={async ()=>{if(await confirmAsk('Remplacer la barre actuelle par le modèle par défaut à 5 icônes ? Les icônes importées resteront disponibles.')){setProject(p=>({...p,bottomBar:defaultBar()}));setSelectedBarId('');}}}>↻ Modèle 5 icônes</button></div>
  </>);
  const barButtonEditor=(selectedBar && <div className="nv-qe" key={selectedBar.id} id="nv-bar-button-settings">
            <div className="nv-qe-head">
              <span className="nv-qe-symbol"><BarItemSymbol style={project.barStyle} item={selectedBar} icons={project.icons}/></span>
              <strong>{selectedBar.title||'Bouton'}</strong>
              <div className="nv-qe-tools">
                <button type="button" onClick={()=>moveBar(-1)} title="Déplacer à gauche" aria-label="Déplacer à gauche"><ChevronLeft size={15}/></button>
                <button type="button" onClick={()=>moveBar(1)} title="Déplacer à droite" aria-label="Déplacer à droite"><ChevronRight size={15}/></button>
                <button type="button" className="is-danger" title="Supprimer ce bouton" aria-label="Supprimer ce bouton" onClick={()=>{setProject(p=>({...p,bottomBar:p.bottomBar.filter(b=>b.id!==selectedBarId)}));setSelectedBarId('');}}><Trash2 size={15}/></button>
              </div>
            </div>
            <label className="nv-context-rename"><span><Edit3 size={15}/> Nom du bouton</span><input value={selectedBar.title} onChange={e=>patchBar(selectedBar.type==='gallery'&&selectedBar.galleryTitle?{title:e.target.value,galleryTitle:undefined}:{title:e.target.value})}/></label>
            {selectedBar.type==='navigation'&&destinationNameField(selectedBar.target)}
            <div className="nv-qe-label">Action</div>
            <div className="nv-bar-action-choices" role="group" aria-label="Action du bouton">
              <button type="button" aria-pressed={selectedBar.type==='navigation'} onClick={()=>chooseBarAction('navigation')}>➜ Panorama</button>
              <button type="button" aria-pressed={selectedBar.type==='gallery'&&barGalleryTab==='panoramas'} onClick={()=>chooseBarAction('gallery','panoramas')}>▧ Panoramas</button>
              <button type="button" aria-pressed={selectedBar.type==='gallery'&&barGalleryTab==='spaces'} onClick={()=>chooseBarAction('gallery','spaces')}>▦ Espaces</button>
              <button type="button" aria-pressed={selectedBar.type==='plan'} onClick={()=>chooseBarAction('plan')}>⌖ Plan</button>
              <button type="button" aria-pressed={selectedBar.type==='photos'} onClick={()=>chooseBarAction('photos')}>▣ Photos</button>
              <button type="button" aria-pressed={isRestaurantMenuButton(selectedBar)} onClick={()=>{
                if(!isRestaurantMenuButton(selectedBar))patchBar({title:'Carte',titleTranslations:undefined,type:'information',builtinIcon:'utensils',iconId:undefined,hoverIconId:undefined,pressedIconId:undefined,useCustomIcon:false});
                else patchBar({iconId:undefined,hoverIconId:undefined,pressedIconId:undefined,useCustomIcon:false});
              }}><span className="nv-menu-action-icon"><BarGlyph name="utensils"/></span> Carte</button>
              <button type="button" aria-pressed={selectedBar.type==='information'&&!isRestaurantMenuButton(selectedBar)} onClick={()=>isRestaurantMenuButton(selectedBar)?patchBar({builtinIcon:'info'}):chooseBarAction('information')}>ⓘ Info</button>
              <button type="button" aria-pressed={selectedBar.type==='lien'} onClick={()=>chooseBarAction('lien')}>↗ Lien</button>
            </div>
            {isRestaurantMenuButton(selectedBar)&&<fieldset className="nv-more-body">
              <legend>Couleurs du bouton Carte</legend>
              <div className="style-colors">{BAR_BUTTON_COLORS.map(({key,label,field})=>{
                const color=selectedBar.buttonColors?.[key]??effectiveBar[field];
                return <label className="style-color-field" key={key}><span>{label}</span>
                  <span className="style-picker"><input type="color" aria-label={label} value={color}
                    onChange={e=>patchBar({buttonColors:{...selectedBar.buttonColors,[key]:e.target.value}})}/><small>{color}</small></span>
                </label>;
              })}</div>
              <small className="hint-inline">Ces couleurs ne changent pas les autres boutons. Si une image masque le pictogramme, reclique sur Carte pour retrouver la fourchette et le couteau.</small>
              {selectedBar.buttonColors&&<button type="button" className="style-reset" onClick={()=>patchBar({buttonColors:undefined})}>Reprendre les couleurs de la barre</button>}
            </fieldset>}
            {selectedBar.type==='plan'?<>
              {!plansInSpace(project,currentSpace).length&&<p role="status" className="hint-inline">Importe d’abord un plan dans l’outil Plan.</p>}
              <button type="button" className="tool" onClick={()=>{setPanel('plan');setRightHidden(false);}}>⌖ Configurer le plan</button></>:selectedBar.type==='gallery'?<BarGalleryEditor renderPreview={id=>{const scene=project.scenes.find(sc=>sc.id===id);return scene?<FullscreenGalleryHoverPreview scene={scene} thumb={sceneThumbs[id]}/>:null;}} item={selectedBar} scenes={project.scenes} spaces={project.spaces??[]} thumbs={sceneThumbs} tab={barGalleryTab} onTabChange={setBarGalleryTab} onChange={patchBar} onPreview={()=>{setPreview(true);setMode(null);setSelectedId('');setIntroVisible(false);setGalleryOpen(selectedBar.id);}}/>:selectedBar.type==='navigation'?<label>Scène de destination<select value={selectedBar.target} onChange={e=>patchBar({target:e.target.value})}><option value="">Première scène (accueil)</option>{project.scenes.map(sc=><option key={sc.id} value={sc.id}>{sc.name}</option>)}</select></label>
            : selectedBar.type==='information'?<>
              <label>Texte<textarea rows={4} value={selectedBar.text} onChange={e=>patchBar({text:e.target.value})} placeholder={isRestaurantMenuButton(selectedBar)?'Plats, boissons, tarifs…':'Horaires, description, informations utiles…'}/></label>
              <label>Ou page web intégrée<input type="text" value={barUrlHere(selectedBar)??''} placeholder="https://… (remplace le texte)" onChange={e=>setBarUrlHere(selectedBar,e.target.value)}/></label></>
            :<label>Lien<input type="text" value={barUrlHere(selectedBar)??''} placeholder={selectedBar.type==='photos'?'Facultatif : https://… galerie en ligne':'https://… ou tel:+33…'} onChange={e=>setBarUrlHere(selectedBar,e.target.value)}/>{barUrlHere(selectedBar) && !safeLink(barUrlHere(selectedBar))&&<small className="warning-inline">Adresse invalide : https://, mailto: ou tel: requis</small>}</label>}
            {agentContactControls(selectedBar)}
            {selectedBar.type!=='plan'&&<BarSmartCard item={selectedBar} onPatch={patchBar} onChooseGallery={()=>chooseBarAction('gallery','panoramas')} library={project.mediaLibrary??[]} categories={project.photoCategories??[]} onOpenLibrary={()=>{setPanel('medialib');setRightHidden(false);}}/>}
            {(selectedBar.type==='lien'||selectedBar.type==='information'||selectedBar.type==='photos')&&!!selectedBar.url&&<label>Ouverture
              <select value={selectedBar.linkMode??'embed'} onChange={e=>patchBar({linkMode:e.target.value as 'embed'|'tab'})}><option value="embed">Dans la visite</option><option value="tab">Nouvel onglet</option></select>
              {refusesEmbedding(selectedBar.url)&&<small className="hint-inline">Ce site refuse l’affichage intégré : ouverture dans un nouvel onglet.</small>}</label>}
            {(selectedBar.type==='lien'||selectedBar.type==='information'||selectedBar.type==='photos')&&selectedBar.linkMode!=='tab'&&/^https?:\/\//i.test(selectedBar.url.trim())&&!refusesEmbedding(selectedBar.url)&&<LinkPlaybackSettings value={selectedBar} onChange={patchBar}/>}
            <details className="nv-more">
              <summary>Plus d’options <small>icône, taille, animation</small></summary>
              <div className="nv-more-body">
                <div className="nv-qe-inline"><label>Animation<select value={selectedBar.openAnimation??''} onChange={e=>patchBar({openAnimation:e.target.value?e.target.value as WindowAnimation:undefined})}><option value="">Comme le réglage général</option>{WINDOW_ANIMATIONS.map(a=><option key={a.id} value={a.id}>{a.label}</option>)}</select></label>
                  <button type="button" className="nv-test-anim" title="Tester l’animation" onClick={()=>{document.documentElement.dataset.windowAnim=selectedBar.openAnimation??project.windowAnimation??'fade';setWindowDemo(false);window.setTimeout(()=>setWindowDemo(true),30);}}>▶ Tester</button></div>
                <label>Taille : {barIconSize(selectedBar)} px<input type="range" min="20" max="72" step="2" value={barIconSize(selectedBar)} onChange={e=>patchBar({iconSize:Number(e.target.value)})}/></label>
                {selectedBar.iconId&&<>
                  <label>Zoom de l’icône : {selectedBar.iconZoom??100} %<input type="range" min="100" max="250" step="5" value={selectedBar.iconZoom??100} onChange={e=>patchBar({iconZoom:Number(e.target.value)})}/></label>
                  <button type="button" className="style-reset" onClick={()=>{const src=project.icons.find(i=>i.id===selectedBar.iconId)?.dataUrl;if(!src)return;void autoIconZoom(src).then(z=>{patchBar({iconZoom:z});setStatus('Icône ajustée automatiquement : zoom '+z+' %');});}} title="Mesure les marges transparentes de l’image et l’agrandit pour qu’elle remplisse son bouton comme les autres icônes">Ajuster automatiquement la taille de l’icône</button>
                </>}
                <button type="button" className="style-reset" onClick={()=>{const size=barIconSize(selectedBar);setProject(p=>withBarSize(p,size));setStatus('Taille '+size+' px appliquée à tous les boutons');}}>Appliquer cette taille à tous les boutons</button>
                <div className="nv-qe-label">Icônes : normal, survol, clic</div>
                <button type="button" className="tool" onClick={()=>{setSelectedId('');setLibraryFor(null);setIconSection('bar');setPanel('icons');}}>Modifier l’icône dans le module Icônes</button>
                {iconSetPicker({...selectedBar,size:barIconSize(selectedBar)},set=>patchBar({iconId:set.iconId,hoverIconId:set.hoverIconId,pressedIconId:set.pressedIconId,iconSize:set.size,useCustomIcon:true}))}
                {libraryPackPicker(selectedBar.iconId,patch=>patchBar({...patch,useCustomIcon:true}))}
                {iconStateEditor('bar-normal','PNG normal',selectedBar.iconId,id=>patchBar({iconId:id,useCustomIcon:!!id}),'Icône par défaut')}
                {selectedBar.iconId && <button type="button" className="style-reset" onClick={()=>requestReplaceIcon(selectedBar.iconId!)}>Remplacer ce PNG dans toute la visite</button>}
                {iconStateEditor('bar-hover','PNG au survol',selectedBar.hoverIconId,id=>patchBar({hoverIconId:id}),'Identique au normal')}
                {iconStateEditor('bar-pressed','PNG au clic',selectedBar.pressedIconId,id=>patchBar({pressedIconId:id}),'Identique au survol')}
                {(!selectedBar.iconId||!barUsesIconImage(project.barStyle,selectedBar)) && <label>Icône de base<select value={selectedBar.builtinIcon??'info'} onChange={e=>patchBar({builtinIcon:e.target.value})}>
                  {Object.keys(glyphs).map(key=><option value={key} key={key}>{key}</option>)}
                </select></label>}
              </div>
            </details>
          </div>);
  // Bibliothèque générale et bibliothèque de packs ciblées sur le bouton
  // sélectionné : mêmes blocs et mêmes handlers que l'onglet « Icônes de la
  // barre » du module Icônes, pour le panneau fusionné.
  const fusedGeneralLibrary=selectedBar?(
    <GeneralIconLibrary onPreview={setIconDraft}
      barTheme={project.barStyle} barIcon={barIconOf(project)}
      applyLabel={'au bouton « '+selectedBar.title+' »'}
      onAdd={(name,images,apply)=>createLibraryIconSet(name,images,undefined,apply?{barId:selectedBar.id}:undefined)}/>
  ):null;
  const fusedPacksLibrary=selectedBar?(
    <IconLibrary icons={project.icons} onImport={()=>iconInput.current?.click()}
      onCreateSet={createLibraryIconSet}
      onDeleteSet={async (ids,name)=>{if(!await confirmAsk('Supprimer définitivement le pack « '+name+' » et ses '+ids.length+' image(s) ? Si elles sont utilisées, leurs affectations dans la visite seront retirées. Les panoramas et les boutons resteront présents.'))return;deleteIcons(ids,true);setStatus('Pack « '+name+' » supprimé. Sauvegarde avec la disquette.');}}
      applyLabel={'bouton « '+selectedBar.title+' »'}
      onApply={set=>{const patch={iconId:(set.normal??set.hover??set.pressed)?.id,hoverIconId:set.hover?.id,pressedIconId:set.pressed?.id};patchBar({...patch,useCustomIcon:true});setStatus('Jeu « '+set.name+' » appliqué au bouton.');}}/>
  ):null;
  const barDimensionsBlock=<BarDimensions style={project.barStyle} onChange={changeBarStyle} size={project.bottomBar.length?Math.max(...project.bottomBar.map(barIconSize)):48} onSize={size=>setProject(p=>withBarSize(p,size))}/>;
  /** Carte « Vue d'arrivée » d'un point de navigation : bloc unique, rendu dans la colonne de
      droite du panneau fusionné « Points » — c'est là, et seulement là, que la vue d'arrivée se
      règle (avant : la même carte était recopiée dans l'onglet « Arrivée » de l'inspecteur). */
  const pointArrivalCard=selected?.type==='navigation'?(
                <div className="arrival-view-card is-inspector nv-arrival-inline" id="nv-point-arrival-card">
                  <div className="section-title">VUE D’ARRIVÉE · destination et orientation</div>
                  {(project.spaces??[]).length>0&&<label className="nv-arrival-dest">Type de destination
                    <select aria-label="Type de destination" value={selected.targetSpaceId?'space':'scene'}
                      onChange={e=>{if(e.target.value==='scene')setNavigationDestination(selected.target,undefined);else if(project.spaces?.[0])setNavigationSpace(project.spaces[0].id);}}>
                      <option value="scene">Panorama</option>
                      <option value="space">Espace existant</option>
                    </select>
                  </label>}
                  {selected.targetSpaceId&&<label className="nv-arrival-dest">Espace de destination
                    <select aria-label="Espace de destination" value={selected.targetSpaceId} onChange={e=>setNavigationSpace(e.target.value)}>
                      {(project.spaces??[]).filter(sp=>sp.sceneIds.some(id=>project.scenes.some(sc=>sc.id===id&&!sc.excluded))).map(sp=>
                        <option key={sp.id} value={sp.id}>{sp.name} · panorama d’entrée : {spaceEntryScene(project,sp)?.name??'Non défini'}</option>)}
                    </select>
                  </label>}
                  {!selected.targetSpaceId&&<label className="nv-arrival-dest">Panorama de destination
                    <select aria-label="Panorama de destination" value={selected.target||''} onChange={e=>{if(e.target.value)setNavigationDestination(e.target.value);}}>
                      <option value="" disabled>Choisir un panorama…</option>
                      {[...visibleScenes].filter(sc=>sc.id!==activeId).sort((x,y)=>{const sg=suggestDestinations(activeId).map(g=>g.id);const rx=sg.indexOf(x.id),ry=sg.indexOf(y.id);return (rx<0?999:rx)-(ry<0?999:ry);}).map(sc=><option key={sc.id} value={sc.id}>{sc.name}</option>)}
                    </select>
                  </label>}
                  {(()=>{
                    const space=selected.targetSpaceId?(project.spaces??[]).find(sp=>sp.id===selected.targetSpaceId):null;
                    const resolvedId=space?spaceEntrySceneId(project,space):selected.target;
                    const dest=project.scenes.find(sc=>sc.id===resolvedId);
                    if(!dest)return <small>Choisis d’abord le panorama de destination.</small>;
                    const view:Scene={...dest,arrivalYaw:selected.arrivalYaw??dest.arrivalYaw,arrivalPitch:selected.arrivalPitch??dest.arrivalPitch,arrivalZoom:selected.arrivalZoom??dest.arrivalZoom,arrivalZoomModel:selected.arrivalZoomModel??dest.arrivalZoomModel};
                    return <>
                      <div className="nv-arrival-view" key={selected.id+':'+dest.id+':'+(selected.arrivalYaw??'d')}>
                        <FullscreenGalleryHoverPreview scene={view} thumb={sceneThumbs[dest.id]} onOrientation={v=>{arrivalDraftRef.current={id:selected.id,...v};}}/>
                        <div className="nv-target-center" aria-hidden="true"><span/><span/><i/></div>
                      </div>
                      <small>Tourne et zoome le panorama « {dest.name} » : au centre de la cible, c’est la vue exacte qu’aura le visiteur en arrivant.</small>
                      <div className="nv-arrival-actions">
                        <button type="button" className="nv-arrival-save" onClick={()=>{const d=arrivalDraftRef.current;if(!d||d.id!==selected.id){setStatus('Bouge un peu le panorama pour définir la vue');return;}patchPoint({arrivalYaw:d.yaw,arrivalPitch:d.pitch,arrivalZoom:d.zoom,arrivalZoomModel:'wide',arrivalCustom:true});setStatus('Vue d’arrivée enregistrée · enregistre avec la disquette');}}>✓ Utiliser cette vue à l’arrivée</button>
                        {selected.arrivalYaw!==undefined&&<button type="button" onClick={()=>{patchPoint({arrivalYaw:undefined,arrivalPitch:undefined,arrivalZoom:undefined,arrivalCustom:undefined});setStatus('Vue d’arrivée de la flèche réinitialisée');}}>Réinitialiser</button>}
                      </div>
                      {selected.arrivalYaw!==undefined?<small className="arrival-saved">✓ Vue enregistrée · angle {Math.round(selected.arrivalYaw*180/Math.PI)}° · zoom {Math.round(selected.arrivalZoom??60)}%</small>:<small>Pas de vue propre : la vue par défaut du panorama de destination est utilisée.</small>}
                    </>;
                  })()}
                </div>
  ):null;
  const pointTypeLabels:Record<Hotspot['type'],string>={navigation:'Navigation',information:'Information',lien:'Lien',image:'Photo',video:'Vidéo'};
  const pointsWorkspace=panel==='points'&&!preview&&!!active;
  function choosePointGlyph(glyph:PointGlyph){
    if(!active||!selected||lock||preview)return;
    const sceneId=active.id,id=selected.id,visit=mediaVisit.current;
    try{
      const latest=projectRef.current,point=latest.scenes.find(sc=>sc.id===sceneId)?.hotspots.find(h=>h.id===id);
      if(!point)return;
      const styled=addPointGlyph(latest,point,glyph);
      previewDraftOnlyRef.current=true;
      setProject(p=>visit!==mediaVisit.current?p:{...p,icons:styled.icons,scenes:p.scenes.map(sc=>sc.id!==sceneId?sc:{...sc,
        hotspots:sc.hotspots.map(h=>h.id!==id?h:{...h,iconId:styled.point.iconId,hoverIconId:styled.point.hoverIconId,pressedIconId:styled.point.pressedIconId})})});
      setStatus('Pictogramme appliqué au point dans le brouillon.');
    }catch(error){setStatus(error instanceof Error?error.message:'Impossible de créer le pictogramme.');}
  }
  function changePointPalette(next:PointIconPalette){
    if(lock||preview)return;
    try{
      const current=projectRef.current,updated=setPointPalette(current,next);
      previewDraftOnlyRef.current=true;
      setProject(p=>p===current?updated:setPointPalette(p,next));setPointPaletteOpen(false);
      setStatus('Palette des points appliquée à ce projet uniquement.');
    }catch(error){setStatus(error instanceof Error?error.message:'Palette non appliquée.');}
  }
  function savePointDraft(){
    previewDraftOnlyRef.current=true;
    void manualSave(false,false,false);
  }
  const compactPointPacks=buildIconSets(project.icons.filter(i=>!i.id.startsWith('nv-point-mono-v1-'))).slice(0,150);
  /** Liste unique des points du panorama actif (panneau fusionné) : recherche, filtre par type,
      vraie icône, nom d'affichage (destination pour une navigation), badges média manquant / nuit. */
  const pointsFiltered=active?active.hotspots.filter(h=>{
    if(pointFilter!=='all'&&pointFilter!==h.type)return false;
    const q=pointSearch.trim().toLocaleLowerCase();
    if(!q)return true;
    const dest=h.type==='navigation'?project.scenes.find(sc=>sc.id===h.target)?.name??'':'';
    return (h.title||'').toLocaleLowerCase().includes(q)||dest.toLocaleLowerCase().includes(q);
  }):[];
  const pointsListBlock=<>
    {!!active&&(active.hotspots.length>5||pointSearch||pointFilter!=='all')&&<div className="nv-pfused-list-tools">
      <input type="search" aria-label="Rechercher un point" value={pointSearch} placeholder="Rechercher…" onChange={e=>setPointSearch(e.target.value)}/>
      <select aria-label="Filtrer par type" value={pointFilter} onChange={e=>setPointFilter(e.target.value as Hotspot['type']|'all')}><option value="all">Tous les points</option>{Object.entries(pointTypeLabels).map(([v,label])=><option key={v} value={v}>{label}</option>)}</select>
    </div>}
    <div className="points-list">{pointsFiltered.map(h=><button key={h.id} type="button" className="point-item-btn" aria-pressed={h.id===selectedId} onClick={()=>selectPointForEditing(h.id)}>
      <PointGlyphIcon glyph={defaultPointGlyphs[h.type]} size={18}/>
      <span className="point-item-info"><strong>{h.type==='navigation'?(project.scenes.find(sc=>sc.id===h.target)?.name||h.title||'Sans titre'):(h.title||'Sans titre')}</strong><small>{pointTypeLabels[h.type]}{h.sphere?' · Sphère 3D':''}</small>{hotspotHasMissingMedia(h)&&<span className="nv-missing-badge">Média manquant</span>}</span>
    </button>)}</div>
    {!pointsFiltered.length&&<p className="hint">{active?.hotspots.length?'Aucun point correspondant.':'Aucun point. Utilise « Ajouter un point » dans la vague.'}</p>}
  </>;
  function pointInspector(){
    if(!active||!selected)return null;
    const detail=pointDetail==='arrival'?'point':pointDetail;
    return (
            <div id="nv-selected-point" className="element-inspector">
              <div className="nv-qe-head">
                <PointGlyphIcon glyph={defaultPointGlyphs[selected.type]}/>
                <div className="nv-simple-title"><small>Point {pointTypeLabels[selected.type].toLowerCase()}</small><strong>{selected.title||'Sans titre'}</strong></div>
                <div className="nv-qe-tools">
                  <button type="button" title="Centrer la vue sur ce point" aria-label="Centrer la vue sur ce point" onClick={()=>setTurnRequest({n:Date.now(),yaw:selected.yaw,pitch:selected.pitch})}>◎</button>
                  <button type="button" title="Dupliquer ce point" aria-label="Dupliquer ce point" onClick={()=>duplicateInteractivePoint(selected)}>⧉</button>
                  <button type="button" className="is-danger" title="Supprimer ce point" aria-label="Supprimer ce point" onClick={()=>void deleteInteractivePoint(selected)}><Trash2 size={15}/></button>
                </div>
              </div>
              <div className="nv-point-tabs" role="group" aria-label="Rubriques du point">
                {([['point','Contenu'],['appearance','Style'],['animation','Avancé']] as const).map(([key,title])=><button type="button" key={key} aria-pressed={(detail==='position'?'appearance':detail??'point')===key} onClick={()=>setPointDetail(key==='point'?null:key)}>{title}</button>)}
              </div>
              <div className="nv-point-pane" hidden={!!detail&&detail!=='point'}>
              <PointNameField value={selected.title} {...(selected.type==='navigation'?{total:navigationPointCount,onApplyAll:()=>applyPointNameToAll(selected.title,'navigation')}:{})} placeholder="Nom du point…" onChange={title=>patchPoint({title})}/>
              {!webPointInspector&&<>
              <InspectorSection title="Effets interactifs" initiallyOpen><InteractiveEffectsPanel key={selected.id} point={selected} onPatchPoint={patchPoint} onChange={interactiveEffect=>patchPoint({interactiveEffect})} onApplyAll={interactiveEffect=>{const type=selected.type;setProject(p=>({...p,scenes:p.scenes.map(sc=>({...sc,hotspots:sc.hotspots.map(h=>h.type===type?{...h,interactiveEffect}:h)}))}));setStatus('Effet appliqué aux points du même type');}}/></InspectorSection>
              </>}
              {navigationEditor(true)}
              {selected.type==='navigation'&&<details className="nv-simple-legacy"><summary>Vue d’arrivée</summary>{pointArrivalCard}</details>}


              {selected.type==='image'&&<div className="nv-mask-tool">
                <b>Croix de l’image agrandie</b>
                <label className="nv-grade-row"><span>Hauteur de la croix</span><b>{(selected.closeShiftY??0)>0?'+':''}{selected.closeShiftY??0}</b>
                  <input type="range" min="-120" max="80" step="2" value={selected.closeShiftY??0} aria-label="Hauteur de la croix" onChange={e=>patchPoint({closeShiftY:Number(e.target.value)||undefined})} onDoubleClick={()=>patchPoint({closeShiftY:undefined})}/></label>
                <div className="nv-zoom-scale" aria-hidden="true"><span>Plus haut (hors de l’image)</span><span>Plus bas</span></div>
                <div className="nv-mask-actions">
                  <button type="button" disabled={selected.closeShiftY===undefined} onClick={()=>patchPoint({closeShiftY:undefined})}>Position habituelle</button>
                  <button type="button" onClick={()=>{const dy=selected.closeShiftY;setProject(p=>({...p,scenes:p.scenes.map(sc=>({...sc,hotspots:sc.hotspots.map(h=>h.type==='image'?{...h,closeShiftY:dy}:h)}))}));setStatus('Hauteur de la croix appliquée à toutes les photos du projet.');}}>Appliquer à toutes les photos</button>
                </div>
              </div>}
              {isReturnLink(selected)&&<label className="toggle-row"><input type="checkbox" checked={!!selected.pitchFixed} onChange={e=>patchPoint({pitchFixed:e.target.checked||undefined})}/> Garder ma hauteur exacte (ne pas abaisser cette flèche près d’une flèche d’avancée)</label>}
              {(selected.type==='image'||selected.type==='video')&&!isPopupMedia(selected)&&<div className="nv-mask-tool">
                <b>Détourer (objet devant l’écran)</b>
                {maskDraw&&maskDraw.id===selected.id?<>
                  <p className="hint">Clique sur le panorama, point par point, tout autour de l’objet qui doit passer DEVANT l’écran (pancarte, poteau…). {maskDraw.points.length} point{maskDraw.points.length>1?'s':''} placé{maskDraw.points.length>1?'s':''}.</p>
                  <div className="nv-mask-actions">
                    <button type="button" className="primary" disabled={maskDraw.points.length<3} onClick={()=>{
                      const pts=maskDraw.points;
                      if(pts.length<3)return;
                      if((selected.frameMasks?.length??0)>=8){setStatus('8 détourages maximum par écran.');return;}
                      patchPoint({frameMasks:[...(selected.frameMasks??[]),pts]});
                      setMaskDraw(null);setStatus('Détourage enregistré : l’écran passe maintenant derrière cet objet.');
                    }}>Terminer le contour</button>
                    <button type="button" disabled={!maskDraw.points.length} onClick={()=>setMaskDraw(d=>d&&{...d,points:d.points.slice(0,-1)})}>Annuler le dernier point</button>
                    <button type="button" onClick={()=>setMaskDraw(null)}>Abandonner</button>
                  </div>
                </>:<>
                  <p className="hint">Un objet est placé devant l’écran ? Trace son contour : l’écran passera derrière.{selected.frameMasks?.length?' '+selected.frameMasks.length+' détourage'+(selected.frameMasks.length>1?'s':'')+' enregistré'+(selected.frameMasks.length>1?'s':'')+'.':''}</p>
                  <div className="nv-mask-actions">
                    <button type="button" onClick={()=>{setMaskDraw({id:selected.id,points:[]});setMode(null);setStatus('Détourage : clique autour de l’objet, puis « Terminer le contour ».');}}>✂ Détourer un objet</button>
                    {!!selected.frameMasks?.length&&<button type="button" onClick={()=>{patchPoint({frameMasks:undefined});setStatus('Détourages effacés.');}}>Effacer les détourages</button>}
                  </div>
                </>}
              </div>}

              {selected.type==='image' ? <>
                <MediaDisplayControl hotspot={selected} onChange={patchPoint}/>
                <label className="photo-upload-dropzone" onDragOver={e=>{e.preventDefault();e.currentTarget.classList.add('drag-hover');}}
                  onDragLeave={e=>{e.currentTarget.classList.remove('drag-hover');}}
                  onDrop={e=>{e.preventDefault();e.currentTarget.classList.remove('drag-hover');void addFrameImage(e.dataTransfer.files[0]);}}>
                  <span className="photo-upload-icon">＋</span>
                  <strong>{selected.imageDataUrl?'Changer la photo du cadre':'Choisir une photo'}</strong>
                  <span>Cliquer ici ou déposer une photo dans ce cadre</span>
                  <input type="file" accept="image/*,.heic,.heif" onChange={e=>{const file=e.currentTarget.files?.[0];if(file)void addFrameImage(file);e.currentTarget.value='';}}/>
                </label>
                {pointPdfSettings(selected)}
                {photoFeedback&&<div role="status" className="photo-feedback">{photoFeedback}</div>}
                {selected.imageDataUrl&&<img className="photo-preview-uploaded" src={selected.imageDataUrl} alt="Photo intégrée au cadre"/>}
                <div className="nv-qe-row">
                <button type="button" className="import" onClick={()=>{setPanel('medialib');setRightHidden(false);}}>📚 Bibliothèque</button>
                <button type="button" className="import" onClick={()=>{setMediaPicker({sceneId:activeId,hotspotId:selectedId,type:'image',fresh:false});}}>🖼 Déjà utilisée</button>
                </div>
                {(selected.imageDataUrl||selected.imageUrl)&&<div className="nv-qe-row">
                  <button type="button" className="tool" onClick={()=>{setZoomFrom(null);setImageZoom(selected);}}>
                    <Eye size={15}/> Tester le popup photo
                  </button>
                  <button type="button" className="tool" onClick={()=>{patchPoint({imageDataUrl:undefined,imageUrl:undefined});setStatus('Photo retirée du point.');}}>Retirer la photo</button>
                </div>}
                {isPopupMedia(selected)&&<div className="nv-mask-tool">
                  <b>Icône du point</b>
                  {popupIconSettings(selected,selected.type)}
                  {iconSizeControl()}
                  {applyAllButton()}
                </div>}
                {isPopupMedia(selected)&&<div className="nv-mask-tool">
                  <b>Photo « ouverte » et bouton de bascule</b>
                  <p className="hint">Ajoute la même vue avec le panneau ouvert : le visiteur passe d’une photo à l’autre avec un seul bouton, en haut de la photo, aux couleurs de la barre du bas.</p>
                  <label className="photo-upload-dropzone" onDragOver={e=>{e.preventDefault();e.currentTarget.classList.add('drag-hover');}}
                    onDragLeave={e=>{e.currentTarget.classList.remove('drag-hover');}}
                    onDrop={e=>{e.preventDefault();e.currentTarget.classList.remove('drag-hover');void addAltFrameImage(e.dataTransfer.files[0]);}}>
                    <span className="photo-upload-icon">＋</span>
                    <strong>{(selected.altImageDataUrl||selected.altImageUrl)?'Changer la photo « ouverte »':'Ajouter la photo « ouverte »'}</strong>
                    <span>Cliquer ici ou déposer la photo · JPG, PNG, WebP</span>
                    <input type="file" accept="image/*,.heic,.heif" onChange={e=>{void addAltFrameImage(e.currentTarget.files?.[0]);e.currentTarget.value='';}}/>
                  </label>
                  {(selected.altImageDataUrl||selected.altImageUrl)&&<>
                    <img className="photo-preview-uploaded" src={selected.altImageDataUrl||selected.altImageUrl} alt="Photo « ouverte »"/>
                    <label>Texte du bouton (photo fermée)
                      <input type="text" placeholder="Ouvrir" maxLength={40} value={selected.toggleOpenLabel??''} onChange={e=>patchPoint({toggleOpenLabel:e.target.value||undefined})}/>
                    </label>
                    <label>Texte du bouton (photo ouverte)
                      <input type="text" placeholder="Fermer" maxLength={40} value={selected.toggleCloseLabel??''} onChange={e=>patchPoint({toggleCloseLabel:e.target.value||undefined})}/>
                    </label>
                    <button type="button" className="tool" onClick={()=>{patchPoint({altImageDataUrl:undefined,altImageUrl:undefined});setStatus('Photo « ouverte » retirée du point.');}}>Retirer la photo « ouverte »</button>
                  </>}
                </div>}
                <details className="nv-more"><summary>Plus d’options <small>cadre, taille, effets</small></summary><div className="nv-more-body">
                {frameLoupe(selected)}
                <PhotoFramePicker value={selected.imageFrameStyle} onChange={imageFrameStyle=>patchPoint({imageFrameStyle})}/>
                {!isPopupMedia(selected)&&<label className="toggle-row">Signal visuel de l’image (cadre doré)
                  <select value={frameSignalFor(selected)} onChange={e=>patchPoint({frameSignalStyle:e.target.value as 'gold'|'soft'|'pulse'|'none',frameHalo:e.target.value!=='none',interactiveEffect:undefined})}>
                    <option value="gold">Fin contour doré (conseillé)</option>
                    <option value="soft">Halo très discret</option>
                    <option value="pulse">Légère pulsation</option>
                    <option value="none">Aucun effet (sans cadre)</option>
                  </select>
                </label>}
                <small className="hint-inline">JPG, PNG, WebP (HEIC selon navigateur) · 40 Mo max</small>
                {!isPopupMedia(selected)&&<>
                {selected.imageDataUrl && <p className="hint">💡 Cadrage : déplace directement les quatre poignées turquoise sur le cadre photo dans le 360° pour suivre la perspective.</p>}
                <label>Largeur : {selected.frameWidth??320} px
                  <input type="range" min="80" max="900" step="10" value={selected.frameWidth??320} onChange={e=>patchPoint({frameWidth:Number(e.target.value)})}/>
                </label>
                <label>Hauteur : {selected.frameHeight??200} px
                  <input type="range" min="60" max="700" step="10" value={selected.frameHeight??200} onChange={e=>patchPoint({frameHeight:Number(e.target.value)})}/>
                </label>
                </>}
                <label className="toggle-row"><input type="checkbox" checked={selected.fadeOnClick??true} onChange={e=>patchPoint({fadeOnClick:e.target.checked})}/> Agrandir en fondu au clic</label>
                {!isPopupMedia(selected)&&<ImmersiveZoomSettingsPanel hotspot={selected} onChange={patchPoint} onApply={(settings,scope)=>{setProject(p=>({...p,scenes:p.scenes.map(sc=>scope==='scene'&&sc.id!==activeId?sc:{...sc,hotspots:sc.hotspots.map(h=>h.type==='image'&&h.mediaDisplay!=='popup'?{...h,immersiveZoom:{...settings}}:h)})}));setStatus(scope==='scene'?'Zoom immersif appliqué aux images du panorama':'Zoom immersif appliqué aux images de la visite');}} onTest={()=>{setPreview(true);setStatus('Clique sur l’image dans le panorama pour tester le zoom immersif 3D.');}}/>}
                 <ImageLinkSettings hotspot={selected} onChange={patchPoint}/>
                 {!isPopupMedia(selected)&&<label className="toggle-row"><input type="checkbox" checked={selected.imageBounce!==false} onChange={e=>patchPoint({imageBounce:e.target.checked})}/> Rebond de cette image en aperçu</label>}
                {!isPopupMedia(selected)&&<button className="style-reset" type="button" onClick={()=>patchPoint({frameCorners:defaultFrameCorners(),frameSphericalCorners:undefined})}>Réinitialiser les 4 coins</button>}
                </div></details>
              </> : selected.type==='video' ? <>
                <MediaDisplayControl hotspot={selected} onChange={patchPoint}/>
                <div className="nv-qe-row">
                <button type="button" className="import" onClick={()=>{setPanel('medialib');setRightHidden(false);}}>📚 Bibliothèque</button>
                <button type="button" className="import" onClick={()=>{setMediaPicker({sceneId:activeId,hotspotId:selectedId,type:'video',fresh:false});}}>🎞 Déjà utilisée</button>
                <button type="button" className="import" onClick={()=>videoInput.current?.click()}>{selected.videoDataUrl?'Remplacer la vidéo':'＋ Importer MOV / MP4 / WebM'}</button>
                </div>
                <small className="hint-inline">250 Mo max en local, ou renseigne une URL HTTPS directe :</small>
                <label>Ou URL HTTPS de la vidéo
                  <input type="url" placeholder="https://…/video.mp4" value={selected.videoUrl??''} onChange={e=>patchPoint({videoUrl:e.target.value,videoDataUrl:undefined})}/>
                </label>
                {selected.videoUrl && !isSafeMediaUrl(selected.videoUrl)&&<small className="warning-inline">Adresse HTTPS invalide.</small>}
                {(selected.videoDataUrl||selected.videoUrl)&&<video className="editor-video-preview" src={selected.videoDataUrl||selected.videoUrl} controls muted playsInline/>}
                {selected.videoDataUrl&&<button type="button" className="tool" onClick={()=>{patchPoint({videoDataUrl:undefined});setStatus('Vidéo retirée du point.');}}>Retirer la vidéo importée</button>}
                {isPopupMedia(selected)&&<div className="nv-mask-tool">
                  <b>Icône du point</b>
                  {popupIconSettings(selected,selected.type)}
                  {iconSizeControl()}
                  {applyAllButton()}
                </div>}
                <details className="nv-more"><summary>Plus d’options <small>son, cadre, lecture</small></summary><div className="nv-more-body">
                {frameLoupe(selected)}
                {(selected.type==='video'||selected.videoDataUrl||selected.videoUrl)&&<label className="nv-volume-field">Volume du son : <b>{selected.videoVolume??100} %</b>
                  <input type="range" min={0} max={100} step={5} value={selected.videoVolume??100} onChange={e=>patchPoint({videoVolume:Number(e.target.value)})}/>
                  <small className="hint-inline">{isPopupMedia(selected)?'Appliqué à la vidéo quand le visiteur ouvre la fenêtre (0 % = sans son).':'En incrustation dans le panorama, la vidéo démarre sans son (blocage des navigateurs) : le volume s’applique à l’ouverture en fenêtre.'}</small></label>}
                {!isPopupMedia(selected)&&<>
                <div className="section-title">ADAPTER L'ÉCRAN À LA PERSPECTIVE</div>
                
                <label>Largeur : {selected.frameWidth??320} px
                  <input type="range" min="80" max="900" step="10" value={selected.frameWidth??320} onChange={e=>patchPoint({frameWidth:Number(e.target.value)})}/>
                </label>
                <label>Hauteur : {selected.frameHeight??200} px
                  <input type="range" min="60" max="700" step="10" value={selected.frameHeight??200} onChange={e=>patchPoint({frameHeight:Number(e.target.value)})}/>
                </label>
                </>}
                {!isPopupMedia(selected)&&<label>Format de la vidéo incrustée<select value={selected.videoFrameFit??'cover'} onChange={e=>patchPoint({videoFrameFit:e.target.value as 'cover'|'contain'|'stretch'})}><option value="cover">Remplir sans déformer (par défaut)</option><option value="contain">Respecter le format original (bandes noires)</option><option value="stretch">Étirer aux quatre coins</option></select><small>Les quatre coins et le contour de découpe restent inchangés.</small></label>}
                {!isPopupMedia(selected)&&<label className="toggle-row"><input type="checkbox" checked={selected.videoAutoplay!==false} onChange={e=>patchPoint({videoAutoplay:e.target.checked})}/> Démarrer automatiquement (muet)</label>}
                <label className="toggle-row"><input type="checkbox" checked={selected.videoLoop!==false} onChange={e=>patchPoint({videoLoop:e.target.checked})}/> Répéter la vidéo en boucle</label>
                <ImageLinkSettings hotspot={selected} onChange={patchPoint}/>
                {!isPopupMedia(selected)&&<label className="toggle-row"><input type="checkbox" checked={selected.videoOpenFullscreen!==false} onChange={e=>patchPoint({videoOpenFullscreen:e.target.checked})}/> Agrandir au clic avec le son</label>}
                <label className="toggle-row"><input type="checkbox" checked={selected.videoMasterSound!==false} onChange={e=>patchPoint({videoMasterSound:e.target.checked})}/> 🔊 Son de la télé prioritaire : la musique de fond s’efface en fondu pendant la vidéo agrandie, puis revient vite à son niveau</label>
                {!isPopupMedia(selected)&&<label className="toggle-row">Signal visuel de la vidéo / image
                  <select value={frameSignalFor(selected)} onChange={e=>patchPoint({frameSignalStyle:e.target.value as 'gold'|'soft'|'pulse'|'none',frameHalo:e.target.value!=='none',interactiveEffect:undefined})}>
                    <option value="gold">Fin contour doré (conseillé)</option>
                    <option value="soft">Halo très discret</option>
                    <option value="pulse">Légère pulsation</option>
                    <option value="none">Aucun effet</option>
                  </select>
                </label>}
                {!isPopupMedia(selected)&&<button className="style-reset" type="button" onClick={()=>patchPoint({frameCorners:defaultFrameCorners(),frameSphericalCorners:undefined})}>Réinitialiser les 4 coins</button>}
                </div></details>
              </> : selected.type==='navigation' ? (
                <>
                {/* Destination, test, retour et vue d'arrivée : voir les tuiles d'action en haut du panneau */}
                {!webPointInspector&&<>
                <div className="arrival-view-card is-inspector nv-arrival-inline">
                  <div className="section-title">VUE D’ARRIVÉE · destination et orientation</div>
                  {(project.spaces??[]).length>0&&<label className="nv-arrival-dest">Type de destination
                    <select aria-label="Type de destination" value={selected.targetSpaceId?'space':'scene'}
                      onChange={e=>{if(e.target.value==='scene')setNavigationDestination(selected.target,undefined);else if(project.spaces?.[0])setNavigationSpace(project.spaces[0].id);}}>
                      <option value="scene">Panorama</option>
                      <option value="space">Espace existant</option>
                    </select>
                  </label>}
                  {selected.targetSpaceId&&<label className="nv-arrival-dest">Espace de destination
                    <select aria-label="Espace de destination" value={selected.targetSpaceId} onChange={e=>setNavigationSpace(e.target.value)}>
                      {(project.spaces??[]).filter(sp=>sp.sceneIds.some(id=>project.scenes.some(sc=>sc.id===id&&!sc.excluded))).map(sp=>
                        <option key={sp.id} value={sp.id}>{sp.name} · panorama d’entrée : {spaceEntryScene(project,sp)?.name??'Non défini'}</option>)}
                    </select>
                  </label>}
                  {!selected.targetSpaceId&&<label className="nv-arrival-dest">Panorama de destination
                    <select aria-label="Panorama de destination" value={selected.target||''} onChange={e=>{if(e.target.value)setNavigationDestination(e.target.value);}}>
                      <option value="" disabled>Choisir un panorama…</option>
                      {[...visibleScenes].filter(sc=>sc.id!==activeId).sort((x,y)=>{const sg=suggestDestinations(activeId).map(g=>g.id);const rx=sg.indexOf(x.id),ry=sg.indexOf(y.id);return (rx<0?999:rx)-(ry<0?999:ry);}).map(sc=><option key={sc.id} value={sc.id}>{sc.name}</option>)}
                    </select>
                  </label>}
                  {(()=>{
                    const space=selected.targetSpaceId?(project.spaces??[]).find(sp=>sp.id===selected.targetSpaceId):null;
                    const resolvedId=space?spaceEntrySceneId(project,space):selected.target;
                    const dest=project.scenes.find(sc=>sc.id===resolvedId);
                    if(!dest)return <small>Choisis d’abord le panorama de destination.</small>;
                    const view:Scene={...dest,arrivalYaw:selected.arrivalYaw??dest.arrivalYaw,arrivalPitch:selected.arrivalPitch??dest.arrivalPitch,arrivalZoom:selected.arrivalZoom??dest.arrivalZoom,arrivalZoomModel:selected.arrivalZoomModel??dest.arrivalZoomModel};
                    return <>
                      <div className="nv-arrival-view" key={selected.id+':'+dest.id+':'+(selected.arrivalYaw??'d')}>
                        <FullscreenGalleryHoverPreview scene={view} thumb={sceneThumbs[dest.id]} onOrientation={v=>{arrivalDraftRef.current={id:selected.id,...v};}}/>
                        <div className="nv-target-center" aria-hidden="true"><span/><span/><i/></div>
                      </div>
                      <small>Tourne et zoome le panorama « {dest.name} » : au centre de la cible, c’est la vue exacte qu’aura le visiteur en arrivant.</small>
                      <div className="nv-arrival-actions">
                        <button type="button" className="nv-arrival-save" onClick={()=>{const d=arrivalDraftRef.current;if(!d||d.id!==selected.id){setStatus('Bouge un peu le panorama pour définir la vue');return;}patchPoint({arrivalYaw:d.yaw,arrivalPitch:d.pitch,arrivalZoom:d.zoom,arrivalZoomModel:'wide',arrivalCustom:true});setStatus('Vue d’arrivée enregistrée · enregistre avec la disquette');}}>✓ Utiliser cette vue à l’arrivée</button>
                        {selected.arrivalYaw!==undefined&&<button type="button" onClick={()=>{patchPoint({arrivalYaw:undefined,arrivalPitch:undefined,arrivalZoom:undefined,arrivalCustom:undefined});setStatus('Vue d’arrivée de la flèche réinitialisée');}}>Réinitialiser</button>}
                      </div>
                      {selected.arrivalYaw!==undefined?<small className="arrival-saved">✓ Vue enregistrée · angle {Math.round(selected.arrivalYaw*180/Math.PI)}° · zoom {Math.round(selected.arrivalZoom??60)}%</small>:<small>Pas de vue propre : la vue par défaut du panorama de destination est utilisée.</small>}
                    </>;
                  })()}
                </div>
                </>}
                </>
              ) : selected.type==='lien' ? (
                <div className="nv-link-form">
                  <label>Adresse du lien<small>https://, tel: ou mailto:</small>
                    <span className="nv-link-row"><input type="text" placeholder="https://exemple.fr" value={selected.url??''} onChange={e=>patchPoint({url:e.target.value})}/>
                      <button type="button" className="nv-link-test" disabled={!selected.url} title="Ouvrir le lien pour le tester" onClick={()=>selected.url&&openLinkInTour(selected.title,selected.url,selected.linkMode,undefined,selected)}>Tester</button></span>
                  </label>
                  <div className="nv-link-seg" role="group" aria-label="Ouverture">
                    <button type="button" aria-pressed={(selected.linkMode??'embed')==='embed'} onClick={()=>patchPoint({linkMode:'embed'})}>Dans la visite</button>
                    <button type="button" aria-pressed={selected.linkMode==='tab'} onClick={()=>patchPoint({linkMode:'tab'})}>Nouvel onglet</button>
                  </div>
                  {selected.linkMode!=='tab'&&/^https?:\/\//i.test(selected.url?.trim()??'')&&!refusesEmbedding(selected.url??'')&&<LinkPlaybackSettings value={selected} onChange={patchPoint}/>}
                </div>
              ) : (
                <>
                  <button type="button" className="import" onClick={()=>setInformationEdit({sceneId:activeId,pointId:selected.id})}>Rédiger le texte et choisir la police</button>
                  <label>Texte affiché
                    <textarea rows={4} placeholder="Description ou informations..." value={selected.text} onChange={e=>patchPoint({text:e.target.value})}/>
                  </label>

                  <InspectorSection title="Contenus complémentaires : page web et photo">
                  <label>Page web intégrée (optionnel)
                    <input type="text" placeholder="https://… menu, réservations" value={selected.url??''} onChange={e=>patchPoint({url:e.target.value})}/>
                    <small className="hint-inline">Si renseignée, la page s'ouvre directement dans la visite à la place du texte.</small>
                  </label>
                  {selected.linkMode!=='tab'&&/^https?:\/\//i.test(selected.url?.trim()??'')&&!refusesEmbedding(selected.url??'')&&<LinkPlaybackSettings value={selected} onChange={patchPoint}/>}
                  <button type="button" className="import" onClick={()=>{setMediaPicker({sceneId:activeId,hotspotId:selectedId,type:'image',fresh:false});}}>🖼 Choisir une photo déjà utilisée</button>
                <label className="photo-upload-dropzone" onDragOver={e=>{e.preventDefault();e.currentTarget.classList.add('drag-hover');}}
                    onDragLeave={e=>e.currentTarget.classList.remove('drag-hover')}
                    onDrop={e=>{e.preventDefault();e.currentTarget.classList.remove('drag-hover');void addFrameImage(e.dataTransfer.files[0]);}}>
                    <span className="photo-upload-icon">＋</span>
                    <strong>{selected.imageDataUrl?'Remplacer la photo du popup':'Importer une photo pour popup'}</strong>
                    <span>Cliquer ici ou déposer une photo · JPG, PNG, WebP</span>
                    <input type="file" accept="image/*,.heic,.heif" onChange={e=>{void addFrameImage(e.currentTarget.files?.[0]);e.currentTarget.value='';}}/>
                  </label>
                  {photoFeedback&&<div role="status" className="photo-feedback">{photoFeedback}</div>}
                  {selected.imageDataUrl&&<>
                    <PhotoFramePicker value={selected.imageFrameStyle} onChange={imageFrameStyle=>patchPoint({imageFrameStyle})}/>
                    <img className="photo-preview-uploaded" src={selected.imageDataUrl} alt="Photo du popup"/>
                    <label className="toggle-row"><input type="checkbox" checked={selected.fadeOnClick!==false} onChange={e=>patchPoint({fadeOnClick:e.target.checked})}/> Popup avec fondu au clic</label>
                    <button type="button" className="tool" onClick={()=>{setZoomFrom(null);setImageZoom(selected);}}><Eye size={15}/> Tester le popup photo</button>
                    <button type="button" className="style-reset" onClick={()=>patchPoint({imageDataUrl:undefined})}>Supprimer la photo du popup</button>
                  </>}
                  <small className="hint-inline">Si une photo est importée, elle s’ouvre au clic sur l’icône Information dans la visite classique, avant la page web ou le texte.</small>
                  </InspectorSection>
                  <InspectorSection title="Galerie de panoramas (ex. : plusieurs parkings)" initiallyOpen={hasPointGallery(selected)}>
                    <small className="hint-inline">Choisis des panoramas : au clic, ce point ouvre une galerie qui mène directement à chacun d’eux (à la place du texte). Les panoramas choisis restent dans la visite.</small>
                    <BarGalleryEditor renderPreview={id=>{const scene=project.scenes.find(sc=>sc.id===id);return scene?<FullscreenGalleryHoverPreview scene={scene} thumb={sceneThumbs[id]}/>:null;}}
                      item={pointGalleryItem(selected)} scenes={project.scenes} spaces={project.spaces??[]} thumbs={sceneThumbs} tab={barGalleryTab} onTabChange={setBarGalleryTab}
                      onChange={patch=>{const keys=['gallery','gallerySpaceIds','galleryTitle','galleryBackground','galleryBackgroundImage','galleryCardTheme','galleryFrameSkin'] as const;
                        const next:Record<string,unknown>={};for(const key of keys)if(key in patch)next[key]=(patch as Record<string,unknown>)[key];patchPoint(next as Partial<Hotspot>);}}
                      onPreview={()=>{setPreview(true);setMode(null);setSelectedId('');setIntroVisible(false);setPointGalleryId(selected.id);}}/>
                    {hasPointGallery(selected)&&<button type="button" className="style-reset" onClick={()=>patchPoint({gallery:undefined,gallerySpaceIds:undefined,galleryTitle:undefined,galleryBackground:undefined,galleryBackgroundImage:undefined,galleryCardTheme:undefined,galleryFrameSkin:undefined})}>Retirer la galerie de ce point</button>}
                  </InspectorSection>
                </>
              )}

              </div>
              <div className="nv-point-pane" hidden={detail!=='animation'}>
              <div className="nv-phase-pick" role="group" aria-label="Affichage jour ou nuit">
                <small>Affiché en mode</small>
                <div className="nv-link-seg nv-phase-seg">
                  {([['day','☀ Jour'],['night','☾ Nuit'],['both','Les deux']] as const).map(([value,label])=>
                    <button type="button" key={value} aria-pressed={phaseOf(selected)===value} onClick={()=>patchPoint({phase:value})}>{label}</button>)}
                </div>
              </div>
                  <div className="nv-point-window-animation"><label>Animation de la fenêtre<select value={selected.openAnimation??''} onChange={e=>patchPoint({openAnimation:e.target.value?e.target.value as WindowAnimation:undefined})}><option value="">Comme le réglage général</option>{WINDOW_ANIMATIONS.map(a=><option key={a.id} value={a.id}>{a.label}</option>)}</select></label>
                    <button type="button" className="nv-test-anim" title="Tester l’animation" onClick={()=>{document.documentElement.dataset.windowAnim=selected.openAnimation??project.windowAnimation??'fade';setWindowDemo(false);window.setTimeout(()=>setWindowDemo(true),30);}}><Play size={14} fill="currentColor" aria-hidden="true"/>Tester</button></div>
              <InspectorSection title="Effets interactifs" initiallyOpen><InteractiveEffectsPanel key={selected.id} point={selected} onPatchPoint={patchPoint} onChange={interactiveEffect=>patchPoint({interactiveEffect})} onApplyAll={interactiveEffect=>{const type=selected.type;setProject(p=>({...p,scenes:p.scenes.map(sc=>({...sc,hotspots:sc.hotspots.map(h=>h.type===type?{...h,interactiveEffect}:h)}))}));setStatus('Effet appliqué aux points du même type');}}/></InspectorSection>
              </div>
              <div className="nv-point-pane" hidden={detail!=='appearance'&&detail!=='position'}>
                {selected.type==='navigation'&&selected.sphere?<>
                  {iconSizeControl()}
                  <p className="hint">Les sphères gardent le rendu 360°. Les pictogrammes s’appliquent aux flèches et aux points cliquables.</p>
                </>:(['image','video'].includes(selected.type)&&!isPopupMedia(selected))?
                  <p className="hint">Ce média est incrusté dans le panorama. Passe en mode popup dans Contenu pour lui donner une icône.</p>:
                  <PointStyleControls key={selected.id} point={selected} icons={project.icons} palette={pointPalette(project)}
                    disabled={!!lock} choose={choosePointGlyph} openPalette={()=>setPointPaletteOpen(v=>!v)}>
                    {iconSizeControl()}
                    <details className="nv-simple-legacy">
                      <summary>Icônes et logos importés</summary>
                      <p className="hint">Sélectionne un jeu. Les trois états sont conservés sans recolorer le logo.</p>
                      <div className="nv-simple-custom-list">{compactPointPacks.map(pack=>{
                        const normal=pack.normal??pack.hover??pack.pressed;if(!normal)return null;
                        return <button type="button" key={pack.key} title={pack.name} aria-pressed={selected.iconId===normal.id} disabled={!!lock}
                          onClick={()=>{previewDraftOnlyRef.current=true;patchPoint({iconId:normal.id,hoverIconId:pack.hover?.id,pressedIconId:pack.pressed?.id});}}>
                          <img src={normal.dataUrl} alt=""/><small>{pack.name}</small>
                        </button>;
                      })}</div>
                      <button type="button" disabled={!!lock} onClick={()=>{const scene=active.id,id=selected.id,visit=mediaVisit.current;
                        stateTarget.current=icon=>{previewDraftOnlyRef.current=true;setProject(p=>mediaVisit.current!==visit?p:{...p,scenes:p.scenes.map(sc=>sc.id!==scene?sc:{...sc,hotspots:sc.hotspots.map(h=>h.id!==id?h:{...h,iconId:icon,hoverIconId:undefined,pressedIconId:undefined})})});};stateIconInput.current?.click();}}>Importer une image</button>
                      <details><summary>Variantes personnalisées</summary>
                        {iconStateEditor('pt-normal','Icône normale',selected.iconId,id=>patchPoint({iconId:id}),'Icône par défaut')}
                        {iconStateEditor('pt-hover','PNG au survol',selected.hoverIconId,id=>patchPoint({hoverIconId:id}),'Identique au normal')}
                        {iconStateEditor('pt-pressed','PNG au clic',selected.pressedIconId,id=>patchPoint({pressedIconId:id}),'Identique au survol')}
                      </details>
                    </details>
                  </PointStyleControls>}
                {selected.type==='image'&&<PhotoFramePicker value={selected.imageFrameStyle} onChange={imageFrameStyle=>patchPoint({imageFrameStyle})}/>}
                {applyAllButton()}
                <small className="hint-inline">Position : {Math.round(selected.yaw*180/Math.PI)}° · {Math.round(selected.pitch*180/Math.PI)}°. Glisse le point dans le panorama pour le déplacer.</small>
              </div>
            </div>
    );
  }
  return <div ref={studioRef} className={
    'app nv-studio-pro'+
    (studioFallback?' nv-studio-fullscreen-fallback':'')+
    (leftHidden?' nv-studio-hide-left':'')+
    ' nv-studio-hide-right'+(!rightHidden?' nv-sheet-open':'')+(!rightHidden&&wideNow?' nv-wide':'')+(pointsWorkspace?' nv-point-workspace':'')+
    (editingFlightZones&&flightDraw?' nv-flight-tracing':'')+
    (preview&&active?' nv-desktop-preview':'')+
    (sceneDensity==='compact'?' nv-scenes-compact':'')
  }>
    <header className="topbar nv-topbar-v3">
      <div className="nv-v3-left">
      <div className="nv-top-left">
        <button type="button" className={'nv-header-burger'+(navigationDrawerOpen?' is-open':'')}
          aria-label="Ouvrir le menu de navigation" aria-expanded={navigationDrawerOpen}
          aria-controls="nv-studio-navigation" onClick={()=>{setNavigationDrawerOpen(open=>!open);setOpenTopMenu(null);}}>
          <Menu size={22}/><span>Menu</span>
        </button>
        {navigationDrawerOpen&&<button type="button" className="nv-navigation-scrim"
          aria-label="Fermer le menu" onClick={()=>{setNavigationDrawerOpen(false);setOpenTopMenu(null);}}/>}
        <nav id="nv-studio-navigation" className={'nv-navigation-drawer'+(navigationDrawerOpen?' is-open':'')}
          aria-label="Navigation NovaStudio" aria-hidden={!navigationDrawerOpen}
          onClickCapture={event=>{const item=(event.target as HTMLElement).closest('[role="menuitem"]');if(item){setNavigationDrawerOpen(false);}}}>
          <div className="nv-navigation-brand">
            <div className="brand">
              <div className="brand-logo">
                <img src="/brand/novavisio-logo.png" alt="Logo NovaVisio" draggable={false}/>
              </div>
              <div className="nv-brand-text">
                <strong>NovaVisio <span>Studio</span></strong>
                <small>ÉDITEUR DE VISITES 360°</small>
              </div>
            </div>
          </div>
          <div className="nv-navigation-drawer-header"><strong>Navigation</strong>
            <button type="button" onClick={()=>{setNavigationDrawerOpen(false);setOpenTopMenu(null);}} aria-label="Fermer le menu"><XMark/></button>
          </div>
          <button type="button" className="nv-client-top-btn" onClick={()=>{setSkinsOpen(true);setNavigationDrawerOpen(false);setOpenTopMenu(null);}}><span className="nv-drawer-item-label"><Layers size={17}/> Skins</span></button>
          <button type="button" className="nv-client-top-btn" onClick={()=>{setVrMenuOpen(true);setNavigationDrawerOpen(false);setOpenTopMenu(null);}}><span className="nv-drawer-item-label"><Eye size={17}/> Vue casque</span></button>
          <button type="button" className="nv-client-top-btn" onClick={()=>{if(isolatedTestBuild)setNovaAIConversationOpen(true);else setAiAssistantOpen(true);setNavigationDrawerOpen(false);setOpenTopMenu(null);}} title={isolatedTestBuild?"NovaStudio AI — Coordinateur TEST":"NovaStudio AI — Création intelligente"}><span className="nv-drawer-item-label"><Sparkles size={17} color="#38bdf8"/> NovaStudio AI</span></button>
          <button type="button" className="nv-client-top-btn" onClick={()=>{setClientOpen(true);setNavigationDrawerOpen(false);setOpenTopMenu(null);}}>
            <Users size={17}/><span className="nv-drawer-item-label">Clients</span>
          </button>
          <div className="nv-header-menu-list" ref={topMenusRef}>
          <div className="nv-menu-root">
            <button type="button" className={'nv-menu-trigger '+(openTopMenu==='file'?'is-open':'')}
              aria-haspopup="menu" aria-expanded={openTopMenu==='file'}
              onClick={()=>setOpenTopMenu(m=>m==='file'?null:'file')}>
              <span className="nv-drawer-item-label"><Plus size={17}/> Fichier</span><ChevronDown size={15}/>
            </button>
            {openTopMenu==='file'&&<div className="nv-menu-popover" role="menu" aria-label="Fichier">
              <button type="button" role="menuitem" onClick={()=>{setOpenTopMenu(null);setAiAssistantOpen(true);}}>
                <Sparkles size={16} color="#38bdf8"/><strong>Nouveau projet (NovaStudio AI)</strong>
              </button>
              <button type="button" role="menuitem" onClick={()=>{setOpenTopMenu(null);startFresh();}}>
                <Plus size={16}/><span>Nouveau projet vierge</span>
              </button>
              <button type="button" role="menuitem" onClick={()=>{setOpenTopMenu(null);projectInput.current?.click();}}>
                <Download size={16}/><span>Ouvrir un projet</span>
              </button>
              <div className="nv-menu-divider" role="separator"/>
              <button type="button" role="menuitem" disabled={!ready||savingManually||!!lock}
                onClick={()=>{setOpenTopMenu(null);void manualSave();}}>
                <Save size={16}/><span>Enregistrer maintenant</span><b>⌘ S</b>
              </button>
              <button type="button" role="menuitem" onClick={()=>{setOpenTopMenu(null);download();}}>
                <Download size={16}/><span>Télécharger une copie .nvstudio.json</span>
              </button>
              <button type="button" role="menuitem" disabled={exporting||!visibleScenes.length}
                onClick={()=>{setOpenTopMenu(null);setExportDialog({spaceId:currentSpace?.id??null});}}>
                <Sparkles size={16}/><span>Exporter HTML / ZIP…</span>
              </button>
              {active&&<>
                <div className="nv-menu-divider" role="separator"/>
                <button type="button" role="menuitem" onClick={()=>{setOpenTopMenu(null);setNavigationDrawerOpen(false);setChangelogOpen(true);}}>
                  <Info size={16}/><span>Nouveautés de NovaStudio</span>
                </button>
                <button type="button" role="menuitem" disabled={savingManually}
                  onClick={()=>{setOpenTopMenu(null);setNavigationDrawerOpen(false);void reloadToLatestVersion();}}>
                  <RefreshCw size={16}/><span>Actualiser NovaStudio</span>
                </button>
              </>}
            </div>}
          </div>
          <div className="nv-menu-root">
            <button type="button" className={'nv-menu-trigger '+(openTopMenu==='share'?'is-open':'')}
              aria-haspopup="menu" aria-expanded={openTopMenu==='share'}
              onClick={()=>setOpenTopMenu(m=>m==='share'?null:'share')}>
              <span className="nv-drawer-item-label"><Link2 size={17}/> Partager</span><ChevronDown size={15}/>
            </button>
            {openTopMenu==='share'&&<div className="nv-menu-popover" role="menu" aria-label="Partager">
              <button type="button" role="menuitem" onClick={()=>{setOpenTopMenu(null);openShare();}}>
                <Link2 size={16}/><span>Partage</span>
              </button>
            </div>}
          </div>
          <div className="nv-menu-root">
            <button type="button" className={'nv-menu-trigger '+(openTopMenu==='display'?'is-open':'')}
              aria-haspopup="menu" aria-expanded={openTopMenu==='display'}
              onClick={()=>setOpenTopMenu(m=>m==='display'?null:'display')}>
              <span className="nv-drawer-item-label"><Eye size={17}/> Affichage</span><ChevronDown size={15}/>
            </button>
            {openTopMenu==='display'&&<div className="nv-menu-popover nv-display-popover"
              role="menu" aria-label="Affichage">
              <button type="button" role="menuitem" onClick={()=>void toggleStudioFullscreen()}>
                {studioFullscreen?<Minimize2 size={16}/>:<Maximize2 size={16}/>}
                <span>{studioFullscreen?'Quitter le plein écran':'Plein écran du logiciel'}</span>
              </button>
              <div className="nv-menu-divider" role="separator"/>
              <button type="button" role="menuitemcheckbox" aria-checked={!leftHidden}
                onClick={()=>setLeftHidden(value=>!value)}>
                <PanelLeftClose size={16}/><span>Colonne panoramas</span><b>{leftHidden?'Masquée':'Visible'}</b>
              </button>
              <button type="button" role="menuitemcheckbox" aria-checked={!rightHidden}
                onClick={()=>setRightHidden(value=>!value)}>
                <PanelRightClose size={16}/><span>Inspecteur</span><b>{rightHidden?'Masqué':'Visible'}</b>
              </button>
              <div className="nv-menu-divider" role="separator"/>
              <button type="button" role="menuitemradio" aria-checked={sceneDensity==='comfortable'}
                onClick={()=>setSceneDensity('comfortable')}>
                <Images size={16}/><span>Grandes miniatures</span><b>{sceneDensity==='comfortable'?'✓':''}</b>
              </button>
              <button type="button" role="menuitemradio" aria-checked={sceneDensity==='compact'}
                onClick={()=>setSceneDensity('compact')}>
                <LayoutGrid size={16}/><span>Liste compacte</span><b>{sceneDensity==='compact'?'✓':''}</b>
              </button>
              <div className="nv-menu-divider" role="separator"/>
              <button type="button" role="menuitem" onClick={()=>{
                setLeftHidden(false);setRightHidden(false);setSceneDensity('comfortable');setOpenTopMenu(null);
              }}>
                <Home size={16}/><span>Réinitialiser l’affichage</span>
              </button>
            </div>}
          </div>
          <div className="nv-menu-root">
            <button type="button" className="nv-menu-trigger" title="Sauvegardes et versions Supabase"
              onClick={()=>{setOpenTopMenu(null);setNavigationDrawerOpen(false);setCloudOpen(true);}}>
              <span className="nv-drawer-item-label"><Cloud size={17}/> Cloud</span>
            </button>
          </div>
          </div>
        </nav>
      </div>
      <ProjectNameField name={project.name}
        onChange={value=>setProject(current=>({...current,name:value}))}/>
      {isolatedTestBuild&&<span className="nv-audit-test-badge" title="Espace TEST séparé : aucune donnée du Cloud de production ni publication publique possible">TEST · local</span>}
      {mediaRestore?<div className="nv-top-media-progress">
        <span className="nv-top-media-caption">{mediaRestore.label}</span>
        <ProgressBar done={mediaRestore.counts?.done} total={mediaRestore.counts?.total} label={mediaRestore.label}/>
      </div>:toast&&<button type="button" className={'nv-top-status'+(toast.error?' is-error':'')} role="status" aria-live="polite" title={toast.text+' (cliquer pour masquer)'} onClick={()=>setToast(null)}>{toast.text}</button>}
      </div>
      <div className="nv-v3-center" ref={toolsMenuRef}>
        {!creationFullscreen&&(!preview||!active)&&modeSwitch(false)}
        {toolsCurtain(false)}
      </div>
      <div className="nv-v3-right">
        <button type="button" className="nv-v3-icon-btn nv-editor-theme-switch" aria-label="Mode nuit de l’éditeur"
          aria-pressed={editorNight} title={editorNight?'Passer l’éditeur en mode jour':'Passer l’éditeur en mode nuit'}
          onClick={()=>setEditorNight(night=>!night)}>{editorNight?<Sun size={20} aria-hidden="true"/>:<Moon size={20} aria-hidden="true"/>}</button>
        {updateAvailable&&<button type="button" className="nv-header-update is-available"
          onClick={()=>setUpdateSnoozeUntil(0)}
          title="Une nouvelle version de NovaStudio est disponible : cliquer pour voir les nouveautés et l’installer"
          aria-label="Nouvelle version de NovaStudio disponible : afficher le panneau">
          <RefreshCw size={16} aria-hidden="true"/><span>Nouvelle version</span><i className="nv-header-update-dot" aria-hidden="true"/>
        </button>}
        {(()=>{
          const dirty=hasUnsavedWork,ops=histRef.current.ops;
          const state=savingManually?'saving':!dirty?'clean':ops>=5?'urgent':'dirty';
          const emptyTip='Ton brouillon est gardé sur cet appareil. Ajoute au moins un panorama pour pouvoir l’enregistrer dans le Cloud.';
          const tip=state==='saving'?'Enregistrement en cours…':state==='clean'?'Tout est enregistré':!project.scenes.length?emptyTip:state==='urgent'?ops+' modifications en cours : clique pour enregistrer (Ctrl+S)':'Des modifications ne sont pas enregistrées : clique pour enregistrer (Ctrl+S)';
          return <button type="button" className={'nv-v3-icon-btn nv-v3-save is-'+state} onClick={()=>void manualSave()} disabled={!ready||savingManually||!!lock} aria-label={tip} title={tip}>
            <Save size={20}/>{state==='dirty'||state==='urgent'?<i className="nv-save-badge" aria-hidden="true">{ops>9?'9+':ops||'!'}</i>:null}
          </button>;
        })()}
        <button type="button" className="nv-v3-icon-btn nv-v3-undo" onClick={undo} disabled={!histRef.current.past.length} aria-label="Annuler la dernière action" title="Annuler (Ctrl+Z)"><Undo2 size={20}/></button>
        <button type="button" className="nv-v3-icon-btn nv-v3-redo" onClick={redo} disabled={!histRef.current.future.length} aria-label="Rétablir l’action annulée" title="Rétablir (Ctrl+Maj+Z ou Ctrl+Y)"><Redo2 size={20}/></button>
        <div className="nv-share-wrap" ref={shareMenuRef}>
          <button type="button" className={'nv-v3-icon-btn nv-v3-share'+(shareMenuOpen?' is-open':'')} onClick={()=>setShareMenuOpen(open=>!open)}
            aria-haspopup="menu" aria-expanded={shareMenuOpen} aria-label="Partager" title="Partager : projet, espaces, autres projets">
            <Share2 size={21}/>
          </button>
          {shareMenuOpen&&<div className="nv-share-menu" role="menu" aria-label="Partager">
            <div className="nv-share-group">Le projet</div>
            <button type="button" role="menuitem" onClick={()=>{leaveShare();openShare();}}>🔗 Partage</button>
            <div className="nv-share-group">Les espaces</div>
            <button type="button" role="menuitem" onClick={()=>startSpaceAction()}>☑ Choisir plusieurs espaces</button>
            <button type="button" role="menuitem" onClick={()=>startSpaceAction('share')}>👥 Partager des espaces avec un membre</button>
            <button type="button" role="menuitem" onClick={()=>startSpaceAction('transfer')}>⭱ Envoyer des espaces vers un autre projet</button>
            <button type="button" role="menuitem" onClick={()=>{setShareMenuOpen(false);spaceImportInput.current?.click();}}>⭳ Importer des espaces d’un autre projet</button>
          </div>}
        </div>
        <button type="button" className="nv-v3-icon-btn nv-v3-camera" onClick={()=>void takeShot()}
          aria-label="Capture annotée" title="Capture d’écran : entourer, écrire, envoyer à un collègue">
          <Camera size={22}/>
        </button>
        <button type="button" className="nv-v3-icon-btn nv-v3-fullscreen" onClick={()=>void toggleCreationFullscreen()} disabled={!active}
          aria-label="Plein écran de la création" title="Plein écran : agrandir uniquement la création 360°">
          <Maximize2 size={21}/>
        </button>
        <div className="nv-share-wrap nv-bell-wrap" ref={bellRef}>
          <button ref={bellTrigger} type="button" className={'nv-v3-icon-btn nv-v3-bell'+(bellOpen?' is-open':'')+(notifCount?' has-new':'')} onClick={()=>{setBellOpen(value=>!value);setSharedNotesUnread(0);setProjectSharesUnread(0);}}
            aria-haspopup={webPointInspector?undefined:'menu'} aria-controls={webPointInspector?'nv-pilot-bell-panel':undefined} aria-expanded={bellOpen} aria-label={notifCount?'Notifications ('+notifCount+' nouvelles)':'Notifications'} title="Notifications : notes, captures, invitations, mises à jour">
            <Bell size={21}/>{notifCount>0&&<i className="nv-bell-badge" aria-hidden="true">{notifCount>9?'9+':notifCount}</i>}
          </button>
          {(webPointInspector||bellOpen)&&<div ref={bellPanel} id={webPointInspector?'nv-pilot-bell-panel':undefined} className={'nv-share-menu nv-bell-menu'+(webPointInspector?' nv-pilot-bell'+(bellOpen?' is-open':''):'')} role={webPointInspector?'region':'menu'} aria-label="Notifications du projet" aria-hidden={!bellOpen}>
            {webPointInspector&&<div className="nv-pilot-bell-head"><div><h2>Centre d’activité</h2><small>{project.name}</small></div>
              <button type="button" className="nv-pilot-bell-x" onClick={closeBellAndFocus} aria-label="Fermer le tiroir de notifications" title="Fermer (Échap)"><X size={20}/></button>
            </div>}
            <div className="nv-bell-tabs" role="tablist" aria-label={webPointInspector?'Activité du projet':undefined}
              onKeyDown={event=>{
                if(!webPointInspector||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
                event.preventDefault();
                const target=event.key==='Home'?'notifs':event.key==='End'?'comments':bellTab==='notifs'?'comments':'notifs';
                setBellTab(target);
                event.currentTarget.querySelector<HTMLButtonElement>('#nv-bell-tab-'+target)?.focus();
              }}>
              <button type="button" role="tab" id={webPointInspector?'nv-bell-tab-notifs':undefined} aria-controls={webPointInspector&&bellTab==='notifs'?'nv-bell-tabpanel':undefined} tabIndex={webPointInspector&&bellTab!=='notifs'?-1:0} aria-selected={bellTab==='notifs'} className={bellTab==='notifs'?'is-on':''} onClick={()=>setBellTab('notifs')}>🔔 Notifications{notifCount?' ('+notifCount+')':''}</button>
              <button type="button" role="tab" id={webPointInspector?'nv-bell-tab-comments':undefined} aria-controls={webPointInspector&&bellTab==='comments'?'nv-bell-tabpanel':undefined} tabIndex={webPointInspector&&bellTab!=='comments'?-1:0} aria-selected={bellTab==='comments'} className={bellTab==='comments'?'is-on':''} onClick={()=>setBellTab('comments')}>💬 Commentaires{openCommentCount?' ('+openCommentCount+')':''}</button>
            </div>
            <div className={webPointInspector?'nv-pilot-bell-content':'nv-legacy-bell-content'} id={webPointInspector?'nv-bell-tabpanel':undefined} role={webPointInspector?'tabpanel':undefined} aria-labelledby={webPointInspector?'nv-bell-tab-'+bellTab:undefined}>
            {bellTab==='comments'?<>
              <button type="button" role={webPointInspector?undefined:'menuitem'} className="nv-bell-open-all" onClick={()=>{setBellOpen(false);setCommentsOpen(true);}}>💬 Ouvrir tous les commentaires · en ajouter un ici</button>
              {!openCommentCount&&<p className="nv-bell-empty">Aucun commentaire en attente. Ajoute-en un accroché à l’endroit que tu regardes.</p>}
              {[...(project.comments??[])].filter(c=>!c.done).sort((x,y)=>y.at-x.at).slice(0,12).map(c=><button type="button" role={webPointInspector?undefined:'menuitem'} key={c.id} onClick={()=>{setBellOpen(false);goToComment(c);}}>{c.issueId?'📝':'💬'} <span><b>{project.scenes.find(sc=>sc.id===c.sceneId)?.name||'panorama'}</b> · {c.text.replace(/\n/g,' ').slice(0,90)}<small>{c.author} · {new Date(c.at).toLocaleDateString('fr-FR',{day:'2-digit',month:'2-digit'})} · cliquer pour aller à l’endroit</small></span></button>)}
            </>:<>
            <button type="button" role={webPointInspector?undefined:'menuitem'} onClick={()=>{setBellOpen(false);setCheckOpen(true);}}>{issueErrors?'⛔':projectIssues.length?'⚠️':'✅'} <span><b>Contrôle du projet</b><small>{projectIssues.length?issueErrors+' erreur'+(issueErrors>1?'s':'')+' · '+(projectIssues.length-issueErrors)+' avertissement'+(projectIssues.length-issueErrors>1?'s':'')+' · cliquer pour corriger':'Rien d’anormal détecté'}</small></span></button>
            {!notifCount&&!notifHistory.length&&<p className="nv-bell-empty">Rien de nouveau. Les notes, captures et invitations de tes collègues apparaîtront ici.</p>}
            {liveInvite.invite&&<button type="button" role={webPointInspector?undefined:'menuitem'} onClick={()=>{setBellOpen(false);liveInvite.dismiss();void startLiveWith([],false);}}>🖥 <span><b>{liveInvite.invite.fromLabel}</b> t’invite à partager son écran<small>Cliquer pour rejoindre</small></span></button>}
            {liveInvite.notesIn.map(n=><button type="button" role={webPointInspector?undefined:'menuitem'} key={n.id} onClick={()=>{setBellOpen(false);liveInvite.dismissNote(n.id);setToolsMenuOpen(false);setRightHidden(true);setNotesOpen(true);}}>📝 <span><b>{n.fromLabel}</b> : {n.body.slice(0,70)}{n.body.length>70?'…':''}<small>Note · cliquer pour ouvrir les notes</small></span></button>)}
            {liveInvite.shots.map(sh=><button type="button" role={webPointInspector?undefined:'menuitem'} key={sh.id} onClick={()=>{setBellOpen(false);liveInvite.dismissShot(sh.id);setShotImage({image:sh.image,defaultTo:sh.fromEmail});}}>📷 <span><b>{sh.fromLabel}</b> t’envoie une capture{sh.comment?' : '+sh.comment.slice(0,60):''}<small>Cliquer pour la voir et répondre</small></span></button>)}
            {updateAvailable&&<button type="button" role={webPointInspector?undefined:'menuitem'} onClick={()=>{setBellOpen(false);setChangelogOpen(true);}}>🔄 <span><b>Nouvelle version de NovaStudio</b><small>Cliquer pour voir les nouveautés</small></span></button>}
            {notifHistory.length>0&&<div className="nv-share-group">Récemment</div>}
            {notifHistory.slice(0,10).map(h=><div key={h.id} className="nv-bell-hist"><span>{h.icon}</span><span>{h.text}<small>{new Date(h.at).toLocaleString('fr-FR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}</small></span></div>)}
            {notifHistory.length>0&&<button type="button" role={webPointInspector?undefined:'menuitem'} className="nv-bell-clear" onClick={()=>{setNotifHistory([]);try{localStorage.removeItem('nvstudio-notif-history');}catch{/* rien */}}}>Effacer l’historique</button>}
            {(liveInvite.notesIn.length+liveInvite.shots.length>1)&&<button type="button" role={webPointInspector?undefined:'menuitem'} className="nv-bell-clear" onClick={()=>{liveInvite.notesIn.forEach(n=>liveInvite.dismissNote(n.id));liveInvite.shots.forEach(sh=>liveInvite.dismissShot(sh.id));}}>Tout marquer comme lu</button>}
            </>}
            </div>
          </div>}
        </div>
      </div>
    </header>
    <section id="nv-workspace-spaces" className={"nv-space-strip nv-space-drawer nv-space-premium"+(spacesDrawerOpen?" is-open":"")} aria-label="Espaces de travail du projet" aria-hidden={!spacesDrawerOpen}>

      <div className="nv-space-tab-scroll" role="tablist" aria-label="Espaces du projet" data-hsort="spaces">
        <div className={'nv-space-tab nv-space-tab-editable'+(!currentSpace?' is-active':'')}>
          {editingSpaceId==='__project__'?
            <input autoFocus className="nv-space-tab-rename" value={editingSpaceName} maxLength={150} aria-label="Nouveau nom du projet"
              onChange={e=>setEditingSpaceName(e.target.value)}
              onBlur={()=>finishSpaceRename('__project__')}
              onKeyDown={e=>{
                if(e.key==='Enter'){e.preventDefault();e.currentTarget.blur();}
                if(e.key==='Escape'){e.preventDefault();cancelSpaceEditRef.current=true;e.currentTarget.blur();}
              }}/>:
            <>
              <button type="button" role="tab" aria-selected={!currentSpace} className="nv-space-tab-select"
                onClick={()=>selectSpace(null)} onDoubleClick={()=>startSpaceRename('__project__',project.name)}
                title={project.name+' · tous les panoramas originaux · double-clic pour renommer'}>
                <Home size={13}/><span>{project.name||'Projet complet'}</span><small>{project.scenes.length}</small>
              </button>
              <button type="button" className="nv-space-tab-rename-button" aria-label="Renommer le projet" title="Renommer le projet"
                onClick={()=>startSpaceRename('__project__',project.name)}><Edit3 size={13}/></button>
            </>}
        </div>
        {(project.spaces??[]).map(space=><div key={space.id} data-hsort-id={space.id}
          className={'nv-space-tab nv-space-tab-editable'+(activeSpaceId===space.id?' is-active':'')+(spaceSort.drag===space.id?' is-dragging':'')+(spaceSelection.has(space.id)?' is-picked':'')}>
          {spaceSelectMode&&<button type="button" className={'nv-space-pick'+(spaceSelection.has(space.id)?' is-on':'')} aria-pressed={spaceSelection.has(space.id)} aria-label={'Sélectionner '+space.name} onClick={()=>toggleSpacePick(space.id)}>{spaceSelection.has(space.id)?'✓':''}</button>}
          {editingSpaceId!==space.id&&spaceSort.grip(space.id,space.name)}
          {editingSpaceId===space.id?
            <input autoFocus className="nv-space-tab-rename" value={editingSpaceName}
              maxLength={100} aria-label={'Nouveau nom de '+space.name}
              onChange={e=>setEditingSpaceName(e.target.value)}
              onBlur={()=>finishSpaceRename(space.id)}
              onKeyDown={e=>{
                if(e.key==='Enter'){e.preventDefault();e.currentTarget.blur();}
                if(e.key==='Escape'){e.preventDefault();cancelSpaceEditRef.current=true;e.currentTarget.blur();}
              }}/>:
            <>
              <button type="button" role="tab" aria-selected={activeSpaceId===space.id}
                className="nv-space-tab-select" title={space.name+' · double-clic pour renommer'}
                onClick={()=>selectSpace(space.id)}
                onDoubleClick={()=>startSpaceRename(space.id,space.name)}>
                <LayoutGrid size={13}/><span>{space.name}</span><small>{space.sceneIds.length}</small>
              </button>
              <button type="button" className="nv-space-tab-rename-button"
                aria-label={'Renommer '+space.name} title={'Renommer '+space.name}
                onClick={()=>startSpaceRename(space.id,space.name)}>
                <Edit3 size={13}/>
              </button>
              <button type="button" className="nv-space-tab-rename-button nv-space-tab-copy"
                disabled={!space.sceneIds.length} aria-label={'Dupliquer l’espace '+space.name}
                title="Dupliquer l’espace dans une visite indépendante"
                onClick={()=>setSpaceDuplicationId(space.id)}><Copy size={13}/></button>
              <button type="button" className="nv-space-tab-rename-button nv-space-tab-trash"
                aria-label={'Supprimer '+space.name} title={'Supprimer '+space.name+' (avec transfert possible)'}
                onClick={()=>{setSpaceDelete({id:space.id,target:''});}}>
                <Trash2 size={13}/>
              </button>
            </>}
        </div>)}
      </div>
      <button type="button" className="nv-space-create" onClick={createSpace}
        title="Créer une sous-visite à partir des panoramas existants">
        <Plus size={15}/> Ajouter un espace
      </button>

      {currentSpace&&<button type="button" className="nv-space-manage" onClick={()=>setSpaceManagerOpen(true)}>
        Gérer les panoramas
      </button>}
    </section>
    {(project.spaces??[]).filter(space=>space.id===spaceDuplicationId).map(space=><DuplicateSpaceDialog key={space.id} space={space} project={project}
      canSaveCloud={!!cloud.userId} onStatus={setStatus} onClose={()=>setSpaceDuplicationId(null)}
      onOpenCloud={()=>{setSpaceDuplicationId(null);setCloudOpen(true);}}/>)}
    {spacesDrawerOpen&&spaceSelectMode&&<div className="nv-space-selbar" role="toolbar" aria-label="Actions sur les espaces choisis">
      <b>{spaceSelection.size} espace{spaceSelection.size>1?'s':''} choisi{spaceSelection.size>1?'s':''}</b>
      <button type="button" onClick={()=>setSpaceSelection(new Set((project.spaces??[]).map(space=>space.id)))}>Tout choisir</button>
      <button type="button" disabled={!spaceSelection.size} onClick={()=>setSpaceAction('share')}>👥 Partager avec un membre…</button>
      <button type="button" disabled={!spaceSelection.size} onClick={()=>setSpaceAction('transfer')}>⭱ Envoyer vers un autre projet…</button>
      <button type="button" onClick={()=>{setSpaceSelectMode(false);setSpaceSelection(new Set());}}>Terminer</button>
    </div>}
    <input ref={spaceImportInput} hidden type="file" accept=".json,.nvspaces.json,application/json" onChange={e=>void importSpacesFile(e.currentTarget.files?.[0])}/>
    {spaceManagerOpen&&currentSpace&&<div className="overlay nv-space-overlay" onMouseDown={event=>{
      if(event.target===event.currentTarget)setSpaceManagerOpen(false);
    }}>
      <section className="nv-space-modal" role="dialog" aria-modal="true" aria-label="Gestion de l’espace">
        <div className="nv-space-modal-head">
          <div className="nv-module-heading"><span className="nv-module-heading-icon"><Layers size={25}/></span><div><small>PROJET : {project.name}</small><h2>Organiser cet espace</h2></div></div>
          <button type="button" className="nv-space-close" onClick={()=>setSpaceManagerOpen(false)} aria-label="Fermer"><XMark/></button>
        </div>
        <SpaceCover name={currentSpace.name} value={currentSpace.coverDataUrl} onChange={coverDataUrl=>setProject(p=>({...p,spaces:p.spaces?.map(space=>space.id===currentSpace.id?{...space,coverDataUrl}:space)}))}/>
        <SpaceRoomNameOptions space={currentSpace} onChange={v=>setProject(p=>({...p,spaces:p.spaces?.map(space=>space.id===currentSpace.id?{...space,...v}:space)}))}/>
        <label className="nv-space-name-label">Nom de l’espace
          <input aria-label="Renommer cet espace" value={currentSpace.name}
            onChange={e=>renameSpace(currentSpace.id,e.target.value)} maxLength={100}/>
        </label>
        <p>Panoramas 360° de cet espace : sélectionne plusieurs JPG, PNG ou WebP en une seule fois (40 Mo maximum par panorama). Les fichiers sont ajoutés à cet espace sans toucher aux autres espaces.</p>
        <div className="nv-space-select-actions">
          <span>{currentSpace.sceneIds.length} / {project.scenes.length} panoramas inclus</span>
          <button type="button" className="primary" onClick={()=>{
            spacePanoramasTarget.current=currentSpace.id;
            spacePanoramasInput.current?.click();
          }}>＋ Importer des panoramas</button>
          <button type="button" onClick={()=>setProject(p=>({...p,spaces:(p.spaces??[]).map(sp=>sp.id===currentSpace.id?{
            ...sp,sceneIds:p.scenes.filter(sc=>sp.sceneIds.includes(sc.id)||!p.spaces?.some(other=>other.id!==sp.id&&other.sceneIds.includes(sc.id))).map(sc=>sc.id)
          }:sp)}))}>Ajouter les panoramas libres</button>
          <button type="button" onClick={()=>{
            setProject(p=>({...p,spaces:(p.spaces??[]).map(sp=>sp.id===currentSpace.id?{...sp,sceneIds:[]}:sp)}));
            setActiveId('');setSelectedId('');
          }}>Tout retirer</button>
        </div>
        <div className="nv-pano-import-dropzone" role="button" tabIndex={0}
          aria-label="Déposer plusieurs panoramas dans cet espace"
          onClick={()=>{spacePanoramasTarget.current=currentSpace.id;spacePanoramasInput.current?.click();}}
          onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();spacePanoramasTarget.current=currentSpace.id;spacePanoramasInput.current?.click();}}}
          onDragOver={e=>{if(e.dataTransfer?.types.includes('Files')){e.preventDefault();e.currentTarget.classList.add('drag-hover');}}}
          onDragLeave={e=>e.currentTarget.classList.remove('drag-hover')}
          onDrop={e=>{e.preventDefault();e.currentTarget.classList.remove('drag-hover');void addImages(e.dataTransfer.files,currentSpace.id);}}>
          <strong>⬆ Glisse ici tous tes panoramas 360°</strong>
          <small>Ou clique pour choisir · Photos 40 Mo · MOV/MP4/WebM 360° 250 Mo</small>
        </div>
        <p>Les panoramas déjà affectés à un autre espace restent séparés. Pour les réutiliser, utilise l'action de copie ou de transfert entre espaces.</p>
        <p>Le <strong>panorama d’entrée</strong> (★) est celui où arrive le visiteur quand une flèche vise cet espace. Par défaut, c’est le premier panorama de l’espace ; désigne-en un autre avec « Définir comme entrée ».</p>
        <div className="nv-space-scene-picker">
          {project.scenes.filter(scene=>currentSpace.sceneIds.includes(scene.id)||!(project.spaces??[]).some(other=>other.id!==currentSpace.id&&other.sceneIds.includes(scene.id))).map(scene=>{
            const included=currentSpace.sceneIds.includes(scene.id);
            const isEntry=included&&spaceEntrySceneId(project,currentSpace)===scene.id;
            return <div key={scene.id} className="nv-space-scene-option">
              <label className="nv-space-scene-check">
                <input type="checkbox" checked={included}
                  onChange={e=>setSceneInSpace(currentSpace.id,scene.id,e.target.checked)}/>
                {sceneThumbs[scene.id]?<img src={sceneThumbs[scene.id]} alt="" draggable={false}/>:<span className="nv-space-no-thumb">◎</span>}{todoPin(scene.id)}
                <span>{displaySceneName(scene.name)}</span>
              </label>
              {included&&(isEntry
                ?<span className="nv-space-entry-badge" title="Les flèches qui visent cet espace mènent à ce panorama">★ Panorama d’entrée</span>
                :<button type="button" className="nv-space-entry-set" onClick={()=>setSpaceEntryScene(currentSpace.id,scene.id)} title="Les flèches qui visent cet espace mèneront à ce panorama">Définir comme entrée</button>)}
            </div>;})}
        </div>
        {(project.spaces??[]).length>1&&<div className="nv-space-select-actions nv-space-transfer">
          <span>Transférer les {currentSpace.sceneIds.length} panoramas de cet espace vers :</span>
          <select aria-label="Espace de destination" value={spaceTransferTo} onChange={e=>setSpaceTransferTo(e.target.value)}>
            <option value="">Choisir un espace…</option>
            {(project.spaces??[]).filter(sp=>sp.id!==currentSpace.id).map(sp=><option key={sp.id} value={sp.id}>{sp.name}</option>)}
          </select>
          <button type="button" disabled={!spaceTransferTo} onClick={()=>transferSpaceScenes(currentSpace.id,spaceTransferTo,false)}>Ajouter (copier)</button>
          <button type="button" disabled={!spaceTransferTo} onClick={()=>transferSpaceScenes(currentSpace.id,spaceTransferTo,true)}>Déplacer</button>
        </div>}
        <div className="nv-space-modal-footer">
          <button type="button" className="nv-space-delete" onClick={()=>setSpaceDelete({id:currentSpace.id,target:''})}>Supprimer cet espace…</button>
          <button type="button" className="primary" onClick={()=>setSpaceManagerOpen(false)}>Terminer</button>
        </div>
      </section>
    </div>}
    {spaceAction&&selectedSpaces.length>0&&<SpacesActions mode={spaceAction} project={project} spaces={selectedSpaces} onClose={()=>setSpaceAction(null)} onStatus={setStatus}
      onMoved={ids=>{setProject(p=>{const remaining=getFloorPlans(p).filter(plan=>!plan.spaceId||!ids.includes(plan.spaceId));return {...p,spaces:(p.spaces??[]).filter(space=>!ids.includes(space.id)),floorPlans:remaining,floorPlan:remaining[0]};});setSpaceSelection(new Set());if(activeSpaceId&&ids.includes(activeSpaceId)){setActiveSpaceId(null);}}}/>}
    {!creationFullscreen&&mediaPickerEl()}
    {shotImage&&<ShotEditor image={shotImage.image} defaultTo={shotImage.defaultTo} canSend={!!inviteIdentity} onSend={sendShot} onClose={()=>setShotImage(null)}/>}
    {updateAvailable&&Date.now()>=updateSnoozeUntil&&<aside className="nv-pilot-update" aria-labelledby="nv-pilot-release-title">
      <header><span aria-hidden="true"><RefreshCw size={19}/></span><div role="status"><h2 id="nv-pilot-release-title">Mise à jour disponible</h2>
      <p>{hasUnsavedWork?'Enregistre tes modifications avant d’actualiser.':'La nouvelle version est en ligne. Tu peux continuer à travailler ou l’ouvrir maintenant.'}</p></div></header>
      <div className="nv-pilot-release-actions">
        <button type="button" className="is-primary" disabled={releaseApplying||savingManually||!ready}
          onClick={async()=>{
            if(releaseApplyingRef.current)return;
            releaseApplyingRef.current=true;setReleaseApplying(true);
            try{
              if(hasUnsavedWork&&(!await manualSave(false,false,false)||projectRef.current!==savedRef.current)){
                setStatus('Actualisation suspendue : enregistre les dernières modifications avant de réessayer.');
                return;
              }
              await reloadToLatestVersion();
            }finally{releaseApplyingRef.current=false;setReleaseApplying(false);}
          }}>{releaseApplying?'Préparation…':hasUnsavedWork?'Enregistrer et actualiser':'Actualiser'}</button>
        <button type="button" onClick={()=>setChangelogOpen(true)}>Nouveautés</button>
        <button type="button" disabled={releaseApplying} onClick={()=>setUpdateSnoozeUntil(Date.now()+10*60_000)}>Plus tard</button>
      </div>
    </aside>}
    {liveDialogOpen&&<LiveShareDialog onStart={emails=>void startLiveWith(emails)} onClose={()=>{setLiveDialogOpen(false);backFrom();}}/>}
    {!liveProjectId&&liveInvite.invite&&<div className="nv-live-invite" role="alert"><span><b>{liveInvite.invite.fromLabel}</b> t’invite à partager son écran.</span><button type="button" className="is-join" onClick={()=>{liveInvite.dismiss();void startLiveWith([],false);}}>Rejoindre</button><button type="button" onClick={liveInvite.dismiss}>Plus tard</button></div>}
    {issueFocus&&!classicDestinationOpen&&!mediaPicker&&<IssueCallout docked={!rightHidden} noted={!!(issueFocus.id&&notedIds.has(issueFocus.id))} noteText={noteText} onNoteText={setNoteText} onNote={noteIssueForLater} onChoose={issueFocus.kind==='nav'||issueFocus.kind==='scene-empty'?chooseDestination:undefined} onReviewNavigation={issueFocus.kind==='novaai-provisional'&&issueFocus.hotspotId&&isolatedTestBuild&&!readLink()?()=>{
      const focus=issueFocus;const current=projectRef.current;const scene=current.scenes.find(s=>s.id===focus.sceneId),point=scene?.hotspots.find(h=>h.id===focus.hotspotId);
      if(!scene||scene.excluded||!point?.novaAIProvisional||point.type!=='navigation'||!current.scenes.some(s=>s.id===point.target&&!s.excluded)){setStatus('La liaison n’est pas valide : choisis d’abord une destination visible.');return;}
      histRef.current.last=0;setProject(p=>({...p,scenes:p.scenes.map(s=>s.id===scene.id?{...s,hotspots:s.hotspots.map(h=>h.id===point.id?{...h,novaAIProvisional:undefined}:h)}:s)}));setStatus('Liaison NovaAI vérifiée · enregistre le brouillon.');
    }:undefined} onRemove={issueFocus.kind==='dup-nav'&&issueFocus.hotspotId?()=>{removeAutoNavigationArrow(issueFocus.hotspotId!);setStatus('Flèche en double supprimée');}:undefined} media={(()=>{const sc=project.scenes.find(x=>x.id===issueFocus.sceneId);return sc?<FullscreenGalleryHoverPreview scene={sc} thumb={sceneThumbs[sc.id]}/>:undefined;})()} focus={issueFocus} stillPresent={projectIssues.some(i=>i.id===issueFocus.id)} saving={savingManually} error={fixError} onValidate={validateFix} onClose={()=>{setIssueFocus(null);setGuided(null);if(returnToCheck.current){returnToCheck.current=false;setCheckOpen(true);}}} step={guided?{i:guided.i+1,n:guided.queue.length}:undefined} onNext={guided?nextGuided:undefined} onOpen={()=>{setPanel('points');setRightHidden(false);}}/>}
    {checkOpen&&<ProjectCheckPanel noted={notedIds} issues={projectIssues} hidden={hiddenIssues}
      onIgnore={ignoreCheck} onRestore={restoreCheck}
      onGo={i=>{setGuided(null);returnToCheck.current=true;goToIssue(i);}}
      onGuided={startGuided} onClose={()=>setCheckOpen(false)}
      autoFixCount={autoFixChanges.length}
      onAutoFix={()=>{const r=autoFixProject(project);try{setProject(validateProject(r.project));setStatus(r.changes.length?'Corrections appliquées ('+r.changes.length+'). Vérifie les flèches créées et déplace-les vers la bonne direction.':'Rien à corriger automatiquement.');}catch(e){setStatus('Correction impossible : '+String(e));}}}/>}
    {commentsOpen&&<CommentsPanel comments={project.comments??[]} scenes={project.scenes} currentSceneId={cameraRef.current.sceneId||activeId} onAdd={addComment} onGo={goToComment} onToggle={toggleComment} onDelete={deleteComment} onClose={()=>{setCommentsOpen(false);backFrom();}}/>}
    {welcome&&project.preparationComplete&&!publishConfirm&&!publishReport&&<aside className="nv-welcome" role="status" aria-label="Depuis ta dernière visite">
      <h3>👋 {welcome.since?'Depuis ta dernière visite ('+new Date(welcome.since).toLocaleDateString('fr-FR',{day:'2-digit',month:'long'})+')':'À savoir sur ce projet'}</h3>
      <ul>
        {welcome.notifs>0&&<li>{welcome.notifs} événement{welcome.notifs>1?'s':''} (enregistrements, notes, captures)</li>}
        {welcome.comments>0&&<li>{welcome.comments} commentaire{welcome.comments>1?'s':''} d’équipe en attente</li>}
        {welcome.errors>0&&<li>{welcome.errors} problème{welcome.errors>1?'s':''} à corriger avant de publier</li>}
      </ul>
      <div className="nv-welcome-actions">
        {welcome.notifs>0&&<button type="button" onClick={()=>{setWelcome(null);setBellOpen(true);}}>Voir l’historique</button>}
        {welcome.comments>0&&<button type="button" onClick={()=>{setWelcome(null);setCommentsOpen(true);}}>Voir les commentaires</button>}
        {welcome.errors>0&&<button type="button" onClick={()=>{setWelcome(null);setCheckOpen(true);}}>Contrôler le projet</button>}
        <button type="button" onClick={()=>setWelcome(null)}>OK</button>
      </div>
    </aside>}
    {notesOpen&&<NotesPanel projectName={project.name}
      onOpenPanorama={sceneId=>{
        if(!project.scenes.some(sc=>sc.id===sceneId)){setStatus('Ce panorama n’est plus disponible.');return;}
        setNotesOpen(false);setPreview(false);setActiveSpaceId(null);
        setActiveId(sceneId);setSelectedId('');setMode(null);setRightHidden(true);
      }}
      onClose={()=>{setNotesOpen(false);backFrom();}}
      onOpenCloud={()=>{returnTo.current=null;setToolsMenuOpen(false);setCloudOpen(true);}}/>}
    {liveProjectId&&<LiveOverlay live={live} onClose={()=>setLiveProjectId(null)}/>}
    {spaceDelete&&(()=>{
      const sp=(project.spaces??[]).find(item=>item.id===spaceDelete.id);
      if(!sp)return null;
      const others=(project.spaces??[]).filter(item=>item.id!==sp.id);
      return <div className="overlay nv-space-overlay" onMouseDown={event=>{if(event.target===event.currentTarget)setSpaceDelete(null);}}>
        <section className="nv-space-modal" role="alertdialog" aria-modal="true" aria-label="Supprimer l’espace">
          <div className="nv-space-modal-head"><div><small>PROJET : {project.name}</small><h2>Supprimer « {sp.name} »</h2></div>
            <button type="button" className="nv-space-close" onClick={()=>setSpaceDelete(null)} aria-label="Fermer"><XMark/></button></div>
          <p>Seul l’espace est supprimé : les {sp.sceneIds.length} panoramas restent dans le projet complet. Vous pouvez aussi les ajouter à un autre espace.</p>
          <label className="nv-space-name-label">Transférer ses panoramas vers
            <select value={spaceDelete.target} onChange={e=>setSpaceDelete({id:sp.id,target:e.target.value})}>
              <option value="">Aucun transfert (supprimer l’espace seulement)</option>
              {others.map(o=><option key={o.id} value={o.id}>{o.name} ({o.sceneIds.length} panoramas)</option>)}
            </select>
          </label>
          <div className="nv-space-modal-footer">
            <button type="button" onClick={()=>setSpaceDelete(null)}>Annuler</button>
            <button type="button" className="nv-space-delete" onClick={()=>deleteSpace(sp.id,spaceDelete.target||undefined)}>{spaceDelete.target?'Transférer puis supprimer':'Supprimer l’espace'}</button>
          </div>
        </section>
      </div>;
    })()}
    {recoveryPw&&!emailLink&&<div className="overlay"><div className="modal cloud-panel">
      <button className="close" onClick={()=>setRecoveryPw(false)} aria-label="Fermer">×</button>
      <h2>Choisir mon mot de passe</h2>
      <PasswordBox intro="Tu es connecté grâce au lien reçu par e-mail. Choisis ton mot de passe :"/>
      <button className="quiet" onClick={()=>setRecoveryPw(false)}>Fermer</button>
    </div></div>}
    {emailLink&&<div className="overlay"><div className="modal cloud-panel">
      <h2>{emailLink.done?'Adresse confirmée ✓':'Confirmer mon accès'}</h2>
      {emailLink.done?<>
        {isolatedTestBuild?<p>Session de compte NovaStudio TEST ouverte. Le brouillon reste local.</p>:<p>Tu es connecté. Tu peux maintenant ouvrir la visite partagée : clique sur <b>Cloud</b> en haut, puis <b>Ouvrir</b> à côté de la visite.</p>}
        {emailLink.type==='recovery'&&<PasswordBox intro="Choisis maintenant ton nouveau mot de passe :"/>}
        <button className="primary" onClick={()=>{setEmailLink(null);if(isolatedTestBuild)setNovaAIConversationOpen(true);else setCloudOpen(true);}}>{isolatedTestBuild?'Ouvrir NovaAI':'Ouvrir le panneau Cloud'}</button>
      </>:<>
        <p>Clique sur le bouton pour confirmer ton adresse e-mail et accéder à NovaVisio Studio.</p>
        <button className="primary" disabled={emailLink.busy||(isolatedTestBuild&&!emailLink.tokenHash)} onClick={async()=>{
          setEmailLink(l=>l&&{...l,busy:true,error:''});
          try{
            if(isolatedTestBuild){window.history.replaceState(null,'',window.location.pathname);await confirmNovaAITestEmailLink(emailLink.tokenHash,emailLink.type);}else await confirmEmailLink(emailLink.tokenHash,emailLink.type);
            window.history.replaceState(null,'',window.location.pathname);
            setEmailLink(l=>l&&{...l,busy:false,done:true,...(isolatedTestBuild?{tokenHash:''}:{})});
          }catch(e){setEmailLink(l=>l&&{...l,busy:false,error:e instanceof Error?e.message:String(e),...(isolatedTestBuild?{tokenHash:''}:{})});}
        }}>{emailLink.busy?'Confirmation…':'Confirmer mon adresse'}</button>
        {emailLink.error&&<><p className="warning">{emailLink.error}</p>
          <p className="hint-inline">{isolatedTestBuild?'Ouvre NovaAI pour demander un nouveau lien avec ton compte existant.':'Demande à la personne qui t’a invité de recréer ton accès, ou utilise « Cloud » → « Lien magique » pour recevoir un nouveau lien.'}</p>
          <button className="quiet" onClick={()=>{window.history.replaceState(null,'',window.location.pathname);setEmailLink(null);if(isolatedTestBuild)setNovaAIConversationOpen(true);else setCloudOpen(true);}}>Aller à la connexion</button></>}
      </>}
    </div></div>}
    {authNotice&&<div className="nv-banner" role="alert">
      <p><b>{authNotice}</b> Un lien de connexion ne fonctionne qu’<b>une seule fois</b> et pendant environ 1 heure. Certaines messageries (Outlook, antivirus, filtres) l’ouvrent à l’avance et le rendent inutilisable. Demande-en un nouveau et clique dessus tout de suite, dans ce navigateur.</p>
      <div className="nv-banner-actions">
        <button className="primary" onClick={()=>{setAuthNotice(null);if(isolatedTestBuild)setNovaAIConversationOpen(true);else setCloudOpen(true);}}>Recevoir un nouveau lien / me connecter avec mon mot de passe</button>
        <button className="quiet" onClick={()=>setAuthNotice(null)}>Fermer</button>
      </div>
    </div>}
    {cloud.state.kind==='setup'&&<div className="nv-banner" role="alert">
      <p><b>La sauvegarde instantanée n’est pas encore installée dans Supabase.</b> Ton travail reste enregistré sur cet appareil. Pour l’activer : ouvre le SQL Editor de Supabase et exécute le fichier <code>20261110020000_nvstudio_autosave.sql</code> (et <code>20261110000000_nvstudio_init.sql</code> si ce n’est pas déjà fait).</p>
      <div className="nv-banner-actions">
        <a className="quiet share-open" href="https://github.com/gestion-boop/Novavisio-studio/blob/main/supabase/migrations/20261110020000_nvstudio_autosave.sql" target="_blank" rel="noopener">Voir le fichier SQL</a>
        <button className="primary" onClick={cloud.retryNow}>J’ai exécuté le SQL : réessayer</button>
        <button className="quiet" onClick={()=>cloud.setEnabled(false)}>Mettre en pause</button>
      </div>
    </div>}
    {recovery.candidates.length>0&&<section className="nv-banner" aria-label="Brouillons de récupération">
      <p><b>Brouillon disponible sur cet appareil</b></p>
      <div className="nv-banner-actions">
        {recovery.candidates.map(draft=><button key={draft.id} type="button" className="primary" disabled={savingManually}
          onClick={()=>void resumeDraft(draft)}>Reprendre « {draft.name} » · {new Date(draft.at).toLocaleString('fr-FR')}</button>)}
        <button type="button" className="quiet" onClick={recovery.hide}>Plus tard</button>
        <button type="button" className="quiet" disabled={savingManually} title="Efface ces brouillons de cet appareil : la version du Cloud n'est pas touchée" onClick={async()=>{
          if(!await confirmAsk('Supprimer ces brouillons de cet appareil ?\n\nLa version enregistrée dans le Cloud n’est pas modifiée. Cette action est définitive pour ces brouillons.'))return;
          await recovery.discard();setStatus('Brouillons locaux supprimés (la version Cloud est inchangée).');
        }}>Supprimer ces brouillons</button>
      </div>
    </section>}
    {recovery.unavailable&&hasUnsavedWork&&<div className="nv-banner" role="alert">
      <p><b>Le brouillon local n’a pas pu être protégé.</b> Tu peux télécharger le projet ou réessayer de l’enregistrer.{recovery.unavailableReason&&<><br/><small>{recovery.unavailableReason} Cela ne touche pas à la version du Cloud : enregistre avec la disquette pour la mettre à jour.</small></>}</p>
      <div className="nv-banner-actions"><button type="button" className="quiet" onClick={download}>Télécharger ma copie</button>{draftLink&&<button type="button" className="quiet" title="Plus aucune écriture dans le navigateur pour les projets Cloud : seule la disquette (Cloud) enregistre" onClick={()=>changeLocalDraft(false)}>Cloud seulement : ne plus écrire en local</button>}</div>
    </div>}
    {lock&&<div className="nv-banner" role="alert">
      {lock.kind==='conflict'&&<>
        <p><b>Ce projet a été modifié dans une autre fenêtre.</b> Rien n’a été écrasé : l’enregistrement est suspendu dans celle-ci pour protéger ton travail.</p>
        <div className="nv-banner-actions">
          <button className="primary" onClick={()=>void reloadFromStore()}>Recharger la version enregistrée</button>
          <button className="quiet" onClick={download}>Télécharger ma version d’abord</button>
          <button className="quiet" onClick={async ()=>{if(await confirmAsk('Garder CETTE fenêtre remplace la version enregistrée par les autres fenêtres. Continuer ?'))void persist(project,true);}}>Garder cette fenêtre (remplace l’autre)</button>
        </div>
      </>}
      {lock.kind==='unreadable'&&<>
        <p><b>Le projet enregistré dans ce navigateur n’a pas pu être lu.</b> Il n’a pas été modifié ni écrasé, et l’enregistrement automatique est suspendu. Détail : {lock.reason}</p>
        <div className="nv-banner-actions">
          <button className="primary" onClick={downloadRawStored}>Télécharger les données brutes</button>
          <button className="quiet" onClick={()=>window.location.reload()}>Réessayer</button>
          <button className="quiet" onClick={startEmptyOverUnreadable}>Repartir d’un projet vide (remplace l’ancien)</button>
        </div>
      </>}
      {lock.kind==='saveError'&&<>
        <p><b>La sauvegarde manuelle a échoué :</b> {lock.reason}. Tes dernières modifications ne sont pas enregistrées.</p>
        <div className="nv-banner-actions">
          <button className="primary" onClick={download}>Télécharger ma sauvegarde (.nvstudio.json)</button>
          <button className="quiet" onClick={()=>setLock(null)}>Réessayer</button>
        </div>
      </>}
    </div>}
    {cloudMissing.length>0&&missingDismissed!==missingSignature&&<div className="nv-banner nv-missing-banner" role="alert">
      <p><b>⚠ {cloudMissing.length} média{cloudMissing.length>1?'s':''} du Cloud introuvable{cloudMissing.length>1?'s':''} — la visite s’est ouverte sans {cloudMissing.length>1?'eux':'lui'}, rien d’autre n’est bloqué.</b><br/>
        Fichier{cloudMissing.length>1?'s':''} manquant{cloudMissing.length>1?'s':''} : <span className="nv-missing-files">{cloudMissing.map(m=>m.fileName).join(', ')}</span><br/>
        L’élément qui utilise chaque fichier (panorama, point vidéo, photo…) est conservé dans le projet et marqué « Média manquant » : ouvre-le pour remplacer le fichier, ou supprime l’élément. Enregistrer ne réessaiera pas d’envoyer le fichier absent et conservera sa référence d’origine.</p>
      <div className="nv-banner-actions">
        <button type="button" className="quiet" onClick={()=>setMissingDismissed(missingSignature)}>Masquer (réapparaîtra à la prochaine ouverture)</button>
      </div>
    </div>}
    <div className="workspace" style={{"--nv-inspector-width":inspectorVw+"vw"} as CSSProperties}>
      {classicDestinationOpen&&!creationFullscreen&&!preview&&active&&(selected?.type==='navigation'||(autoNavigation&&autoPending))&&
        <section id="nv-classic-destination-picker" className="nv-classic-destination-overlay"
          aria-label="Choix visuel du panorama de destination">
          <div className="nv-classic-destination-heading">
            <div><small>{autoNavigation?'AUTO · ÉTAPE 2 / DESTINATION':'CHOISIR UNE DESTINATION'}</small><strong>Galerie 360°</strong></div>
            <button type="button" onClick={()=>{if(autoPending){setAutoPending(null);setClassicDestinationOpen(false);}else if(autoNavigation)stopAutoNavigation();else setClassicDestinationOpen(false);}} aria-label={autoNavigation&&!autoPending?"Quitter l'assistant Auto":"Fermer la galerie"} title={autoNavigation?"Quitter l'assistant Auto":"Fermer"}><XMark/></button>
          </div>
          <div className="nv-classic-destination-tabs" role="tablist" aria-label="Type de destination">
            <button type="button" role="tab" aria-selected={classicDestinationTab==='panorama'} className={'nv-classic-destination-tab'+(classicDestinationTab==='panorama'?' is-active':'')} onClick={()=>switchClassicDestinationTab('panorama')}>Panorama</button>
            <button type="button" role="tab" aria-selected={classicDestinationTab==='space'} className={'nv-classic-destination-tab'+(classicDestinationTab==='space'?' is-active':'')} onClick={()=>switchClassicDestinationTab('space')}>Espace</button>
          </div>
          {(issueFocus||(selected&&active&&!selected.target)||(autoPending&&active))&&<IssueBanner focus={issueFocus?{...issueFocus,thumb:undefined,sceneName:undefined}:{level:'warn' as const,text:autoPending?'Mode Auto · tu as placé la flèche. Vers quel panorama doit-elle mener ?':'Cette flèche n’a pas encore de panorama de destination.',hint:'Choisis dans la liste le panorama vers lequel elle doit mener, règle le viseur, puis valide.',thumb:undefined,sceneName:undefined}}/>}
          <div className="nv-classic-destination-layout">
            <div className="nv-classic-destination-list-panel">
              {classicDestinationTab==='space'?<>
              <strong className="nv-classic-destination-list-title">Choisir l’espace de destination</strong>
              <input type="search" value={classicDestinationSearch} placeholder="Rechercher un espace…"
                aria-label="Rechercher un espace" onChange={e=>setClassicDestinationSearch(e.target.value)}/>
              <div className="nv-classic-destination-list">
                {(project.spaces??[]).filter(sp=>spaceEntrySceneId(project,sp)&&sp.name.toLocaleLowerCase('fr').includes(classicDestinationSearch.toLocaleLowerCase('fr'))).map(sp=>{const entry=spaceEntryScene(project,sp)!;const count=sp.sceneIds.filter(id=>project.scenes.some(sc=>sc.id===id&&!sc.excluded)).length;return (
                  <button type="button" key={sp.id} data-destination-space={sp.id} className={'nv-classic-destination-row'+(classicDestinationSpaceId===sp.id?' is-active':'')}
                    onClick={()=>{setClassicDestinationSpaceId(sp.id);setClassicDestinationPreviewId(entry.id);}}
                    aria-pressed={classicDestinationSpaceId===sp.id}>
                    {sceneThumbs[entry.id]?<img src={sceneThumbs[entry.id]} alt="" draggable={false}/>:<span>◎</span>}
                    <span><strong className="nv-mid-ellipsis" title={sp.name}><span>{sp.name}</span></strong><small>{classicDestinationSpaceId===sp.id?'✓ Sélectionné · vue affichée':selected?.targetSpaceId===sp.id?'✓ Destination actuelle':count+' panorama'+(count>1?'s':'')+' · entrée : '+entry.name}</small></span>
                    <ChevronRight size={15}/>
                  </button>);})}
                {!(project.spaces??[]).some(sp=>spaceEntrySceneId(project,sp))&&<p className="nv-classic-destination-no-space">Aucun espace avec panorama dans ce projet.<br/>Crée d’abord un espace depuis le panneau des panoramas.</p>}
              </div>
              </>:<>
              <strong className="nv-classic-destination-list-title">Choisir le panorama de destination</strong>
              <input type="search" value={classicDestinationSearch} placeholder="Rechercher un panorama…"
                aria-label="Rechercher un panorama" onChange={e=>setClassicDestinationSearch(e.target.value)}/>
              <div className="nv-classic-destination-list" ref={destinationListRef}>
                {(()=>{const sugg=issueFocus&&activeId?suggestDestinations(activeId):[];const curN=sceneNumber(project.scenes.find(x=>x.id===activeId)?.name??'');const rank=(id:string)=>{const k=sugg.findIndex(x=>x.id===id);if(k>=0)return k;const m=sceneNumber(project.scenes.find(x=>x.id===id)?.name??'');return 1000+(curN!==null&&m!==null?Math.abs(m-curN):5000);};return [...visibleScenes].filter(sc=>sc.id!==activeId&&sc.name.toLocaleLowerCase('fr').includes(classicDestinationSearch.toLocaleLowerCase('fr'))).sort((a,b)=>rank(a.id)-rank(b.id)).map(sc=>({sc,why:sugg.find(x=>x.id===sc.id)?.why}));})().map(({sc,why})=>
                  <button type="button" key={sc.id} data-destination-scene={sc.id} className={'nv-classic-destination-row'+(classicDestinationPreviewId===sc.id?' is-active':'')}
                    onClick={()=>setClassicDestinationPreviewId(sc.id)}
                    aria-pressed={classicDestinationPreviewId===sc.id}>
                    {sceneThumbs[sc.id]?<img src={sceneThumbs[sc.id]} alt="" draggable={false}/>:<span>◎</span>}{todoPin(sc.id)}
                    <span><strong className="nv-mid-ellipsis" title={sc.name}><span>{sc.name.length>14?sc.name.slice(0,-12):sc.name}</span>{sc.name.length>14&&<span>{sc.name.slice(-12)}</span>}</strong><small>{sc.id===classicDestinationPreviewId?'✓ Sélectionné'+(why?' · '+why.replace('⭐ Suggéré · ','suggéré : '):' · vue affichée'):sc.id===selected?.target?'✓ Destination actuelle':why??'Voir en 360°'}</small></span>
                    <ChevronRight size={15}/>
                  </button>)}
              </div>
              </>}
            </div>
            <div className="nv-classic-destination-view-panel">
              {classicDestinationTab==='panorama'&&visibleScenes.filter(sc=>sc.id===classicDestinationPreviewId&&sc.id!==activeId).map(sc=>
                <div key={sc.id} className="nv-classic-destination-detail">
                  <div className="nv-classic-destination-title"><strong>{sc.name}</strong><span>Glisse pour explorer à 360°</span></div>
                  <div className="nv-classic-destination-viewer nv-targeted-preview">
                     <FullscreenGalleryHoverPreview scene={sc} thumb={sceneThumbs[sc.id]} onOrientation={view=>{galleryOrientationRef.current[sc.id]=view;}}/>
                     <div className="nv-target-center" aria-hidden="true"><span/><span/><i/></div>
                   </div>
                  <button type="button" className="nv-classic-destination-confirm" onClick={()=>{
                      if(autoNavigation&&autoPending&&active){const p=autoPending;setAutoPending(null);setClassicDestinationOpen(false);guidedForward(p.yaw,p.pitch,sc.id);return;}
                      if(!active||!selected||selected.type!=='navigation')return;
                      if(!autoNavigation)setNavigationDestination(sc.id);
                      else confirmNavigationDirection({
                        sourceId:active.id,targetId:sc.id,sourceYaw:selected.yaw,sourcePitch:selected.pitch,
                        existingPointId:selected.id,spaceId:null
                      });
                    }}>
                    <Images size={16}/> ✓ Valider la direction
                  </button>
                </div>)}
              {classicDestinationTab==='panorama'&&!visibleScenes.some(sc=>sc.id===classicDestinationPreviewId&&sc.id!==activeId)&&
                <div className="nv-classic-destination-empty">Sélectionne un panorama dans la liste à gauche.</div>}
              {classicDestinationTab==='space'&&(()=>{const sp=(project.spaces??[]).find(x=>x.id===classicDestinationSpaceId);const entry=sp?spaceEntryScene(project,sp):undefined;
                if(!sp||!entry)return <div className="nv-classic-destination-empty">Sélectionne un espace dans la liste à gauche.</div>;
                return <div className="nv-classic-destination-detail">
                  <div className="nv-classic-destination-title"><strong>{sp.name}</strong><span>Panorama d’entrée : {entry.name} · glisse pour régler la vue d’arrivée</span></div>
                  <div className="nv-classic-destination-viewer nv-targeted-preview">
                     <FullscreenGalleryHoverPreview scene={entry} thumb={sceneThumbs[entry.id]} onOrientation={view=>{galleryOrientationRef.current[entry.id]=view;}}/>
                     <div className="nv-target-center" aria-hidden="true"><span/><span/><i/></div>
                   </div>
                  <button type="button" className="nv-classic-destination-confirm" onClick={confirmClassicSpaceDestination}>
                    <Images size={16}/> ✓ Valider la direction
                  </button>
                </div>;})()}
            </div>
            {active&&<aside className="nv-classic-destination-source" aria-label="Panorama de départ">
              <small>PANORAMA DE DÉPART</small>
              <div className="nv-classic-destination-source-view"><FullscreenGalleryHoverPreview scene={active} thumb={sceneThumbs[active.id]}/></div>
              <strong>{displaySceneName(active.name)}</strong>
              <span>Scène {Math.max(1,project.scenes.findIndex(sc=>sc.id===active.id)+1)} / {project.scenes.length} · la flèche à régler est ici. Glisse pour regarder autour.</span>
            </aside>}
          </div>
          <div className="nv-classic-destination-foot">
            <span>Choisis le prochain panorama, règle la direction avec le viseur, puis valide pour continuer de panorama en panorama.</span>
            <button type="button" onClick={()=>{if(autoPending){setAutoPending(null);setClassicDestinationOpen(false);}else if(autoNavigation)stopAutoNavigation();else setClassicDestinationOpen(false);}}>{autoPending?'← Annuler et replacer la flèche':autoNavigation?'✕ Quitter Auto':'← Retour aux réglages'}</button>
          </div>
        </section>}
      {pointsWorkspace&&!rightHidden&&<aside aria-label="Points du panorama" className="nv-simple-point-list">
        <h2>Points <small>{active?.hotspots.length}</small></h2>{pointsListBlock}
      </aside>}
      <main className="editor">
        {(()=>{const splitAuto=autoNavigation&&!preview&&!!active&&visibleScenes.length>=2;const splitTarget=splitAuto?(visibleScenes.find(sc=>sc.id===splitTargetId&&sc.id!==active.id)??defaultSplitTarget(active.id)):undefined;return (
        <div className={'view-area'+(devicePreviewData?' nv-device-preview-active':'')+(splitAuto?' nv-split-active':'')+(creationFullscreenFallback?' nv-creation-fullscreen-fallback':'')+popupThemeClass} ref={viewAreaRef} style={barCss}>
          {!preview&&!creationFullscreen&&!splitAuto&&!(pointsWorkspace&&!rightHidden)&&!classicDestinationOpen&&active&&<div className={'nv-audit-rail'+(leftHidden?' is-collapsed':'')}>
            <button type="button" className="nv-audit-rail-toggle" onClick={()=>setLeftHidden(v=>!v)} aria-expanded={!leftHidden} aria-label={leftHidden?'Afficher la colonne des panoramas':'Replier la colonne des panoramas'} title={leftHidden?'Afficher les panoramas':'Replier les panoramas'}><Images size={17}/><span>Panoramas</span><small>{visibleScenes.length}</small></button>
            {!leftHidden&&<nav aria-label="Panoramas de l’atelier" className="nv-audit-rail-body">
              <button type="button" className="nv-audit-scope" onClick={()=>setSpacesDrawerOpen(true)} title="Sélectionner un espace"><Layers size={15}/><span>{currentSpace?.name??'Projet complet'}</span><ChevronDown size={14}/></button>
              <label className="nv-audit-rail-search"><Search size={14}/><input type="search" aria-label="Chercher dans les panoramas de l’atelier" placeholder="Rechercher…" value={sceneSearch} onChange={e=>setSceneSearch(e.target.value)}/></label>
              <button type="button" onClick={()=>upload.current?.click()} className="nv-audit-add"><Plus size={16}/> Importer</button>
              <div className="nv-audit-rail-scroll">{filteredScenes.map(sc=><button type="button" className={'nv-audit-rail-scene'+(sc.id===activeId?' is-active':'')} key={sc.id} onClick={()=>selectScene(sc.id)} aria-current={sc.id===activeId?'true':undefined} title={displaySceneName(sc.name)+(sc.excluded?' · exclu de la visite':'')}><span className="nv-audit-rail-thumb">{sceneThumbs[sc.id]?<img src={sceneThumbs[sc.id]} alt="" loading="lazy"/>:<Globe size={18}/>}</span><span>{displaySceneName(sc.name)}{sc.excluded&&<small>Non publié</small>}</span></button>)}</div>
            </nav>}
          </div>}
          {desktopPreview&&!devicePreviewData&&<button ref={desktopPreviewToolsRef} type="button" className="nv-desktop-preview-tools nv-no-fx"
            aria-label="Éditer : revenir à l’éditeur" aria-keyshortcuts="Escape" title="Revenir à l’éditeur (Échap pour quitter l’aperçu)"
            onClick={()=>{leaveDesktopPreview(true);if(creationFullscreen)void toggleCreationFullscreen();}}>
            <Edit3 size={16} aria-hidden="true"/><span>Éditer</span>
          </button>}
          {creationFullscreen&&!devicePreviewData&&!desktopPreview&&<div className="nv-fs-topbar" ref={fsToolsRef}>
            {modeSwitch(true)}
            <button type="button" className="nv-fs-exit" onClick={()=>void toggleCreationFullscreen()} aria-label="Quitter le plein écran" title="Revenir à l’écran classique"><Minimize2 size={20}/></button>
            {toolsCurtain(true)}
          </div>}
          {devicePreviewData?<PreviewWorkspace key={mediaVisitAtRender+':'+(currentSpace?.id??'all')} device={previewDevice} data={devicePreviewData}
            onView={rememberPreviewView} onUpdatePoint={updatePreviewPoint} project={project} canEdit={!lock} spaceId={currentSpace?.id}
            onExit={()=>{leaveDesktopPreview(false);if(creationFullscreen)void toggleCreationFullscreen();}}
            exitRef={desktopPreviewToolsRef} deviceControls={deviceModeSwitch()} onShare={()=>void shareFromPreview()} sharingOpen={shareOpen} onAdd={addPreviewPoint} onSaveTarget={savePreviewTargetView}
            planStyle={effectiveBar} barButton={project.bottomBar.find(item=>item.type==='plan')?.buttonColors}
            onChange={patch=>{previewDraftOnlyRef.current=true;changeBarStyle(patch);}} onSave={()=>manualSave(false,false,false)}/>:<>
          <div className={splitAuto?'nv-split-pane nv-split-left':'nv-viewer-host'}>
          {splitAuto&&<div className="nv-split-head"><span className="nv-split-badge">1. DÉPART · {displaySceneName(active.name)}</span></div>}
          {active?<Panorama flightDraw={editingFlightZones&&flightDraw?.sceneId===active.id&&(!tourActive||tourActive.id===active.id)?flightDraw.kind:undefined} onFlightDraw={finishFlightZone} showZones={editingFlightZones} photoGrade={(tourActive??active)?.grade??null} maskDraft={maskDraw&&maskDraw.id===selectedId?maskDraw.points:undefined} onMaskClick={maskDraw&&maskDraw.id===selectedId?(yaw,pitch)=>setMaskDraw(d=>d&&{...d,points:[...d.points,[yaw,pitch]]}):undefined} sphereImage={sphereImage} sphereNames={sphereNames} scene={renderScene??active} icons={project.icons} mode={mode} preview={preview} autoNavigation={autoNavigation&&!preview} night={nightActive} nightTexture={nightTexture} stagingTexture={preview&&staging?.sceneId===active.id?active.stagingViews?.[staging.id]:undefined} onCreate={autoNavigation&&mode==='navigation'?(y,p)=>{if(guide?.phase==='back')setStatus('Étape retour : tourne la vue puis clique sur « Valider le retour ».');else if(splitAuto)placeSplitArrow(y,p,true);else openAutoGallery(y,p);}:newPoint} turn={turnRequest} onPick={selectPointForEditing} arrival={active&&nextArrivalRef.current?.sceneId===active.id?nextArrivalRef.current:null} onNavigate={(id,via)=>{if(via&&active){goThroughArrow(via,active.id);return;}if(!visibleIds.has(id))return;selectScene(id);}} onInfo={h=>{setFrame(null);if(hasPointGallery(h)){setInfo(null);setPointGalleryId(h.id);return;}setInfoLanguage(activeLanguages[0]??'fr');setInfo(h);}} onLink={openLinkInTour} onImage={(h,from)=>{setInfo(null);setFrame(null);if(h.pdf){setImageZoom(null);setPointPdfModal({pdf:h.pdf,title:h.title});return;}setZoomFrom(from??null);setImageZoom(h);}} onVideo={(h,from)=>{setZoomFrom(from??null);setVideoZoom(h);setInfo(null);setFrame(null);}} selectedId={selectedId}
            onWorldFrameChange={(id,corners,center)=>patchScene(sc=>({...sc,hotspots:sc.hotspots.map(h=>h.id===id?
              {...h,frameSphericalCorners:corners,yaw:center?.yaw??h.yaw,pitch:center?.pitch??h.pitch}:h)}))}
            onSceneError={id=>{if(visibleIds.has(id))selectScene(id);setStatus('Impossible de charger ce panorama.');}}
            onMarkerMove={moveHotspot} onRemoveNavigation={removeAutoNavigationArrow} onAssetDrop={dropIcon}
            onCameraChange={(yaw,pitch,zoom)=>{cameraRef.current={sceneId:activeId,yaw,pitch,zoom};}}/>:<div className={'empty'+(!currentSpace?' nv-immersive-welcome':'')}>
            {currentSpace&&<div className="empty-icon">◎</div>}
            {currentSpace&&<h1>Cet espace est vide</h1>}
            {currentSpace&&<p>Sélectionne les panoramas de la visite principale à inclure dans cet espace.</p>}
            <button className="primary" onClick={()=>currentSpace?setSpaceManagerOpen(true):project.preparationComplete?upload.current?.click():setAiAssistantOpen(true)}>
              {currentSpace?'Choisir les panoramas':project.preparationComplete?'Importer les panoramas':'Créer une visite'}
            </button>
          </div>}
          {!preview&&navigationDraft&&visibleScenes.some(sc=>sc.id===navigationDraft.targetId)&&
            <section className="nv-direction-preview" role="dialog" aria-modal="true" aria-label="Valider la direction de la destination">
              {visibleScenes.filter(sc=>sc.id===navigationDraft.targetId).map(sc=>
                <div className="nv-direction-preview-inner" key={sc.id}>
                  <div className="nv-direction-preview-head">
                    <div><small>DESTINATION 360°</small><strong>{sc.name}</strong></div>
                    <button type="button" onClick={()=>autoNavigation?stopAutoNavigation():(setNavigationDraft(null),setDestinationEditId(null))} aria-label={autoNavigation?"Quitter Auto":"Annuler la destination"} title={autoNavigation?"Quitter le mode Auto":"Annuler"}><XMark/></button>
                  </div>
                  <div className="nv-direction-preview-viewer nv-targeted-preview">
                    <FullscreenGalleryHoverPreview scene={sc} thumb={sceneThumbs[sc.id]}
                      onOrientation={view=>{galleryOrientationRef.current[sc.id]=view;}}/>
                    <div className="nv-target-center" aria-hidden="true"><span/><span/><i/></div>
                  </div>
                  <p>Oriente l'arrivée avec le viseur, puis valide. {autoNavigation?'Tu passeras directement au panorama suivant pour créer la prochaine flèche.':'La flèche garde sa position dans le panorama de départ.'}</p>
                  <div className="nv-direction-preview-actions">
                    <button type="button" className="nv-direction-confirm" onClick={()=>confirmNavigationDirection()}>✓ Valider la direction</button>
                    <button type="button" onClick={()=>autoNavigation?stopAutoNavigation():(setNavigationDraft(null),setDestinationEditId(null))}>{autoNavigation?'Quitter Auto':'Annuler'}</button>
                  </div>
                </div>)}
            </section>}
          {preview&&!desktopPreview&&active&&viaFrom&&!viaFrom.excluded&&arrivedVia?.sceneId===active.id&&<button type="button" className="nv-preview-back" onClick={()=>selectScene(viaFrom.id)} aria-label={cleanNavigationTitle('Retour vers '+viaFrom.name,viaFrom.name)} title={cleanNavigationTitle('Retour vers '+viaFrom.name,viaFrom.name)}>↩ <span>{visitorSceneName(viaFrom.name,'Retour')}</span></button>}
          {autoNavigation&&!preview&&guide?.phase==='back'&&<div className="nv-guide-banner" role="status">
            <span>↩ <b>Retour</b> · fais un demi-tour (180°), ajuste la vue si besoin, puis valide.</span>
            <button type="button" className="nv-guide-ok" onClick={guidedBack}>✓ Valider le retour</button>
            <button type="button" onClick={guidedSkipBack}>Passer</button>
          </div>}
          {autoNavigation&&!preview&&!splitAuto&&guide?.phase==='forward'&&<div className="nv-guide-banner is-forward" role="status">
            <span>➜ <b>Aller</b> · vise avec la cible puis clique sur + : ouvre directement le panorama suivant.</span>
          </div>}
          {((autoNavigation&&!preview)||(creationFullscreen&&showArrivalCrosshair&&!preview))&&
            <div className={'nv-arrival-crosshair'+(autoNavigation?' nv-auto-crosshair':'')} aria-label="Cible centrale du panorama de départ">
              <span className="nv-cross-h"/><span className="nv-cross-v"/><span className="nv-cross-dot"/>
              {autoNavigation&&guide?.phase!=='back'&&!fullscreenGalleryOpen&&!classicDestinationOpen&&!navigationDraft&&mode==='navigation'&&
                <button type="button" className="nv-auto-crosshair-place nv-no-fx" aria-label="Placer la flèche sur la cible au centre"
                  title="Placer la flèche ici et passer au suivant"
                  onPointerDown={e=>e.stopPropagation()}
                  onClick={e=>{
                    e.preventDefault();e.stopPropagation();
                    if(!active)return;
                    const v=cameraRef.current;
                    const sy=v.sceneId===active.id?v.yaw:(active.arrivalYaw??0);
                    const sp=v.sceneId===active.id?v.pitch:(active.arrivalPitch??0);
                    if(splitAuto)placeSplitArrow(sy,sp,true);
                    else guidedForward(sy,sp);
                  }}>
                  <span aria-hidden="true">+</span>
                </button>}
            </div>}
          </div>
          {splitAuto&&splitTarget&&<div className="nv-split-pane nv-split-right" key={splitTarget.id}>
            <FullscreenGalleryHoverPreview scene={splitTarget} thumb={sceneThumbs[splitTarget.id]}
              onOrientation={view=>{galleryOrientationRef.current[splitTarget.id]=view;}}/>
            <div className="nv-target-center" aria-hidden="true"><span/><span/><i/></div>
            <div className="nv-split-head">
              <span className="nv-split-badge">2. ARRIVÉE · {splitTarget.name}</span>
              <div className="nv-split-controls">
                <button type="button" onClick={()=>cycleSplitTarget(-1)} title="Panorama précédent" aria-label="Panorama précédent">‹</button>
                <select aria-label="Panorama de destination" value={splitTarget.id} onChange={e=>setSplitTargetId(e.target.value)}>
                  {visibleScenes.filter(sc=>sc.id!==active.id).map(sc=><option key={sc.id} value={sc.id}>{displaySceneName(sc.name)}</option>)}
                </select>
                <button type="button" onClick={()=>cycleSplitTarget(1)} title="Panorama suivant" aria-label="Panorama suivant">›</button>
                <button type="button" className={'nv-split-return'+(autoReturn?' is-on':'')} aria-pressed={autoReturn}
                  title="Créer automatiquement la flèche de retour à 180° dans le panorama d’arrivée"
                  onClick={()=>setAutoReturn(!autoReturn)}>⇄ Retour 180° {autoReturn?'ON':'OFF'}</button>
              </div>
            </div>
          </div>}
          {splitAuto&&splitTarget&&<div className="nv-split-bar">
            <button type="button" className="nv-split-go" onClick={()=>{
              const v=cameraRef.current;
              placeSplitArrow(v.sceneId===active.id?v.yaw:(active.arrivalYaw??0),v.sceneId===active.id?v.pitch:(active.arrivalPitch??0),true);
            }}>✓ Poser la flèche &amp; Passer au suivant →</button>
            <button type="button" className="nv-split-stay" title="Pose la flèche sans changer de panorama (pour poser plusieurs portes dans la même pièce)" onClick={()=>{
              const v=cameraRef.current;
              placeSplitArrow(v.sceneId===active.id?v.yaw:(active.arrivalYaw??0),v.sceneId===active.id?v.pitch:(active.arrivalPitch??0),false);
            }}>+ Poser ici</button>
            <button type="button" className="nv-split-quit" onClick={stopAutoNavigation}>✕ Quitter</button>
          </div>}
          {creationFullscreen&&mediaPickerEl()}
          {active&&!preview&&!splitAuto&&creationFullscreen&&<button type="button"
            className={'nv-panorama-settings-toggle'+(creationFullscreen?' is-fullscreen':'')}
            aria-label="Réglages du panorama" title="Réglages du panorama : vue d’arrivée, nom, jour/nuit et musique"
            aria-expanded={creationFullscreen?fullscreenToolsOpen&&fullscreenToolsTab==='scene':!rightHidden&&panel==='points'&&!selectedId}
            aria-controls={creationFullscreen?'nv-fullscreen-tools':'nv-panorama-inspector'}
            onClick={togglePanoramaSettings}>
            <Menu size={20}/><span>Réglages</span>
          </button>}
          {creationFullscreen&&!desktopPreview&&<small className="nv-build-stamp" title="Date et heure de compilation de cette version">Build {new Date(__NV_BUILD_TIME__).toLocaleString('fr-FR',{timeZone:'Europe/Paris',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'})}</small>}
          {preview&&active&&active.kind!=='video360'&&<StagingPicker key={active.id} views={active.stagingViews} current={staging?.sceneId===active.id?staging.id:undefined} belowNight={!!nightTexture} night={nightActive} lang={visitorLang} choose={async(id)=>{
            setNightSceneId(null);setStaging(id?{sceneId:active.id,id}:undefined);return true;
          }}/>}
          {!preview&&active&&project.barStyle.planHautDroite===true&&getFloorPlans(project).some(plan=>!!plan.imageDataUrl)&&
            <button type="button" className="tour-plan-pill nv-plan-palette-button nv-editor-plan-palette nv-no-fx"
              aria-label="Modifier le bouton Plan" title="Modifier le bouton Plan"
              style={planButtonVars(effectiveBar,project.bottomBar.find(item=>item.type==='plan')?.buttonColors)}
              onClick={()=>{
                setMode(null);setPanel('plan');setRightHidden(false);
                requestAnimationFrame(()=>{const panel=document.getElementById('nv-plan-button-appearance');panel?.scrollIntoView({block:'nearest'});panel?.focus({preventScroll:true});});
              }}><MapIcon size={19} aria-hidden="true"/><span>Plan</span></button>}
          {nightTexture&&active?.comparison&&<PanoramaComparisonControl settings={active.comparison} after={nightActive} lang={visitorLang}
            onChange={after=>{setStaging(undefined);setNightSceneId(after?active.id:null);}}
            onEdit={preview?undefined:()=>{setMode(null);setPanel('panoramas');setPanoSection('daynight');setRightHidden(false);setComparisonFocus(n=>n+1);}}/>}
          {nightTexture&&active&&legacyComparison(active)&&<button type="button" className="nv-pair-toggle" aria-pressed={nightActive} onClick={()=>{setNightSceneId(nightActive?null:active.id);if(!preview){setComparisonFocus(v=>v+1);setPanoSection('daynight');setPanel('panoramas');setRightHidden(false);}}}>{nightActive?(active.pairBackLabel?.trim()||'Avant'):(active.pairToLabel?.trim()||'Après')}</button>}
          {nightTexture&&!active?.comparison&&!legacyComparison(active??undefined)&&<div className="nv-daynight-switch" role="group" aria-label="Mode jour et nuit">
            <button type="button" className={!nightActive?'is-active':''} aria-pressed={!nightActive} onClick={()=>setNightSceneId(null)}>☀ <span>Jour</span></button>
            <button type="button" className={nightActive?'is-active':''} aria-pressed={nightActive} onClick={()=>setNightSceneId(activeId)}>☾ <span>Nuit</span></button>
          </div>}
          {active && creationFullscreen && !desktopPreview && !fullscreenToolsOpen && <button type="button" className={'nv-command-drawer-handle'+(fullscreenCommandDrawerOpen?' is-open':'')}
            onClick={()=>{setFullscreenCommandDrawerOpen(open=>!open);setFullscreenToolsOpen(false);setFullscreenGalleryOpen(false);setHoveredGallerySceneId(null);}}
            aria-expanded={fullscreenCommandDrawerOpen} aria-controls="nv-fullscreen-command-drawer"
            aria-label={fullscreenCommandDrawerOpen?'Masquer les commandes':'Afficher les commandes'}>
            <PanelRightClose size={19}/> <span>{fullscreenCommandDrawerOpen?'Masquer':'Commandes'}</span>
          </button>}
          {active && creationFullscreen && !desktopPreview && fullscreenCommandDrawerOpen && !fullscreenToolsOpen && <div id="nv-fullscreen-command-drawer" className="nv-command-drawer" aria-label="Commandes de création">
            <div className="nv-command-drawer-heading"><strong>{fullscreenGalleryOpen?'Galerie':'Commandes'}</strong><button type="button" onClick={()=>setFullscreenCommandDrawerOpen(false)} aria-label="Fermer le tiroir"><XMark/></button></div>
            {fullscreenGalleryOpen?null:<><div className="nv-creation-fullscreen-controls" role="toolbar" aria-label="Commandes du plein écran de création">
            <span className="nv-fullscreen-scene-name" title={displaySceneName(active.name)}>{displaySceneName(active.name)}</span>
            <button type="button" className={'nv-fullscreen-gallery-toggle'+(fullscreenGalleryOpen?' is-active':'')}
              aria-expanded={fullscreenGalleryOpen} aria-controls="nv-fullscreen-gallery"
              onClick={()=>{setDestinationEditId(null);setFullscreenSelectedDestinationId(null);setFullscreenGalleryOpen(true);setHoveredGallerySceneId(null);setMode(null);setFullscreenToolsOpen(false);}}
              title="Choisir un panorama dans la galerie">
              <Images size={16}/> Galerie <span className="nv-fullscreen-gallery-count">{visibleScenes.length}</span>
            </button>
            {!preview&&<button type="button"
              className={'nv-fullscreen-auto'+(autoNavigation?' is-active':'')}
              aria-pressed={autoNavigation}
              title={autoNavigation?'Terminer le parcours Auto':'Lancer la création automatique panorama par panorama'}
              onClick={()=>{
                toggleAutoNavigation();
                setFullscreenCommandDrawerOpen(false);
                setFullscreenGalleryOpen(false);
                setFullscreenToolsOpen(false);
              }}>
              ↪ {autoNavigation?'Terminer Auto':'Auto'}
            </button>}
            <button type="button" className={!preview?'nv-fullscreen-mode is-active':'nv-fullscreen-mode'}
              onClick={()=>{setPreview(false);setIntroVisible(false);}} title="Retoucher les éléments 360°">
              <Edit3 size={16}/> Éditer
            </button>
            <button type="button" className={preview?'nv-fullscreen-mode is-active':'nv-fullscreen-mode'}
              onClick={()=>{setPreview(true);setMode(null);setSelectedId('');setIntroVisible(false);}}
              title="Voir la création sans poignées d'édition">
              <Eye size={16}/> Voir
            </button>
            <button type="button" className="nv-fullscreen-save" onClick={()=>void manualSave()}
              disabled={!ready||savingManually||!!lock} title="Enregistrer la visite sans quitter le plein écran">
              <Save size={16}/> {savingManually?'Sauvegarde…':'Enregistrer'}
            </button>
            {!preview&&<button type="button" className={'nv-fullscreen-tools-toggle'+(fullscreenToolsOpen?' is-active':'')}
              title="Ouvrir les réglages, la bibliothèque d’icônes et la barre du bas"
              aria-expanded={fullscreenToolsOpen} aria-controls="nv-fullscreen-tools"
              onClick={()=>{setFullscreenToolsOpen(v=>!v);setFullscreenCommandDrawerOpen(false);setFullscreenGalleryOpen(false);}}>
              <PanelRightClose size={16}/> Outils
            </button>}
            <button type="button" className="nv-creation-fullscreen-exit"
              onClick={()=>void toggleCreationFullscreen()} title="Revenir à NovaVisio Studio" aria-label="Quitter le plein écran de création">
              <Minimize2 size={17}/> Quitter
            </button>
          </div>
            {!preview&&<div className="nv-creation-fullscreen-palette" role="toolbar" aria-label="Ajouter des éléments dans la création">
              {([
                ['navigation','➜ Navigation'],['information','ⓘ Information'],['lien','↗ Lien'],
                ['image','▣ Photo'],['video','▶ Vidéo']
              ] as const).map(([type,label])=>(
                <button key={type} type="button" className={'nv-fullscreen-tool'+(mode===type?' is-active':'')}
                  onClick={()=>{setMode(mode===type?null:type);setSelectedId('');setFullscreenCommandDrawerOpen(false);}}
                  title={'Ajouter : '+label}>{label}</button>
              ))}
              {mode&&<button type="button" className="nv-fullscreen-tool nv-fullscreen-cancel" onClick={()=>setMode(null)}>Annuler</button>}
            </div>}</>}
            {fullscreenGalleryOpen&&<section id="nv-fullscreen-gallery" className="nv-drawer-gallery" aria-label="Galerie des panoramas">
            <header className="nv-fullscreen-gallery-header">
              <div><small>{currentSpace?.name??project.name}</small><strong>Galerie des panoramas</strong></div>
              <button type="button" className="nv-gallery-back" onClick={()=>{setFullscreenGalleryOpen(false);setHoveredGallerySceneId(null);setFullscreenSelectedDestinationId(null);}}
                aria-label="Retour au menu des commandes">← Retour</button>
            </header>
            <div className="nv-fullscreen-gallery-nav">
              <button type="button" onClick={()=>stepFullscreenScene(-1)} title="Panorama précédent">
                <ChevronLeft size={16}/> Précédent
              </button>
              <button type="button" onClick={()=>stepFullscreenScene(1)} title="Panorama suivant">
                Suivant <ChevronRight size={16}/>
              </button>
            </div>

            <div className="nv-quick-link-mode" hidden>
              <button type="button" className={quickLinkMode?'is-active':''} aria-pressed={quickLinkMode} onClick={()=>setQuickLinkMode(v=>!v)}>
                ➜ {quickLinkMode?'Création de flèches activée':'Activer création de flèches'}
              </button>
              <small>{quickLinkMode?'Choisis une destination, vise avec la croix, puis valide. Les icônes du projet seront utilisées.':'Choisis un panorama pour l’ouvrir sans créer de flèche.'}</small>
            </div>
            <div className="nv-gallery-layout-choice" role="group" aria-label="Affichage des panoramas"><button type="button" className={fullscreenGalleryLayout==='grid'?'is-active':''} onClick={()=>setFullscreenGalleryLayout('grid')}>▦ Grille</button><button type="button" className={fullscreenGalleryLayout==='list'?'is-active':''} onClick={()=>setFullscreenGalleryLayout('list')}>☷ Liste</button></div>
            <div className={'nv-fullscreen-gallery-list nv-gallery-layout-'+fullscreenGalleryLayout}>
              {visibleScenes.map((scene,index)=><button type="button" key={scene.id}
                className={'nv-fullscreen-gallery-scene'+(scene.id===activeId?' is-active':'')+(scene.id===fullscreenSelectedDestinationId?' is-selected-destination':'')}
                onMouseEnter={()=>scheduleGalleryHover(scene.id)}
                onMouseLeave={()=>dismissGalleryHover()}
                onFocus={()=>scheduleGalleryHover(scene.id)}
                onBlur={()=>dismissGalleryHover()}
                onClick={()=>{if(scene.id!==activeId){setFullscreenSelectedDestinationId(scene.id);setHoveredGallerySceneId(scene.id);}}}
                aria-pressed={scene.id===fullscreenSelectedDestinationId}
                aria-current={scene.id===activeId?'true':undefined}>
                {sceneThumbs[scene.id]?<img alt="" draggable={false} src={sceneThumbs[scene.id]} decoding="async"/>:
                  <span className="nv-fullscreen-gallery-placeholder">◎</span>}{todoPin(scene.id)}
                <span className="nv-fullscreen-gallery-scene-details">
                  <strong>{displaySceneName(scene.name)}</strong>
                  <small>Panorama {index+1}{scene.id===activeId?' · En cours':''}</small>
                  {scene.id===fullscreenSelectedDestinationId?<em>✓ Destination sélectionnée</em>:scene.id!==activeId?<em>⊕ Orienter la destination</em>:null}
                  {scene.arrivalYaw!==undefined&&<em>✓ Vue d'arrivée définie</em>}
                </span>
              </button>)}
            </div>
            <footer className="nv-fullscreen-gallery-footer">
              {visibleScenes.length} panorama{visibleScenes.length>1?'s':''} dans cet espace
            </footer>
            </section>}
            {!fullscreenGalleryOpen&&<div className="nv-drawer-arrival-action">
              <button type="button" className="nv-arrival-aim-toggle" onClick={()=>{setShowArrivalCrosshair(v=>!v);setFullscreenCommandDrawerOpen(false);}} aria-pressed={showArrivalCrosshair}>⊕ {showArrivalCrosshair?'Masquer le viseur':'Afficher le viseur'}</button>
              <button type="button" className="nv-drawer-arrival-save" onClick={()=>{saveArrivalView();setShowArrivalCrosshair(false);}}
                title="Définir l'orientation et le zoom d'arrivée de ce panorama">
                <Eye size={17}/> Définir la vue actuelle
              </button>
              {active.arrivalYaw!==undefined?
                <small className="nv-drawer-arrival-current">✓ Vue définie · {Math.round(active.arrivalYaw*180/Math.PI)}° · zoom {Math.round(active.arrivalZoom??60)} %</small>:
                <small className="nv-drawer-arrival-current">Oriente la vue et règle le zoom avant de cliquer.</small>}
              <small className="nv-drawer-arrival-note">Vue d'arrivée par défaut depuis la galerie et les flèches sans vue spécifique. Enregistre ensuite le projet avec la disquette.</small>
            </div>}

          </div>}
          {active&&creationFullscreen&&!preview&&fullscreenToolsOpen&&
            <aside id="nv-fullscreen-tools" className="nv-fullscreen-tools-panel" aria-label="Réglages en plein écran">
              <div className="nv-fullscreen-tools-head">
                <div><small>NOVAVISIO STUDIO</small><strong>Réglages rapides</strong></div>
                <button type="button" aria-label="Fermer les réglages" onClick={()=>setFullscreenToolsOpen(false)}><XMark/></button>
              </div>
              <div className="nv-fullscreen-tools-tabs" role="tablist">
                <button type="button" className={fullscreenToolsTab==='point'?'is-active':''}
                  onClick={()=>setFullscreenToolsTab('point')}>Points</button>
                <button type="button" className={fullscreenToolsTab==='bar'?'is-active':''}
                  onClick={()=>setFullscreenToolsTab('bar')}>Barre</button>
                <button type="button" className={fullscreenToolsTab==='scene'?'is-active':''}
                  onClick={()=>setFullscreenToolsTab('scene')}>Scène</button>
              </div>
              <div className="nv-fullscreen-tools-body">
                {fullscreenToolsTab==='point'&&<>
                  <div className="nv-quick-section-title">Points de ce panorama</div>
                  <div className="nv-quick-point-list">
                    {active.hotspots.map(h=><button type="button" key={h.id}
                      className={selectedId===h.id?'is-active':''}
                      onClick={()=>selectPointForEditing(h.id)}>
                      <span>{h.type==='navigation'?'➜':h.type==='image'?'▣':h.type==='video'?'▶':h.type==='lien'?'↗':'ⓘ'}</span>
                      <strong>{h.title||'Sans titre'}</strong>
                    </button>)}
                    {!active.hotspots.length&&<p className="nv-quick-hint">Ajoute un élément depuis la barre supérieure, puis clique dans le panorama.</p>}
                  </div>
                  {selected?<div className="nv-quick-fields">
                    <PointNameField value={selected.title} {...(selected.type==='navigation'?{total:navigationPointCount,onApplyAll:()=>applyPointNameToAll(selected.title,'navigation')}:{})} onChange={title=>patchPoint({title})}/>
                    <InspectorSection title="Effets interactifs" initiallyOpen><InteractiveEffectsPanel key={selected.id} point={selected} onPatchPoint={patchPoint} onChange={interactiveEffect=>patchPoint({interactiveEffect})} onApplyAll={interactiveEffect=>{const type=selected.type;setProject(p=>({...p,scenes:p.scenes.map(sc=>({...sc,hotspots:sc.hotspots.map(h=>h.type===type?{...h,interactiveEffect}:h)}))}));setStatus('Effet appliqué aux points du même type');}}/></InspectorSection>
              {navigationEditor()}
                    {selected.type==='navigation'&&<>
                      <label>Aller vers</label>
                      <button type="button" className="nv-quick-destination-picker" aria-expanded={navigationPickerOpen}
                        aria-controls="nv-navigation-gallery-picker"
                        onClick={()=>{setNavigationPickerOpen(v=>!v);setNavigationPickerHover(null);setNavigationPickerPreviewId(null);setFullscreenCommandDrawerOpen(false);setFullscreenGalleryOpen(false);}}>
                        <Images size={16}/>
                        <span>{project.scenes.find(sc=>sc.id===selected.target)?.name??'Choisir un panorama dans la galerie'}</span>
                        <ChevronRight size={16}/>
                      </button>
                      <small className="nv-quick-hint">Sélectionne la destination dans la galerie visuelle à gauche. La scène en cours reste ouverte.</small>
                      <button type="button" className="tool" disabled={!selected.target||!visibleIds.has(selected.target)}
                        onClick={()=>{if(active&&selected.target)goThroughArrow(selected,active.id);}}>
                        ➜ Tester la navigation
                      </button>
                      <button type="button" className="nv-quick-primary" disabled={!selected.target||!visibleIds.has(selected.target)}
                        onClick={()=>reverseNavigation(selected)}>
                        ↩ {project.scenes.find(sc=>sc.id===selected.target)?.hotspots.some(h=>h.type==='navigation'&&h.target===activeId)
                          ?'Ouvrir le retour existant':'Créer le retour (facultatif)'}
                      </button>
                      <small className="nv-quick-hint">Aucun retour n’est créé automatiquement. Clique ici uniquement si tu souhaites ajouter un retour.</small>
                    </>}
                    {(selected.type==='lien'||selected.type==='information')&&<>
                      <label>Adresse / lien
                        <input type="url" placeholder="https://…" value={selected.url??''} onChange={e=>patchPoint({url:e.target.value})}/>
                      </label>
                      <button type="button" className="import" onClick={()=>setInformationEdit({sceneId:activeId,pointId:selected.id})}>Rédiger le texte et choisir la police</button>
                  <label>Texte affiché
                        <textarea rows={3} value={selected.text} onChange={e=>patchPoint({text:e.target.value})}/>
                      </label>
                    </>}
                    {selected.type==='information'&&<>
                      <button type="button" onClick={()=>setInformationEdit({sceneId:activeId,pointId:selected.id})}>Rédiger l’information</button>
                      <label className="nv-quick-upload">▣ {selected.imageDataUrl?'Remplacer la photo du popup':'Importer une photo pour popup'}
                        <input type="file" accept="image/*,.heic,.heif"
                          onChange={e=>{void addFrameImage(e.target.files?.[0]);e.currentTarget.value='';}}/>
                      </label>
                      {selected.imageDataUrl&&<>
                        <PhotoFramePicker value={selected.imageFrameStyle} onChange={imageFrameStyle=>patchPoint({imageFrameStyle})}/>
                        <img className="photo-preview-uploaded" src={selected.imageDataUrl} alt="Photo du popup"/>
                        <label className="nv-quick-check"><input type="checkbox" checked={selected.fadeOnClick!==false}
                          onChange={e=>patchPoint({fadeOnClick:e.target.checked})}/> Animation de fondu au clic</label>
                        <button type="button" className="nv-quick-primary" onClick={()=>{setZoomFrom(null);setImageZoom(selected);}}>
                          <Eye size={15}/> Tester le popup photo
                        </button>
                        <button type="button" className="tool" onClick={()=>patchPoint({imageDataUrl:undefined})}>Retirer la photo</button>
                      </>}
                      <p className="nv-quick-hint">Dans la visite classique, un clic sur l’icône Information ouvre cette photo en grand.</p>
                    </>}
                    {selected.type==='image'&&<>
                      <MediaDisplayControl hotspot={selected} onChange={patchPoint}/>
                {frameLoupe(selected)}
                {isPopupMedia(selected)&&popupIconSettings(selected,selected.type)}
                {isPopupMedia(selected)&&iconSizeControl()}
                {isPopupMedia(selected)&&applyAllButton()}
                      <PhotoFramePicker value={selected.imageFrameStyle} onChange={imageFrameStyle=>patchPoint({imageFrameStyle})}/>
                      <label className="nv-quick-upload">▣ {selected.imageDataUrl?'Remplacer la photo':'Ajouter une photo'}
                        <input type="file" accept="image/*,.heic,.heif"
                          onChange={e=>{void addFrameImage(e.target.files?.[0]);e.currentTarget.value='';}}/>
                      </label>
                      {pointPdfSettings(selected)}
                      <label className="nv-quick-check"><input type="checkbox" checked={selected.fadeOnClick!==false}
                        onChange={e=>patchPoint({fadeOnClick:e.target.checked})}/> Agrandir en fondu au clic</label>
                      {!isPopupMedia(selected)&&<ImmersiveZoomSettingsPanel hotspot={selected} onChange={patchPoint} onApply={(settings,scope)=>{setProject(p=>({...p,scenes:p.scenes.map(sc=>scope==='scene'&&sc.id!==activeId?sc:{...sc,hotspots:sc.hotspots.map(h=>h.type==='image'&&h.mediaDisplay!=='popup'?{...h,immersiveZoom:{...settings}}:h)})}));setStatus(scope==='scene'?'Zoom immersif appliqué aux images du panorama':'Zoom immersif appliqué aux images de la visite');}} onTest={()=>{setPreview(true);setStatus('Clique sur l’image dans le panorama pour tester le zoom immersif 3D.');}}/>}
                      <ImageLinkSettings hotspot={selected} onChange={patchPoint}/>
                       {!isPopupMedia(selected)&&<label className="nv-quick-check"><input type="checkbox" checked={selected.imageBounce!==false}
                        onChange={e=>patchPoint({imageBounce:e.target.checked})}/> Rebond de cette image en aperçu</label>}
                      {!isPopupMedia(selected)&&<label className="nv-quick-check">Signal de clic (cadre doré)
                        <select value={frameSignalFor(selected)} onChange={e=>patchPoint({frameSignalStyle:e.target.value as 'gold'|'soft'|'pulse'|'none',frameHalo:e.target.value!=='none',interactiveEffect:undefined})}>
                          <option value="gold">Contour doré fin</option>
                          <option value="soft">Halo discret</option>
                          <option value="pulse">Pulsation légère</option>
                          <option value="none">Aucun (sans cadre)</option>
                        </select>
                      </label>}
                      {(selected.imageDataUrl||selected.imageUrl)&&<button type="button" className="nv-quick-primary"
                        onClick={()=>{setZoomFrom(null);setImageZoom(selected);}}>
                        <Eye size={15}/> Tester le popup photo
                      </button>}
                      {(selected.imageDataUrl||selected.imageUrl)&&<button type="button" className="tool" onClick={()=>{patchPoint({imageDataUrl:undefined,imageUrl:undefined});setStatus('Photo retirée du point.');}}>Retirer la photo</button>}
                      {!isPopupMedia(selected)&&<p className="nv-quick-hint">Déplace les quatre petites poignées sur le panorama pour adapter la photo.</p>}
                    </>}
                    {selected.type==='video'&&<>
                      <MediaDisplayControl hotspot={selected} onChange={patchPoint}/>
                {frameLoupe(selected)}
                {isPopupMedia(selected)&&popupIconSettings(selected,selected.type)}
                {isPopupMedia(selected)&&iconSizeControl()}
                {isPopupMedia(selected)&&applyAllButton()}
                      <label>URL de la vidéo
                        <input type="url" placeholder="https://…/video.mp4" value={selected.videoUrl??''}
                          onChange={e=>patchPoint({videoUrl:e.target.value,videoDataUrl:undefined})}/>
                      </label>
                      <label className="nv-quick-upload">▶ Importer une vidéo
                        <input type="file" accept={VIDEO_FILE_ACCEPT} onChange={e=>{
                          void addVideo(e.target.files?.[0]);e.currentTarget.value='';
                        }}/>
                      </label>
                      {!isPopupMedia(selected)&&<label>Format de la vidéo incrustée<select value={selected.videoFrameFit??'cover'} onChange={e=>patchPoint({videoFrameFit:e.target.value as 'cover'|'contain'|'stretch'})}><option value="cover">Remplir sans déformer (par défaut)</option><option value="contain">Respecter le format original (bandes noires)</option><option value="stretch">Étirer aux quatre coins</option></select><small>Les quatre coins et le contour de découpe restent inchangés.</small></label>}
                      {!isPopupMedia(selected)&&<label className="nv-quick-check"><input type="checkbox" checked={selected.videoAutoplay!==false}
                        onChange={e=>patchPoint({videoAutoplay:e.target.checked})}/> Lecture automatique</label>}
                      <label className="nv-quick-check"><input type="checkbox" checked={selected.videoLoop!==false}
                        onChange={e=>patchPoint({videoLoop:e.target.checked})}/> Boucle</label>
                      <ImageLinkSettings hotspot={selected} onChange={patchPoint}/>
                      {!isPopupMedia(selected)&&<label className="nv-quick-check"><input type="checkbox" checked={selected.videoOpenFullscreen!==false}
                        onChange={e=>patchPoint({videoOpenFullscreen:e.target.checked})}/> Agrandir au clic</label>}
                      <label className="nv-quick-check"><input type="checkbox" checked={selected.videoMasterSound!==false} onChange={e=>patchPoint({videoMasterSound:e.target.checked})}/> 🔊 Son de la télé prioritaire (la musique s'efface)</label>
                      {!isPopupMedia(selected)&&<label className="nv-quick-check">Signal de clic
                        <select value={frameSignalFor(selected)} onChange={e=>patchPoint({frameSignalStyle:e.target.value as 'gold'|'soft'|'pulse'|'none',frameHalo:e.target.value!=='none',interactiveEffect:undefined})}>
                          <option value="gold">Contour doré fin</option>
                          <option value="soft">Halo discret</option>
                          <option value="pulse">Pulsation légère</option>
                          <option value="none">Aucun</option>
                        </select>
                      </label>}
                    </>}
                    {selected.type!=='image'&&selected.type!=='video'&&<>
                      {generalLibraryBlock({sceneId:activeId,pointId:selected.id},'à ce point')}
                      {fullscreenIconSetPicker(
                        {...selected,size:selected.iconSize??28},
                        set=>patchPoint({iconId:set.iconId,hoverIconId:set.hoverIconId,
                          pressedIconId:set.pressedIconId,iconSize:set.size})
                      )}
                    </>}
                    <details className="nv-quick-icon-advanced">
                      <summary>Personnaliser les PNG séparément</summary>
                    {(['iconId','hoverIconId','pressedIconId'] as const).map((field,index)=>
                      <div key={field} className="nv-quick-icon-field">
                        <strong>{['Normale','Survol','Clic'][index]}</strong>
                        <div className="nv-quick-icon-grid">
                          <button type="button" className={!selected[field]?'is-active':''}
                            title="Icône par défaut" onClick={()=>patchPoint({[field]:undefined})}>◎</button>
                          {project.icons.map(icon=><button type="button" key={icon.id}
                            className={selected[field]===icon.id?'is-active':''}
                            title={icon.name} onClick={()=>patchPoint({[field]:icon.id})}>
                            <img src={icon.dataUrl} alt={icon.name}/>
                          </button>)}
                        </div>
                        <label className="nv-quick-upload-small">＋ Importer un PNG
                          <input type="file" accept="image/png,image/jpeg,image/webp,image/gif"
                            onChange={e=>{void uploadFullscreenIcon(e.target.files?.[0],field);e.currentTarget.value='';}}/>
                        </label>
                      </div>)}
                    </details>
                    <label>Taille de l’icône : {selected.iconSize??28} px
                      <input type="range" min="16" max="120" value={selected.iconSize??28}
                        onChange={e=>patchPoint({iconSize:Number(e.target.value)})}/>
                    </label>
                    <button type="button" className="nv-quick-delete" onClick={async ()=>{
                      if(!await confirmAsk('Supprimer ce point ?'))return;
                      patchScene(sc=>({...sc,hotspots:sc.hotspots.filter(h=>h.id!==selectedId)}));
                      dismissDeletedPoint(selectedId);
                    }}><Trash2 size={14}/> Supprimer ce point</button>
                  </div>:<p className="nv-quick-hint">Sélectionne un point dans la liste ou clique sur son icône dans le panorama pour modifier ses paramètres et ses PNG.</p>}
                  <div className="nv-fullscreen-gallery-arrival nv-quick-arrival">
                    <div className="nv-fullscreen-gallery-arrival-text">
                      <strong>Vue d’arrivée du panorama</strong>
                      <span>Oriente la caméra et règle le zoom, puis enregistre cette vue. Elle sera utilisée en arrivant ici depuis la galerie, une navigation normale ou l'export.</span>
                    </div>
                    <button type="button" onClick={saveArrivalView}>
                      <Eye size={15}/> Enregistrer la vue actuelle
                    </button>
                    {active.arrivalYaw!==undefined &&
                      <small className="nv-fullscreen-gallery-arrival-saved">
                        ✓ Vue définie · orientation {Math.round(active.arrivalYaw*180/Math.PI)}° · zoom {Math.round(active.arrivalZoom??60)} %
                      </small>}
                  </div>
                </>}
                {fullscreenToolsTab==='bar'&&<>
                  <div className="nv-quick-section-title">Boutons de la barre</div>
                  <div className="nv-quick-point-list">
                    {project.bottomBar.map(item=><button type="button" key={item.id}
                      className={selectedBarId===item.id?'is-active':''}
                      onClick={()=>{setSelectedBarId(item.id);setSelectedId('');setMode(null);}}>
                      <span><BarItemSymbol style={project.barStyle} item={item} icons={project.icons}/></span>
                      <strong>{item.title}</strong>
                    </button>)}
                  </div>
                  {selectedBar&&<div className="nv-quick-fields">
                    <label className="nv-context-rename"><span><Edit3 size={15}/> Nom du bouton</span>
                      <input value={selectedBar.title} onChange={e=>patchBar(selectedBar.type==='gallery'&&selectedBar.galleryTitle?{title:e.target.value,galleryTitle:undefined}:{title:e.target.value})}/>
                    </label>
                    {selectedBar.type==='gallery'&&<label>Titre affiché du panneau<input value={selectedBar.galleryTitle??''} placeholder={selectedBar.title||'Espaces et panoramas'} onChange={e=>patchBar({galleryTitle:e.target.value})}/></label>}
                    {selectedBar.type==='navigation'&&<label>Panorama de destination
                      <select value={selectedBar.target} onChange={e=>patchBar({target:e.target.value})}>
                        <option value="">Sélectionner…</option>
                        {visibleScenes.map(sc=><option key={sc.id} value={sc.id}>{sc.name}</option>)}
                      </select>
                    </label>}
                    {selectedBar.type==='navigation'&&destinationNameField(selectedBar.target)}
                    {(selectedBar.type==='lien'||selectedBar.type==='information')&&<label>Lien
                      <input value={barUrlHere(selectedBar)??''} placeholder="https://…" onChange={e=>setBarUrlHere(selectedBar,e.target.value)}/>
                    </label>}
                    {agentContactControls(selectedBar)}
                    {generalLibraryBlock({barId:selectedBar.id},'à ce bouton')}
                    {fullscreenIconSetPicker(
                      {...selectedBar,size:barIconSize(selectedBar)},
                      set=>patchBar({iconId:set.iconId,hoverIconId:set.hoverIconId,
                        pressedIconId:set.pressedIconId,iconSize:set.size,useCustomIcon:true})
                    )}
                    <details className="nv-quick-icon-advanced">
                      <summary>Personnaliser les PNG séparément</summary>
                    {(['iconId','hoverIconId','pressedIconId'] as const).map((field,index)=><div key={field} className="nv-quick-icon-field">
                      <strong>{['PNG normal','PNG survol','PNG clic'][index]}</strong>
                      <div className="nv-quick-icon-grid">
                        <button type="button" className={!selectedBar[field]?'is-active':''}
                          onClick={()=>patchBar({[field]:undefined})}>◎</button>
                        {project.icons.map(icon=><button type="button" key={icon.id} title={icon.name}
                          className={selectedBar[field]===icon.id?'is-active':''}
                          onClick={()=>patchBar({[field]:icon.id})}><img src={icon.dataUrl} alt={icon.name}/></button>)}
                      </div>
                      <label className="nv-quick-upload-small">＋ Importer un PNG
                        <input type="file" accept="image/png,image/jpeg,image/webp,image/gif"
                          onChange={e=>{void uploadFullscreenIcon(e.target.files?.[0],field);e.currentTarget.value='';}}/>
                      </label>
                    </div>)}
                    </details>
                    <label>Taille du bouton : {barIconSize(selectedBar)} px
                      <input type="range" min="20" max="72" value={barIconSize(selectedBar)}
                        onChange={e=>patchBar({iconSize:Number(e.target.value)})}/>
                    </label>
                  </div>}
                  <InspectorSection title="Dimensions de la barre"><><BarDimensions style={project.barStyle} onChange={changeBarStyle} size={project.bottomBar.length?Math.max(...project.bottomBar.map(barIconSize)):48} onSize={size=>setProject(p=>withBarSize(p,size))}/><label className="toggle-row"><input type="checkbox" checked={project.barIconTrim===true} onChange={e=>setProject(p=>({...p,barIconTrim:e.target.checked}))}/> Remplir les boutons : rogner les marges transparentes des icônes (toutes à la même taille)</label><label className="toggle-row"><input type="checkbox" checked={project.barStyle.boutonsRelief3D===true} onChange={e=>changeBarStyle({boutonsRelief3D:e.target.checked})}/> Boutons en relief 3D : ombre portée et reflet accentués sur les boutons ronds de la barre</label><label className="toggle-row"><input type="checkbox" checked={project.barStyle.barrePilule===true} onChange={e=>changeBarStyle({barrePilule:e.target.checked})}/> Barre pilule : barre du bas blanche en pilule, libellés sous les boutons, bouton actif rempli de la couleur du skin</label><label className="toggle-row"><input type="checkbox" checked={project.barStyle.planHautDroite===true} onChange={e=>changeBarStyle({planHautDroite:e.target.checked})}/> Bouton Plan centré en haut : le plan s’affiche en grand au clic et se referme au second clic</label></></InspectorSection>
                  <div className="nv-quick-section-title">Apparence de la barre</div>
                  <div className="nv-quick-colors">
                    {([
                      ['background','Fond'],
                      ['outline','Contour'],
                      ['button','Boutons'],
                      ['icon','Pictogrammes']
                    ] as const).map(([key,label])=><label key={key}>{label}
                      <input type="color" value={project.barStyle[key]} onChange={e=>changeBarStyle({[key]:e.target.value})}/>
                    </label>)}
                  </div>
                </>}
                {fullscreenToolsTab==='scene'&&<div className="nv-quick-fields">
                  <div className="nv-name-row"><label className="nv-name-main">Nom du panorama
                    <input value={active.name} onChange={e=>patchScene(sc=>({...sc,name:e.target.value}))}/>
                  </label>
                  <label className="nv-surface-field">Superficie de la pièce (m²)
                    <input type="number" min="0.01" max="100000" step="0.01" placeholder="Ex. 24,5"
                      value={active.surfaceM2??''}
                      onChange={e=>{const v=e.target.value,n=v===''?undefined:Number(v);if(n===undefined||(Number.isFinite(n)&&n>0&&n<=100000))patchScene(sc=>({...sc,surfaceM2:n}));}}/>
                  </label>
                  </div>
                  <SceneRoomNameOptions scene={active} onChange={v=>patchScene(sc=>({...sc,...v}))} globalState={roomNameGlobalState(project)} onGlobalToggle={()=>setProject(p=>({...p,...roomNameGlobalPatch(p)}))}/>
                  <TranslationInputs label="Nom traduit" values={active.nameTranslations} onChange={t=>patchScene(sc=>({...sc,nameTranslations:t}))}/>
                  {nightSceneControls(active)}
                  {stagingControls(active)}
                  <button type="button" className="nv-quick-primary" onClick={saveArrivalView}>
                    <Eye size={15}/> Définir cette vue comme arrivée
                  </button>
                  <p className="nv-quick-hint">Oriente et zoome comme tu le souhaites, puis enregistre cette vue. Les orientations propres aux flèches restent prioritaires.</p>
                  <button type="button" className="nv-quick-primary" onClick={()=>{setFullscreenToolsOpen(false);setFullscreenCommandDrawerOpen(true);setFullscreenGalleryOpen(true);}}>
                    <Images size={15}/> Choisir un autre panorama
                  </button>
                </div>}
              </div>
              <div className="nv-fullscreen-tools-foot">
                <button type="button" onClick={()=>{setFullscreenToolsOpen(false);}}>
                  <Eye size={14}/> Retour au panorama
                </button>
              </div>
            </aside>}
          {active&&creationFullscreen&&!preview&&fullscreenToolsOpen&&navigationPickerOpen&&selected?.type==='navigation'&&
            <aside id="nv-navigation-gallery-picker" className={"nv-navigation-gallery-picker"+(navigationPickerPreviewId?" is-preview":"")} aria-label="Choisir le panorama de destination">
              <header className="nv-navigation-gallery-header">
                <div><small>SÉLECTION DE DESTINATION</small><strong>Galerie des panoramas</strong></div>
                <button type="button" aria-label="Fermer la galerie de sélection" onClick={()=>{setNavigationPickerOpen(false);setNavigationPickerHover(null);setNavigationPickerPreviewId(null);}}><XMark/></button>
              </header>
              <p className="nv-navigation-gallery-tip">Clique sur un panorama pour l’examiner en 360°, puis confirme sa destination.</p>
              {navigationPickerPreviewId&&<div className="nv-navigation-inspect">
                <button type="button" className="nv-navigation-inspect-back" onClick={()=>{setNavigationPickerPreviewId(null);setNavigationPickerHover(null);}}>
                  <ChevronLeft size={16}/> Liste des panoramas
                </button>
                {visibleScenes.filter(sc=>sc.id===navigationPickerPreviewId).map(sc=><div key={sc.id} className="nv-navigation-inspect-scene">
                  <strong>{sc.name}</strong>
                  <div className="nv-navigation-inspect-360"><FullscreenGalleryHoverPreview scene={sc} thumb={sceneThumbs[sc.id]} onOrientation={view=>{galleryOrientationRef.current[sc.id]=view;}}/></div>
                  <small>Fais glisser l’image pour regarder autour avant de choisir.</small>
                  <button type="button" className="nv-navigation-inspect-select" onClick={()=>setNavigationDestination(sc.id)}>
                    <Images size={16}/> Utiliser {sc.name} comme destination
                  </button>
                </div>)}
              </div>}
              {!navigationPickerPreviewId&&<input className="nv-navigation-gallery-search" type="search" value={navigationPickerSearch}
                onChange={e=>setNavigationPickerSearch(e.target.value)} placeholder="Rechercher un panorama…" aria-label="Rechercher un panorama"/>}
              {!navigationPickerPreviewId&&<div className="nv-navigation-gallery-list">
                {visibleScenes.filter(sc=>sc.id!==activeId&&sc.name.toLocaleLowerCase('fr').includes(navigationPickerSearch.toLocaleLowerCase('fr'))).map(sc=>
                  <button type="button" key={sc.id} title={'Choisir '+sc.name}
                    className={'nv-fullscreen-gallery-scene'+(sc.id===selected.target?' is-active':'')}
                    onMouseEnter={()=>setNavigationPickerHover(sc.id)}
                    onMouseLeave={()=>setNavigationPickerHover(null)}
                    onFocus={()=>setNavigationPickerHover(sc.id)}
                    onClick={()=>{setNavigationPickerPreviewId(sc.id);setNavigationPickerHover(null);}}>
                    {sceneThumbs[sc.id]?<img src={sceneThumbs[sc.id]} draggable={false} alt=""/>:<span className="nv-fullscreen-gallery-placeholder">◎</span>}{todoPin(sc.id)}
                    <span className="nv-fullscreen-gallery-scene-details">
                      <strong>{sc.name}</strong><small>{sc.id===selected.target?'✓ Destination sélectionnée':'Choisir cette destination'}</small>
                    </span><ChevronRight size={15}/>
                  </button>)}
              </div>}
              <footer><button type="button" onClick={()=>{setNavigationPickerOpen(false);setNavigationPickerHover(null);setNavigationPickerPreviewId(null);}}>
                <ChevronLeft size={15}/> Retour aux réglages
              </button></footer>
            </aside>}
          {active&&creationFullscreen&&!preview&&fullscreenToolsOpen&&navigationPickerOpen&&!navigationPickerPreviewId&&navigationPickerHover&&
            visibleScenes.some(sc=>sc.id===navigationPickerHover)&&
            <aside className="nv-navigation-gallery-preview" aria-label="Aperçu du panorama avant sélection"
              onMouseEnter={()=>{}} onMouseLeave={()=>setNavigationPickerHover(null)}>
              {visibleScenes.filter(sc=>sc.id===navigationPickerHover).map(sc=><div key={sc.id} className="nv-hover-preview-content">
                <div className="nv-hover-preview-title"><div><small>APERÇU 360°</small><strong>{sc.name}</strong></div>
                  <button type="button" onClick={()=>setNavigationDestination(sc.id)}>Choisir cette destination <ChevronRight size={15}/></button>
                </div>
                <FullscreenGalleryHoverPreview scene={sc} thumb={sceneThumbs[sc.id]}/>
              </div>)}
            </aside>}
          {active&&creationFullscreen&&fullscreenCommandDrawerOpen&&fullscreenGalleryOpen&&
            (fullscreenSelectedDestinationId||hoveredGallerySceneId)&&
            visibleScenes.some(scene=>scene.id===(fullscreenSelectedDestinationId||hoveredGallerySceneId))&&
            <aside className="nv-fullscreen-gallery-hover-preview nv-drawer-gallery-hover-preview nv-pinned-destination-preview"
              aria-label="Aperçu de la destination avec viseur"
              onMouseEnter={()=>{if(galleryHoverTimer.current)clearTimeout(galleryHoverTimer.current);}}
              onMouseLeave={()=>{if(!fullscreenSelectedDestinationId)dismissGalleryHover(100);}}>
              {visibleScenes.filter(scene=>scene.id===(fullscreenSelectedDestinationId||hoveredGallerySceneId)).map(scene=>
                <div className="nv-hover-preview-content" key={scene.id}>
                  <div className="nv-hover-preview-title">
                    <div><small>ORIENTATION DE DESTINATION</small><strong title={displaySceneName(scene.name)}>{displaySceneName(scene.name)}</strong></div>
                  </div>
                  <div className="nv-targeted-preview nv-fullscreen-destination-viewer">
                    <FullscreenGalleryHoverPreview scene={scene} thumb={sceneThumbs[scene.id]}
                      onOrientation={view=>{galleryOrientationRef.current[scene.id]=view;}}/>
                    <div className="nv-target-center" aria-hidden="true"><span/><span/><i/></div>
                  </div>
                  <button type="button" className="nv-fullscreen-validate-destination"
                    disabled={scene.id===activeId}
                    onClick={()=>validateFullscreenDestination(scene.id)}>✓ Valider la destination</button>
                  <div className="nv-hover-preview-foot">
                    <span>Oriente la vue sur la cible, puis valide pour continuer</span>
                    <span>{visibleScenes.findIndex(sc=>sc.id===scene.id)+1} / {visibleScenes.length}</span>
                  </div>
                </div>)}
            </aside>}
          {active && !preview && mode && !(splitAuto&&splitTarget) && (
            <div className="mode-active-pill">
              <span className="mode-active-dot" />
              <span>Cliquez dans le 360° pour placer : <strong>{mode==='navigation'?'Point Navigation':mode==='information'?'Point Information':mode==='lien'?'Point Lien':mode==='image'?'Photo':clientVideoPlacement?.name??'Vidéo'}</strong></span>
              <button type="button" className="nv-cancel-placement" onClick={()=>setMode(null)}>✕ Annuler la pose (Échap)</button>
            </div>
          )}
          {/* BARRE DU BAS CONSERVÉE INTACTE */}
          {active && (preview||!autoNavigation) && project.bottomBar.length>0 && <nav className={"visitor-bottom-bar"+(project.iconPaletteSource==='project'?" nv-master-bar":"")} data-hsort={!preview?'':undefined} aria-label="Barre interactive de la visite" style={project.iconPaletteSource==='project'&&!project.barStyle.logoPalette?{...barCss,'--nv-bar-outline':project.barStyle.buttonOutline,'--nv-button-outline':project.barStyle.buttonOutline,'--nv-button-border-width':(project.barStyle.glossyOutlineWidth??0.8)+'px'} as CSSProperties:barCss}>
            {project.bottomBar.map(item=>{
              const icon=barUsesIconImage(project.barStyle,item)&&project.icons.find(i=>i.id===item.iconId);
              const isUnavailable=preview && item.type==='lien' && !safeLink(barUrlHere(item));
              return <div key={item.id} data-hsort-id={!preview?item.id:undefined} className={liveBarSort.drag===item.id?'nv-live-bar-dragging':undefined}><div className="nv-bar-sort-item">{!preview&&project.bottomBar.length>1&&liveBarSort.grip(item.id,item.title)}<button type="button" style={{'--nv-bar-btn':barIconSize(item)+'px',...barButtonColorVars(item.buttonColors)} as CSSProperties} className={'visitor-bar-button '+(project.iconPaletteSource==='project'?'nv-no-fx ':'')+(icon?'has-custom-png ':'')+(selectedBarId===item.id&&!preview?'is-selected':'')} onClick={()=>triggerBar(item)} disabled={isUnavailable} title={isUnavailable?'Lien à configurer':item.title} aria-label={item.title}>
                <span className="visitor-bar-icon">{icon?<IconStateVisual icons={project.icons} normal={item.iconId} hover={item.hoverIconId} pressed={item.pressedIconId} size={barIconSize(item)} zoom={(item.iconZoom??100)/100} trim={project.barIconTrim===true}/>:<BarGlyph name={item.builtinIcon??'info'}/>}</span>
                <span className="visitor-bar-label">{visitLabel(item.title,item.titleTranslations,visitorLang)}</span>
              </button></div></div>;
            })}
          </nav>}
          {introVisible && project.introEnabled && project.introUrl && <div className={"intro-overlay"+(introEnding?" is-ending":"")}>
            <iframe title="Introduction de la visite" src={project.introUrl} sandbox="allow-scripts allow-same-origin allow-forms allow-popups" referrerPolicy="strict-origin-when-cross-origin"/>
          </div>}
          {videoZoom && <VideoPopup canDownload hotspot={videoZoom} animation={videoZoom.openAnimation??project.windowAnimation} origin={zoomFrom} onClose={()=>setVideoZoom(null)}/>}
          {active&&!introVisible&&showSettingsButton&&!desktopPreview&&<div className="nv-visitor-settings" style={settingsAtTopLeft(project)?topLeftSettingsStyle:undefined}>
            <button type="button" style={settingsButtonBarStyle(project,project.barStyle??defaultBarStyle())} className={'nv-visitor-settings-btn nv-no-fx'+(editableBurger?' nv-editable-burger':settingsIconSrc?' has-custom-png':'')} aria-label={ui('settings',visitorLang)} aria-expanded={preview?(infoEntry?!!(frame?.barInfo||bottomInfo):settingsOpen):undefined} title={preview?ui('settingsTitle',visitorLang):'Modifier le bouton Paramètres'} onClick={()=>{if(preview){if(infoEntry)triggerBar(infoEntry);else setSettingsOpen(o=>!o);return;}editSettingsButton();}}>{editableBurger?<SettingsBurger {...settingsBurgerAppearance(editableBurger,settingsBar)}/>:settingsIconSrc?<IconStateVisual icons={project.icons} normal={project.settingsIconId??project.settingsHoverIconId??project.settingsPressedIconId} hover={project.settingsHoverIconId} pressed={project.settingsPressedIconId} size={settingsSize(project)}/>:<SettingsIcon size={Math.round(settingsSize(project)*0.42)}/>}</button>
            {preview&&settingsOpen&&!infoEntry&&<div className="nv-visitor-settings-panel" style={settingsPanelStyle(project,settingsBar)} role="dialog" aria-label={ui('settings',visitorLang)}>
              <h2 className="nv-vs-heading">{ui('settings',visitorLang)}</h2>
              <strong>{ui('sound',visitorLang)}</strong>
              <div className="nv-vs-row">
                <button type="button" className={visitorPrefs.sound==='on'?'is-on':''} aria-pressed={visitorPrefs.sound==='on'} onClick={()=>setSound('on')}>🔊 {ui('soundOn',visitorLang)}</button>
                <button type="button" className={visitorPrefs.sound==='off'?'is-on':''} aria-pressed={visitorPrefs.sound==='off'} onClick={()=>setSound('off')}>🔇 {ui('soundOff',visitorLang)}</button>
              </div>
              <VisitorLanguageSelect label={ui('language',visitorLang)} active={activeLanguages} language={visitorLang} onSelect={setLang}/>
            </div>}
          </div>}
          {active && <ContinuousMusic project={project} scene={active} paused={!preview||(!!videoZoom&&videoZoom.videoMasterSound!==false)||(!!frame&&(embedSound||frame.linkMuteMusic===true))||introVisible} showToggle={false}/>}
          {preview&&!desktopPreview&&!floorPlanOpen&&!introVisible&&active&&<PlanMiniMap lang={visitorLang} plans={plansInSpace(project,currentSpace)} scenes={visibleScenes} currentId={active.id} onPick={id=>selectScene(id)} onExpand={()=>setFloorPlanOpen(true)}/>}
          {preview&&floorPlanOpen&&<FloorPlanDialog lang={visitorLang} plans={plansInSpace(project,currentSpace)} scenes={visibleScenes} currentId={active?.id} onClose={()=>setFloorPlanOpen(false)} onPick={id=>{selectScene(id);setFloorPlanOpen(false);}} thumbs={sceneThumbs}/>}
          {preview&&photoGalleryId&&(()=>{
            const item=project.bottomBar.find(b=>b.id===photoGalleryId&&b.type==='photos');
            const items=item?.photos?.length?item.photos:(resolveVrPhotosItem(project)?.photos??[]);
            return item?<PhotoGallery title={visitLabel(item.title,item.titleTranslations,visitorLang)||ui('photos',visitorLang)} items={items} categories={project.photoCategories} onClose={()=>setPhotoGalleryId(null)}/>:null;
          })()}
          {preview&&galleryOpen&&(()=>{
            const raw=project.bottomBar.find(b=>b.id===galleryOpen&&b.type==='gallery');
            if(!raw)return null;
            const item=resolveVrGalleryItem({scenes:visibleScenes,spaces:currentSpace?[]:project.spaces,bottomBar:[raw]});
            return <PanoramaGallery figurottaKota={hasKotaPanoramaLayout(visibleScenes)} figurottaSignature={hasSignaturePanoramaLayout(visibleScenes)} figurottaCabane={hasCabanePanoramaLayout(visibleScenes)} figurottaTipi={!!tipiThumbs} warmSkin={hasAuBureauGallerySkin(project.name,item)} narboInfoSkin={hasNarboInfoGallerySkin(project.name,item)} cardTheme={item.galleryCardTheme} lang={visitorLang} title={localizedGalleryTitle(item,visitorLang)} currentId={active?.id} background={galleryBackgroundSrc(item,project.scenes,project.spaces,sceneThumbs)}
              entries={localizedGalleryEntries(item,visibleScenes.filter(sc=>!sc.excluded),currentSpace?[]:project.spaces,visitorLang).map(e=>({sceneId:e.sceneId,spaceId:e.spaceId,label:e.label,thumb:e.coverDataUrl??sceneThumbs[e.sceneId]}))}
              onPick={(id,spaceId)=>{if(spaceId){selectSpace(spaceId);setPreview(true);}else selectScene(id);setGalleryOpen(null);}} renderPreview={id=>{const sc=project.scenes.find(x=>x.id===id);return sc?<FullscreenGalleryHoverPreview scene={sc} thumb={sceneThumbs[sc.id]}/>:null;}} viewSource={id=>{if(tipiThumbs?.[id])return undefined;const sc=project.scenes.find(x=>x.id===id);return sc?{dataUrl:sc.dataUrl,yaw:sc.arrivalYaw,pitch:sc.arrivalPitch}:undefined;}} onClose={()=>setGalleryOpen(null)}/>;
          })()}
          {preview&&pointGalleryId&&(()=>{
            const point=project.scenes.flatMap(sc=>sc.hotspots).find(h=>h.id===pointGalleryId&&hasPointGallery(h));
            if(!point)return null;
            const item=pointGalleryItem(point);
            return <PanoramaGallery warmSkin={hasAuBureauGallerySkin(project.name,item)} narboInfoSkin={hasNarboInfoGallerySkin(project.name,item)} cardTheme={item.galleryCardTheme} lang={visitorLang} title={localizedGalleryTitle(item,visitorLang)} currentId={active?.id} background={galleryBackgroundSrc(item,project.scenes,project.spaces,sceneThumbs)}
              entries={localizedGalleryEntries(item,visibleScenes.filter(sc=>!sc.excluded),project.spaces,visitorLang).map(e=>({sceneId:e.sceneId,spaceId:e.spaceId,label:e.label,thumb:e.coverDataUrl??sceneThumbs[e.sceneId]}))}
              onPick={(id,spaceId)=>{if(spaceId){selectSpace(spaceId);setPreview(true);}else selectScene(id);setPointGalleryId(null);}} renderPreview={id=>{const sc=project.scenes.find(x=>x.id===id);return sc?<FullscreenGalleryHoverPreview scene={sc} thumb={sceneThumbs[sc.id]}/>:null;}} viewSource={id=>{const sc=project.scenes.find(x=>x.id===id);return sc?{dataUrl:sc.dataUrl,yaw:sc.arrivalYaw,pitch:sc.arrivalPitch}:undefined;}} onClose={()=>setPointGalleryId(null)}/>;
          })()}
          {pointPdfModal&&<PointPdfDialog pdf={pointPdfModal.pdf} title={pointPdfModal.title} variant="studio" onClose={()=>setPointPdfModal(null)}/>}
          {(imageZoom?.imageDataUrl||imageZoom?.imageUrl) && (zoomFrom?.immersive&&imageZoom.immersiveZoom?.enabled?<ImmersiveZoom origin={zoomFrom.immersive} settings={imageZoom.immersiveZoom} alt={imageZoom.title} closeTheme={barCss} customClose={!!closeIcon} onClose={()=>setImageZoom(null)}/>:<ZoomImage canDownload variant="studio" animation={imageZoom.openAnimation??project.windowAnimation} frameStyle={imageZoom.imageFrameStyle} closeShiftY={imageZoom.closeShiftY} src={(imageZoom.imageDataUrl||imageZoom.imageUrl)!} altSrc={imageZoom.altImageDataUrl||imageZoom.altImageUrl||undefined} openLabel={imageZoom.toggleOpenLabel} closeLabel={imageZoom.toggleCloseLabel} alt={imageZoom.title} origin={zoomFrom} animate={imageZoom.fadeOnClick!==false} onClose={()=>setImageZoom(null)}/>)}
          {frame && <div className="embed-overlay" role="presentation">
            <section className={'embed-shell'+(frame.full?' is-full':'')} aria-label={'Contenu intégré : '+frame.title} onClick={event=>event.stopPropagation()}>
              <div className="embed-header">
                <span className="embed-title">{frame.barInfo?visitLabel(frame.title,frame.barInfo.titleTranslations,visitorLang):frame.title}</span>
                <div className="embed-actions">
                  <button type="button" onClick={()=>setFrame(null)} aria-label="Fermer le contenu intégré"><XMark/></button>
                </div>
              </div>
              {preview&&frame.barInfo&&<InfoSettings theme={infoSettingsTheme(frame.url)??'standard'} language={visitorLang} active={activeLanguages} sound={visitorPrefs.sound}/>}
              <EmbeddedPage url={frame.barInfo?withInfoLanguage(infoSettingsPage(frame.url,visitorLang),visitorLang,activeLanguages):infoSettingsPage(frame.url,visitorLang)} title={frame.title} playback={frame} onSound={setEmbedSound}/>
            </section>
          </div>}
          {windowDemo && <div className="overlay info-in-view" onClick={()=>setWindowDemo(false)}><div className="modal" onClick={e=>e.stopPropagation()}><h2>Test de l’animation</h2><p>Cette fenêtre s’ouvre avec le style et la durée choisis.</p><button className="primary" onClick={()=>setWindowDemo(false)}>Fermer</button></div></div>}
          {info && <div className={'overlay info-in-view'+(project.bottomBar.some(b=>b.id===info.id)?' is-full':'')} onClick={()=>setInfo(null)}>
            <div className="modal" onClick={event=>event.stopPropagation()}>
              <button className="close" onClick={()=>setInfo(null)} aria-label={ui('close',infoLanguage)}><XMark/></button>
              <h2>{pick(info.title,info.titleTranslations,infoLanguage)}</h2>
              {bottomInfo?<InfoSettings theme="standard" language={visitorLang} active={activeLanguages} sound={visitorPrefs.sound}/>:<div className="nv-info-languages" role="group" aria-label="Langue de l'information">
                {STUDIO_LANGUAGES.filter(lang=>activeLanguages.includes(lang.code)).map(lang=><button type="button" key={lang.code} title={lang.name} aria-label={lang.name} aria-pressed={infoLanguage===lang.code} className={infoLanguage===lang.code?'is-active':''} onClick={()=>setInfoLanguage(lang.code)}>{lang.flag}</button>)}
              </div>}<p className="preserve" style={{fontFamily:informationFont(info.fontFamily)+', Arial, sans-serif'}}>{(infoLanguage==='fr'?info.text:info.translations?.[infoLanguage]||info.text)||ui('noInfo',infoLanguage)}</p>
              <button className="primary" onClick={()=>setInfo(null)}>{ui('close',infoLanguage)}</button>
            </div>
          </div>}
          </>}
        </div>
        );})()}
        {active && !preview && <CreationToolbar compactPoints={pointsWorkspace&&!rightHidden} deviceControls={deviceModeSwitch()} targetView={{onSave:()=>void saveTargetViewFromDock(),
          hint:nightActive?'Enregistrer le cadrage de la variante affichée':viaHotspot?'Enregistrer la vue d’arrivée pour cette flèche':'Enregistrer la vue actuelle comme arrivée de ce panorama',
          disabled:!!(mode||autoNavigation||savingManually||lock)}} selected={mode??(!rightHidden?(panel==='bar'?'bar':panel==='tool'?toolSettings:panel==='points'?selected?.type??null:null):null)} auto={autoNavigation} onAuto={toggleAutoNavigation}
          toolsOpen={toolsMenuOpen} onTools={()=>setToolsMenuOpen(open=>!open)}
          onToolSettings={tool=>{if(autoNavigation)stopAutoNavigation();setMode(null);setSelectedId('');setSelectedBarId('');setToolSettings(tool);setPanel('tool');setRightHidden(false);}}
          onTool={tool=>{
            if(autoNavigation)stopAutoNavigation();
            if(tool==='bar'){setPanel('bar');setMode(null);setSelectedId('');setRightHidden(false);}
            else {setToolSettings(tool);setSelectedId('');setSelectedBarId('');setRightHidden(true);setMode(mode===tool&&!autoNavigation?null:tool);setStatus(mode===tool&&!autoNavigation?'Placement annulé':'Clique dans le panorama pour placer le point.');}
          }}/>}

      </main>
      <aside id="nv-panorama-inspector" className={'right panel'+(panel==='panoramas'?' nv-pano-module nv-gallery360':'')+(panel==='tool'?' nv-unified-tool':'')+(panel==='bar'?' nv-visitor-bar-module':'')+(panel==='settings'?' nv-settings-module':'')+(panel==='agencies'?' nv-agency-inspector-panel':'')+(panel==='points'?' nv-points-simple':'')}>
        <div className="nv-inspector-resize" onPointerDown={startInspectorResize} onDoubleClick={()=>setInspectorWidth(inspectorVw<58?66:40)} role="separator" aria-orientation="vertical" aria-label="Glisser pour élargir ou réduire la colonne (double-clic : agrandir / normal)" title="Glisser pour élargir · double-clic : agrandir / normal"><i/></div>
        <div className="nv-inspector-top">{(()=>{const back=inspectorBack();return back?<button type="button" className="nv-inspector-back" onClick={back} aria-label="Retour à l’écran précédent" title="Retour"><ChevronLeft size={20}/><span>Retour</span></button>:null;})()}{panel==='panoramas'&&<div className="nv-gallery360-title"><strong>{panoSection==='gallery'?'Galerie 360°':(PANO_TABS.find(([k])=>k===panoSection)?.[1]??'Panoramas')}</strong><span>{project.name}</span></div>}{active&&panel==='points'&&<div className="nv-gallery360-title"><strong>Points</strong><span>{project.name} · Panorama « {displaySceneName(active.name)} »</span></div>}<button type="button" className="nv-wide-toggle" onClick={toggleWideSheet} aria-pressed={wideSheet} title={wideSheet?'Réduire en colonne latérale':'Ouvrir l’interface complète'}>{wideSheet?'Colonne latérale':'Interface complète'}</button><button type="button" onClick={()=>{setRightHidden(true);setMode(null);backFrom();}} aria-label="Fermer les réglages" title="Fermer"><X size={20}/></button></div>
        {panel==='panoramas'?<nav className="nv-right-tabs" aria-label="Rubriques des panoramas">{PANO_TABS.map(([key,label,icon])=>{const videoDisabled=key==='video360'&&!!active&&active.kind!=='video360'&&!localVideoFor(active.id);return <button type="button" key={key} className={panoSection===key?'is-active':''} disabled={videoDisabled} title={videoDisabled?'Disponible pour les vidéos 360°':undefined} onClick={()=>{setPanoSection(key);setPanoNightPreview(false);}}><span className="nv-pano-tab-icon" aria-hidden="true">{icon}</span><span className="nv-pano-tab-label">{label}</span>{key==='gallery'&&visibleScenes.length>0&&<small className="nv-pano-tab-badge">{visibleScenes.length}</small>}</button>;})}</nav>:panel==='icons'?<nav className="nv-right-tabs" aria-label="Rubriques des icônes">
          <button type="button" className={iconSection==='general'?'is-active':''} onClick={()=>{setIconSection('general');setLibraryFor(null);}}><span style={{display:'flex',alignItems:'center',gap:8,textAlign:'left'}}><LayoutGrid size={17} style={{flexShrink:0}}/>Bibliothèque générale</span></button>
          <button type="button" className={iconSection==='glossy'?'is-active':''} onClick={()=>{setIconSection('glossy');setLibraryFor(null);setSelectedId('');setSelectedBarId('');}}>Thèmes Glossy</button>
          <button type="button" className={iconSection==='packs'?'is-active':''} onClick={()=>{setIconSection('packs');setLibraryFor(null);}}><span style={{display:'flex',alignItems:'center',gap:8,textAlign:'left'}}><Star size={17} style={{flexShrink:0}}/>Mes icônes</span></button>
          <button type="button" className={iconSection==='bar'?'is-active':''} onClick={()=>{setIconSection('bar');setSelectedId('');setLibraryFor(null);if(!selectedBarId)setSelectedBarId(project.bottomBar[0]?.id??'');}}><span style={{display:'flex',alignItems:'center',gap:8,textAlign:'left'}}><PanelBottom size={17} style={{flexShrink:0}}/>Icônes de la barre</span></button>
          <button type="button" className={iconSection==='points'?'is-active':''} onClick={()=>{setIconSection('points');setSelectedBarId('');setLibraryFor(null);if(!selectedId)setSelectedId(active?.hotspots[0]?.id??'');}}><span style={{display:'flex',alignItems:'center',gap:8,textAlign:'left'}}><PinIcon size={17} style={{flexShrink:0}}/>Icônes des points</span></button>
          <button type="button" className={iconSection==='spheres'?'is-active':''} onClick={()=>{setIconSection('spheres');setLibraryFor(null);setSelectedBarId('');setSelectedId(active?.hotspots.find(h=>h.type==='navigation'&&h.sphere)?.id??active?.hotspots.find(h=>h.type==='navigation')?.id??'');}}><span style={{display:'flex',alignItems:'center',gap:8,textAlign:'left'}}><Globe size={17} style={{flexShrink:0}}/>Sphères de navigation</span></button>
          <button type="button" className={iconSection==='sound'?'is-active':''} onClick={()=>{setIconSection('sound');setLibraryFor(null);setSelectedId('');setSelectedBarId('');}}><span style={{display:'flex',alignItems:'center',gap:8,textAlign:'left'}}><Volume2 size={17} style={{flexShrink:0}}/>Icônes du son</span></button>
          <button type="button" className={iconSection==='settings'?'is-active':''} onClick={()=>{setIconSection('settings');setLibraryFor(null);setSelectedId('');setSelectedBarId('');}}><span style={{display:'flex',alignItems:'center',gap:8,textAlign:'left'}}><SettingsIcon size={17} style={{flexShrink:0}}/>Icône paramètres</span></button>
          <button type="button" className={iconSection==='close'?'is-active':''} onClick={()=>{setIconSection('close');setLibraryFor('global-close-icon');setSelectedId('');setSelectedBarId('');}}><span style={{display:'flex',alignItems:'center',gap:8,textAlign:'left'}}><X size={17} style={{flexShrink:0}}/>Croix de fermeture</span></button>
          <button type="button" onClick={()=>iconInput.current?.click()}><span style={{display:'flex',alignItems:'center',gap:8,textAlign:'left'}}><Upload size={17} style={{flexShrink:0}}/>Importer</span></button>
        </nav>:panel==='points'?null:panel==='tool'?<nav className="nv-right-tabs" aria-label="Outils de création">{(['navigation','information','lien','image','video'] as const).map(t=><button type="button" key={t} className={'nv-tool-tab nv-tone-'+t+(toolSettings===t?' is-active':'')} onClick={()=>{setMode(null);setSelectedId('');setToolSettings(t);setPanel('tool');}}><span className="nv-tool-tab-icon">{t==='navigation'?<PinIcon size={22}/>:t==='information'?<Info size={22}/>:t==='lien'?<Link2 size={22}/>:t==='image'?<Images size={22}/>:<Play size={22}/>}</span><span>{t==='navigation'?'Navigation':t==='information'?'Information':t==='lien'?'Lien':t==='image'?'Photo':'Vidéo'}</span></button>)}</nav>:<nav className="nv-right-tabs" aria-label="Navigation rapide du panneau">
          <button type="button" onClick={()=>{setMode(null);setLibraryFor(null);setIconSection('general');setPanel('icons');}}>Icônes</button>
          <button type="button" className={panel==='elements'?'is-active':''} disabled={!active} onClick={()=>{setMode(null);setSelectedId('');setPointDetail(null);setPanel('points');setRightHidden(false);}}>Points{active&&active.hotspots.length?<small>{active.hotspots.length}</small>:null}</button>
          <button type="button" className={panel==='bar'?'is-active':''} onClick={()=>{setMode(null);setPanel('bar');if(!selectedBarId&&project.bottomBar.length)setSelectedBarId(project.bottomBar[0].id);}}>Barre<small>{project.bottomBar.length}</small></button>
          <button type="button" className={undefined} onClick={()=>{setMode(null);setSelectedId('');setPanoSection('name');setPanel('panoramas');}}>Panorama</button>
          <button type="button" className={panel==='settings'?'is-active':''} onClick={()=>{setMode(null);setPanel('settings');}}>Visite</button>
          <button type="button" className={panel==='agencies'?'is-active':''} onClick={()=>{setMode(null);setPanel('agencies');}}>Agence immobilière</button>
        </nav>}
        <div className="nv-studio-body">
        {panel!=='points'&&panel!=='icons'&&panel!=='panoramas'&&panel!=='agencies'&&currentSpace&&<><SpaceCover name={currentSpace.name} value={currentSpace.coverDataUrl} onChange={coverDataUrl=>setProject(p=>({...p,spaces:p.spaces?.map(space=>space.id===currentSpace.id?{...space,coverDataUrl}:space)}))}/><SpaceRoomNameOptions space={currentSpace} onChange={v=>setProject(p=>({...p,spaces:p.spaces?.map(space=>space.id===currentSpace.id?{...space,...v}:space)}))}/></>}
        {panel==='client'&&<div className="properties nv-right-client-panel">{clientView}</div>}
        {panel==='panoramas'&&panoSection==='video360'&&active&&active.kind!=='video360'&&!localVideoFor(active.id)&&<p className="hint">Ce panorama est une photo. Sélectionne une vidéo 360° pour accéder à ses réglages.</p>}
        {panel==='panoramas'&&panoSection==='gallery'&&<div className="properties nv-right-panorama-gallery">
        <div className="nv-gallery-heading">
          <div className="section-title"><span>PANORAMAS</span><span className="counter">{visibleScenes.length}</span></div>
          <div className="nv-gallery-heading-actions"><div className="nv-gallery-layout-choice" role="group" aria-label="Affichage des panoramas">
            <button type="button" className={panoramasLayout==='grid'?'is-active':''} onClick={()=>setPanoramasLayout('grid')}>▦</button>
            <button type="button" className={panoramasLayout==='list'?'is-active':''} onClick={()=>setPanoramasLayout('list')}>☷</button>
          </div><button type="button" className="nv-gallery-reset" onClick={()=>setGalleryVerticalOffset(0)} title="Remonter les panoramas en haut">↑ Remonter</button></div>
        </div>
        <button type="button" className={'nv-sphere-label-toggle'+(project.sphereLabels?' is-active':'')} aria-pressed={!!project.sphereLabels}
          onClick={()=>{const on=!project.sphereLabels;setProject(p=>({...p,sphereLabels:on}));setStatus(on?'Libellé activé : le nom du panorama s’affiche sous chaque sphère':'Libellé désactivé sous les sphères');}}
          title="Affiche sous chaque sphère de navigation le nom du panorama de destination (éditeur et visite)">
          <span className="nv-sphere-label-texts"><strong>Libellé sous les sphères</strong><small>Le nom de la pièce affiché sous chaque sphère de navigation</small></span>
          <span className="nv-sphere-label-state">{project.sphereLabels?'Activé':'Désactivé'}</span>
          <span className="nv-sphere-label-switch" aria-hidden="true"><i/></span>
        </button>
        {currentSpace&&<div className="nv-space-sidebar-context">
          <strong>{currentSpace.name}</strong>
          <small>Les originaux restent dans « Projet complet ».</small>
          <button type="button" className="primary" onClick={()=>{spacePanoramasTarget.current=currentSpace.id;spacePanoramasInput.current?.click();}}>⬆ Importer des panoramas</button>
          <button type="button" onClick={()=>setSpaceManagerOpen(true)}>＋ / − Choisir les panoramas existants</button>
        </div>}
        {!preview&&false&&<div className="nv-quick-link-mode nv-sidebar-quick-link">
          <button type="button" className={quickLinkMode?'is-active':''} aria-pressed={quickLinkMode}
            onClick={()=>setQuickLinkMode(v=>!v)}>
            ➜ {quickLinkMode?'Flèche automatique : activée':'Flèche automatique : désactivée'}
          </button>
          <small>{quickLinkMode?'Choisis une destination, oriente la cible, puis valide la flèche avec les icônes du projet.':'Clique sur un panorama pour l’ouvrir sans créer de flèche.'}</small>
        </div>}
        <button className="import nv-pano-import-dropzone" onClick={()=>upload.current?.click()}
          onDragOver={e=>{e.preventDefault();e.currentTarget.classList.add('drag-hover');}}
          onDragLeave={e=>{e.currentTarget.classList.remove('drag-hover');}}
          onDrop={e=>{e.preventDefault();e.currentTarget.classList.remove('drag-hover');addImages(e.dataTransfer.files);}}>
          <Plus size={15} style={{marginRight:6,verticalAlign:'-2px'}}/> Importer des panoramas
        </button>
        <small>Photos : 40 Mo · MOV/MP4/WebM 360° : 250 Mo · Exporte en équirectangulaire (2:1).</small>
        {active&&(active.kind==='video360'||!!localVideoFor(active.id))&&<div className="nv-scene-discovery">{video360Settings(active)}</div>}
        <div className="nv-scene-discovery">
          <label className="nv-scene-search">
            <Search size={16} aria-hidden="true"/>
            <input type="search" value={sceneSearch} aria-label="Rechercher un panorama"
              placeholder="Rechercher une scène…" onChange={event=>setSceneSearch(event.target.value)}/>
          </label>
          <select className="nv-scene-filter" aria-label="Filtrer les panoramas"
            value={sceneFilter} onChange={event=>setSceneFilter(event.target.value as SceneFilter)}>
            <option value="all">Toutes</option>
            <option value="with">Avec points</option>
            <option value="without">Sans points</option>
          </select>
          <small>{filteredScenes.length} / {visibleScenes.length} panoramas</small>{(sceneSearch||sceneFilter!=='all')&&<button type="button" onClick={()=>{setSceneSearch('');setSceneFilter('all');}}>Effacer les filtres</button>}
        </div>
        <div className="nv-gallery-position" style={{marginTop:galleryVerticalOffset}}>
          <button type="button" className="nv-gallery-drag-handle" aria-label="Abaisser ou remonter la liste des panoramas" title="Glisser vers le bas ou le haut pour déplacer la liste"
            onPointerDown={beginGalleryVerticalDrag} onPointerMove={moveGalleryVerticalDrag} onPointerUp={endGalleryVerticalDrag} onPointerCancel={endGalleryVerticalDrag}>
            <span className="nv-gallery-drag-lines" aria-hidden="true">⠿</span> Déplacer la liste <span className="nv-gallery-drag-direction" aria-hidden="true">↕</span>
          </button>
        </div>
        {!preview&&<div className="nv-panorama-manage-actions" role="group" aria-label="Gestion des panoramas du projet">
          <button type="button" className="primary" onClick={()=>{galleryImportTarget.current=currentSpace?.id??null;galleryImportInput.current?.click();}}>＋ Importer des panoramas</button>
          <button type="button" className="quiet" title="Remplacer l’image par un fichier portant le même nom, sans toucher aux points" onClick={()=>replacementPanoramasInput.current?.click()}>Remplacer les images</button>
          <span className="hint">Un fichier portant le même nom déclenche une confirmation de remplacement.</span>
        </div>}
        <div className="nv-scene-bulk" role="group" aria-label="Panoramas dans la visite">
          <span>✓ {visibleScenes.filter(sc=>!sc.excluded).length} / {visibleScenes.length} dans {currentSpace?'cet espace':'la visite'}</span>
          <button type="button" onClick={()=>setProject(p=>({...p,scenes:p.scenes.map(sc=>(!currentSpace||currentSpace.sceneIds.includes(sc.id))&&sc.excluded?{...sc,excluded:undefined}:sc)}))}>Tout inclure dans la visite</button>
          <button type="button" onClick={()=>setProject(p=>({...p,scenes:p.scenes.map(sc=>((!currentSpace||currentSpace.sceneIds.includes(sc.id))&&sc.id!==(currentSpace?.sceneIds[0]??p.scenes[0]?.id)&&!sc.excluded)?{...sc,excluded:true}:sc)}))} title="Retire toutes les scènes de la visite sauf le premier panorama">Tout retirer sauf le premier</button>
        </div>
        <div className={'scenes nv-panorama-list-'+panoramasLayout} ref={scenesRef}>{filteredScenes.map((s,i)=><div key={s.id} className={'scene-slot'+(s.excluded?' is-excluded':'')}
          onMouseEnter={()=>{if(autoNavigation)hoverSidePreview(s.id);}} onMouseLeave={leaveSidePreview}
           onPointerDown={e=>{if(sceneSortEnabled)startSceneDrag(e,i);}}
          onClickCapture={e=>{if(suppressClick.current){e.preventDefault();e.stopPropagation();}}}>
          <button className={'scene '+(s.id===activeId?'active':'')+(s.id===pickedSceneId||s.id===panoModalId?' is-picked':'')} title={(preview?'Ouvrir ':'Prévisualiser et renommer ')+s.name}
            onKeyDown={e=>{
              if(!sceneSortEnabled||!e.altKey||(e.key!=='ArrowUp'&&e.key!=='ArrowDown'&&e.key!=='ArrowLeft'&&e.key!=='ArrowRight'))return;
              e.preventDefault();
              moveScene(s.id,(e.key==='ArrowUp'||e.key==='ArrowLeft')?i-1:i+2);
            }}
            onClick={()=>{
              setPickedSceneId(s.id);
              // Hors mode Auto : un clic ouvre une fenêtre pour tourner dans le panorama à 360° avant de décider (ouvrir ou supprimer).
              // Un clic sélectionne le panorama ET ouvre la fenêtre qui permet de changer son nom (aperçu 360°, nom, superficie).
              if(!preview&&!autoNavigation){selectScene(s.id);setPanoNightPreview(false);openPanoModal(s.id);return;}if(!preview){openPanoModal(s.id);return;}
              selectScene(s.id);
              if(!autoNavigation){returnTo.current=null;setRightHidden(true);} // on va simplement au panorama choisi
              setMode(autoNavigation&&!preview?'navigation':null);
              setGalleryPreviewSceneId(null);
              setGalleryPreviewPinned(false);
              setClassicDestinationOpen(false);
              setNavigationDraft(null);
              setDestinationEditId(null);
              setStatus('Panorama '+s.name+' ouvert dans la grande vue.');
            }}>
            {sceneThumbs[s.id]?<img src={sceneThumbs[s.id]} alt="Miniature du panorama" draggable={false} decoding="async"/>:<span className="scene-thumb-ph" aria-hidden="true"/>}{todoPin(s.id)}
            <span className="nv-scene-description">
              <strong title={displaySceneName(s.name)}>{displaySceneName(s.name)}</strong>
              <small>Scène {visibleScenes.findIndex(scene=>scene.id===s.id)+1}
                {s.id===visibleScenes[0]?.id?' · Accueil':''} · {s.hotspots.length} point{s.hotspots.length>1?'s':''}</small>
              {sceneHasMissingMedia(s)&&<span className="nv-missing-badge">⚠ Média manquant</span>}
            </span>
          </button>
          <button type="button" className={'nv-scene-include'+(s.excluded?'':' is-on')} role="checkbox" aria-checked={!s.excluded}
            title={s.excluded?'Panorama décoché : absent de la visite. Clique pour le remettre.':'Dans la visite. Décoche pour le retirer de la visite sans le supprimer.'}
            onPointerDown={e=>e.stopPropagation()}
            onClick={e=>{e.stopPropagation();setProject(p=>({...p,scenes:p.scenes.map(sc=>sc.id===s.id?{...sc,excluded:sc.excluded?undefined:true}:sc)}));}}>
            {s.excluded?'':'✓'}</button>
          {!preview&&<button type="button" className="nv-scene-360-preview-btn" title={'Prévisualiser '+s.name+' en 360°'}
            onClick={()=>openPanoModal(s.id)}>360°</button>}
          {!preview&&<button type="button" className="nv-scene-duplicate" title={'Dupliquer '+s.name+' : la copie est indépendante (aucun espace, aucun lien avec l’original)'} aria-label={'Dupliquer '+s.name} onPointerDown={e=>e.stopPropagation()} onClick={e=>{e.stopPropagation();void duplicatePanorama(s.id);}}>⧉ Dupliquer</button>}
          {!preview&&<button type="button" className="nv-scene-rename" title={'Renommer '+s.name} aria-label={'Renommer '+s.name} onPointerDown={e=>e.stopPropagation()} onClick={e=>{e.stopPropagation();setPickedSceneId(s.id);setPanoNightPreview(false);openPanoModal(s.id,true);}}>✎ Renommer</button>}
          {!preview&&<button type="button" className="nv-scene-delete-project" title="Supprimer définitivement" aria-label={'Supprimer définitivement '+s.name+' du projet'} onPointerDown={e=>e.stopPropagation()} onClick={e=>{e.stopPropagation();deleteScene(s.id);}}><Trash2 size={15}/></button>}
          {currentSpace?<button type="button" className="nv-space-exclude" title={'Retirer '+s.name+' de cet espace uniquement'}
             aria-label={'Retirer '+s.name+' de cet espace'}
             onClick={()=>removeSceneFromSpace(currentSpace.id,s.id)}>Retirer de l’espace</button>:
            <span className="scene-grip" aria-hidden="true" title="Glisse pour changer l’ordre">⋮⋮</span>}
        </div>)}
        {currentSpace&&!visibleScenes.length&&<div className="nv-space-empty-list">
          <p>Aucun panorama dans cet espace.</p>
          <button type="button" onClick={()=>setSpaceManagerOpen(true)}>Choisir des panoramas</button>
        </div>}
        {visibleScenes.length>0&&!filteredScenes.length&&<div className="nv-space-empty-list">
          <p>Aucun panorama ne correspond à la recherche.</p>
          <button type="button" onClick={()=>{setSceneSearch('');setSceneFilter('all');}}>Effacer les filtres</button>
        </div>}</div>
        {galleryPreviewSceneId&&visibleScenes.some(sc=>sc.id===galleryPreviewSceneId)&&<div className="nv-side-panorama-preview nv-side-panorama-popup" onMouseEnter={()=>{if(sidePreviewTimer.current)clearTimeout(sidePreviewTimer.current);}} onMouseLeave={leaveSidePreview}>
          <div className="nv-side-preview-title"><strong>Aperçu 360°</strong>
            <button type="button" onClick={()=>{setGalleryPreviewSceneId(null);setGalleryPreviewPinned(false);}} aria-label="Fermer l'aperçu"><XMark/></button></div>
          {visibleScenes.filter(sc=>sc.id===galleryPreviewSceneId).map(sc=><div key={sc.id} className="nv-side-preview-content">
            <strong>{sc.name}</strong>
            <div className="nv-side-preview-viewer nv-targeted-preview"><FullscreenGalleryHoverPreview scene={sc} thumb={sceneThumbs[sc.id]} onOrientation={view=>{galleryOrientationRef.current[sc.id]=view;}}/>{autoNavigation&&!preview&&<div className="nv-target-center" aria-hidden="true"><span/><span/><i/></div>}</div>
            <div className="nv-side-preview-actions">{autoNavigation&&!preview&&sc.id!==activeId?<button type="button" className="nv-quick-create-arrow" onClick={()=>createNavigationFromGallery(sc.id)}>✓ Valider la direction</button>:<button type="button" onClick={()=>{selectScene(sc.id);setGalleryPreviewSceneId(null);setGalleryPreviewPinned(false);setPanel('points');}}>Ouvrir le panorama</button>}{!preview&&<button type="button" className="nv-side-preview-rename" onClick={()=>{setPickedSceneId(sc.id);setGalleryPreviewSceneId(null);setGalleryPreviewPinned(false);setPanoNightPreview(false);openPanoModal(sc.id,true);}}>✎ Renommer</button>}</div>
          </div>)}
        </div>}
        <div className="helper nv-gallery-help" hidden>
          <strong>✦ Guide rapide</strong>
          <p>Clique sur un point dans le 360° pour modifier directement ses propriétés à droite.</p>
          <button className="help" onClick={()=>setHelp(true)}>Guide de démarrage →</button>
        </div>
        </div>}
        {panel==='panoramas'&&panoSection==='import'&&<div className="properties"><div className="section-title">IMPORTER DES PANORAMAS</div><button type="button" className="primary" onClick={()=>{spacePanoramasTarget.current=currentSpace?.id??null;if(currentSpace)spacePanoramasInput.current?.click();else upload.current?.click();}}>＋ Importer des panoramas</button><p className="hint">Photos : 40 Mo · MOV/MP4/WebM : 250 Mo · format équirectangulaire 2:1.</p></div>}
        {panel==='panoramas'&&panoSection==='spaces'&&<div className="properties"><div className="section-title">ESPACES</div><p>Les espaces utilisent les panoramas du projet complet sans modifier les originaux.</p><button type="button" className="primary" onClick={createSpace}>＋ Créer un espace</button><label>Espace<select value={currentSpace?.id??''} onChange={e=>selectSpace(e.target.value||null)}><option value="">Projet complet</option>{(project.spaces??[]).map(sp=><option key={sp.id} value={sp.id}>{sp.name} ({sp.sceneIds.length})</option>)}</select></label>{currentSpace&&<><button type="button" onClick={()=>setSpaceManagerOpen(true)}>Gérer les panoramas de cet espace</button><button type="button" onClick={()=>setSpaceDelete({id:currentSpace.id,target:''})}>Supprimer cet espace…</button></>}{currentSpace&&<><SpaceCover name={currentSpace.name} value={currentSpace.coverDataUrl} onChange={coverDataUrl=>setProject(p=>({...p,spaces:p.spaces?.map(space=>space.id===currentSpace.id?{...space,coverDataUrl}:space)}))}/><SpaceRoomNameOptions space={currentSpace} onChange={v=>setProject(p=>({...p,spaces:p.spaces?.map(space=>space.id===currentSpace.id?{...space,...v}:space)}))}/></>}</div>}
        {panel==='points'&&<div className="properties nv-simple-point-content">
          {active?<><div className="nv-simple-point-actions">
            <button type="button" aria-expanded={pointPaletteOpen} onClick={()=>setPointPaletteOpen(v=>!v)}>Palette du projet</button>
            <button type="button" className="primary" disabled={!ready||savingManually||!!lock} onClick={savePointDraft}>Enregistrer le brouillon</button>
          </div>
          {pointPaletteOpen&&<ProjectPointPalette key={mediaVisitAtRender} palette={pointPalette(project)} onApply={changePointPalette} disabled={!!lock}/>}
          <details className="nv-simple-mobile-list"><summary>Points du panorama ({active.hotspots.length})</summary>{pointsListBlock}</details>
          {selected?pointInspector():<p className="hint">Clique sur un point dans le panorama ou dans la liste. Pour en créer un, utilise la vague du bas.</p>}
          </>:<p className="hint">Importe un panorama pour créer des points.</p>}
        </div>}
        {panel==='panoramas'&&!['gallery','import','spaces'].includes(panoSection) && <div className="properties">
          {!active?<div className="hint">Importe un panorama pour commencer à créer.</div>:(
            /* ============================================================== */
            /* SCENE OVERVIEW (AUCUN POINT SÉLECTIONNÉ)                        */
            /* ============================================================== */
            <div className="scene-overview">
              <SectionHub id="scene" open={panel==='panoramas'?panoSection:hubOpen.scene??null} onOpenChange={k=>{if(panel==='panoramas')setPanoSection(k??'gallery');else setHubOpen(h=>({...h,scene:k}));}}
                intro={currentSpace?<div className="nv-action-rectangles" style={{display:'flex',flexDirection:'column',gap:8}}>
                  <button type="button" className="primary" onClick={()=>{spacePanoramasTarget.current=currentSpace.id;spacePanoramasInput.current?.click();}}>⬆ Importer des panoramas</button>
                  <button type="button" onClick={()=>setSpaceManagerOpen(true)}>▦ Modifier l’espace « {currentSpace.name} »</button>
                </div>:null}
                sections={[
                  {key:'name',title:'Informations',hint:active.name,icon:<Pencil size={26}/>,tone:'#4f7cff',content:<>
              <div className="nv-name-row"><label className="nv-name-main">Nom de la scène
                <input value={active.name} onChange={e=>patchScene(sc=>({...sc,name:e.target.value}))}/>
              </label>
                  <label className="nv-surface-field">Superficie de la pièce (m²)
                    <input type="number" min="0.01" max="100000" step="0.01" placeholder="Ex. 24,5"
                      value={active.surfaceM2??''}
                      onChange={e=>{const v=e.target.value,n=v===''?undefined:Number(v);if(n===undefined||(Number.isFinite(n)&&n>0&&n<=100000))patchScene(sc=>({...sc,surfaceM2:n}));}}/>
                  </label>
              </div>
              <SceneRoomNameOptions scene={active} onChange={v=>patchScene(sc=>({...sc,...v}))} globalState={roomNameGlobalState(project)} onGlobalToggle={()=>setProject(p=>({...p,...roomNameGlobalPatch(p)}))}/>
                  <TranslationInputs label="Nom traduit" values={active.nameTranslations} onChange={t=>patchScene(sc=>({...sc,nameTranslations:t}))}/>
                  </>},
                  {key:'arrival',title:'Vue d’arrivée',hint:active.arrivalYaw!==undefined?'✓ Définie':'Enregistrer le cadrage actuel',icon:<Eye size={26}/>,tone:'#2fbf8f',disabled:savingManually||!!lock,content:<>{panel==='panoramas'?<><p>Oriente l’aperçu à droite puis enregistre le cadrage.</p><button type="button" className="primary" onClick={()=>{const v=panoViewRef.current;if(!v||v.id!==active.id){setStatus('Attends le chargement de la vue 360°');return;}patchScene(sc=>({...sc,arrivalYaw:v.yaw,arrivalPitch:v.pitch,arrivalZoom:v.zoom,arrivalZoomModel:'wide'}));setStatus('Vue d’arrivée définie · enregistre le projet.');}}>Enregistrer la vue de l’aperçu</button></>:arrivalTiles()}</>},
                  {key:'zoom',title:'Zoom',hint:active.arrivalZoom!==undefined?'Réglé : '+Math.round(panoramaArrivalZoom(active)):'Par défaut',icon:<ZoomIn size={26}/>,tone:'#3fc1c9',content:<ZoomPanel scene={active}
                    onChange={z=>setProject(p=>({...p,scenes:p.scenes.map(sc=>sc.id===active.id?(z===undefined?{...sc,arrivalZoom:undefined,arrivalZoomModel:undefined}:{...sc,arrivalZoom:z,arrivalZoomModel:'wide' as const}):sc)}))}
                    spaceCount={visibleScenes.length} totalCount={project.scenes.length}
                    onApplyTo={scope=>{const z=panoramaArrivalZoom(active);const ids=new Set((scope==='space'?visibleScenes:project.scenes).map(sc=>sc.id));
                      setProject(p=>({...p,scenes:p.scenes.map(sc=>ids.has(sc.id)?{...sc,arrivalZoom:z,arrivalZoomModel:'wide' as const}:sc)}));
                      setStatus('Zoom '+Math.round(z)+' appliqué à '+ids.size+' panorama'+(ids.size>1?'s':'')+'.');}}/>},
                  {key:'grade',title:'Retouches',hint:active.grade?'✓ Réglée en direct':'Exposition, contraste, couleur',icon:<SlidersHorizontal size={26}/>,tone:'#f5a623',content:<GradePanel grade={active.grade}
                    onChange={g=>setProject(p=>({...p,scenes:p.scenes.map(sc=>sc.id===active.id?{...sc,grade:g}:sc)}))}
                    spaceCount={visibleScenes.length} totalCount={project.scenes.length}
                    onApplyTo={scope=>{const g=normalizeGrade(active.grade);const ids=new Set((scope==='space'?visibleScenes:project.scenes).map(sc=>sc.id));
                      setProject(p=>({...p,scenes:p.scenes.map(sc=>ids.has(sc.id)?{...sc,grade:g??undefined}:sc)}));
                      setStatus('Retouche appliquée à '+ids.size+' panorama'+(ids.size>1?'s':'')+'.');}}/>},
                  ...(active&&(active.kind==='video360'||!!localVideoFor(active.id))?[{key:'video360',title:'Vidéo 360°',hint:active.video360Muted===true?'Son coupé · musique en avant':'Son, lecture, boucle',icon:<Play size={26}/>,tone:'#e4608f',content:video360Settings(active)}]:[]),
                  {key:'daynight',title:'Jour / Nuit',hint:active.nightDataUrl||active.nightSourceSceneId?'✓ Configuré':'Non configuré',icon:<Moon size={26}/>,tone:'#7f8cff',content:nightSceneControls(active,true)},
                  {key:'staging',title:'Vues d’ambiance',hint:Object.keys(active.stagingViews??{}).length+' sur 5',icon:<Sparkles size={26}/>,tone:'#ffc56d',content:stagingControls(active,true)},
                  {key:'sun',title:'Effets soleil',hint:active.sunFlare?'✓ Activé':'Désactivé',icon:<SunGlyph size={26}/>,tone:'#ffc53d',content:<SunFlareEditor key={active.id} sceneId={active.id} onPlace={panel==='panoramas'?()=>{const v=panoViewRef.current;if(!v||v.id!==active.id){setStatus('Attends le chargement de l’aperçu 360°');return undefined;}return {yaw:Math.round(Math.atan2(Math.sin(v.yaw),Math.cos(v.yaw))*180/Math.PI),pitch:Math.max(-80,Math.min(80,Math.round(v.pitch*180/Math.PI)))};}:undefined} value={active.sunFlare} defaultValue={project.sunFlareDefault} onChange={next=>setProject(p=>({...p,scenes:p.scenes.map(sc=>sc.id===active.id?{...sc,sunFlare:next}:sc)}))} onSaveDefault={()=>{if(!active.sunFlare){setStatus('Active d’abord le reflet sur ce panorama');return;}setProject(p=>({...p,sunFlareDefault:active.sunFlare}));setStatus('Réglage de soleil enregistré par défaut');}} onApplyAll={()=>{if(!active.sunFlare){setStatus('Active d’abord le reflet sur ce panorama');return;}const f=active.sunFlare;setProject(p=>({...p,sunFlareDefault:f,scenes:p.scenes.map(sc=>({...sc,sunFlare:f}))}));setStatus('Réglage de soleil appliqué à tous les panoramas');}}/>},
                  {key:'ambience',title:'Effets animés',hint:[active.ambientButterflies?'Papillons':null,active.ambientBirds?'Oiseaux':null].filter(Boolean).join(' · ')||'Désactivés',icon:<Sparkles size={26}/>,tone:'#ffc56d',content:<div className="properties">
                    {(['butterflies','birds'] as const).map(kind=>{
                      const field=kind==='butterflies'?'ambientButterflies':'ambientBirds';
                      const label=kind==='butterflies'?'Papillons':'Oiseaux au loin';
                      const zone=active.flightZones?.[kind],drawing=flightDraw?.sceneId===active.id&&flightDraw.kind===kind;
                      return <div className="nv-flight-settings" key={kind}>
                        <label className="toggle-row"><input type="checkbox" checked={active[field]===true} onChange={e=>{const enabled=e.target.checked;patchScene(sc=>({...sc,[field]:enabled||undefined}));}}/> {label}</label>
                        <div className="nv-flight-zone-actions">
                          <button type="button" aria-label={(drawing?'Annuler le tracé : ':zone?'Redessiner la zone de vol : ':'Définir la zone de vol : ')+label} onClick={()=>{setMode(null);setMaskDraw(null);setFlightDraw(drawing?null:{sceneId:active.id,kind});}}>{drawing?'Annuler le tracé':zone?'Redessiner la zone':'Définir la zone de vol'}</button>
                          {zone&&<button type="button" aria-label={'Supprimer la zone de vol : '+label} onClick={()=>{if(drawing)setFlightDraw(null);patchScene(sc=>{const next={...sc.flightZones};delete next[kind];return {...sc,flightZones:Object.keys(next).length?next:undefined};});}}>Supprimer le cadre</button>}
                        </div>
                      </div>;
                    })}
                    <p className="hint">Trace un cadre à la souris pour limiter le vol à cette zone du panorama. Le cadre n’apparaît pas dans la visite. Sans cadre, le trajet d’origine reste disponible.</p>
                  </div>},
                  {key:'points',title:'Points interactifs',badge:active.hotspots.length,hint:'Ouvrir la liste du panorama',icon:<PinIcon size={26}/>,tone:'#247987',content:
                    <button type="button" onClick={()=>{setMode(null);setSelectedId('');setPointDetail(null);setPanel('points');setRightHidden(false);}}>Ouvrir l’éditeur de points</button>},
                  {key:'transitions',title:'Transitions',hint:resolveSceneTransition(active,project).transitionMs===0?'Instantané':'Fondu '+resolveSceneTransition(active,project).transitionMs+' ms',icon:<Timer size={26}/>,tone:'#5fc9b4',content:(()=>{
              const settings=resolveSceneTransition(active,project);
              return <>
                <div className="section-title">FONDU ENTRE DEUX PANORAMAS</div>
                <p className="hint">Règle l’arrivée sur ce panorama, ou applique le même réglage à toute la visite.</p>
                <label>Type de fondu
                  <select value={settings.transitionStyle} onChange={e=>patchScene(sc=>({...sc,transitionStyle:e.target.value==='crossfade'?'crossfade':'dark'}))}>
                    <option value="dark">Fondu au sombre (option)</option>
                    <option value="crossfade">Fondu entre les images</option>
                  </select>
                </label>
                <label>Durée : <b>{settings.transitionMs===0?'instantané':settings.transitionMs+' ms'}</b>
                  <input aria-label="Durée du fondu" type="range" min={0} max={1500} step={50} value={settings.transitionMs} onChange={e=>patchScene(sc=>({...sc,transitionMs:Number(e.target.value)}))}/>
                </label>
                <div className="nv-close-colors">
                  {([['Instantané',0],['Rapide',150],['Normal',450],['Doux',600],['Lent',1000]] as const).map(([name,v])=>
                    <button type="button" key={v} className={'nv-trans-preset'+(settings.transitionMs===v?' is-on':'')} onClick={()=>patchScene(sc=>({...sc,transitionMs:v}))}>{name}</button>)}
                </div>
                <button type="button" className="primary" onClick={()=>{setProject(p=>applyTransitionToAll(p,settings));setStatus('Type et durée du fondu appliqués à tous les panoramas. Enregistre puis republie pour mettre à jour le lien public.');}}>Appliquer à tous les panoramas</button>
                <button type="button" className="nv-test-anim" onClick={()=>{const list=visibleScenes;const i=list.findIndex(sc=>sc.id===active.id);const next=list[(i+1)%Math.max(1,list.length)];if(next&&next.id!==active.id)selectScene(next.id);}}>▶ Passer au panorama suivant</button>
                <small className="hint-inline">Reviens ensuite à ce panorama pour tester son fondu d’arrivée.</small>
              </>;
            })()},
                  {key:'music',title:'Musique',hint:active.musicTrackId?(project.audioTracks??[]).find(t=>t.id===active.musicTrackId)?.name:'Aucune',icon:<Music size={26}/>,tone:'#ff6fa8',content:<>
              <div className="section-title">MUSIQUE DE CE PANORAMA</div>
              <label>Musique active
                <select value={active.musicTrackId??''} onChange={e=>{
                  const id=e.target.value;
                  patchScene(sc=>({...sc,musicTrackId:id||undefined,audioEnabled:id?false:sc.audioEnabled}));
                }}>
                  <option value="">Aucune musique de la bibliothèque</option>
                  {(project.audioTracks??[]).map(track=><option value={track.id} key={track.id}>{track.name}</option>)}
                </select>
              </label>
              <PixabayMusicSource/>
              <button type="button" className="import" onClick={()=>audioInput.current?.click()}>＋ Importer une musique</button>
              <button type="button" className="style-reset" onClick={()=>setPanel('music')}>Gérer la bibliothèque musicale</button>
                  </>}
                ].filter(section=>panel!=='panoramas'||section.key===panoSection)}/>
            </div>
          )}
        </div>}
        {panel==='bar' && <div className="properties nv-visitor-bar-settings">
          <div className="nv-fused-toggle" role="group" aria-label="Affichage du panneau de la barre">
            <button type="button" aria-pressed={barFused} onClick={()=>setBarFused(true)}>Panneau fusionné</button>
            <button type="button" aria-pressed={!barFused} onClick={()=>setBarFused(false)}>Écrans séparés</button>
          </div>
          {barFused?<BarIconsPanel project={project} selectedBar={selectedBar}
            buttonList={barButtonList} buttonEditor={barButtonEditor}
            generalLibrary={fusedGeneralLibrary} packsLibrary={fusedPacksLibrary} dimensions={barDimensionsBlock}
            onChangeBarStyle={changeBarStyle} onPatchProject={patch=>setProject(p=>({...p,...patch}))}
            onOpenSkins={()=>setSkinsOpen(true)}
            onOpenClassic={section=>{setBarFused(false);if(section)setHubOpen(h=>({...h,bar:section}));}}
            onSaveProject={()=>void manualSave()}/>:<>
          <div className="section-title">BARRE DE NAVIGATION <span className="counter">{project.bottomBar.length}</span></div>
          <p className="hint">Ces icônes apparaissent en bas de la visite. Clique sur un bouton dans le panorama ou dans la liste pour le modifier.</p>
          {(()=>{const barSections=[
            {key:'buttons',title:'Boutons et actions',badge:project.bottomBar.length,hint:'Ajouter, modifier, ordonner, supprimer',icon:<PanelBottom size={26}/>,tone:'#9b68e0',content:<>

          {barButtonList}
          {barButtonEditor}
            </>},
            {key:'colors',title:'Couleurs et contours',hint:'Fond, boutons… ou d’après le logo',icon:<Palette size={26}/>,tone:'#ff8a3d',content:<><ClientColorProposals project={project} onPick={style=>{setProject(p=>applyLogoBarPaletteToProject(p,style));setStatus('Palette appliquée à la barre. Enregistre avec la disquette.');}}/><div className="style-settings nv-bar-colors-controls">
            <button type="button" className="tool" onClick={()=>{setPanel('icons');setLibraryFor('global-close-icon');}}>✕ Configurer la croix de fermeture de tous les popups</button>
            {generalLibraryBlock(selectedBar?{barId:selectedBar.id}:undefined,selectedBar?'au bouton « '+selectedBar.title+' »':'')}
            <div className="style-colors">
              {barColorFields.map(field=><label className="style-color-field" key={field.key}>
                <span>{field.label}</span>
                <span className="style-picker"><input type="color" value={project.barStyle[field.key]} aria-label={field.label} onChange={e=>changeBarStyle({[field.key]:e.target.value})}/><small>{project.barStyle[field.key]}</small></span>
              </label>)}
            </div>
            {project.bottomBar.some(item=>item.iconId)&&<label className="toggle-row">
              <input type="checkbox" checked={project.barStyle.useBarGlyphs===true} onChange={e=>changeBarStyle({useBarGlyphs:e.target.checked})}/>
              Utiliser les pictogrammes intégrés aux couleurs de la barre (décoche pour retrouver le pack)
            </label>}
            <label>Épaisseur du contour de la barre : {project.barStyle.outlineWidth} px
              <input type="range" min="0" max="8" step="1" value={project.barStyle.outlineWidth} onChange={e=>changeBarStyle({outlineWidth:Number(e.target.value)})}/></label>
            <label>Épaisseur du contour des boutons : {project.barStyle.buttonOutlineWidth} px
              <input type="range" min="0" max="8" step="1" value={project.barStyle.buttonOutlineWidth} onChange={e=>changeBarStyle({buttonOutlineWidth:Number(e.target.value)})}/></label>
            <label>Arrondi de la barre : {project.barStyle.roundness} px
              <input type="range" min="0" max="60" step="1" value={project.barStyle.roundness} onChange={e=>changeBarStyle({roundness:Number(e.target.value)})}/></label>
            <button type="button" className="style-reset" onClick={()=>changeBarStyle({...defaultBarStyle(),useBarGlyphs:true,logoPalette:false})}>Restaurer les couleurs par défaut</button>
          </div>
</>},
            {key:'size',title:'Dimensions de la barre',hint:project.barStyle.height?project.barStyle.height+' px':'Taille automatique',icon:<Ruler size={26}/>,tone:'#2bb3d6',content:<><><BarDimensions style={project.barStyle} onChange={changeBarStyle} size={project.bottomBar.length?Math.max(...project.bottomBar.map(barIconSize)):48} onSize={size=>setProject(p=>withBarSize(p,size))}/><label className="toggle-row"><input type="checkbox" checked={project.barIconTrim===true} onChange={e=>setProject(p=>({...p,barIconTrim:e.target.checked}))}/> Remplir les boutons : rogner les marges transparentes des icônes (toutes à la même taille)</label><label className="toggle-row"><input type="checkbox" checked={project.barStyle.boutonsRelief3D===true} onChange={e=>changeBarStyle({boutonsRelief3D:e.target.checked})}/> Boutons en relief 3D : ombre portée et reflet accentués sur les boutons ronds de la barre</label><label className="toggle-row"><input type="checkbox" checked={project.barStyle.barrePilule===true} onChange={e=>changeBarStyle({barrePilule:e.target.checked})}/> Barre pilule : barre du bas blanche en pilule, libellés sous les boutons, bouton actif rempli de la couleur du skin</label><label className="toggle-row"><input type="checkbox" checked={project.barStyle.planHautDroite===true} onChange={e=>changeBarStyle({planHautDroite:e.target.checked})}/> Bouton Plan centré en haut : le plan s’affiche en grand au clic et se referme au second clic</label></></>},
            {key:'uniform',title:'Harmoniser les boutons',hint:'Tailles, marges et styles communs',icon:<SlidersHorizontal size={26}/>,tone:'#12a99c',content:<BarUniformPanel project={project} selectedBar={selectedBar} setProject={setProject} onStyle={changeBarStyle} onMessage={setStatus} theme={effectiveBar}/>},
            {key:'skins',title:'Skins',hint:'Enregistrer ou appliquer',icon:<Layers size={26}/>,tone:'#2fbf8f',onClick:()=>setSkinsOpen(true)}
          ];
          const mainColors=barColorFields.filter(f=>f.key==='background'||f.key==='button'||f.key==='icon');
          const advColors=barColorFields.filter(f=>!mainColors.includes(f));
          const colorField=(field:typeof barColorFields[number])=><label className="style-color-field" key={field.key}>
            <span>{field.label}</span>
            <span className="style-picker"><input type="color" value={project.barStyle[field.key]} aria-label={field.label} onChange={e=>changeBarStyle({[field.key]:e.target.value})}/><small>{project.barStyle[field.key]}</small></span>
          </label>;
          if(!barV2)return <><button type="button" className="nv-bar2-try" onClick={()=>setBarV2(true)}>✨ Essayer la nouvelle page Barre (test)</button>
            <SectionHub id="bar" open={hubOpen.bar??null} onOpenChange={k=>setHubOpen(h=>({...h,bar:k}))} forceOpen={null} sections={barSections}/></>;
          return <div className="nv-bar2">
            <div className="nv-bar2-head"><span>Tout se règle ici, l’aperçu à droite bouge en direct.</span><button type="button" onClick={()=>setBarV2(false)}>Ancienne page</button></div>
            <section className="nv-bar2-card"><h3 className="nv-bar2-title">Boutons <small>{project.bottomBar.length}</small></h3><div className="nv-bar2-split">{barSections.find(x=>x.key==='buttons')?.content}{!selectedBar&&<p className="nv-bar2-placeholder">← Choisis un bouton pour le modifier ici.</p>}</div></section>
            <section className="nv-bar2-card"><h3 className="nv-bar2-title">Style de la barre</h3>
              <div className="style-colors nv-bar2-colors">{mainColors.map(colorField)}</div>
              <details className="nv-bar2-adv"><summary>Réglages avancés <small>logo, contours, arrondi, dimensions, harmoniser, croix</small></summary>
                <ClientColorProposals project={project} onPick={style=>{setProject(p=>applyLogoBarPaletteToProject(p,style));setStatus('Palette appliquée à la barre. Enregistre avec la disquette.');}}/>
                <div className="style-colors nv-bar2-colors">{advColors.map(colorField)}</div>
                <label>Épaisseur du contour de la barre : {project.barStyle.outlineWidth} px<input type="range" min="0" max="8" step="1" value={project.barStyle.outlineWidth} onChange={e=>changeBarStyle({outlineWidth:Number(e.target.value)})}/></label>
                <label>Épaisseur du contour des boutons : {project.barStyle.buttonOutlineWidth} px<input type="range" min="0" max="8" step="1" value={project.barStyle.buttonOutlineWidth} onChange={e=>changeBarStyle({buttonOutlineWidth:Number(e.target.value)})}/></label>
                <label>Arrondi de la barre : {project.barStyle.roundness} px<input type="range" min="0" max="60" step="1" value={project.barStyle.roundness} onChange={e=>changeBarStyle({roundness:Number(e.target.value)})}/></label>
                {project.bottomBar.some(item=>item.iconId)&&<label className="toggle-row"><input type="checkbox" checked={project.barStyle.useBarGlyphs===true} onChange={e=>changeBarStyle({useBarGlyphs:e.target.checked})}/> Pictogrammes intégrés aux couleurs de la barre (décoche pour retrouver le pack)</label>}
                <button type="button" className="tool" onClick={()=>{setPanel('icons');setLibraryFor('global-close-icon');}}>✕ Croix de fermeture des popups</button>
                {generalLibraryBlock(selectedBar?{barId:selectedBar.id}:undefined,selectedBar?'au bouton « '+selectedBar.title+' »':'')}
                {barSections.find(x=>x.key==='size')?.content}
                {barSections.find(x=>x.key==='uniform')?.content}
                <button type="button" className="tool" onClick={()=>setSkinsOpen(true)}>Skins : enregistrer ou appliquer</button>
                <button type="button" className="style-reset" onClick={()=>changeBarStyle({...defaultBarStyle(),useBarGlyphs:true,logoPalette:false})}>Restaurer les couleurs d’origine</button>
              </details>
            </section>
          </div>;})()}
          </>}
        </div>}
        {panel==='medialib' && <div className="properties">
          <InspectorSection title="Photos, vidéos et PDF de cette visite" initiallyOpen>
            <MediaLibraryPanel key={mediaVisitAtRender+':'+(currentSpace?.id??'all')} items={libraryForVisitSpace(project,currentSpace)} capacity={300-(project.mediaLibrary?.length??0)+libraryForVisitSpace(project,currentSpace).length} onChange={items=>setProject(p=>mediaVisitAtRender!==mediaVisit.current?p:syncBarPhotoCategories({...p,mediaLibrary:replaceVisitSpaceLibrary(p,currentSpace,items)}))} selected={selected}
              categories={project.photoCategories??[]} onCategoriesChange={photoCategories=>setProject(p=>{
                if(mediaVisitAtRender!==mediaVisit.current)return p;
                const keys=new Set(photoCategories.map(category=>category.id));
                const deleted=new Set((p.photoCategories??[]).filter(category=>!keys.has(category.id)).map(category=>category.id));
                return {...p,photoCategories,...(deleted.size?{mediaLibrary:(p.mediaLibrary??[]).map(item=>item.categoryId&&deleted.has(item.categoryId)?{...item,categoryId:undefined}:item)}:{})};
              })}
              onApply={item=>{
                if(item.kind==='pdf'){
                  if(selected?.type==='image'&&item.provider==='local'&&item.data)applyPointPdf({name:item.name.slice(0,120),data:item.data},activeId,selected.id);
                  return;
                }
                const r=resolveLink(item);
                const retitle=selected&&(!selected.title||/^(photo|image|vid)/i.test(selected.title))?{title:item.name}:{};
                if(item.provider==='local'&&item.data){
                  // Fichier importé : il est copié dans le point (affichage en fenêtre ou en incrustation, comme avant).
                  if(item.kind==='photo')patchPoint({imageDataUrl:item.data,imageUrl:undefined,...retitle});
                  else patchPoint({videoDataUrl:item.data,videoUrl:'',videoEmbed:undefined,...retitle});
                }
                else if(item.kind==='photo'&&r.image)patchPoint({imageUrl:r.image,imageDataUrl:undefined,mediaDisplay:'popup',...retitle});
                else if(item.kind==='video')patchPoint(r.video?{videoUrl:r.video,videoEmbed:undefined,videoDataUrl:undefined,mediaDisplay:'popup',videoOpenFullscreen:true}:{videoEmbed:r.embed,videoUrl:'',videoDataUrl:undefined,mediaDisplay:'popup',videoOpenFullscreen:true});
                setStatus('« '+item.name+' » appliqué au point sélectionné');
              }}/>
          </InspectorSection>
        </div>}
        {panel==='elements' && <div className="properties nv-points-module">
          <div className="section-title">POINTS INTERACTIFS <span className="counter">{active?.hotspots.length??0}</span></div>
          {!active?<p className="hint">Aucun panorama ouvert.</p>:<>
          <SectionHub id="points-v11" open={pointSection} onOpenChange={setPointSection} sections={[
            {key:'existing',title:'Points existants',hint:active.hotspots.length+' point(s)',icon:<PinIcon size={26}/>,tone:'#22aaa6',content:<>
            <p className="hint">La liste des points du panorama, la recherche, le filtre et les actions (centrer, dupliquer, supprimer) vivent à un seul endroit : le panneau Points.</p>
            <button type="button" className="tool" onClick={()=>{setPanel('points');setRightHidden(false);}}>Ouvrir le panneau Points</button>
          </>},
            {key:'create',title:'Créer un point',hint:'Les 5 types de points',icon:<Plus size={26}/>,tone:'#df8c38',content:<><p className="hint">Choisis un type puis clique dans la vue 360°.</p><div className="nv-points-create" >
              {([['navigation','➜','Navigation'],['information','ⓘ','Information'],['lien','↗','Lien'],['image','▣','Photo'],['video','▶','Vidéo']] as const).map(([type,glyph,label])=><button type="button" className={'tool'+(mode===type?' is-active':'')} key={type} aria-pressed={mode===type} disabled={preview} onClick={()=>{if(autoNavigation)stopAutoNavigation();setSelectedId('');setMode(mode===type?null:type);}}><span aria-hidden="true">{glyph}</span> {label}</button>)}
              {mode&&<button type="button" onClick={()=>setMode(null)}>Annuler la pose</button>}
            </div>
            </>},
            {key:'library',title:'Bibliothèque',hint:'Glisser des icônes et packs',icon:<Layers size={26}/>,tone:'#32a780',content:<><button type="button" className="tool" onClick={()=>{setLibraryFor(null);setIconSection('general');setPanel('icons');}}>Ouvrir le module Icônes</button><details className="nv-more"><summary>Icônes à glisser dans le panorama</summary>          <div className="section-title">ICÔNES DISPONIBLES</div>
          <div className="elements-icon-grid">
            {project.icons.filter(icon=>!(project.hiddenAvailableIcons??[]).includes(icon.id)).map(icon=><div className="nv-element-icon-wrap" key={icon.id}><button type="button" draggable
              onDragStart={e=>{e.dataTransfer.setData('application/x-nv-icon',icon.id);e.dataTransfer.effectAllowed='copy';}}
              onClick={()=>setStatus('Glisse « '+icon.name+' » dans le panorama pour créer un point')}
              title={'Faire glisser '+icon.name+' sur le panorama'}>
              <img src={icon.dataUrl} alt=""/><span>{icon.name}</span>
            </button><button type="button" className="nv-element-icon-hide" aria-label={'Masquer '+icon.name} title="Masquer sans supprimer l'icône du projet" onClick={()=>setProject(p=>({...p,hiddenAvailableIcons:[...new Set([...(p.hiddenAvailableIcons??[]),icon.id])]}))}>−</button></div>)}
          </div>
          {!!project.hiddenAvailableIcons?.length&&<button type="button" className="quiet" onClick={()=>setProject(p=>({...p,hiddenAvailableIcons:[]}))}>Réafficher les icônes masquées ({project.hiddenAvailableIcons.length})</button>}
          {(collectIconSets().length>0||hiddenIconSetCount()>0)&&<>
            <div className="section-title">JEUX D’ICÔNES (NORMAL + SURVOL + CLIC)</div>
            <div className="icon-set-grid">{collectIconSets().map(set=><div className="icon-set-wrap" key={set.key}>
              <button type="button" className="icon-set" draggable
                onDragStart={e=>{e.dataTransfer.setData('application/x-nv-icon',JSON.stringify({iconId:set.iconId,hoverIconId:set.hoverIconId,pressedIconId:set.pressedIconId,size:set.size}));e.dataTransfer.effectAllowed='copy';}}
                onClick={()=>setStatus('Glisse ce jeu dans le panorama pour créer un point avec ses 3 états')}
                title={'Faire glisser sur le panorama · utilisé par : '+set.users.join(', ')}>
                {iconSetCells(set).map(([label,url])=><span className="icon-set-cell" key={label}><img src={url} alt=""/><small>{label}</small></span>)}
                <span className="icon-set-size">{set.size} px</span>
              </button>
              <button type="button" className={'nv-icon-set-favorite'+(project.favoriteNavigationIconSet===set.key?' is-active':'')} title="Flèche favorite du projet" aria-pressed={project.favoriteNavigationIconSet===set.key} onClick={()=>setNavigationIconFavorite(set.key)}>{project.favoriteNavigationIconSet===set.key?'★':'☆'}</button>
        <button type="button" className="icon-set-hide" title="Retirer ce jeu de la liste (aucun bouton ni point n'est modifié)" aria-label="Retirer ce jeu de la liste" onClick={()=>hideIconSet(set.key)}><XMark/></button>
            </div>)}</div>
            {restoreHiddenLink()}
          </>}
          <button className="import" type="button" onClick={()=>iconInput.current?.click()}>＋ Importer une icône PNG</button>
          </details></>}
          ]}/>
          {pointSection===null&&<div className="nv-points-summary"><strong>Points du panorama</strong>{active.hotspots.slice(0,5).map(h=><button type="button" className="point-item-btn" key={h.id} onClick={()=>selectPointForEditing(h.id)}><span className="point-item-info"><strong>{h.type==='navigation'?displaySceneName(project.scenes.find(sc=>sc.id===h.target)?.name||h.title):h.title||'Sans titre'}</strong><small>{h.type==='navigation'&&h.sphere?'Sphère de navigation':pointTypeLabels[h.type]}</small>{hotspotHasMissingMedia(h)&&<span className="nv-missing-badge">⚠ Média manquant</span>}</span><ChevronRight size={16}/></button>)}{active.hotspots.length>5&&<button type="button" className="tool" onClick={()=>setPointSection('existing')}>Voir tous les points</button>}</div>}
          </>}
        </div>}
        {panel==='intro' && <div className="properties nv-intro-premium">
          <div className="nv-module-heading"><span className="nv-module-heading-icon"><Play size={25}/></span><div><strong>Introduction de la visite</strong><small>Logo, accueil et animations</small></div></div>
          <div className="nv-intro-summary"><span>{project.introDesign?.enabled?'Introduction automatique activée':'Introduction automatique désactivée'}</span><b>{project.introDuration??6} s</b></div>
          <div className="section-title">INTRODUCTION AUTOMATIQUE <span className="counter">NovaStudio AI</span></div>
          <p className="hint">Une introduction créée ici, sans site externe : texte, logo, style et animation. Elle s’efface seule à la durée réglée plus bas, ou dès que le visiteur clique sur le bouton.</p>
          <label className="toggle-row"><input type="checkbox" checked={!!project.introDesign?.enabled} onChange={e=>patchIntroDesign({enabled:e.target.checked})}/> Activer l’introduction automatique</label>
          {(project.introUrl??'').startsWith('https://')&&<p className="warning-inline">Une adresse d’introduction externe est déjà définie plus bas : elle reste prioritaire. Vide ce champ pour utiliser l’introduction automatique.</p>}
          <InspectorSection title="Style et texte de bienvenue" initiallyOpen>
          <div className="section-title">STYLE</div>
          <div className="nv-brand-styles" role="radiogroup" aria-label="Style de l’introduction">
            {INTRO_STYLES.map(s=><button key={s.id} type="button" role="radio" aria-checked={(project.introDesign?.styleId??'premium')===s.id}
              className={'nv-brand-style'+((project.introDesign?.styleId??'premium')===s.id?' is-on':'')} onClick={()=>patchIntroDesign({styleId:s.id})}>{s.label}</button>)}
          </div>
          <label>Titre
            <input value={project.introDesign?.title??''} maxLength={INTRO_LIMITS.title} placeholder={project.name} onChange={e=>patchIntroDesign({title:e.target.value})}/>
          </label>
          <label>Phrase d’accueil
            <input value={project.introDesign?.subtitle??''} maxLength={INTRO_LIMITS.subtitle} placeholder="Bienvenue dans votre visite" onChange={e=>patchIntroDesign({subtitle:e.target.value})}/>
          </label>
          <label>Texte du bouton
            <input value={project.introDesign?.buttonLabel??'Découvrir'} maxLength={INTRO_LIMITS.button} onChange={e=>patchIntroDesign({buttonLabel:e.target.value})}/>
          </label>
          </InspectorSection>
          <InspectorSection title="Couleurs et apparence" initiallyOpen>
          <div className="section-title">COULEURS DE L’INTRODUCTION</div>
          <label>Fond de l’introduction
            <input type="color" value={project.introDesign?.backgroundColor??INTRO_DEFAULT_COLORS.background} onChange={e=>patchIntroDesign({backgroundColor:e.target.value})}/>
          </label>
          <label>Fond du bouton de l’introduction
            <input type="color" value={project.introDesign?.buttonColor??INTRO_DEFAULT_COLORS.button} onChange={e=>patchIntroDesign({buttonColor:e.target.value})}/>
          </label>
          <label className="toggle-row"><input type="checkbox" checked={!project.introDesign?.welcomeColor}
            onChange={e=>{const d=project.introDesign;const cover=d?.animation==='iris'||d?.animation==='curtain'||d?.animation==='sweep';patchIntroDesign({welcomeColor:e.target.checked?undefined:introWelcomeColor(d?.buttonColor??INTRO_DEFAULT_COLORS.button,cover?'#394846':d?.backgroundColor??INTRO_DEFAULT_COLORS.background)});}}/>
            Couleur automatique du texte d’accueil
          </label>
          {project.introDesign?.welcomeColor&&<label>Couleur du texte d’accueil
            <input type="color" value={project.introDesign.welcomeColor} onChange={e=>patchIntroDesign({welcomeColor:e.target.value})}/>
          </label>}
          </InspectorSection>
          <InspectorSection title="Fenêtre de choix du son" initiallyOpen>
          <SoundChoiceAppearance project={project} theme={effectiveBar} onChange={soundChoiceStyle=>setProject(p=>({...p,soundChoiceStyle}))}/>
          </InspectorSection>
          <InspectorSection title="Logo et animation" initiallyOpen>
          {project.introDesign?.logoDataUrl&&<div className="nv-intro-logo-preview"><img src={project.introDesign.logoDataUrl} alt="Logo de l’introduction"/></div>}
          <label>Forme du cadre du logo
            <select value={project.introDesign?.logoShape??'original'} onChange={e=>patchIntroDesign({logoShape:e.target.value as IntroDesign['logoShape']})}>
              {INTRO_LOGO_SHAPES.map(shape=><option key={shape.id} value={shape.id}>{shape.label}</option>)}
            </select>
          </label>
          <label>Effet d’entrée
            <select value={project.introDesign?.animation??'fade'} onChange={e=>patchIntroDesign({animation:e.target.value as IntroDesign['animation']})}>
              {INTRO_ANIMATIONS.map(a=><option key={a.id} value={a.id}>{a.label}</option>)}
            </select>
          </label>
          <small className="hint-inline">L’iris, le rideau et le balayage révèlent le panorama de départ, puis le logo et le titre.</small>
          <div className="nv-brand-pack-actions">
            <button type="button" className="import" onClick={()=>logoInput.current?.click()}>{project.introDesign?.logoDataUrl?'Remplacer le logo':'Ajouter un logo'}</button>
            {project.introDesign?.logoDataUrl&&<button type="button" className="quiet" onClick={()=>patchIntroDesign({logoDataUrl:undefined})}>Retirer le logo</button>}
          </div>
          <input ref={logoInput} hidden type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{void importIntroLogo(e.target.files?.[0]);e.target.value='';}}/>
          </InspectorSection>
          <small className="hint-inline">Durée : {project.introDuration??6} s (réglée dans la section ci-dessous).</small>
          <button type="button" className="primary nv-intro-test" disabled={!project.introDesign} onClick={()=>setIntroPreview(true)}><Play size={17}/> Prévisualiser l’introduction</button>
          <InspectorSection title="Introduction externe (facultatif)">
          <p className="hint">Chaque visite possède son URL d’introduction. L’introduction apparaît au lancement puis passe automatiquement au premier panorama, sans bouton supplémentaire.</p>
          <label className="toggle-row"><input type="checkbox" checked={project.introEnabled} onChange={e=>setProject(p=>({...p,introEnabled:e.target.checked}))}/> Activer l’introduction</label>
          <label>Adresse HTTPS de l'introduction
            <input type="url" value={project.introUrl} placeholder="https://intro-au-bureau-narbonne.vercel.app/" onChange={e=>setProject(p=>({...p,introUrl:e.target.value}))}/>
          </label>
          <small className="hint-inline">Exemple : intro-au-bureau-narbonne.vercel.app. Une URL différente par projet.</small>
          </InspectorSection>
          <InspectorSection title="Durée et transition" initiallyOpen>
          <label>Durée avant le premier panorama : {project.introDuration??6} secondes
            <input type="range" min="2" max="60" step="1" value={project.introDuration??6}
              onChange={e=>setProject(p=>({...p,introDuration:Number(e.target.value)}))}/>
          </label>
          <small className="hint-inline">La transition s'effectue automatiquement à la durée réglée, indépendamment de la durée de la vidéo et sans attendre de clic.</small>
          <button type="button" className="import" onClick={()=>{if(project.introUrl.startsWith('https://')){setActiveId(startSceneId(visibleScenes));setMode(null);setSelectedId('');setPreview(true);setIntroEnding(false);setIntroVisible(true);}else setStatus('Renseigne d’abord une URL HTTPS valide');}}>Tester l’introduction externe</button>
          <p className="hint">Dans le dossier HTML exporté, cette introduction sera présentée avant l’entrée dans la visite.</p>
          </InspectorSection>
        </div>}
        {panel==='plan' && <div className="properties nv-plan-module">
          <div className="nv-module-heading"><span className="nv-module-heading-icon"><MapIcon size={25}/></span><div><strong>Plans de la visite</strong><small>{currentSpace?currentSpace.name:'Projet principal'}</small></div></div>
          <div className="nv-module-stats"><span><b>{plansInSpace(project,currentSpace).length}</b> Plans</span><span><b>{visibleScenes.length}</b> Panoramas</span></div>
          <div className="nv-module-scope"><Layers size={16}/><span>{currentSpace?'Espace : '+currentSpace.name:'Projet principal'}</span><button type="button" onClick={()=>setSpacesDrawerOpen(v=>!v)}>Espaces</button></div>
          <InspectorSection title="Bouton Plan centré en haut" initiallyOpen>
            <PlanButtonAppearance style={effectiveBar} barButton={project.bottomBar.find(item=>item.type==='plan')?.buttonColors} onChange={changeBarStyle}/>
          </InspectorSection>
          <InspectorSection title={currentSpace?'Plans de l’espace « '+currentSpace.name+' »':'Plans du projet principal'} initiallyOpen>
            <p className="hint-inline">{currentSpace?'Ces plans et leurs repères sont propres à cet espace. Les autres espaces conservent leurs propres plans et panoramas.':'Ces plans appartiennent au projet principal. Choisis un espace pour lui attribuer ses propres plans.'}</p>
            <FloorPlanEditor renderPreview={id=>{const scene=project.scenes.find(sc=>sc.id===id);return scene?<FullscreenGalleryHoverPreview scene={scene} thumb={sceneThumbs[id]}/>:null;}} plans={plansInSpace(project,currentSpace)} scenes={visibleScenes} thumbs={sceneThumbs} onChange={plans=>setProject(p=>updatePlansInSpace(p,currentSpace,plans))}
              hasPlanButton={project.bottomBar.some(item=>item.type==='plan')}
              onAddButton={()=>{if(project.bottomBar.length>=20){setStatus('20 boutons maximum');return;}setProject(p=>({...p,bottomBar:[...p.bottomBar,{id:uid(),title:'Plan',type:'plan',builtinIcon:'map',target:'',text:'',url:''}]}));}}
              onPreview={()=>{setPreview(true);setRightHidden(true);setIntroVisible(false);setFloorPlanOpen(true);}}/>
          </InspectorSection>
        </div>}
        {panel==='agencies'&&<div className="properties"><AgencyDirectoryPanel managementOpen={agentsOpen} onManage={()=>setAgentsOpen(true)}/></div>}
        {panel==='settings' && <div className="properties nv-settings-premium">
          <div className="nv-module-heading"><span className="nv-module-heading-icon"><SettingsIcon size={25}/></span><div><strong>Paramètres de la visite</strong><small>Réglages généraux · tous les panoramas</small></div></div>
          <SettingsHub compact={!wideNow} open={hubOpen.settings??null} onOpenChange={k=>setHubOpen(h=>({...h,settings:k}))} onSave={()=>{void manualSave();}} sections={[
{key:'languages',title:"Langues de la visite",hint:"Langues et traductions",icon:<Globe size={26}/>,tone:'#387dc3',content:<>

            <p className="hint">Les visiteurs choisissent leur langue avec les drapeaux. Coche ici celles que tu proposes ; le texte traduit se saisit ensuite dans chaque point Information.</p>
            <div className="nv-setup-languages">{STUDIO_LANGUAGES.map(lang=><label key={lang.code}><input type="checkbox" checked={activeLanguages.includes(lang.code)} onChange={e=>{const checked=e.target.checked;setProject(p=>{const current=p.languages??STUDIO_LANGUAGES.map(l=>l.code);const languages=checked?[...new Set([...current,lang.code])]:current.filter(code=>code!==lang.code);return languages.length?{...p,languages}:p;});}}/><span>{lang.flag}</span>{lang.name}</label>)}</div>
          
</>},
{key:'agent',title:"Agent immobilier",hint:"Profil et coordonnées",icon:<UserRound size={26}/>,tone:'#a16be1',content:<>

            <AgentPicker profile={project.clientProfile} managementOpen={agentsOpen} onManage={()=>setAgentsOpen(true)}
              onPick={agent=>setProject(p=>applyAgent(p,agent??emptyAgent()))}
              onUseCard={async url=>{
                if(hasConflictingAgentCard(project,url)&&!await confirmAsk('Le bouton Info contient déjà un lien ou du texte. Le remplacer par la carte de visite ?'))return;
                const next=applyAgentCard(project,url);
                if(next===project){setStatus('Aucun changement : carte déjà utilisée ou barre de boutons complète.');return;}
                setProject(p=>applyAgentCard(p,url));
                setStatus('Carte de visite ajoutée au brouillon. Rien n’a été republié.');
              }}/>
          
</>},
{key:'users',title:"Utilisateurs de la visite",hint:"Accès et invitations — écran Partage",icon:<Users size={26}/>,tone:'#4f7cff',onClick:()=>openShare('access')},
{key:'panoramas',title:"Panoramas du projet",hint:"Ouvrir la Galerie 360°",icon:<Images size={26}/>,tone:'#189dc0',onClick:()=>setPanel('panoramas')},
{key:'windows',title:"Animation des fenêtres (info, photo, vidéo, galeries, plan)",hint:"Ouverture et durée",icon:<Sparkles size={26}/>,tone:'#ef5b7b',content:<>

            <p className="hint">Ce style s’applique à toutes les fenêtres de la visite : informations, photos, vidéos, galeries et plan. Il s’applique aussi à l’aperçu.</p>
            <button type="button" className="primary" onClick={()=>{document.documentElement.dataset.windowAnim=project.windowAnimation??'fade';setWindowDemo(true);}}>▶ Tester l’animation</button>
            <label>Durée d’ouverture : {project.windowAnimationMs??700} ms
              <input type="range" min={200} max={2000} step={50} value={project.windowAnimationMs??700} onChange={e=>setProject(p=>({...p,windowAnimationMs:Number(e.target.value)}))}/>
            </label>
            <label>Style
              <select value={project.windowAnimation??'fade'} onChange={e=>setProject(p=>({...p,windowAnimation:e.target.value as WindowAnimation}))}>
                {WINDOW_ANIMATIONS.map(a=><option key={a.id} value={a.id}>{a.label}</option>)}
              </select>
            </label>
          
</>},
{key:'halo',title:"Cadre doré des photos et vidéos",hint:"Signal des médias",icon:<Star size={26}/>,tone:'#d4a12c',content:<>

            <p className="hint">Le fin contour doré qui signale les photos et vidéos cliquables dans la visite. Cette case le supprime partout, sur tous les panoramas.</p>
            <label className="toggle-row"><input type="checkbox" checked={!!project.hideFrameHalo} onChange={e=>setProject(p=>({...p,hideFrameHalo:e.target.checked||undefined}))}/> Supprimer le cadre doré partout</label>
          
</>},
{key:'download',title:"Télécharger les photos et vidéos",hint:"ZIP du projet · visiteurs",icon:<Download size={26}/>,tone:'#3aa0d8',content:<MediaDownloadSettings project={project} onAllowVisitors={allow=>setProject(p=>({...p,allowMediaDownload:allow||undefined}))} onStatus={setStatus}/>},
{key:'names',title:"Rectangle avec le nom des pièces (en haut)",hint:"Affichage des noms",icon:<Info size={26}/>,tone:'#299b71',content:<>

            <p className="hint">Le petit cadre qui affiche le nom du panorama en haut de la visite. Ces deux cases le masquent partout, quel que soit le réglage des dossiers ou des panoramas.</p>
            <label className="toggle-row"><input type="checkbox" checked={!!project.hideRoomNames} onChange={e=>setProject(p=>({...p,hideRoomNames:e.target.checked||undefined}))}/> Masquer dans la visite immersive</label>
            <label className="toggle-row"><input type="checkbox" checked={!!project.hideRoomNamesVr} onChange={e=>setProject(p=>({...p,hideRoomNamesVr:e.target.checked||undefined}))}/> Masquer dans le casque (VR)</label>
            <small className="hint-inline">Pour garder le cadre seulement sur certains panoramas : décochez ici, puis réglez chaque dossier ou chaque panorama (tuile « Nom du panorama »).</small>
          
</>},
{key:'close',title:"Croix de fermeture (toutes les fenêtres)",hint:"Couleurs et icônes",icon:<X size={26}/>,tone:'#c35d8d',content:<>

            {closeColorControls()}
            <button type="button" className="tool" onClick={()=>{setIconSection('close');setLibraryFor('global-close-icon');setPanel('icons');}}>Choisir l’icône de la croix (pack) — module Icônes</button>
          
</>},
{key:'button',title:"Personnaliser le bouton Paramètres",hint:"Packs, taille et couleurs",icon:<SettingsIcon size={26}/>,tone:'#637e95',content:<>

          <p className="hint">Les changements sont visibles immédiatement. Passe en aperçu pour tester le menu son et langue.</p>
          {settingsBurgerControls()}
          {!editableBurger&&<>
          <div className="section-title">PACK D’ICÔNES — NORMAL, SURVOL, PRESSÉ</div>
          <button type="button" className="import" disabled={project.icons.length>147} onClick={()=>{
            if(project.icons.length>147){setStatus('Bibliothèque pleine : supprime un ancien pack avant d’en ajouter un autre.');return;}
            try{
              const g=settingsGlyphs();
              const mk=(name:string,dataUrl:string)=>({id:uid(),name,dataUrl});
              const existing=buildIconSets(project.icons).map(p=>p.name.toLocaleLowerCase('fr'));
              let label='Paramètres doré 3D',n=2;
              while(existing.includes(label.toLocaleLowerCase('fr')))label='Paramètres doré 3D '+n++;
              const a=mk(label+' · Normal',g.normal),b=mk(label+' · Survol',g.hover),c=mk(label+' · Pressé',g.pressed);
              const next=validateProject({...project,icons:[...project.icons,a,b,c],
                settingsIconId:a.id,settingsHoverIconId:b.id,settingsPressedIconId:c.id});
              setProject(next);
              setStatus('Pack « '+label+' » créé : Normal, Survol, Pressé. Il est appliqué au bouton Paramètres et disponible dans la bibliothèque. Sauvegarde avec la disquette.');
            }catch(e){setStatus('Impossible de créer le pack Paramètres : '+String(e));}
          }}>⚙ Créer et utiliser mon pack Paramètres doré 3D (Normal · Survol · Pressé)</button>
          <button type="button" className="nv-harmonize" onClick={()=>{
            void (async()=>{
              try{
                setStatus('Harmonisation des boutons en cours…');
                const next=await harmonizeWithBar(project);
                setProject(next);
                setStatus('Tous les boutons (barre, son, paramètres, flèche, photo, vidéo, plan) ont maintenant la couleur de la barre. Sauvegarde avec la disquette.');
              }catch(e){setStatus('Impossible d’harmoniser les boutons : '+(e instanceof Error?e.message:String(e)));}
            })();
          }}>🎨 Mettre tous les boutons à la couleur de la barre</button>
          <GlossyPackMaker key={JSON.stringify(project.glossyStyle??null)} initial={project.glossyStyle} defaultLabel="Bouton glossy"
            onAddToBar={(keys,style)=>{
              void (async()=>{
                try{
                  const room=20-project.bottomBar.length;
                  if(keys.length>room){setStatus('La barre accepte encore '+room+' bouton(s) (20 maximum).');return;}
                  if(project.icons.length+keys.length*3>147){setStatus('Bibliothèque pleine : supprime des packs avant d’en créer.');return;}
                  const newIcons:{id:string;name:string;dataUrl:string}[]=[];
                  const items:BottomBarItem[]=[];
                  for(const key of keys){
                    const choice=BAR_CHOICES.find(c=>c.key===key);
                    if(!choice)continue;
                    const Glyph=glyphs[key as keyof typeof glyphs] as unknown as ComponentType<Record<string,unknown>>;
                    const states=await glossyIconStates({...style,glyph:await glyphPng(Glyph)});
                    const a={id:uid(),name:choice.label+' · glossy · Normal',dataUrl:states.normal};
                    const b={id:uid(),name:choice.label+' · glossy · Survol',dataUrl:states.hover};
                    const c={id:uid(),name:choice.label+' · glossy · Pressé',dataUrl:states.pressed};
                    newIcons.push(a,b,c);
                    items.push({id:uid(),title:choice.label,type:choice.type,target:'',text:'',url:'',builtinIcon:key,
                      iconId:a.id,hoverIconId:b.id,pressedIconId:c.id,iconSize:40,...(choice.type==='gallery'?{gallery:[]}:{})} as BottomBarItem);
                  }
                  setProject(validateProject({...project,icons:[...project.icons,...newIcons],glossyStyle:style,bottomBar:[...project.bottomBar,...items]}));
                  setStatus(items.length+' bouton(s) ajouté(s) à la barre avec leur icône glossy. Sauvegarde avec la disquette.');
                }catch(e){setStatus('Impossible d’ajouter les boutons : '+String(e));}
              })();
            }}
            onCreateMotifs={style=>{
              void (async()=>{
                try{
                  if(project.icons.length+VISIT_MOTIFS.length*3>147){setStatus('Bibliothèque pleine : supprime des packs avant d’en créer.');return;}
                  const made:Record<string,{iconId:string;hoverIconId:string;pressedIconId:string}>={};
                  const newIcons:{id:string;name:string;dataUrl:string}[]=[];
                  for(const motif of VISIT_MOTIFS){
                    const Glyph=glyphs[motif.key] as unknown as ComponentType<Record<string,unknown>>;
                    const states=await glossyIconStates({...style,glyph:await glyphPng(Glyph)});
                    const a={id:uid(),name:motif.label+' · glossy · Normal',dataUrl:states.normal};
                    const b={id:uid(),name:motif.label+' · glossy · Survol',dataUrl:states.hover};
                    const c={id:uid(),name:motif.label+' · glossy · Pressé',dataUrl:states.pressed};
                    newIcons.push(a,b,c);
                    made[motif.key]={iconId:a.id,hoverIconId:b.id,pressedIconId:c.id};
                  }
                  setProject(validateProject({...project,icons:[...project.icons,...newIcons],glossyStyle:style,
                    defaultNavigationIcon:{...made.arrow,iconSize:40},
                    defaultPhotoIcon:{...made.camera,iconSize:40},
                    defaultVideoIcon:{...made.video,iconSize:40},
                    soundOnIconId:made.soundOn.iconId,soundOnHoverIconId:made.soundOn.hoverIconId,soundOnPressedIconId:made.soundOn.pressedIconId,
                    soundOffIconId:made.soundOff.iconId,soundOffHoverIconId:made.soundOff.hoverIconId,soundOffPressedIconId:made.soundOff.pressedIconId,
                    settingsIconId:made.settings.iconId,settingsHoverIconId:made.settings.hoverIconId,settingsPressedIconId:made.settings.pressedIconId,
                    bottomBar:project.bottomBar.map(item=>{const k=item.builtinIcon;return item.iconId||!k||!made[k]?item:{...item,...made[k]};})}));
                  setStatus('Icônes glossy de la visite créées (flèche, photo, vidéo, localisation, images, carte, panorama, restaurant) et utilisées par défaut. Sauvegarde avec la disquette.');
                }catch(e){setStatus('Impossible de créer les icônes glossy : '+String(e));}
              })();
            }}
            onCreateBar={style=>{
              void (async()=>{
                try{
                  const packs=await glossyBarPacks(project.bottomBar,style,glyphs as unknown as Record<string,ComponentType<Record<string,unknown>>>,Info as unknown as ComponentType<Record<string,unknown>>);
                  if(!packs.length){setStatus('Tous les boutons ont déjà une icône personnalisée.');return;}
                  if(project.icons.length+packs.length*3>147){setStatus('Bibliothèque pleine : supprime des packs avant d’en créer.');return;}
                  const newIcons:{id:string;name:string;dataUrl:string}[]=[];
                  const byItem=new Map<string,{iconId:string;hoverIconId:string;pressedIconId:string}>();
                  for(const {item,states} of packs){
                    const a={id:uid(),name:(item.title||'Bouton')+' · glossy · Normal',dataUrl:states.normal};
                    const b={id:uid(),name:(item.title||'Bouton')+' · glossy · Survol',dataUrl:states.hover};
                    const c={id:uid(),name:(item.title||'Bouton')+' · glossy · Pressé',dataUrl:states.pressed};
                    newIcons.push(a,b,c);
                    byItem.set(item.id,{iconId:a.id,hoverIconId:b.id,pressedIconId:c.id});
                  }
                  setProject(validateProject({...project,icons:[...project.icons,...newIcons],glossyStyle:style,
                    bottomBar:project.bottomBar.map(item=>{const ids=byItem.get(item.id);return ids?{...item,...ids}:item;})}));
                  setStatus(packs.length+' icône(s) glossy créée(s) avec leur pictogramme. Sauvegarde avec la disquette.');
                }catch(e){setStatus('Impossible de créer les icônes glossy : '+String(e));}
              })();
            }}
            onCreate={(g,label,style,applyBar)=>{
            if(project.icons.length>147){setStatus('Bibliothèque pleine : supprime un ancien pack avant d’en ajouter un autre.');return;}
            const mk=(name:string,dataUrl:string)=>({id:uid(),name,dataUrl});
            const a=mk(label+' · Normal',g.normal),b=mk(label+' · Survol',g.hover),c=mk(label+' · Pressé',g.pressed);
            try{
              setProject(validateProject({...project,icons:[...project.icons,a,b,c],
                settingsIconId:a.id,settingsHoverIconId:b.id,settingsPressedIconId:c.id,glossyStyle:style,
                bottomBar:applyBar?project.bottomBar.map(item=>({...item,iconId:a.id,hoverIconId:b.id,pressedIconId:c.id})):project.bottomBar}));
              setStatus('Pack « '+label+' » créé'+(applyBar?' et appliqué à toute la barre':'')+'. Charte enregistrée. Sauvegarde avec la disquette.');
            }catch(e){setStatus('Impossible de créer le pack : '+String(e));}
          }}/>
          {project.settingsIconId&&<div className="nv-settings-three-previews">
            {([['Normal',project.settingsIconId],['Survol',project.settingsHoverIconId],['Pressé',project.settingsPressedIconId]] as const).map(([label,id])=>
              <div key={label}><span>{id&&project.icons.some(i=>i.id===id)?<img src={project.icons.find(i=>i.id===id)!.dataUrl} alt={'Paramètres '+label}/>:<i>⚙</i>}</span><small>{label}</small></div>)}
          </div>}
          {generalLibraryBlock({settings:true},'au bouton Paramètres')}
          <ExistingIconPackPicker project={project}
            value={{iconId:project.settingsIconId,hoverIconId:project.settingsHoverIconId,pressedIconId:project.settingsPressedIconId}}
            preferred="settings" label="Choisir un pack de 3 pour Paramètres"
            onCreateGeneral={(name,images,apply)=>createLibraryIconSet(name,images,undefined,apply?{settings:true}:undefined)}
            onSelect={pack=>{setProject(p=>({...p,settingsIconId:pack.iconId,settingsHoverIconId:pack.hoverIconId,settingsPressedIconId:pack.pressedIconId}));setStatus('Pack Paramètres appliqué : '+pack.name);}}/>
          {iconStateEditor('settings-normal','Paramètres · Normal',project.settingsIconId,
            id=>setProject(p=>({...p,settingsIconId:id})),'⚙')}
          {iconStateEditor('settings-hover','Paramètres · Survol',project.settingsHoverIconId,
            id=>setProject(p=>({...p,settingsHoverIconId:id})),'⚙')}
          {iconStateEditor('settings-pressed','Paramètres · Clic',project.settingsPressedIconId,
            id=>setProject(p=>({...p,settingsPressedIconId:id})),'⚙')}
          </>}
          <div className="section-title">{editableBurger?'TAILLE DU BOUTON':'TAILLE ET COULEURS'}</div>
          <label className="nv-size-control">Taille du bouton : <b>{settingsSize(project)} px</b>
            <input type="range" min="32" max="120" step="2" value={settingsSize(project)} onChange={e=>setProject(p=>({...p,settingsIconSize:Number(e.target.value)}))}/></label>
          {settingsIconSrc&&<label className="nv-size-control">Zoom de l’icône : <b>{project.settingsIconZoom??100} %</b>
            <input type="range" min="100" max="300" step="5" value={project.settingsIconZoom??100} onChange={e=>setProject(p=>({...p,settingsIconZoom:Number(e.target.value)}))}/>
            <small className="hint-inline">Agrandit l’image dans le bouton si ton icône a des marges transparentes et paraît trop petite.</small></label>}
          {!editableBurger&&!settingsIconSrc&&<div className="nv-vs-colors">
            <label>Fond du bouton <input type="color" value={project.settingsColor??'#0b1826'} onChange={e=>setProject(p=>({...p,settingsColor:e.target.value}))}/></label>
            <label>Roue crantée <input type="color" value={project.settingsIconColor??'#ffffff'} onChange={e=>setProject(p=>({...p,settingsIconColor:e.target.value}))}/></label>
          </div>}
          <button type="button" className="style-reset" onClick={()=>setProject(p=>editableBurger?{...p,settingsIconSize:undefined}:{...p,settingsIconSize:undefined,settingsIconZoom:undefined,settingsColor:undefined,settingsIconColor:undefined})}>{editableBurger?'Réinitialiser la taille':'Réinitialiser taille et couleurs'}</button>
          
</>},
{key:'media-icons',title:"Icônes des popups photo et vidéo par défaut",hint:"Appliquées aux prochaines photos et vidéos",icon:<Images size={26}/>,tone:'#3aa0d8',content:<MediaIconDefaults project={project} setProject={setProject}/>},
{key:'vr',title:"Visite immersive 360° et VR (facultatif)",hint:"Casque et hauteur du regard",icon:<Eye size={26}/>,tone:'#9b68e0',content:<>

            <label>Hauteur du regard dans le casque : {Math.round((project.vrEyeOffset??0)*100)} cm<input type="range" min={-100} max={50} step={5} value={Math.round((project.vrEyeOffset??0)*100)} onChange={e=>setProject(p=>({...p,vrEyeOffset:Number(e.target.value)/100}))}/></label>
            <small className="hint-inline">Négatif : le panorama descend, vous ne flottez plus au-dessus de l’image. 0 = réglage actuel.</small>
            <p className="hint">La visite fonctionne toujours sur mobile, ordinateur et tablette. Le mode casque VR est une option à activer uniquement pour les clients qui le souhaitent.</p>
            <label className="toggle-row"><input type="checkbox" checked={project.vrEnabled!==false}
              onChange={e=>{const enabled=e.target.checked;setProject(p=>({...p,vrEnabled:enabled}));setStatus(enabled?'VR activée pour cette visite. Enregistre avec la disquette.':'VR désactivée : la visite 360° classique reste disponible. Enregistre avec la disquette.');}}/>
              Autoriser le mode casque VR dans cette visite
            </label>
            <small className="hint-inline">Avec l'option activée, les navigateurs WebXR compatibles proposent l'entrée immersive. Sans l'option, aucun bouton ni écran d'accueil VR n'apparaît. La fonction n'est pas activée automatiquement sur les nouveaux projets.</small>
          
</>}
]}/>
        </div>}
        {panel==='music' && <div className="properties nv-music-premium">
          <div className="nv-module-heading"><span className="nv-module-heading-icon"><Music size={25}/></span><div><strong>Musique et sons</strong><small>Ambiances et commandes audio de la visite</small></div></div>
          <div className="nv-module-stats"><span><b>{project.audioTracks?.length??0}</b> Pistes</span><span><b>{project.scenes.filter(sc=>!!sc.musicTrackId).length}</b> Panoramas sonorisés</span></div>
          <div className="section-title"><Music size={17}/> BIBLIOTHÈQUE MUSICALE <span className="counter">{project.audioTracks?.length??0}</span></div>
          <p className="hint">Attribue une piste à plusieurs panoramas : elle joue en continu, en boucle, sans recommencer lors du passage d’une scène à l’autre. Choisis une autre piste là où tu souhaites changer d’ambiance.</p>
          <PixabayMusicSource/>
          <button type="button" className="import nv-music-import" onClick={()=>audioInput.current?.click()}><Upload size={20}/> Importer une piste MP3, WAV, OGG</button>
          {(project.audioTracks??[]).map(track=><InspectorSection title={track.name+` · ${project.scenes.filter(sc=>sc.musicTrackId===track.id).length} panorama(s)`} key={track.id}>
            <div className="music-track-title"><strong>{track.name}</strong><button type="button" onClick={()=>removeTrack(track.id)} title="Supprimer cette piste"><XMark/></button></div>
            <label>Nom<input value={track.name} onChange={e=>setProject(p=>({...p,audioTracks:p.audioTracks.map(t=>t.id===track.id?{...t,name:e.target.value}:t)}))}/></label>
            <label>Volume : {track.volume} %
              <input type="range" min="0" max="100" value={track.volume} onChange={e=>setProject(p=>({...p,audioTracks:p.audioTracks.map(t=>t.id===track.id?{...t,volume:Number(e.target.value)}:t)}))}/>
            </label>
            <label className="toggle-row"><input type="checkbox" checked={track.loop} onChange={e=>setProject(p=>({...p,audioTracks:p.audioTracks.map(t=>t.id===track.id?{...t,loop:e.target.checked}:t)}))}/> Lecture en boucle</label>
            <div className="section-title">PANORAMAS À SONORISER <span className="counter">{project.scenes.filter(sc=>sc.musicTrackId===track.id).length} / {project.scenes.length}</span></div>
            <div className="nv-music-bulk">
              <button type="button" disabled={!project.scenes.length||project.scenes.every(sc=>sc.musicTrackId===track.id)} onClick={()=>assignMusicAll(track.id,true)}>✓ Tout intégrer</button>
              <button type="button" disabled={!project.scenes.some(sc=>sc.musicTrackId===track.id)} onClick={()=>assignMusicAll(track.id,false)}>✕ Tout retirer</button>
            </div>
            {project.scenes.map(sc=><label className="music-scene-check" key={sc.id}>
              <input type="checkbox" checked={sc.musicTrackId===track.id} onChange={e=>assignMusic(track.id,sc.id,e.target.checked)}/>
              <span>{sc.name}</span>
            </label>)}
          </InspectorSection>)}
          {!project.audioTracks?.length&&<p className="hint">Aucune musique importée. Commence par ajouter un fichier audio.</p>}
          <InspectorSection title="Fenêtre de choix du son (couleurs)">
          <p className="hint">C’est la fenêtre « Profitez de la visite immersive » qui s’affiche au début : règle ici ses couleurs (fond, texte, boutons, contours). Les mêmes réglages sont aussi dans l’onglet Intro.</p>
          <SoundChoiceAppearance project={project} theme={effectiveBar} onChange={soundChoiceStyle=>setProject(p=>({...p,soundChoiceStyle}))}/>
          </InspectorSection>
          <InspectorSection title="Boutons son de la visite">
          <p className="hint">À la fin de l’introduction, le visiteur choisit « Avec le son » ou « Sans le son ». Les mêmes boutons sont utilisés dans les liens publics, privés et les exports. Ils peuvent être personnalisés depuis ta bibliothèque d’icônes.</p>
          <button type="button" className="style-reset" onClick={()=>void addSoundIcons()}>＋ Ajouter les icônes Son à mes icônes (aux couleurs de la barre)</button>
          <div className="section-title">SON ACTIVÉ — 3 ICÔNES</div>
          {generalLibraryBlock({soundOn:true},'à Son activé')}
          <ExistingIconPackPicker project={project}
            value={{iconId:project.soundOnIconId,hoverIconId:project.soundOnHoverIconId,pressedIconId:project.soundOnPressedIconId}}
            preferred="audio" label="Choisir un pack de 3 pour Son activé"
            onCreateGeneral={(name,images,apply)=>createLibraryIconSet(name,images,undefined,apply?{soundOn:true}:undefined)}
            onSelect={pack=>{setProject(p=>({...p,soundOnIconId:pack.iconId,soundOnHoverIconId:pack.hoverIconId,soundOnPressedIconId:pack.pressedIconId}));setStatus('Pack Son activé appliqué : '+pack.name);}}/>
          {iconStateEditor('audio-on-normal','Son activé · Normal',project.soundOnIconId,
            id=>setProject(p=>({...p,soundOnIconId:id})),'🔊')}
          {iconStateEditor('audio-on-hover','Son activé · Survol',project.soundOnHoverIconId,
            id=>setProject(p=>({...p,soundOnHoverIconId:id})),'🔊')}
          {iconStateEditor('audio-on-pressed','Son activé · Clic',project.soundOnPressedIconId,
            id=>setProject(p=>({...p,soundOnPressedIconId:id})),'🔊')}
          <div className="section-title">SON COUPÉ — 3 ICÔNES</div>
          {generalLibraryBlock({soundOff:true},'à Son coupé')}
          <ExistingIconPackPicker project={project}
            value={{iconId:project.soundOffIconId,hoverIconId:project.soundOffHoverIconId,pressedIconId:project.soundOffPressedIconId}}
            preferred="audio" label="Choisir un pack de 3 pour Son coupé"
            onCreateGeneral={(name,images,apply)=>createLibraryIconSet(name,images,undefined,apply?{soundOff:true}:undefined)}
            onSelect={pack=>{setProject(p=>({...p,soundOffIconId:pack.iconId,soundOffHoverIconId:pack.hoverIconId,soundOffPressedIconId:pack.pressedIconId}));setStatus('Pack Son coupé appliqué : '+pack.name);}}/>
          {iconStateEditor('audio-off-normal','Son coupé · Normal',project.soundOffIconId,
            id=>setProject(p=>({...p,soundOffIconId:id})),'🔇')}
          {iconStateEditor('audio-off-hover','Son coupé · Survol',project.soundOffHoverIconId,
            id=>setProject(p=>({...p,soundOffHoverIconId:id})),'🔇')}
          {iconStateEditor('audio-off-pressed','Son coupé · Clic',project.soundOffPressedIconId,
            id=>setProject(p=>({...p,soundOffPressedIconId:id})),'🔇')}
          </InspectorSection>

        </div>}
        {panel==='tool'&&(()=>{
          const t=toolSettings;
          const names={navigation:'Navigation',information:'Information',lien:'Lien',image:'Photo',video:'Vidéo'} as const;
          const all=active?.hotspots.filter(h=>h.type===t)??[];
          const list=all.filter(h=>(h.title||'').toLowerCase().includes(pointSearch.trim().toLowerCase())||(project.scenes.find(sc=>sc.id===h.target)?.name||'').toLowerCase().includes(pointSearch.trim().toLowerCase()));
          return <div className="properties nv-tool-panel">
            <div className="section-title"><span>{names[t].toUpperCase()}</span><span className="counter">{all.length}</span></div>
            <button type="button" className="primary" aria-pressed={mode===t} disabled={!active||preview} onClick={()=>{setSelectedId('');setMode(mode===t?null:t);}}>{mode===t?'✕ Annuler la pose':'＋ Placer un point dans le 360°'}</button>
            <p className="hint">{mode===t?'Clique dans le panorama pour placer ton point.':'Crée un point ou sélectionne un élément existant pour modifier ses propriétés.'}</p>
            {t==='navigation'&&<>
              <label className="toggle-row"><input type="checkbox" checked={autoReturn} onChange={e=>setAutoReturn(e.target.checked)}/> ↩ Créer aussi la flèche retour (arrivée à 180°, à l’opposé de l’aller)</label>
              <small className="hint-inline">Quand tu crées une nouvelle flèche A → B, la flèche B → A est ajoutée toute seule. Le mode Auto garde son pas à pas.</small>
              <button type="button" className="nv-tool-action" onClick={()=>{setLibraryFor(null);setPanel('icons');}}>Choisir les icônes des flèches (bibliothèque)</button>
            </>}
            {(t==='image'||t==='video')&&<button type="button" className="nv-tool-action" onClick={()=>setPanel('medialib')}>📚 Ouvrir ma bibliothèque Photos &amp; Vidéos</button>}
            {t!=='navigation'&&<>
              <button type="button" className="nv-tool-action" onClick={()=>{setPanel('settings');setHubOpen(h=>({...h,settings:'windows'}));}}>🪟 Animation d’ouverture (toute la visite) : régler dans les Paramètres</button>
              <button type="button" className="nv-tool-action" onClick={()=>{setPanel('settings');setHubOpen(h=>({...h,settings:'close'}));}}>✕ Croix de fermeture (couleur ou icône)</button>
            </>}
            <div className="section-title"><span>POINTS DE CE TYPE DANS CE PANORAMA ({list.length})</span></div>
            {!list.length&&<p className="hint">Aucun point de ce type ici. Clique l’outil « {names[t]} » puis dans le panorama pour en poser un.</p>}
            <label>Rechercher<input type="search" value={pointSearch} onChange={e=>setPointSearch(e.target.value)} placeholder="Nom du point…"/></label>
            <div className="nv-points-module"><div className="points-list">{list.map(h=><div className="nv-point-row" key={h.id}><button type="button" className="point-item-btn" onClick={()=>selectPointForEditing(h.id)}><span className="point-item-info"><strong>{h.type==='navigation'?(project.scenes.find(sc=>sc.id===h.target)?.name||h.title):h.title||names[t]}</strong><small>Réglages ›</small>{hotspotHasMissingMedia(h)&&<span className="nv-missing-badge">⚠ Média manquant</span>}</span></button><button type="button" title="Centrer" aria-label="Centrer le point" onClick={()=>{setRightHidden(true);setMode(null);setTurnRequest({n:Date.now(),yaw:h.yaw,pitch:h.pitch});}}><PinIcon size={16}/></button><button type="button" title="Dupliquer" aria-label="Dupliquer le point" onClick={()=>duplicateInteractivePoint(h)}><Layers size={16}/></button><button type="button" className="is-danger" title="Supprimer" aria-label="Supprimer le point" onClick={()=>void deleteInteractivePoint(h)}><Trash2 size={16}/></button></div>)}</div></div>
            <button type="button" className="tool" onClick={()=>{setPointSection('library');setPanel('elements');}}>Icônes à glisser dans le panorama</button>
          </div>;
        })()}
        {panel==='icons' && <div className="properties nv-icons-panel">
          <div className="section-title">ICÔNES <span className="counter">{project.icons.length}</span></div>
          <p className="hint">{libraryFor?.startsWith('global-close')?'Cible : croix de fermeture':selectedBar?'Cible : bouton « '+selectedBar.title+' »':selected?'Cible : point « '+selected.title+' »':'Bibliothèque du projet · aucune cible sélectionnée'}</p>
          {(selectedBar||selected||libraryFor)&&<button type="button" className="tool" onClick={()=>{setSelectedBarId('');setSelectedId('');setLibraryFor(null);}}>Bibliothèque sans cible</button>}
          {iconSection==='glossy'&&<div className="nv-close-config-box"><div className="section-title">PALETTE MAÎTRE · GLOSSY MIOZA</div><p>Choisis les trois couleurs communes à toutes les icônes du projet. Les anciens packs restent disponibles.</p><div style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:10}}>{([{key:'button',label:'Fond'},{key:'buttonOutline',label:'Contour'},{key:'icon',label:'Pictogramme'}] as const).map(({key,label})=><label key={key}>{label}<input type="color" style={{height:40,width:'100%'}} value={project.barStyle[key]} onChange={e=>changeBarStyle({[key]:e.target.value})}/><small>{project.barStyle[key]}</small></label>)}</div><label>Épaisseur des icônes (à 48 px) : {(project.barStyle.glossyOutlineWidth??0.8).toFixed(1)} px<input type="range" min="0" max="4" step="0.1" value={project.barStyle.glossyOutlineWidth??0.8} onChange={e=>changeBarStyle({glossyOutlineWidth:Number(e.target.value)})}/></label><label>Épaisseur de la capsule : {project.barStyle.outlineWidth} px<input type="range" min="0" max="8" step="1" value={project.barStyle.outlineWidth} onChange={e=>changeBarStyle({outlineWidth:Number(e.target.value)})}/></label><div style={{width:48,height:48,borderRadius:'50%',border:(project.barStyle.glossyOutlineWidth??0.8)+'px solid '+project.barStyle.buttonOutline,background:'linear-gradient(145deg,#ffffff70,transparent 48%,#0006),'+project.barStyle.button,color:project.barStyle.icon,display:'grid',placeItems:'center'}}><BarGlyph name="info"/></div><p>Applique la palette pour régénérer les packs avec la nouvelle épaisseur.</p>{window.location.hostname.endsWith('.vercel.app')&&window.location.hostname!=='novavisio-studio.vercel.app'&&<button type="button" className="tool" onClick={async()=>{try{const link=currentSpace?readSpaceCloudLink(currentSpace.id,'public'):readLink();if(!link){setStatus('Aucune visite publiée à tester.');return;}const pub=await getPublication(link.projectId);if(!pub||!publicationActive(pub)){setStatus('Aucune publication active.');return;}window.location.assign(new URL('./share.html?t='+encodeURIComponent(pub.token),window.location.href).href);}catch(e){setStatus(String(e));}}}>Ouvrir le lecteur public de cette branche (révision publiée)</button>}<p>Les sphères verrouillées suivent la couleur choisie. Par défaut, elles reprennent le contour.</p><button type="button" className="primary" onClick={async()=>{if(!await confirmAsk('Appliquer cette palette Glossy à la barre, au son, aux paramètres, aux croix et aux points compatibles de ce projet ? Les anciens packs seront conservés.'))return;try{const next=await applyMiozaGlossy(project,{button:project.barStyle.button,buttonOutline:project.barStyle.buttonOutline,icon:project.barStyle.icon});setProject(next);setStatus('Palette maître appliquée. Vérifie le rendu puis sauvegarde.');}catch(e){setStatus(String(e));}}}>Appliquer la palette à tout le projet</button></div>}
          {iconSection==='spheres'&&<div className="nv-close-config-box">
            <div className="section-title">SPHÈRES DE NAVIGATION</div>
            <p className="hint">Les sphères 3D se règlent à un seul endroit : le panneau Points, bloc « Sphère 3D » du point de navigation — couleurs, zoom au survol, contour, effets et « Appliquer à toute la visite ». Le libellé sous les sphères se règle dans la Galerie 360°.</p>
            <button type="button" className="tool" onClick={()=>{const nav=selected?.type==='navigation'?selected:(active?.hotspots.find(h=>h.type==='navigation'&&h.sphere)??active?.hotspots.find(h=>h.type==='navigation'));if(nav)setSelectedId(nav.id);setSelectedBarId('');setPanel('points');setRightHidden(false);}}>Ouvrir le panneau Points</button>
          </div>}
          {iconSection==='settings'&&<div className="nv-close-config-box"><div className="section-title">ICÔNE PARAMÈTRES</div>
          <p className="hint">Le bouton Paramètres se personnalise à un seul endroit : Paramètres → Boutons et icônes → Bouton Paramètres (visibilité, menu burger, packs, taille et couleurs).</p>
          <button type="button" className="tool" onClick={()=>{setPanel('settings');setHubOpen(h=>({...h,settings:'button'}));}}>Ouvrir le réglage du bouton Paramètres</button>
          </div>}
          {iconSection==='sound'&&<div className="nv-close-config-box"><div className="section-title">ICÔNES DU SON</div>
          <p className="hint">À la fin de l’introduction, le visiteur choisit « Avec le son » ou « Sans le son ». Les mêmes boutons sont utilisés dans les liens publics, privés et les exports. Ils peuvent être personnalisés depuis ta bibliothèque d’icônes.</p>
          <button type="button" className="style-reset" onClick={()=>void addSoundIcons()}>＋ Ajouter les icônes Son à mes icônes (aux couleurs de la barre)</button>
          <div className="section-title">SON ACTIVÉ — 3 ICÔNES</div>
          {generalLibraryBlock({soundOn:true},'à Son activé')}
          <ExistingIconPackPicker project={project}
            value={{iconId:project.soundOnIconId,hoverIconId:project.soundOnHoverIconId,pressedIconId:project.soundOnPressedIconId}}
            preferred="audio" label="Choisir un pack de 3 pour Son activé"
            onCreateGeneral={(name,images,apply)=>createLibraryIconSet(name,images,undefined,apply?{soundOn:true}:undefined)}
            onSelect={pack=>{setProject(p=>({...p,soundOnIconId:pack.iconId,soundOnHoverIconId:pack.hoverIconId,soundOnPressedIconId:pack.pressedIconId}));setStatus('Pack Son activé appliqué : '+pack.name);}}/>
          {iconStateEditor('audio-on-normal','Son activé · Normal',project.soundOnIconId,
            id=>setProject(p=>({...p,soundOnIconId:id})),'🔊')}
          {iconStateEditor('audio-on-hover','Son activé · Survol',project.soundOnHoverIconId,
            id=>setProject(p=>({...p,soundOnHoverIconId:id})),'🔊')}
          {iconStateEditor('audio-on-pressed','Son activé · Clic',project.soundOnPressedIconId,
            id=>setProject(p=>({...p,soundOnPressedIconId:id})),'🔊')}
          <div className="section-title">SON COUPÉ — 3 ICÔNES</div>
          {generalLibraryBlock({soundOff:true},'à Son coupé')}
          <ExistingIconPackPicker project={project}
            value={{iconId:project.soundOffIconId,hoverIconId:project.soundOffHoverIconId,pressedIconId:project.soundOffPressedIconId}}
            preferred="audio" label="Choisir un pack de 3 pour Son coupé"
            onCreateGeneral={(name,images,apply)=>createLibraryIconSet(name,images,undefined,apply?{soundOff:true}:undefined)}
            onSelect={pack=>{setProject(p=>({...p,soundOffIconId:pack.iconId,soundOffHoverIconId:pack.hoverIconId,soundOffPressedIconId:pack.pressedIconId}));setStatus('Pack Son coupé appliqué : '+pack.name);}}/>
          {iconStateEditor('audio-off-normal','Son coupé · Normal',project.soundOffIconId,
            id=>setProject(p=>({...p,soundOffIconId:id})),'🔇')}
          {iconStateEditor('audio-off-hover','Son coupé · Survol',project.soundOffHoverIconId,
            id=>setProject(p=>({...p,soundOffHoverIconId:id})),'🔇')}
          {iconStateEditor('audio-off-pressed','Son coupé · Clic',project.soundOffPressedIconId,
            id=>setProject(p=>({...p,soundOffPressedIconId:id})),'🔇')}
          </div>}
          {iconSection==='bar'&&<div><div className="nv-qe-label">Bouton à personnaliser</div><div className="nv-icon-targets">{project.bottomBar.map(b=>{const icon=barUsesIconImage(project.barStyle,b)&&project.icons.find(i=>i.id===b.iconId);return <button type="button" key={b.id} aria-pressed={selectedBarId===b.id} onClick={()=>{setSelectedBarId(b.id);setSelectedId('');}}><span className="nv-icon-target-symbol" style={{background:project.barStyle.button,color:project.barStyle.icon}}>{icon?<img src={icon.dataUrl} alt=""/>:<BarGlyph name={b.builtinIcon??'info'}/>}</span><span>{b.title}</span></button>;})}</div></div>}
          {iconSection==='points'&&<div className="nv-close-config-box">
            <div className="section-title">ICÔNES DES POINTS</div>
            <p className="hint">L’icône d’un point se choisit à un seul endroit : le panneau Points, bloc « Icône et position » du point — pictogramme, pack, PNG des 3 états (Normal / Survol / Pressé) et taille.</p>
            <button type="button" className="tool" onClick={()=>{setPanel('points');setRightHidden(false);}}>Ouvrir le panneau Points</button>
          </div>}
          {(iconSection==='general'||iconSection==='bar')&&<details className="nv-icons-library" open>
            <summary>Choisir et personnaliser un pictogramme</summary>
            <GeneralIconLibrary onPreview={setIconDraft}
              barTheme={project.barStyle} barIcon={barIconOf(project)}
              applyLabel={libraryFor?.startsWith('global-close')?'à la croix de fermeture':selectedBar?'au bouton sélectionné':active&&selected?'au point sélectionné':undefined}
              onAdd={(name,images,apply)=>createLibraryIconSet(name,images,undefined,apply?(
                libraryFor?.startsWith('global-close')?{close:true}:selectedBar?{barId:selectedBar.id}:
                active&&selected?{sceneId:active.id,pointId:selected.id}:undefined
              ):undefined)}/>
          </details>}
          {iconSection==='close'&&<div className="nv-close-config-box">
            <div className="section-title"><span>COULEUR DE LA CROIX DE FERMETURE</span></div>
            <p className="hint">La couleur des croix se règle à un seul endroit : Paramètres → Apparence → Croix de fermeture. Ici, juste en dessous, tu choisis l’icône (le pack) de la croix.</p>
            <button type="button" className="tool" onClick={()=>{setPanel('settings');setHubOpen(h=>({...h,settings:'close'}));}}>Ouvrir le réglage de la croix de fermeture</button>
          </div>}
          {(iconSection==='packs'||iconSection==='bar')&&<details className="nv-icons-library" open>
            <summary>Bibliothèque d’icônes · packs Normal / Survol / Pressé</summary>
          <IconLibrary icons={project.icons} onImport={()=>iconInput.current?.click()}
            onCreateSet={createLibraryIconSet}
            onDeleteSet={async (ids,name)=>{if(!await confirmAsk('Supprimer définitivement le pack « '+name+' » et ses '+ids.length+' image(s) ? Si elles sont utilisées, leurs affectations dans la visite seront retirées. Les panoramas et les boutons resteront présents.'))return;deleteIcons(ids,true);setStatus('Pack « '+name+' » supprimé. Sauvegarde avec la disquette.');}}
            applyLabel={libraryFor?.startsWith('global-close')?'croix de fermeture':selectedBar?'bouton « '+selectedBar.title+' »':selected?'point « '+(selected.title||'sans titre')+' »':undefined}
            onApply={libraryFor?.startsWith('global-close')||selectedBar||selected?set=>{
              const patch={iconId:(set.normal??set.hover??set.pressed)?.id,hoverIconId:set.hover?.id,pressedIconId:set.pressed?.id};
              if(libraryFor?.startsWith('global-close')){setProject(p=>({...p,closeIconId:patch.iconId,closeIconHoverId:patch.hoverIconId,closeIconPressedId:patch.pressedIconId}));setStatus('Pack de croix appliqué : normal, survol et pressé.');}
              else if(selectedBar){patchBar({...patch,useCustomIcon:true});setStatus('Jeu « '+set.name+' » appliqué au bouton.');}
              else{patchPoint(patch);setStatus('Jeu « '+set.name+' » appliqué au point.');}
            }:undefined}/>
          </details>}
          {iconSection==='close'&&<div className="nv-close-config-box">
            <p className="hint">Cette croix s’applique aux fenêtres interactives. Dans la galerie standard, la couleur suit la palette de la galerie ; une icône personnalisée reste prioritaire.</p>
            <div className="nv-close-current">
              <span className="nv-close-current-preview">{closeIcon?<img src={closeIcon.dataUrl} alt="Croix choisie"/>:'✕'}</span>
              <div><strong>{closeIcon?.name??'Croix classique'}</strong><small>{closeIcon?'Appliquée à toutes les interactions':'Croix classique par défaut'}</small></div>
            </div>
            {generalLibraryBlock({close:true},'à la croix de fermeture')}
          {libraryPackPicker(project.closeIconId,patch=>setProject(p=>({...p,closeIconId:patch.iconId,closeIconHoverId:patch.hoverIconId,closeIconPressedId:patch.pressedIconId})))}
            <details className="nv-icons-states">
              <summary>Croix : PNG normal, survol et clic un par un</summary>
              <ExistingIconPackPicker project={project}
              value={{iconId:project.closeIconId,hoverIconId:project.closeIconHoverId,pressedIconId:project.closeIconPressedId}}
              preferred="close" label="Choisir une croix dans mes packs de 3"
              onCreateGeneral={(name,images,apply)=>createLibraryIconSet(name,images,undefined,apply?{close:true}:undefined)}
              onSelect={pack=>{
                setProject(p=>({...p,closeIconId:pack.iconId,closeIconHoverId:pack.hoverIconId,closeIconPressedId:pack.pressedIconId}));
                setStatus('Pack « '+pack.name+' » appliqué à la croix : Normal, Survol et Pressé. Sauvegarde avec la disquette.');
              }}/>
            <details className="nv-icon-single-states"><summary>Modifier les 3 images séparément (facultatif)</summary>
            {iconStateEditor('global-close-icon','Croix globale',project.closeIconId,
                id=>setProject(p=>({...p,closeIconId:id})),'Croix classique')}
              {iconStateEditor('global-close-hover-icon','Croix · Survol',project.closeIconHoverId,
                id=>setProject(p=>({...p,closeIconHoverId:id})),'Identique au normal')}
              {iconStateEditor('global-close-pressed-icon','Croix · Pressé',project.closeIconPressedId,
                id=>setProject(p=>({...p,closeIconPressedId:id})),'Identique au survol')}
              {closeIcon&&<button type="button" className="style-reset" onClick={()=>requestReplaceIcon(closeIcon.id)}>Remplacer ce PNG partout</button>}
            </details>
            </details>
            <small className="hint-inline">Clique ensuite sur « Enregistrer » pour conserver ce choix dans la visite.</small>
          </div>}
        </div>}
        </div>
        {wideNow&&panel==='panoramas'&&<section className="nv-pano-live-preview nv-gallery-live"><strong>APERÇU EN DIRECT · 360°</strong>{active?<><select aria-label="Panorama à prévisualiser" value={active.id} onChange={e=>{selectScene(e.target.value);setPanoNightPreview(false);}}>{visibleScenes.map(sc=><option key={sc.id} value={sc.id}>{displaySceneName(sc.name)}</option>)}</select>{panoSection==='daynight'?<p className="hint">Les deux aperçus 360° sont côte à côte dans les réglages.</p>:<><div className="nv-pano-live-view"><FullscreenGalleryHoverPreview scene={panoNightPreview?{...active,sunFlare:undefined,dataUrl:active.nightDataUrl||project.scenes.find(sc=>sc.id===active.nightSourceSceneId)?.dataUrl||active.dataUrl}:active} thumb={sceneThumbs[active.id]} liveGrade showZones={editingFlightZones} liveNight={panoNightPreview} onOrientation={v=>{panoViewRef.current={id:active.id,...v};}}/></div>{(active.nightDataUrl||active.nightSourceSceneId)&&<button type="button" onClick={()=>setPanoNightPreview(v=>!v)}>{panoNightPreview?'Afficher le jour':'Afficher la nuit'}</button>}</>}<small>Glisse pour tourner · molette pour zoomer</small>{(()=>{const idx=visibleScenes.findIndex(sc=>sc.id===active.id);const sp=(project.spaces??[]).find(s2=>s2.sceneIds.includes(active.id));const nav=active.hotspots.filter(h=>h.type==='navigation').length;return <div className="nv-pano-selected-card"><strong>Panorama sélectionné</strong><span>Scène {idx+1}{idx===0?' · Accueil':''}</span><span>{sp?'Espace : '+sp.name:'Projet complet'}</span><span>{nav} point{nav>1?'s':''} de navigation</span></div>;})()}</>:<p>Aucun panorama sélectionné.</p>}</section>}
        {wideNow&&panel==='tool'&&active&&<section className="nv-unified-live nv-pano-live-preview"><strong>APERÇU 360° · {displaySceneName(active.name)}</strong><div className="nv-unified-live-view"><FullscreenGalleryHoverPreview scene={active} thumb={sceneThumbs[active.id]} liveGrade onOrientation={v=>{panoViewRef.current={id:active.id,...v};}}/></div><small>Glisse pour tourner · molette pour zoomer</small><button type="button" className="primary" onClick={()=>{setMode(toolSettings);setRightHidden(false);}}>＋ Placer un point dans le panorama principal</button></section>}
        {wideNow&&panel==='settings'&&<section className="nv-settings-live nv-pano-live-preview"><strong>APERÇU 360° · {displaySceneName(active?.name??'Visite')}</strong>{active?<><select aria-label="Panorama à prévisualiser" value={active.id} onChange={e=>selectScene(e.target.value)}>{visibleScenes.map(sc=><option key={sc.id} value={sc.id}>{sc.name}</option>)}</select><div className="nv-pano-live-view"><FullscreenGalleryHoverPreview scene={active} thumb={sceneThumbs[active.id]} liveGrade/></div><small>Glisse pour tourner · molette pour zoomer</small></>:<p>Aucun panorama sélectionné.</p>}{hubOpen.settings==='windows'&&<button type="button" onClick={()=>{document.documentElement.dataset.windowAnim=project.windowAnimation??'fade';setWindowDemo(true);}}>Tester l’animation de fenêtre</button>}{hubOpen.settings==='names'&&active&&!project.hideRoomNames&&<div className="nv-settings-room-preview">{displaySceneName(active.name)}</div>}{hubOpen.settings==='close'&&<div className="nv-settings-context-preview"><div className="nv-close-demo"><div className="nv-close-demo-head"><span>Point info</span><span className="nv-close-demo-x">{closeIcon?<img src={closeIcon.dataUrl} alt=""/>:<span style={{background:'var(--nv-close-bg)',color:'var(--nv-close-ink)'}}>✕</span>}</span></div><div className="nv-close-demo-lines"><i/><i/></div></div><small>La croix telle que le visiteur la voit, sur chaque fenêtre. Sa couleur et son icône se règlent dans la section « Croix de fermeture ».</small></div>}{hubOpen.settings==='button'&&<div className="nv-settings-context-preview"><StudioPreview project={project} scene={active??undefined} thumb={active?sceneThumbs[active.id]:undefined}/></div>}</section>}
        {wideNow&&panel!=='panoramas'&&panel!=='tool'&&panel!=='settings'&&panel!=='agencies'&&<StudioPreview iconDraft={iconDraft} section={panel==='icons'?iconSection:panel==='bar'&&barFused?'bar':undefined} sphereThumb={selected?.target?(sceneThumbs[selected.target]||project.scenes.find(sc=>sc.id===selected.target)?.dataUrl):undefined} project={project} scene={active??undefined} thumb={active?(sceneThumbs[active.id]||active.dataUrl):undefined} selectedBarId={panel==='bar'||panel==='icons'?selectedBarId:undefined} selectedPointId={panel==='icons'?selectedId:undefined} onSelectBar={panel==='bar'?id=>{setSelectedBarId(id);setHubOpen(h=>({...h,bar:'buttons'}));}:panel==='icons'?id=>{setIconSection('bar');setLibraryFor(null);setSelectedId('');setSelectedBarId(id);}:undefined} onSelectPoint={panel==='icons'?id=>{setIconSection(active?.hotspots.find(h=>h.id===id)?.sphere?'spheres':'points');setLibraryFor(null);setSelectedBarId('');setSelectedId(id);}:undefined}/>}
      </aside>
    </div>
    {clientOpen&&<ClientsDirectory
      currentProjectName={project.name}
      currentProfile={project.clientProfile}
      canPlaceVideo={!!active} onPlaceVideo={placeClientVideo}
      onClose={()=>{setClientOpen(false);backFrom();}}
      onOpenCloud={()=>{setClientOpen(false);setCloudOpen(true);}}
      onLaunchAiAssistant={()=>{setClientOpen(false);setAiAssistantOpen(true);}}
      currentStyle={project.barStyle}
      onUpdateCurrent={(profile,style)=>setProject(p=>({...p,...(profile?{clientProfile:profile}:{}),...(style?{barStyle:{...p.barStyle,...style}}:{})}))}
      onSaveDiscovered={(clientProfile,style)=>{
        const cur=projectRef.current;
        if(isImmospheraProject(cur,clientProfile)){
          void (async()=>{
            const base:StudioProject={...cur,clientProfile};
            const styled=await applyImmospheraDefaults(base,undefined,{replaceEmptyBar:cur.scenes.length===0}).catch(()=>({...base,vrEnabled:true}));
            const next:StudioProject={...styled,...(style?{barStyle:{...styled.barStyle,...style}}:{}),clientProfile,vrEnabled:true};
            setProject(next);setPanel('client');pendingClientSaveRef.current=true;
            setStatus('Client « '+clientProfile.name+' » enregistré · skin Immosphera et casque VR activés.');
          })();
          return;
        }
        setProject(p=>({...p,clientProfile,...(style?{barStyle:{...p.barStyle,...style}}:{})}));
        setPanel('client');pendingClientSaveRef.current=true;
        setStatus('Client « '+clientProfile.name+' » enregistré dans la visite…');
      }}
      onCreateVisit={(clientProfile,_style,visitName)=>{
        // Bien raccroché directement au parcours blanc 8 étapes, sans recherche :
        // fiche pré-remplie, skin Immosphera déjà choisi si c'est un bien Immosphera.
        const immo=isImmospheraProject({...newProject(),name:visitName?.trim()||clientProfile.name,clientProfile},clientProfile);
        setClientOpen(false);
        setAssistantInitial({profile:clientProfile,visitName:visitName?.trim()||clientProfile.name,immosphera:immo});
        setAiAssistantOpen(true);
        setStatus('Bien « '+(visitName?.trim()||clientProfile.name)+' » raccroché au parcours de création'+(immo?' · skin Immosphera et casque VR activés':'')+'.');
      }}
      onAssociate={clientProfile=>{
        const cur=projectRef.current;
        const immo=isImmospheraProject(cur,clientProfile);
        setProject(p=>({...p,clientProfile,...(immo?{vrEnabled:true}:{})}));
        setPanel('client');
        if(immo||clientProfile.preferredSkinId){
          void (async()=>{
            try{
              const chosen=clientProfile.preferredSkinId?(await cloudListSkins()).find(item=>item.id===clientProfile.preferredSkinId):undefined;
              const base:StudioProject={...projectRef.current,clientProfile};
              const styled=immo
                ?await applyImmospheraDefaults(base,chosen,{replaceEmptyBar:base.scenes.length===0})
                :chosen?applySkin(base,chosen):base;
              setProject({...styled,clientProfile,...(immo?{vrEnabled:true}:{})});
              setStatus('Client « '+clientProfile.name+' » associé'+(immo?' · skin Immosphera et casque VR activés':' · skin du client appliqué')+'. Clique sur Enregistrer pour conserver.');
            }catch{
              setStatus('Client « '+clientProfile.name+' » associé à la visite · Clique sur Enregistrer pour conserver ce lien.');
            }
          })();
          return;
        }
        setStatus('Client « '+clientProfile.name+' » associé à la visite · Clique sur Enregistrer pour conserver ce lien.');
      }}
    />}
    {!active&&<footer className="nv-app-footer"><span>NovaVisio Studio · Éditeur professionnel</span><span>{project.scenes.length} panoramas{project.scenes.some(sc=>sc.excluded)?' ('+project.scenes.filter(sc=>sc.excluded).length+' décoché'+(project.scenes.filter(sc=>sc.excluded).length>1?'s':'')+')':''} · {totalPoints} points</span><span className="nv-footer-build"><button type="button" className="nv-footer-build-link" onClick={()=>setChangelogOpen(true)} title="Voir les nouveautés de cette version">Build {buildLabel}</button> · Projets Cloud Supabase <button type="button" className="nv-footer-refresh" onClick={reloadToLatestVersion} disabled={savingManually} title="Recharger NovaStudio pour obtenir la dernière version">↻ Actualiser</button></span></footer>}
    {/^(Enregistré dans le Cloud|Échec|Sauvegardé|Publication|Cloud déconnecté|NovaAI :)/.test(status)&&<div className="nv-workflow-status" role="status"><span>{status}</span><button type="button" aria-label="Masquer le message" onClick={()=>setStatus('Prêt')}><XMark/></button></div>}
    {informationEdit&&(()=>{const point=project.scenes.find(scene=>scene.id===informationEdit.sceneId)?.hotspots.find(h=>h.id===informationEdit.pointId);return point?<InformationEditor point={point} onClose={()=>setInformationEdit(null)} onSave={patch=>setProject(p=>({...p,scenes:p.scenes.map(scene=>scene.id===informationEdit.sceneId?{...scene,hotspots:scene.hotspots.map(h=>h.id===informationEdit.pointId?{...h,...patch}:h)}:scene)}))}/>:null;})()}
    {publishReport&&<div className="nv-publish-overlay"><section role="alertdialog" aria-modal="true" aria-label="Résultat de la publication" className="nv-publish-warning">
      <h2>Résultat de la publication</h2>
      <ul className="nv-publish-check">{publishReport.length?publishReport.map((r,i)=><li key={i} className={r.ok?'is-warn':'is-error'}><span>{r.ok?'✅':'⛔'}</span><span>{r.text}</span></li>):<li className="is-error"><span>⛔</span><span>Rien n’a été publié (aucun lien public trouvé).</span></li>}</ul>
      <div><button type="button" onClick={()=>setPublishReport(null)}>OK</button></div></section></div>}
    {exportDialog&&<div className="overlay" {...overlayClose(()=>setExportDialog(null))}>
      <section className="modal nv-export-dialog" role="dialog" aria-modal="true" aria-label="Exporter un dossier HTML" onClick={e=>e.stopPropagation()}>
        <button className="close" onClick={()=>setExportDialog(null)}><XMark/></button>
        <h2>Que veux-tu exporter ?</h2>
        <p className="hint">Le dossier ne contiendra que les panoramas choisis. Les flèches qui mènent vers un autre espace sont retirées.</p>
        <div className="nv-export-choices" role="radiogroup">
          {exportChoices.map(c=><label key={c.id??'all'} className={'nv-export-choice'+(exportDialog.spaceId===c.id?' is-on':'')}>
            <input type="radio" name="export-scope" checked={exportDialog.spaceId===c.id} onChange={()=>setExportDialog({spaceId:c.id})}/>
            <span><b>{c.label}</b><small>{c.n} panorama{c.n>1?'s':''} · {c.night?c.night+' avec mode nuit':'sans mode nuit'}{c.provisional?' · '+c.provisional+' liaison(s) à vérifier':''}</small></span>
          </label>)}
        </div>
        {exportPending>0&&<div role="alert" className="nv-novaai-build-error"><strong>{exportPending} liaison(s) NovaAI encore provisoire(s).</strong><p>Le ZIP sera nommé brouillon et contiendra un avertissement. Vérifie les positions, destinations et vues avant toute publication.</p><label><input type="checkbox" checked={exportDialog.confirmProvisional===true} onChange={e=>setExportDialog(d=>d?{...d,confirmProvisional:e.target.checked}:d)}/> J’accepte d’exporter uniquement un brouillon à vérifier.</label><button type="button" onClick={()=>{setExportDialog(null);setCheckOpen(true);}}>Ouvrir le contrôle du projet</button></div>}
        <div className="nv-banner-actions">
          <button type="button" className="quiet" onClick={()=>setExportDialog(null)}>Annuler</button>
          <button type="button" className="quiet" title="Le fichier index.html pour NovaTour se télécharge à un seul endroit : l’écran Partage, bloc « Intégrer la visite »" disabled={exportPending>0} onClick={()=>{setExportDialog(null);openShare('integrate');}}>Intégrer la visite (Partage)</button>
          <button type="button" className="primary" disabled={exporting||exportPending>0&&!exportDialog.confirmProvisional} onClick={()=>{const id=exportDialog.spaceId,confirmed=exportDialog.confirmProvisional;setExportDialog(null);void exportTour(id,confirmed);}}>Exporter le dossier ZIP</button>
        </div>
      </section>
    </div>}
    {brandOpen&&<BrandKitDialog current={project.brandKit} onClose={()=>setBrandOpen(false)}
      iconCount={project.icons.length}
      onAddIcons={files=>{setProject(p=>({...p,icons:[...p.icons,...files.map(f=>({id:uid(),name:f.name.slice(0,150),dataUrl:f.dataUrl}))]}));setStatus(files.length+' icônes de charte ajoutées à « Mes icônes » · enregistre avec la disquette.');}}
      onApply={(patch,kit)=>{setProject(p=>({...p,barStyle:{...p.barStyle,...patch},brandKit:kit}));setStatus('Charte graphique appliquée à la barre du bas · enregistre avec la disquette.');}}/>}
    {isolatedTestBuild&&ready&&!novaAIBuilderOpen&&<button type="button" className="nv-novaai-fab" aria-label="Ouvrir NovaAI" aria-expanded={novaAIConversationOpen} title="NovaAI — agir dans NovaStudio TEST" onClick={()=>{novaAIActionRef.current=null;setNovaAIConversationOpen(v=>!v);}}><Sparkles size={18}/> NovaAI</button>}
    {isolatedTestBuild&&novaAIConversationOpen&&<NovaAIConversation key={recoveryDocument} onCancelProposal={()=>{novaAIActionRef.current=null;}} getFallbackConsent={()=>novaAIFallbackConsentRef.current} onFallbackConsent={allowed=>{novaAIFallbackConsentRef.current=allowed;}} getContext={()=>({document:recoveryDocument,scene:activeId,space:activeSpaceId,point:selectedId,snapshot:projectRef.current})} onUnknownModel={()=>writeNovaAIJournal(recoveryDocument,'unknown')} getJournal={()=>readNovaAIJournal(recoveryDocument)} onClearJournal={()=>clearNovaAIJournal(recoveryDocument)} onPrepare={prepareNovaAIAction} onApply={applyNovaAIAction} onClose={()=>{novaAIActionRef.current=null;setNovaAIConversationOpen(false);}} onCreation={()=>{novaAIActionRef.current=null;setNovaAIConversationOpen(false);setNovaAIBuilderOpen(true);}}/>}
    {isolatedTestBuild&&novaAIBuilderOpen&&<NovaAIVisitBuilder onApply={applyNovaAIVisitDraft} onClose={()=>setNovaAIBuilderOpen(false)} onBack={()=>{setNovaAIBuilderOpen(false);setNovaAIConversationOpen(true);}} onClassic={()=>{setNovaAIBuilderOpen(false);setAssistantInitial(undefined);setAiAssistantOpen(true);}}/>}
    {aiAssistantOpen&&<NovaStudioAIAssistant initialClient={assistantInitial} onClose={()=>{setAiAssistantOpen(false);setAssistantInitial(undefined);}}
      onApply={async visit=>{
        const previous=projectRef.current;
        const immo=isImmospheraProject(visit);
        let created=immo?await applyImmospheraDefaults({...visit,vrEnabled:true},undefined,{replaceEmptyBar:true}):visit;
        // Skin préféré du client (annuaire) conservé à la création, comme avant.
        if(!immo&&visit.clientProfile?.preferredSkinId){
          const chosen=(await cloudListSkins().catch(()=>[])).find(item=>item.id===visit.clientProfile?.preferredSkinId);
          if(chosen)created={...applySkin(created,chosen),name:created.name,clientProfile:created.clientProfile,scenes:created.scenes};
        }
        if(projectRef.current!==previous)throw new Error('La visite active a changé. Réessaie la création.');
        if(savingManually||savingRef.current)throw new Error('Attends la fin de l’enregistrement avant de créer la visite.');
        if(hasUnsavedWork&&!await recovery.checkpoint()){
          throw new Error('Enregistre la visite en cours avant de créer la nouvelle visite.');
        }
        if(projectRef.current!==previous)throw new Error('La visite active a changé. Réessaie la création.');
        cloud.unlink();
        setActiveSpaceId(null);
        setSpaceManagerOpen(false);
        resetProject({...created,updatedAt:new Date().toISOString()});
        setActiveId(startSceneId(created.scenes));
        setSelectedId('');
        setMode(null);
        setPreview(false);
        setStatus(created.scenes.length
          ?'Nouvelle visite « '+created.name+' » créée · '+created.scenes.length+' panorama'+(created.scenes.length>1?'s':'')+' importé'+(created.scenes.length>1?'s':'')+', premier panorama ouvert.'
          :'Nouvelle visite « '+created.name+' » créée · ajoute tes panoramas 360°.');
      }}/>}
    {introPreview&&project.introDesign&&<div className="nv-native-intro-preview" role="presentation">
      <NativeIntro design={project.introDesign} cover={visibleScenes.find(scene=>scene.id===startSceneId(visibleScenes))?.dataUrl} durationSec={project.introDuration??6} onDone={endIntroPreview}/>
    </div>}
    {interestOpen&&<InterestDialog category={project.interestCategory} info={project.interestInfo??{}} points={project.interestPoints??[]}
      canPlace={!!activeId&&cameraRef.current.sceneId===activeId} onClose={()=>setInterestOpen(false)} onPlace={placeInterestPoint}
      onPatch={patch=>setProject(p=>({...p,...(patch.category!==undefined?{interestCategory:patch.category}:{}),...(patch.info!==undefined?{interestInfo:patch.info}:{}),...(patch.points!==undefined?{interestPoints:patch.points}:{})}))}/>}
    {summaryOpen&&<ProjectSummaryDialog project={project} onClose={()=>setSummaryOpen(false)} onPatch={fn=>{setProject(p=>({...p,...fn(p)}));setStatus('Traductions mises à jour · enregistre avec la disquette.');}}/>}
    {publishConfirm&&<div className="nv-publish-overlay"><section role="alertdialog" aria-modal="true" aria-label="Publier sur NovaVisio" className="nv-publish-warning"><h2>⚠ Attention : publication sur NovaVisio</h2><p><strong>Cible unique : {currentSpace?'Espace « '+currentSpace.name+' »':'Projet complet · '+project.name}</strong> · {projectForSpaceExport(project,currentSpace,true).scenes.length} panoramas.</p><p>Seule cette cible est publiée pour les visiteurs. Les autres visites et espaces gardent leurs versions et leurs liens. Enregistrer un brouillon ne modifie aucun lien public.</p>
      {publishIssues.length===0?<p className="nv-publish-ok">✓ Contrôle automatique : rien d’anormal détecté.</p>:<>
        <p><b>Contrôle automatique : {publishIssues.length} point{publishIssues.length>1?'s':''} à vérifier</b></p>
        <ul className="nv-publish-check">{publishIssues.slice(0,40).map((is,i)=><li key={i} className={'is-'+is.level}><span>{is.level==='error'?'⛔':'⚠️'}</span><span>{is.text}</span>
          {is.sceneId&&<button type="button" onClick={()=>goToIssue(is)}>Corriger</button>}</li>)}</ul></>}
      <div><button type="button" onClick={()=>setPublishConfirm(false)}>Annuler</button><button type="button" onClick={()=>{setPublishConfirm(false);void manualSave(true)}}>{publishIssues.some(i=>i.level==='error')?'Publier quand même':'Confirmer la publication'}</button></div></section></div>}
    {changelogOpen&&<ChangelogDialog buildLabel={buildLabel} updateAvailable={updateAvailable} busy={savingManually} onUpdate={()=>{setChangelogOpen(false);void reloadToLatestVersion();}} onClose={()=>setChangelogOpen(false)}/>}
    {panoModalId&&(()=>{
      const scene=project.scenes.find(sc=>sc.id===panoModalId);
      if(!scene)return null;
      return <PanoramaPreviewEditor key={scene.id} scene={scene} focusName={panoModalFocusName} onDelete={()=>deleteScene(scene.id)} onClose={()=>setPanoModalId(null)}
        onSave={async (name,surfaceM2)=>{flushSync(()=>setProject(p=>({...p,scenes:p.scenes.map(sc=>{if(sc.id!==scene.id)return sc;const next={...sc,name};if(surfaceM2===undefined)delete next.surfaceM2;else next.surfaceM2=surfaceM2;return next;})})));return cloud.signedIn||readLink()?manualSave():persist(projectRef.current);}}>
        <FullscreenGalleryHoverPreview scene={scene} thumb={sceneThumbs[scene.id]}/>
      </PanoramaPreviewEditor>;
    })()}
    {skinsOpen&&<SkinLibrary project={project} setProject={setProject} onClose={()=>setSkinsOpen(false)}/>}
    {agentsOpen&&<AgentsDialog onClose={()=>setAgentsOpen(false)}/>}
    {vrMenuOpen&&<VrMenuEditor project={project} setProject={setProject} onClose={()=>setVrMenuOpen(false)}/>}
    <input ref={placedMediaInput} hidden type="file" aria-label="Importer le média placé" onChange={e=>{
      const file=e.currentTarget.files?.[0],placement=pendingMediaPlacement.current;
      if(!file){e.currentTarget.dispatchEvent(new Event('cancel'));return;}
      pendingMediaPlacement.current=null;e.currentTarget.value='';if(!placement)return;
      if(placement.type==='image')void addFrameImage(file,placement);else void addVideo(file,placement);
    }}/>
    <input ref={galleryImportInput} hidden type="file" accept={`image/jpeg,image/png,image/webp,${VIDEO_FILE_ACCEPT}`} multiple
      onChange={event=>{const files=Array.from(event.currentTarget.files??[]);event.currentTarget.value='';if(files.length)void importOrReplacePanoramas(files,galleryImportTarget.current);}}/>
    <input ref={replacementPanoramasInput} hidden type="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" multiple
      onChange={event=>{const files=Array.from(event.currentTarget.files??[]);event.currentTarget.value='';void replacePanoramaImages(files);}}/>
    <input ref={upload} hidden type="file" accept={`image/jpeg,image/png,image/webp,${VIDEO_FILE_ACCEPT}`} multiple onChange={e=>void addImages(e.target.files)}/>
    <input ref={spacePanoramasInput} hidden type="file" multiple accept={`.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp,${VIDEO_FILE_ACCEPT}`}
      aria-label="Importer plusieurs panoramas dans cet espace"
      onChange={e=>{const files=e.currentTarget.files;const spaceId=spacePanoramasTarget.current;spacePanoramasTarget.current=null;void addImages(files,spaceId);}}/>
    <input ref={stateIconInput} hidden type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={e=>void importStateIcon(e.target.files?.[0])}/>
    <input ref={projectInput} hidden type="file" accept=".json,.nvstudio.json,application/json" onChange={e=>void openProject(e.target.files?.[0])}/>
    <input ref={iconInput} hidden type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple onChange={e=>void addIconFiles(e.target.files)}/>
    <input ref={replaceIconInput} hidden type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={e=>void replaceIconEverywhere(e.target.files?.[0])}/>
    <input ref={videoInput} hidden type="file" accept={VIDEO_FILE_ACCEPT} onChange={e=>void addVideo(e.target.files?.[0])}/>
    <input ref={audioInput} hidden type="file" accept="audio/mpeg,audio/mp3,audio/ogg,audio/wav,audio/x-wav,audio/webm,audio/mp4" onChange={e=>void addAudio(e.target.files?.[0])}/>
    {shareOpen&&!atelierRequested&&!shareLegacy&&<ShareScreen project={projectForSpaceExport(project,currentSpace,true)} space={currentSpace} focus={shareFocus} accessKey={shareAccessTick}
      onClose={closeShare} onStatus={setStatus}
      onPublishFlow={()=>{setShareOpen(false);setShareLegacy(false);setShareFocus(null);setPublishConfirm(true);}}
      onInvite={()=>setPrivateOpen(true)}
      onShowLegacy={()=>setShareLegacy(true)}/>}
    {shareOpen&&!atelierRequested&&shareLegacy&&<SharePanel project={projectForSpaceExport(project,currentSpace,true)} space={currentSpace} onClose={closeShare} onStatus={setStatus} onShowNew={()=>setShareLegacy(false)}/>}
    {privateOpen&&<PrivatePanel project={stripExcluded({...project,clientProfile:undefined,comments:undefined})} space={currentSpace} onClose={()=>{setPrivateOpen(false);setShareAccessTick(t=>t+1);}} onStatus={setStatus} onShared={(email,spaces)=>{pushNotif('👥','Projet « '+project.name+' » partagé avec '+email+' · '+spaces.join(', '));setProjectSharesUnread(n=>Math.min(99,n+1));}} syncNow={cloud.syncNow} syncState={cloud.state}/>}
    {!ready&&bootOpeningPreview&&<div className="nv-cloud-opening-startup" role="dialog" aria-modal="true" aria-label="Ouverture progressive de la dernière visite"><CloudOpeningPreview preview={bootOpeningPreview} progress={mediaRestore?.counts}/></div>}
    {cloudOpen&&!atelierRequested&&<CloudPanel project={project} onClose={()=>setCloudOpen(false)} onOpenClients={()=>{setCloudOpen(false);setClientOpen(true);}} hasUnsavedChanges={hasUnsavedWork} onStatus={setStatus}
      autoEnabled={cloud.enabled} onAutoChange={cloud.setEnabled} localDraftOn={localDraftOn} onLocalDraftChange={changeLocalDraft} manualMode autoLabel={cloud.state.kind==='saved'?'Dernier envoi à '+new Date(cloud.state.at).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit',second:'2-digit'}):cloudLabel(cloud.state)}
      onOpen={(p:StudioProject,link:CloudLink,spaceId?:string,intent?:'share'|'export')=>{
        if(spaceId&&intent)setPendingSpaceIntent({spaceId,intent});
        const applyOpened=(opened:StudioProject)=>{
          recoveryOwner.current=cloud.getUserId();
          resetProject(opened);
          const openSpace=spaceId?(opened.spaces??[]).find(sp=>sp.id===spaceId):undefined;
          setActiveSpaceId(openSpace?.id??null);setActiveId(openSpace?(spaceEntrySceneId(opened,openSpace)??''):(startSceneId(opened.scenes)));
          setSelectedId('');setMode(null);setPreview(false);savedRef.current=opened;setLock(null);cloud.markSynced(opened,link);
        };
        const up0=ensureFrameReferences(p,viewAreaRef.current?.clientHeight||550);
        if(isImmospheraProject(up0)&&!up0.glossyStyle&&!up0.vrMenu&&up0.barStyle.button.toLowerCase()==='#5d131a'){
          void applyImmospheraDefaults(up0).then(styled=>applyOpened(ensureFrameReferences(styled,viewAreaRef.current?.clientHeight||550))).catch(()=>applyOpened({...up0,vrEnabled:true}));
          return;
        }
        applyOpened(isImmospheraProject(up0)&&!up0.vrEnabled?{...up0,vrEnabled:true}:up0);
      }}/>}
    {saveWarning&&<div className="overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setSaveWarning(null);}}>
      <section className="modal" role="alertdialog" aria-modal="true" aria-label="Sauvegarde impossible" onClick={e=>e.stopPropagation()}>
        <h2>⚠ Sauvegarde impossible</h2>
        <p>{saveWarning}</p>
        <p><strong>Aucune version cloud n’a été remplacée par cette tentative.</strong> Sauvegarde une copie locale avant de fermer cette fenêtre.</p>
        <div className="nv-save-actions">
          <button type="button" className="primary" onClick={()=>setSaveWarning(null)}>J’ai compris</button>
          {cloud.hasConflict()&&<button type="button" className="nv-overwrite" title="Remplace la version Cloud plus récente par ta version. L’ancienne reste dans l’historique du Cloud." onClick={async()=>{
            if(!await confirmAsk('Écraser la version Cloud plus récente par ta version ?\n\nLes modifications faites par l’autre personne seront remplacées. Cette version reste archivée dans l’historique du Cloud.'))return;
            setSavingManually(true);setStatus('Écrasement de la version Cloud…');
            try{
              const snapshot=projectRef.current;
              const ok=await cloud.overwriteNow(snapshot);
              if(ok){savedRef.current=snapshot;recovery.confirmSaved(snapshot,recoveryDocument,projectRef.current===snapshot);setSaveWarning(null);setStatus('Version Cloud écrasée par la tienne (ancienne version archivée)');histRef.current.ops=0;setHistTick(t=>t+1);}
              else setStatus('Écrasement impossible : '+(cloud.getLastError()??'vérifie la connexion et tes droits'));
            }finally{setSavingManually(false);}
          }}>Écraser la version Cloud</button>}
        </div>
      </section>
    </div>}
    {help&&<div className="overlay" {...overlayClose(()=>setHelp(false))}><div className="modal" onClick={e=>e.stopPropagation()}>
      <button className="close" onClick={()=>setHelp(false)}><XMark/></button><h2>Guide NovaVisio Studio</h2>
      <p><b>1.</b> Importe des panoramas 360° au format équirectangulaire.</p>
      <p><b>2.</b> Choisis « Navigation » ou « Information », puis clique sur l’image pour placer le point.</p>
      <p><b>3.</b> Dans « Barre du bas », ajoute des boutons et choisis leur action. Dans « Mes icônes », importe tes PNG, WebP ou GIF.</p><p><b>4.</b> Paramètre les points et boutons dans la colonne de droite, puis teste en mode « Prévisualiser ».</p>
      <p><b>5.</b> Tes modifications sont sauvegardées dans ce navigateur. Exporte ton projet pour conserver une copie.</p>
      <p className="warning">Prototype : l’export HTML autonome n’est pas encore disponible. N’efface pas les données du navigateur sans exporter ton projet.</p>
      <button className="primary" onClick={()=>setHelp(false)}>Compris</button>
    </div></div>}
  </div>;
}
installErrorLog();
let studioRoot:ReturnType<typeof createRoot>|null=null;
export function mountStudio(){if(studioRoot)return;studioRoot=createRoot(document.getElementById('root')!);studioRoot.render(<ErrorBoundary label="éditeur"><App/><ConfirmHost/></ErrorBoundary>);}
export function unmountStudio(){studioRoot?.unmount();studioRoot=null;}
if(!atelierRequested)mountStudio();
