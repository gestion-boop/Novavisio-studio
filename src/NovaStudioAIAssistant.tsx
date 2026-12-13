import React, {useState, useMemo, useEffect} from 'react';
import './novaStudioAI.css';
import {
  Sparkles,
  Upload,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  X,
  ArrowRight,
  ArrowLeft,
  Building2,
  Phone,
  Mail,
  Calendar,
  Layers,
  Check,
  Download,
  Wand2,
  FolderDown,
  Play,
  Eye
} from 'lucide-react';
import {
  ACTIVITY_CATEGORIES,
  VISIT_TYPES,
  type ActivityCategory,
  type VisitType,
  type DetectedInfo,
  analyzeWebsite,
  analyzeLogoColors,
  analyzeSourceImage,
  buildInitialBrandKit,
  reconcileCategory
} from './novaStudioAI';
import {
  STYLES,
  BRAND_COLOR_LABELS,
  generateBrand,
  checkContrast,
  contrastRatio,
  readableOn,
  logoBrandColors,
  isHex,
  type BrandColors,
  type BrandKit,
  type StyleId
} from './brandKit';
import {
  BRAND_ICON_SET,
  type BrandIconSpec
} from './brandIconSet';
import {iconSvg, svgToPng, type IconShape, type IconState, ICON_SHAPES, ICON_STATES} from './brandIcons';
import {glossyIconStates} from './glossyIcon';

const ICON_STATE_OPTIONS: {id: IconState; label: string}[] = [
  {id: 'normal', label: 'Normal'},
  {id: 'hover', label: 'Survol ✨'},
  {id: 'pressed', label: 'Pressé'}
];
import {
  STUDIO_LANGUAGES,
  type StudioLanguage,
  type ClientProfile,
  type StudioProject,
  type CustomIcon,
  type ImportedButtonSet,
  type BottomBarItem,
  isSafeMediaUrl,
  isValidClientLogoUrl,
  CLIENT_LOGO_MAX_CHARS,
  newProject,
  readImage,
  readPanorama
} from './storage';
import {
  INTRO_STYLES,
  INTRO_ANIMATIONS,
  INTRO_LOGO_SHAPES,
  type IntroDesign,
  type IntroStyleId,
  type IntroAnimation,
  type IntroLogoShape,
  introWelcomeColor
} from './introDesign';
import {
  generateAutoIntroPreset,
  generateAutoMenuProposals,
  fiveButtonMenu, replaceMenuButton, menuSectorForCategory, type MenuSector,
  buildBarStyle,
  AUTO_BAR_LAYOUTS,
  type AutoBarLayout,
  type AutoButtonItem
} from './autoMenu';
import { NativeIntro } from './nativeIntro';
import { IntroIris } from './introIris';
import { GENERAL_ICONS } from './generalIconCatalog';
import { renderGeneralIcon } from './generalIconDesign';
import {
  BUTTON_ACTIONS, BUTTON_ICON_SETS, CREATION_FILE_ACCEPT, CREATION_MUSIC_VOLUME, CREATION_SKINS,
  autoSkinForCategory, automationChecks, automationProgress,
  CREATION_STEPS, INTRO_SIGNATURE, INTRO_VERSIONS, PICTOGRAMS, PICTOGRAM_FAMILIES, SKIN_ICON_SET,
  buttonAction, chooseBarAction, chooseBarIconSet, chooseBarPictogram, cleanClientName, cleanTrackingUrl, creationFileLabel, creationSkin,
  defaultBarButtons, immospheraPropertyPreset, isImmospheraClientName, searchPictograms,
  type CreationBarButton, type CreationSkinId, type CreationStep, type IntroVersion, type SkinColors,
} from './creationFlow';
import {cloudConfigured, listCloudProjects, readCloudClientProfile, type CloudProject} from './cloud';
import {
  giraffeImportConfigured, importGiraffeProject, parseGiraffeLink,
  type GiraffeProjectRef, type GiraffeRoom,
} from './giraffeImport';
import {proposePlanLayout} from './planAutoPlace';

export type NovaStudioAIProps = {
  onApply: (visit: StudioProject) => Promise<void>;
  onClose: () => void;
  /** Bien/client raccroché depuis l'annuaire : on entre directement dans le
      parcours blanc 8 étapes, sans recherche ni analyse de site. */
  initialClient?: {profile: ClientProfile; visitName?: string; immosphera?: boolean};
};


/** États (normal, survol, pressé) d'une icône de charte : brillant (glossy) ou plat, selon le choix du client. */
export type GlossyColors = {background: string; pictogram: string; outline: string};
async function iconStatesFor(spec: {label: string; nodes: ReadonlyArray<readonly [string, Record<string, string | number>]>}, colors: BrandColors, shape: IconShape, finish: 'plat' | 'glossy', glossy: GlossyColors) {
  if (finish === 'glossy') {
    const body = spec.nodes.map(([tag, a]) => `<${tag} ${Object.entries(a).map(([k, v]) => `${k}="${v}"`).join(' ')}/>`).join('');
    const glyphSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 24 24"><g fill="none" stroke="${glossy.pictogram}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" transform="translate(12 12) scale(0.56) translate(-12 -12)">${body}</g></svg>`;
    const glyph = await svgToPng(glyphSvg, 256);
    return glossyIconStates({base: glossy.background, rim: glossy.outline, glyph, size: 256, format: 'png'});
  }
  const [normal, hover, pressed] = await Promise.all((['normal', 'hover', 'pressed'] as const).map(st => svgToPng(iconSvg(spec as never, colors, shape, st as IconState), 256)));
  return {normal, hover, pressed};
}

const NOVATOUR_IRIS_PROMPT = [
  'Reprends notre intro iris NovaTour habituelle pour cette visite immersive. Reprends le modèle existant « Iris NovaTour » : l’ouverture bleue en diaphragme d’appareil photo. N’utilise pas d’intro générique ni de nouvelle animation.',
  'Garde le mouvement et le rythme de notre iris. L’ouverture doit révéler le premier panorama de la visite. Reprends le vrai logo, le nom exact et les couleurs de l’établissement. N’invente ni texte ni visuel.',
  'Ne modifie que l’intro : conserve les panoramas, les points interactifs, les menus, les langues, le son et les liens existants. Vérifie le rendu sur ordinateur et mobile avant publication.',
].join('\n\n');

function httpsIntroUrl(value: string) {
  try {
    const url = new URL(value.trim());
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
  } catch {
    return '';
  }
}

/** Brouillon local du parcours express : champs texte et choix uniquement
 * (le logo n'est conservé que s'il est léger), pour reprendre après fermeture. */
const EXPRESS_DRAFT_KEY = 'novastudio-creation-express-draft';
type ExpressDraft = {
  sourceUrl?: string; clientName?: string; projectName?: string;
  activityCategory?: ActivityCategory; categoryManual?: boolean; visitType?: VisitType; selectedLanguages?: StudioLanguage[];
  website?: string; address?: string; city?: string; phone?: string; email?: string;
  bookingUrl?: string; facebook?: string; instagram?: string; logoUrl?: string;
  styleId?: StyleId; seedColor?: string; colors?: Partial<BrandColors>;
  introTitle?: string; introSubtitle?: string; introButtonLabel?: string;
  barLayout?: AutoBarLayout; iconShape?: IconShape; iconFinish?: 'plat' | 'glossy';
  step?: CreationStep; skinId?: CreationSkinId; skinColors?: SkinColors;
  introVersion?: IntroVersion; introBackground?: string; introPrompt?: string; introCreated?: boolean;
  barButtons?: CreationBarButton[]; selectedPhotoUrls?: string[] | null; photoNames?: Record<string, string>;
  immospheraProperty?: boolean;
  immospheraMode?: boolean;
  giraffeLink?: string;
};
function loadExpressDraft(): ExpressDraft | null {
  try {
    const raw = localStorage.getItem(EXPRESS_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ExpressDraft;
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch { return null; }
}
function clearExpressDraft() {
  try { localStorage.removeItem(EXPRESS_DRAFT_KEY); } catch { /* stockage indisponible */ }
}

export function NovaStudioAIAssistant({onApply, onClose, initialClient}: NovaStudioAIProps) {
  const [project] = useState(() => ({...newProject(), name: initialClient?.visitName || '', clientProfile: initialClient?.profile, vrEnabled: initialClient?.immosphera ? true : undefined, introEnabled: true}) as StudioProject);
  const [initialDraft] = useState(() => initialClient ? null : loadExpressDraft());
  const [draftRestored, setDraftRestored] = useState(() => !!(initialDraft?.clientName?.trim() || initialDraft?.sourceUrl?.trim()));
  // Flux de création en 8 étapes validé par Sylvain : Départ/langues -> Analyse/fiche ->
  // Skin/intro -> Panoramas -> Photos -> Plans -> Musique -> Récapitulatif (création en dernier).
  const [flowStep, setFlowStep] = useState<CreationStep>(initialClient ? 2 : initialDraft?.step && initialDraft.step > 1 ? initialDraft.step : draftRestored ? 2 : 1);
  const [showAnalysis, setShowAnalysis] = useState(false);
  // Prototype tout-automatique : enchaîne les étapes sans saisie manuelle
  // quand les données sont déjà là (analyse -> skin/intro -> panoramas).
  const [autoPilot, setAutoPilot] = useState(false);
  const [openSection, setOpenSection] = useState<'brand' | 'icons' | 'intro' | 'menu' | null>(null);
  const [creating, setCreating] = useState(false);
  const [draftSavedAt, setDraftSavedAt] = useState('');

  // ==========================================
  // Champs Module 1 — Création et analyse
  // ==========================================
  const [clientName, setClientName] = useState(cleanClientName(initialDraft?.clientName || project.clientProfile?.name || project.name, initialDraft?.sourceUrl || initialDraft?.website));
  const [projectName, setProjectName] = useState(cleanClientName(initialDraft?.projectName || initialClient?.visitName, initialDraft?.sourceUrl || initialDraft?.website));
  // Brouillon repris : une ancienne catégorie qui contredit le nom/site du
  // brouillon (ex. Immobilier pour Grill Lounge) est assainie dès l'ouverture,
  // sauf si Sylvain l'avait choisie à la main (categoryManual).
  const [categoryManual, setCategoryManual] = useState(!!initialDraft?.categoryManual);
  const [activityCategory, setActivityCategory] = useState<ActivityCategory>(() =>
    reconcileCategory(
      initialDraft?.activityCategory || (initialClient?.immosphera ? 'immobilier' : (project.clientProfile?.activityCategory as ActivityCategory)) || 'autre',
      !!initialDraft?.categoryManual,
      [initialDraft?.clientName, initialDraft?.projectName].filter(Boolean).join(' '),
      undefined, undefined,
      [initialDraft?.sourceUrl, initialDraft?.website].filter(Boolean).join(' '),
    )
  );
  const [website, setWebsite] = useState(cleanTrackingUrl(initialDraft?.website || project.clientProfile?.website || ''));
  const [address, setAddress] = useState(initialDraft?.address || project.clientProfile?.address || '');
  const [city, setCity] = useState(initialDraft?.city || project.clientProfile?.city || '');
  const [phone, setPhone] = useState(initialDraft?.phone || project.clientProfile?.phone || '');
  const [email, setEmail] = useState(initialDraft?.email || project.clientProfile?.email || '');
  const [bookingUrl, setBookingUrl] = useState(cleanTrackingUrl(initialDraft?.bookingUrl || project.clientProfile?.bookingUrl || ''));
  const [facebook, setFacebook] = useState(initialDraft?.facebook || project.clientProfile?.facebook || '');
  const [instagram, setInstagram] = useState(initialDraft?.instagram || project.clientProfile?.instagram || '');
  const [visitType, setVisitType] = useState<VisitType>(
    initialDraft?.visitType || (project.clientProfile?.visitType as VisitType) || (project.vrEnabled ? 'hybrid' : 'premium')
  );
  const [selectedLanguages, setSelectedLanguages] = useState<StudioLanguage[]>(
    initialDraft?.selectedLanguages?.length ? initialDraft.selectedLanguages.filter(code => STUDIO_LANGUAGES.some(lang => lang.code === code)) : project.languages && project.languages.length ? project.languages : ['fr', 'en']
  );
  const [logoUrl, setLogoUrl] = useState<string>(initialDraft?.logoUrl || project.clientProfile?.logoUrl || '');
  const [logoColors, setLogoColors] = useState<{primary: string; accent: string} | null>(null);
  const [logoWarning, setLogoWarning] = useState('');
  const handleLogoError = () => {
    setLogoUrl('');
    setLogoColors(null);
    setLogoWarning('Aucun logo fiable détecté : le logo trouvé sur le site est inaccessible, ajoute le logo du client manuellement.');
  };

  // Données détectées
  const [htmlInputKey, setHtmlInputKey] = useState(0);
  const [sourceUrl, setSourceUrl] = useState(cleanTrackingUrl(initialDraft?.sourceUrl || ''));
  const [htmlFile, setHtmlFile] = useState<File | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [detected, setDetected] = useState<DetectedInfo | null>(null);
  const [analysisError, setAnalysisError] = useState('');

  // ==========================================
  // Module 2 — Charte graphique
  // ==========================================
  const [styleId, setStyleId] = useState<StyleId>(
    initialDraft?.styleId || (project.brandKit?.styleId as StyleId) || 'moderne'
  );
  const [seedColor, setSeedColor] = useState<string>(
    initialDraft?.seedColor && isHex(initialDraft.seedColor) ? initialDraft.seedColor : project.brandKit?.seed && isHex(project.brandKit.seed) ? project.brandKit.seed : '#2f8fb5'
  );
  const [colors, setColors] = useState<BrandColors>(
    {...generateBrand('#2f8fb5', 'moderne'), ...(project.brandKit?.colors || {}), ...(initialDraft?.colors || {})}
  );

  const [manualColorKeys, setManualColorKeys] = useState<Set<keyof BrandColors>>(new Set());
  const withManualColors = (next: BrandColors, current: BrandColors): BrandColors =>
    ({...next, ...Object.fromEntries([...manualColorKeys].map(key => [key, current[key]]))});

  // ==========================================
  // Module 3 — Icônes et Boutons (Phase 2)
  // ==========================================
  const [iconShape, setIconShape] = useState<IconShape>(initialDraft?.iconShape || 'circle');
  const [iconFinish, setIconFinish] = useState<'plat' | 'glossy'>(initialDraft?.iconFinish || 'plat');
  const [glossyOverrides, setGlossyColors] = useState<Partial<GlossyColors>>({});
  const glossyColors:GlossyColors={background:colors.btnRest,pictogram:readableOn(colors.btnRest),outline:colors.accent,...glossyOverrides};
  const iconColors=iconFinish==='glossy' ? {
    ...colors,...logoBrandColors({primary:glossyColors.background,accent:glossyColors.outline}),border:glossyColors.outline,
  } : colors;
  const [iconResolution, setIconResolution] = useState<256 | 512 | 1024>(512);
  const [previewState, setPreviewState] = useState<IconState>('normal');
  const [hoveredCardKey, setHoveredCardKey] = useState<string | null>(null);
  const [activeCardKey, setActiveCardKey] = useState<string | null>(null);
  const [customPrompt, setCustomPrompt] = useState('');
  const [customIcons, setCustomIcons] = useState<BrandIconSpec[]>([]);
  const [packBusy, setPackBusy] = useState('');
  const [packMessage, setPackMessage] = useState('');
  const [appliedPack, setAppliedPack] = useState(false);

  // ==========================================
  // Module 5 — Introduction automatique (Phase 3)
  // ==========================================
  const initialIntroPreset = useMemo(
    () => generateAutoIntroPreset({
      category: activityCategory,
      clientName: clientName || project.name || 'Visite 360°',
      colors,
      logoUrl: logoUrl || undefined,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const [introEnabled, setIntroEnabled] = useState<boolean>(
    project.introDesign?.enabled ?? project.introEnabled ?? true
  );
  const [introStyleId, setIntroStyleId] = useState<IntroStyleId>(
    project.introDesign?.styleId || initialIntroPreset.styleId
  );
  const [introAnimation, setIntroAnimation] = useState<IntroAnimation>(
    project.introDesign?.animation ?? 'iris'
  );
  const [introTitle, setIntroTitle] = useState<string>(
    cleanClientName(initialDraft?.introTitle || project.introDesign?.title, initialDraft?.sourceUrl) || clientName
  );
  const [introSubtitle, setIntroSubtitle] = useState<string>(
    initialDraft?.introSubtitle || project.introDesign?.subtitle || initialIntroPreset.subtitle
  );
  const [introButtonLabel, setIntroButtonLabel] = useState<string>(
    initialDraft?.introButtonLabel || project.introDesign?.buttonLabel || initialIntroPreset.buttonLabel
  );
  const [introDuration, setIntroDuration] = useState<number>(
    project.introDuration ?? 6
  );
  const [introLogoShape, setIntroLogoShape] = useState<IntroLogoShape>(
    project.introDesign?.logoShape || 'original'
  );
  const [previewIntroActive, setPreviewIntroActive] = useState(false);
  const [introVercelLink, setIntroVercelLink] = useState('');
  const [useExternalIntro, setUseExternalIntro] = useState(false);
  const [introLinkError, setIntroLinkError] = useState('');
  const [promptCopyStatus, setPromptCopyStatus] = useState('');
  const externalIntroUrl = httpsIntroUrl(introVercelLink);
  const irisPrompt = NOVATOUR_IRIS_PROMPT + '\n\nLien Vercel : ' + (externalIntroUrl || '[coller le lien ici]');

  // ==========================================
  // Module 7 — Interface & Menus automatiques (Phase 3)
  // ==========================================
  const [barLayout, setBarLayout] = useState<AutoBarLayout>(initialDraft?.barLayout || 'discrete');
  const [menuCustomTitles, setMenuCustomTitles] = useState<Record<string, string>>({});

  const [pickedMenuSector,setPickedMenuSector]=useState<MenuSector|'custom'|null>(null);
  const [menuUrl,setMenuUrl]=useState('');
  const sector=pickedMenuSector??menuSectorForCategory(activityCategory);
  const menuModel = useMemo(() => {
    const location=[address,city].filter(Boolean).join(', ');
    const suggestions=generateAutoMenuProposals({
      category:activityCategory,clientName:clientName||project.name||'Établissement',bookingUrl,
      phone,email,website,address:location,sourceDescription:detected?.description,
      hasSource:!!detected,services:detected?.services,openingHours:detected?.openingHours,
      hasPhotos:(detected?.photoUrls?.length??0)>0||(project.scenes?.length??0)>0,
    });
    return fiveButtonMenu(sector==='custom'?null:sector,suggestions,{
      menuUrl,bookingUrl,phone,email,website,address:location,
      description:detected?.description,hours:detected?.openingHours,
    });
  }, [sector,menuUrl,activityCategory,clientName,project.name,bookingUrl,phone,email,website,address,city,detected,project.scenes]);
  const [customMenuSlots,setCustomMenuSlots]=useState<string[]|null>(null);
  const menuChoices=new Map(menuModel.options.map(proposal=>[proposal.key,proposal]));
  const validCustomKeys=(customMenuSlots??[]).filter(key=>menuChoices.has(key));
  const menuSlotKeys=customMenuSlots
    ? [...new Set([...validCustomKeys,...menuModel.defaultKeys])].slice(0,5)
    : menuModel.defaultKeys;
  const selectedProposals=menuSlotKeys.map(key=>menuChoices.get(key)!);
  const chooseMenuButton=(index:number,key:string)=>{
    if(!menuChoices.has(key))return;
    const nextKeys=replaceMenuButton(menuSlotKeys,index,key);
    setCustomMenuSlots(nextKeys);
    const toAction:Record<string,string>={carte:'carte',galerie:'photos',panoramas:'panoramas',telephone:'appeler','source-informations':'informations',reservation:'reserver',siteweb:'siteweb',plan:'plan',email:'email',services:'services',horaires:'horaires'};
    setBarButtons(nextKeys.map(k=>{const actionKey=toAction[k]??'informations';return{actionKey,pictogram:buttonAction(actionKey).pictogram,iconSet:SKIN_ICON_SET};}));
    setBarEdited(true);
  };
  const proposalTitle=(proposal:AutoButtonItem)=>menuCustomTitles[proposal.key]?.trim()||proposal.title;

  // ==========================================
  // Flux 8 étapes : skin/intro, bibliothèque de boutons, médias importés
  // ==========================================
  const [skinId, setSkinId] = useState<CreationSkinId>(initialDraft?.skinId || (initialClient?.immosphera ? 'immosphera' : 'restaurant'));
  // Bien Immosphera raccroché au parcours depuis l'étape Départ, sans recherche.
  const [immospheraProperty, setImmospheraProperty] = useState(!!initialDraft?.immospheraProperty || !!initialClient?.immosphera);
  // Mode test Immosphera sélectionné tout en haut de l'étape Départ : preset
  // agence appliqué, puis création complète depuis le lien Giraffe collé.
  const [immospheraMode, setImmospheraMode] = useState(!!initialDraft?.immospheraMode);
  const [propertyName, setPropertyName] = useState('');
  // Import Giraffe360 en 1 clic depuis l'étape Départ : lien collé, projet
  // reconnu, import API quand le token Giraffe sera configuré, sinon repli
  // manuel honnête (dépôt des panoramas à l'étape 4).
  const [giraffeLink, setGiraffeLink] = useState(initialDraft?.giraffeLink || '');
  const [giraffeBusy, setGiraffeBusy] = useState(false);
  const [giraffeNotice, setGiraffeNotice] = useState('');
  const [giraffeImported, setGiraffeImported] = useState(false);
  // Pièces Giraffe (nom + surface + sphère) : plan 2D cliquable et en-tête
  // « Pièce | surface » définis automatiquement, rien à saisir pour Nova.
  const [giraffeRooms, setGiraffeRooms] = useState<GiraffeRoom[]>([]);
  const [giraffePlan3dUrl, setGiraffePlan3dUrl] = useState('');
  const giraffeParsed = giraffeLink.trim() ? parseGiraffeLink(giraffeLink) : null;
  const [skinColors, setSkinColors] = useState<SkinColors>(initialDraft?.skinColors || creationSkin(initialDraft?.skinId || (initialClient?.immosphera ? 'immosphera' : 'restaurant')).colors);
  const [introVersion, setIntroVersion] = useState<IntroVersion>(initialDraft?.introVersion || 2);
  const [introBackground, setIntroBackground] = useState(initialDraft?.introBackground || '');
  const [introPrompt, setIntroPrompt] = useState(initialDraft?.introPrompt || '');
  const [introCreated, setIntroCreated] = useState(!!initialDraft?.introCreated);
  const [irisReplay, setIrisReplay] = useState(0);
  const [barButtons, setBarButtons] = useState<CreationBarButton[]>(
    initialDraft?.barButtons?.length === 5 ? initialDraft.barButtons : defaultBarButtons(initialDraft?.skinId || (initialClient?.immosphera ? 'immosphera' : 'restaurant'), false));
  const [barEdited, setBarEdited] = useState(!!initialDraft?.barButtons?.length);
  const [libraryIndex, setLibraryIndex] = useState<number | null>(null);
  const [libraryTab, setLibraryTab] = useState<'action' | 'pictogramme' | 'jeu'>('action');
  const [pictoSearch, setPictoSearch] = useState('');
  const [pictoFamily, setPictoFamily] = useState('');
  type ImportedMedia = {id: string; name: string; dataUrl: string; surfaceM2?: number};
  const [importedPanoramas, setImportedPanoramas] = useState<ImportedMedia[]>([]);
  const [importedPhotos, setImportedPhotos] = useState<Array<ImportedMedia & {selected: boolean}>>([]);
  const [importedPlans, setImportedPlans] = useState<ImportedMedia[]>([]);
  const [importedMusic, setImportedMusic] = useState<ImportedMedia[]>([]);
  const [selectedPhotoUrls, setSelectedPhotoUrls] = useState<string[] | null>(initialDraft?.selectedPhotoUrls ?? null);
  const [photoNames, setPhotoNames] = useState<Record<string, string>>(initialDraft?.photoNames || {});
  const [mediaError, setMediaError] = useState('');

  const detectedPhotos = (detected?.photoUrls ?? []).filter(isSafeMediaUrl);
  const chosenDetectedPhotos = selectedPhotoUrls === null ? detectedPhotos : detectedPhotos.filter(url => selectedPhotoUrls.includes(url));
  const chosenPhotoCount = chosenDetectedPhotos.length + importedPhotos.filter(photo => photo.selected).length;

  useEffect(() => {
    if (barEdited) return;
    setBarButtons(defaultBarButtons(skinId, !!bookingUrl.trim()));
  }, [bookingUrl, skinId, barEdited]);

  // Échap ferme l'assistant (sauf pendant la création), comme la croix.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !creating) onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [creating, onClose]);

  const selectSkin = (id: CreationSkinId) => {
    const skin = creationSkin(id);
    if (!skin.available) return;
    setSkinId(id);
    setSkinColors(skin.colors);
    setBarEdited(false);
    setBarButtons(defaultBarButtons(id, !!bookingUrl.trim()));
    setLibraryIndex(null);
  };

  const createIrisIntro = () => {
    setIntroEnabled(true);
    setIntroAnimation('iris');
    setIntroCreated(true);
    setIrisReplay(n => n + 1);
    if (!introTitle.trim()) setIntroTitle(clientName.trim());
  };

  const importMediaFiles = async (files: FileList | null, kind: 'panorama' | 'photo' | 'plan' | 'music' | 'introBackground') => {
    const list = Array.from(files ?? []);
    if (!list.length) return;
    setMediaError('');
    try {
      const items: ImportedMedia[] = [];
      for (const file of list) {
        const maxFileMo = kind === 'panorama' ? 40 : kind === 'music' ? 25 : 30;
        if (file.size > maxFileMo * 1024 * 1024) throw new Error('« ' + file.name + ' » dépasse ' + maxFileMo + ' Mo.');
        let dataUrl = kind === 'panorama' ? await readPanorama(file) : await readImage(file);
        if (kind === 'introBackground' || kind === 'photo' || kind === 'plan') {
          // Réduction douce pour rester dans les limites du projet (photo de fond ≤ 1 Mo).
          const maxWidth = kind === 'introBackground' ? 1600 : kind === 'plan' ? 3000 : 2048;
          dataUrl = await new Promise<string>((resolve) => {
            const img = new Image();
            img.onload = () => {
              const ratio = Math.min(1, maxWidth / img.naturalWidth);
              if (ratio >= 1 && dataUrl.length < 1_400_000) { resolve(dataUrl); return; }
              const canvas = document.createElement('canvas');
              canvas.width = Math.max(1, Math.round(img.naturalWidth * ratio));
              canvas.height = Math.max(1, Math.round(img.naturalHeight * ratio));
              const ctx = canvas.getContext('2d');
              if (!ctx) { resolve(dataUrl); return; }
              ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
              resolve(canvas.toDataURL('image/jpeg', 0.82));
            };
            img.onerror = () => resolve(dataUrl);
            img.src = dataUrl;
          });
        }
        items.push({id: crypto.randomUUID(), name: creationFileLabel(file.name), dataUrl});
      }
      if (kind === 'panorama') setImportedPanoramas(prev => [...prev, ...items]);
      else if (kind === 'photo') setImportedPhotos(prev => [...prev, ...items.map(item => ({...item, selected: true}))]);
      else if (kind === 'plan') setImportedPlans(prev => [...prev, ...items]);
      else if (kind === 'music') setImportedMusic(prev => [...prev, ...items]);
      else if (items[0]) { setIntroBackground(items[0].dataUrl); setIntroVersion(2); setIrisReplay(n => n + 1); }
    } catch (err) {
      setMediaError(err instanceof Error ? err.message : String(err));
    }
  };

  const glyphFor = (pictogram: string) => {
    const spec = PICTOGRAMS.find(item => item.name === pictogram);
    return GENERAL_ICONS.find(icon => icon.label === (spec?.glyph ?? pictogram))?.Glyph
      ?? GENERAL_ICONS.find(icon => icon.label === 'Information')!.Glyph;
  };
  const catalogIconKey=(key:string)=>key==='galerie'?'galerie-photos':key==='siteweb'?'site-internet':key;

  // Ratios et alertes WCAG
  const contrastIssues = useMemo(() => checkContrast(colors), [colors]);
  const hasContrastError = contrastIssues.some((i) => i.level === 'error');

  // Liste de toutes les icônes (les 36 standard + personnalisées)
  const allIconSpecs = useMemo(() => [...BRAND_ICON_SET, ...customIcons], [customIcons]);

  const runSourceAnalysis = async () => {
    setAnalyzing(true);
    setLogoWarning('');
    setAnalysisError('');
    setDetected(null);
    try {
      if (htmlFile && htmlFile.size > 1.5 * 1024 * 1024) {
        throw new Error('Choisis un fichier HTML de 1,5 Mo maximum.');
      }
      const url = sourceUrl.trim();
      const html = await htmlFile?.text();
      const data = await analyzeWebsite(url, AbortSignal.timeout(65000), html);
      const selectedLogo = logoUrl || data.logoUrls.find(isSafeMediaUrl) || '';
      const detectedLogoColors = logoColors || (isSafeMediaUrl(selectedLogo)
        ? await analyzeSourceImage(selectedLogo).catch(() => null)
        : null);
      const palettePhoto = !detectedLogoColors && !data.colorsReliable && data.photoUrls.find(isSafeMediaUrl);
      const palette = detectedLogoColors || (palettePhoto
        ? await analyzeSourceImage(palettePhoto).catch(() => null)
        : null);
      setDetected(data);
      const detectedName = cleanClientName(data.name, data.website || url);
      if (detectedName) {
        setClientName(current => cleanClientName(current, url) || detectedName);
        setProjectName(current => cleanClientName(current, url) || detectedName);
        setIntroTitle(current => cleanClientName(current, url) || detectedName);
      }
      if (!address && data.address) setAddress(data.address);
      if (!city && data.city) setCity(data.city);
      if (!phone && data.phone) setPhone(data.phone);
      if (!email && data.email) setEmail(data.email);
      if (!bookingUrl && data.bookingUrl) setBookingUrl(cleanTrackingUrl(data.bookingUrl));
      if (data.website) {
        const hostname = new URL(data.website).hostname;
        if (/(^|\.)(facebook\.com|fb\.com)$/.test(hostname)) setFacebook(data.website);
        else if (/(^|\.)instagram\.com$/.test(hostname)) setInstagram(data.website);
        else setWebsite(cleanTrackingUrl(data.website));
      }
      if (data.facebook && !facebook) setFacebook(data.facebook);
      if (data.instagram && !instagram) setInstagram(data.instagram);
      if (selectedLogo) {
        setLogoUrl(selectedLogo);
        setLogoColors(detectedLogoColors);
      }

      const name = cleanClientName(clientName, url) || detectedName || 'Visite 360°';
      const category = reconcileCategory(
        activityCategory, categoryManual,
        [name, data.name].filter(Boolean).join(' '),
        data.description, data.services, `${data.bookingUrl || ''} ${url}`,
      );
      setActivityCategory(category);
      if (!cleanClientName(introTitle, url)) setIntroTitle(name);
      const initial = buildInitialBrandKit(category, data, palette, styleId);
      const branded = detectedLogoColors && logoBrandColors(detectedLogoColors, data.colors);
      const next = branded || initial.kit.colors;
      setSeedColor(branded ? branded.primary : initial.seed);
      setColors(current => withManualColors(next, current));

      const intro = generateAutoIntroPreset({category, clientName: name, colors: withManualColors(next, colors), logoUrl: selectedLogo});
      setIntroSubtitle(intro.subtitle);
      setIntroButtonLabel(intro.buttonLabel);
      setIntroStyleId(intro.styleId);
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : String(err));
    } finally {
      setAnalyzing(false);
    }
  };

  // Traiter l'import d'un logo par fichier (sélecteur ou glisser-déposer)
  const handleLogoFile = async (file: File) => {
    try {
      const dataUrl = await readImage(file);
      setLogoUrl(dataUrl);
      setLogoWarning('');
      setLogoColors(null);
      setAnalysisError('');
      const extracted = await analyzeLogoColors(dataUrl);
      setLogoColors(extracted);
      setSeedColor(extracted.primary);
      const branded = logoBrandColors(extracted, detected?.colors);
      if (branded) setColors(current => withManualColors(branded, current));
    } catch (err) {
      setAnalysisError('Échec de la lecture du logo : ' + String(err));
    }
  };
  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void handleLogoFile(file);
  };


  // ==========================================
  // Parcours express : départ, analyse non bloquante, brouillon, client existant
  // ==========================================
  const [quickEntry, setQuickEntry] = useState(false);
  const [analysisStage, setAnalysisStage] = useState(0);
  const [clientSearch, setClientSearch] = useState('');
  const [cloudClients, setCloudClients] = useState<CloudProject[]>([]);
  const [cloudClientsState, setCloudClientsState] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [applyingClientId, setApplyingClientId] = useState('');

  // Progression affichée pendant l'analyse (états d'interface autour du vrai appel).
  useEffect(() => {
    if (!analyzing) { setAnalysisStage(0); return; }
    const timer = window.setInterval(() => setAnalysisStage(stage => Math.min(stage + 1, 3)), 2600);
    return () => window.clearInterval(timer);
  }, [analyzing]);

  // Brouillon auto-sauvegardé : reprise à la réouverture, effacé après création.
  useEffect(() => {
    if (!clientName.trim() && !sourceUrl.trim() && !projectName.trim() && !giraffeLink.trim()) return;
    const draft: ExpressDraft = {
      sourceUrl, clientName, projectName, activityCategory, categoryManual, visitType, selectedLanguages,
      website, address, city, phone, email, bookingUrl, facebook, instagram,
      logoUrl: logoUrl.startsWith('http') || logoUrl.length < 200000 ? logoUrl : '',
      styleId, seedColor, colors, introTitle, introSubtitle, introButtonLabel,
      barLayout, iconShape, iconFinish,
      step: flowStep, skinId, skinColors, introVersion,
      introBackground: introBackground.startsWith('http') || introBackground.length < 200000 ? introBackground : '',
      introPrompt, introCreated, barButtons, selectedPhotoUrls, photoNames, immospheraProperty, immospheraMode, giraffeLink,
    };
    try {
      localStorage.setItem(EXPRESS_DRAFT_KEY, JSON.stringify(draft));
      const now = new Date().toLocaleTimeString('fr-FR', {hour12: false});
      setDraftSavedAt(current => current === now ? current : now);
    } catch { /* quota ou stockage indisponible */ }
  }, [sourceUrl, clientName, projectName, activityCategory, categoryManual, visitType, selectedLanguages,
    website, address, city, phone, email, bookingUrl, facebook, instagram, logoUrl,
    styleId, seedColor, colors, introTitle, introSubtitle, introButtonLabel, barLayout, iconShape, iconFinish,
    flowStep, skinId, skinColors, introVersion, introBackground, introPrompt, introCreated, barButtons,
    selectedPhotoUrls, photoNames, immospheraProperty, immospheraMode, giraffeLink]);

  const resetExpress = () => {
    clearExpressDraft();
    setSourceUrl(''); setHtmlFile(null); setHtmlInputKey(key => key + 1);
    setClientName(''); setProjectName(''); setActivityCategory('autre'); setCategoryManual(false); setVisitType('premium'); setSelectedLanguages(['fr', 'en']); setDraftRestored(false);
    setWebsite(''); setAddress(''); setCity(''); setPhone(''); setEmail('');
    setBookingUrl(''); setFacebook(''); setInstagram('');
    setLogoUrl(''); setLogoColors(null); setDetected(null); setAnalysisError('');
    setIntroTitle(''); setOpenSection(null); setQuickEntry(false); setFlowStep(1); setShowAnalysis(false);
    setSkinId('restaurant'); setSkinColors(creationSkin('restaurant').colors);
    setImmospheraProperty(false); setImmospheraMode(false); setPropertyName('');
    setGiraffeLink(''); setGiraffeNotice(''); setGiraffeImported(false); setGiraffeRooms([]); setGiraffePlan3dUrl('');
    setIntroVersion(2); setIntroBackground(''); setIntroPrompt(''); setIntroCreated(false);
    setBarButtons(defaultBarButtons('restaurant', false)); setBarEdited(false); setLibraryIndex(null);
    setImportedPanoramas([]); setImportedPhotos([]); setImportedPlans([]); setImportedMusic([]);
    setSelectedPhotoUrls(null); setPhotoNames({}); setMediaError('');
  };

  // Remise à zéro de la seule fiche (étape Analyse), demandée par Sylvain :
  // nom, projet, catégorie, type, langues, coordonnées, logo, palette, intro
  // et menus repartent à l'état initial. Le lien du site (étape Départ), le
  // skin choisi et les médias importés (panoramas, photos, plans, musique)
  // sont conservés, et aucun projet existant n'est touché.
  const resetFiche = () => {
    const hasContent = !!(clientName.trim() || projectName.trim() || website.trim() || address.trim()
      || city.trim() || phone.trim() || email.trim() || bookingUrl.trim() || facebook.trim()
      || instagram.trim() || logoUrl || detected || draftRestored);
    if (hasContent && !window.confirm(
      'Réinitialiser la fiche ?\n\nNom, catégorie, type, langues, coordonnées, logo, palette, introduction et menus repartent à zéro. '
      + 'Le lien du site, le skin choisi et les panoramas, photos, plans et musique importés sont conservés. Aucun projet existant n’est touché.')) return;
    clearExpressDraft();
    setDraftRestored(false);
    setClientName(''); setProjectName('');
    setActivityCategory('autre'); setCategoryManual(false);
    setVisitType('premium'); setSelectedLanguages(['fr', 'en']);
    setWebsite(''); setAddress(''); setCity(''); setPhone(''); setEmail('');
    setBookingUrl(''); setFacebook(''); setInstagram('');
    setLogoUrl(''); setLogoColors(null); setLogoWarning('');
    setDetected(null); setAnalysisError('');
    const autre = ACTIVITY_CATEGORIES.find(c => c.id === 'autre');
    const seed = autre?.defaultSeed || '#2f8fb5';
    const style = autre?.defaultStyle || 'moderne';
    setStyleId(style); setSeedColor(seed); setColors(generateBrand(seed, style));
    setManualColorKeys(new Set()); setGlossyColors({});
    setIconShape('circle'); setIconFinish('plat');
    const preset = generateAutoIntroPreset({category: 'autre', clientName: 'Visite 360°', colors: generateBrand(seed, style)});
    setIntroEnabled(true); setIntroAnimation('iris'); setIntroStyleId(preset.styleId);
    setIntroTitle(''); setIntroSubtitle(preset.subtitle); setIntroButtonLabel(preset.buttonLabel);
    setIntroDuration(6); setIntroLogoShape('original');
    setIntroVersion(2); setIntroBackground(''); setIntroPrompt(''); setIntroCreated(false);
    setIntroVercelLink(''); setUseExternalIntro(false); setIntroLinkError(''); setPreviewIntroActive(false);
    setBarLayout('discrete'); setMenuCustomTitles({}); setPickedMenuSector(null); setMenuUrl('');
    setCustomMenuSlots(null); setBarEdited(false);
    setBarButtons(defaultBarButtons(skinId, false)); setLibraryIndex(null);
    setOpenSection(null);
  };

  const changeCategory = (cat: ActivityCategory) => {
    setCategoryManual(true);
    setActivityCategory(cat);
    const cfg = ACTIVITY_CATEGORIES.find((c) => c.id === cat);
    if (cfg) {
      setStyleId(cfg.defaultStyle);
      if (!logoColors && !detected) {
        setSeedColor(cfg.defaultSeed);
        setColors(current => withManualColors(generateBrand(cfg.defaultSeed, cfg.defaultStyle), current));
      }
    }
  };

  // Case Immosphera tout en haut de l'étape Départ : mode à sélectionner
  // pour les premiers tests. Sélectionné, le preset agence est appliqué
  // (Immobilier, skin Immosphera, VR, Français + English, sans adresse ni
  // logo à fournir) et le champ lien Giraffe passe juste en dessous, mis
  // en avant : la création complète part du lien collé. Désélectionné, on
  // revient aux autres modes sans rien perdre de ce qui a été collé.
  const toggleImmospheraMode = () => {
    if (immospheraMode) {
      setImmospheraMode(false);
      setImmospheraProperty(false);
      return;
    }
    const preset = immospheraPropertyPreset(propertyName || projectName);
    setImmospheraMode(true);
    setImmospheraProperty(true);
    setClientName(preset.clientName);
    if (!projectName.trim()) setProjectName(preset.projectName);
    setCategoryManual(true);
    setActivityCategory(preset.category);
    setVisitType(preset.visitType);
    setSelectedLanguages(['fr', 'en']);
    setAddress(''); setCity('');
    setLogoUrl(''); setLogoColors(null);
    setDetected(null);
    setAnalysisError('');
    setIntroTitle(projectName.trim() || preset.projectName);
    setSkinId(preset.skinId);
    setSkinColors(creationSkin(preset.skinId).colors);
    setBarEdited(false);
    setBarButtons(defaultBarButtons(preset.skinId, false));
    setLibraryIndex(null);
    window.setTimeout(() => document.getElementById('nv-ai-giraffe-link')?.focus(), 60);
  };

  // Ajouter un bien Immosphera : raccroché ici, à l'étape Départ, puis on
  // continue directement les étapes sans analyse ni recherche de site.
  // Client Immosphera, catégorie Immobilier, skin Immosphera (couleurs
  // fixes), visite mixte VR ; la fiche du bien se complète à l'étape 2.
  const startImmospheraProperty = () => {
    const preset = immospheraPropertyPreset(propertyName || projectName);
    setImmospheraProperty(true);
    setClientName(preset.clientName);
    setProjectName(preset.projectName);
    setCategoryManual(true);
    setActivityCategory(preset.category);
    setVisitType(preset.visitType);
    setDetected(null);
    setAnalysisError('');
    setIntroTitle(preset.projectName);
    setSkinId(preset.skinId);
    setSkinColors(creationSkin(preset.skinId).colors);
    setBarEdited(false);
    setBarButtons(defaultBarButtons(preset.skinId, false));
    setLibraryIndex(null);
    setFlowStep(2);
  };

  // Import Giraffe360 en 1 clic : le lien collé est reconnu, puis l'API
  // Giraffe pré-remplit panoramas (dans l'ordre), photos et plans. Sans
  // token configuré, rien n'est simulé : on le dit et on propose de
  // continuer le parcours avec le dépôt manuel à l'étape 4.
  const applyGiraffeRef = (ref: GiraffeProjectRef) => {
    const preset = immospheraPropertyPreset(propertyName || projectName);
    setImmospheraProperty(true);
    if (!clientName.trim()) setClientName(preset.clientName);
    setCategoryManual(true);
    setActivityCategory(preset.category);
    setVisitType(preset.visitType);
    setSkinId(preset.skinId);
    setSkinColors(creationSkin(preset.skinId).colors);
    setBarEdited(false);
    setBarButtons(defaultBarButtons(preset.skinId, false));
    setLibraryIndex(null);
    setAnalysisError('');
    if (ref.tourUrl && !website) setWebsite(ref.tourUrl);
    if (ref.plan3dUrl) setGiraffePlan3dUrl(ref.plan3dUrl);
  };
  const startGiraffeImport = async () => {
    if (giraffeBusy) return;
    const parsed = parseGiraffeLink(giraffeLink);
    if (!parsed.ok) { setGiraffeNotice(parsed.error); return; }
    setGiraffeBusy(true);
    setGiraffeNotice('');
    try {
      const outcome = await importGiraffeProject(parsed.ref);
      if (outcome.status === 'token-manquant') {
        applyGiraffeRef(parsed.ref);
        setGiraffeNotice(
          `${parsed.ref.label} reconnu (identifiant ${parsed.ref.id}). `
          + "L'import automatique attend le token API Giraffe, pas encore configuré : aucun panorama n'a été importé pour l'instant. "
          + 'Tu peux continuer le parcours tout de suite et déposer les panoramas Giraffe, dans leur ordre, à l’étape 4. '
          + 'Le jour où le token est branché, ce même bouton importera panoramas, pièces, photos, plans et surfaces en un clic.');
        return;
      }
      if (outcome.status === 'erreur') { setGiraffeNotice(outcome.message); return; }
      const project = outcome.project;
      applyGiraffeRef(parsed.ref);
      if (project.title) { setProjectName(project.title); setIntroTitle(project.title); }
      if (project.tourUrl) setWebsite(project.tourUrl);
      setImportedPanoramas(project.panoramas.map(pano => ({
        id: `giraffe-pano-${pano.id}`, name: pano.name, dataUrl: pano.url,
        surfaceM2: pano.surfaceM2 ?? project.rooms.find(room => room.panoramaId === pano.id)?.surfaceM2,
      })));
      setGiraffeRooms(project.rooms);
      setGiraffePlan3dUrl(project.plan3dUrl || '');
      setImportedPhotos(project.photos.map(photo => ({
        id: `giraffe-photo-${photo.id}`, name: photo.name, dataUrl: photo.url, selected: true,
      })));
      setImportedPlans(project.plans.map(plan => ({
        id: `giraffe-plan-${plan.id}`, name: plan.surfaceM2 ? `${plan.name} · ${plan.surfaceM2} m²` : plan.name, dataUrl: plan.url,
      })));
      setGiraffeImported(true);
      setGiraffeNotice(
        `Projet Giraffe importé : ${project.panoramas.length} panorama(s) dans l'ordre, `
        + `${project.photos.length} photo(s), ${project.plans.length} plan(s)`
        + `${project.totalSurfaceM2 ? `, ${project.totalSurfaceM2} m²` : ''}. `
        + 'Vérifie la fiche, puis laisse l’assistant enchaîner les étapes.');
      setFlowStep(2);
    } finally {
      setGiraffeBusy(false);
    }
  };
  const continueWithoutGiraffeImport = () => {
    const parsed = parseGiraffeLink(giraffeLink);
    if (parsed.ok) applyGiraffeRef(parsed.ref);
    setFlowStep(2);
  };

  const startAnalysis = async () => {
    if (analyzing || (!sourceUrl.trim() && !htmlFile)) return;
    setAutoPilot(true);
    // Le lien collé sert aussi de site du client si l'analyse ne trouve rien de mieux.
    const raw = sourceUrl.trim();
    if (raw && !website && !facebook && !instagram) {
      try {
        const host = new URL(/^https?:\/\//i.test(raw) ? raw : 'https://' + raw).hostname;
        if (/(^|\.)(facebook\.com|fb\.com)$/.test(host)) setFacebook(cleanTrackingUrl(raw));
        else if (/(^|\.)instagram\.com$/.test(host)) setInstagram(cleanTrackingUrl(raw));
        else setWebsite(cleanTrackingUrl(raw));
      } catch { /* lien illisible : l'analyse signalera l'erreur */ }
    }
    setFlowStep(2);
    setShowAnalysis(true);
    await runSourceAnalysis();
    setShowAnalysis(false);
  };

  const handleDropFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    if (/\.html?$/i.test(file.name) || file.type === 'text/html') {
      setHtmlFile(file);
      setAnalysisError('');
    } else if (file.type.startsWith('image/')) {
      void handleLogoFile(file);
    } else {
      setAnalysisError('Dépose un logo (image) ou un fichier HTML de la page du client.');
    }
  };

  // Client existant : lecture seule des projets Cloud et de leur fiche client.
  const loadCloudClients = async () => {
    if (!cloudConfigured || cloudClientsState === 'loading' || cloudClientsState === 'ready') return;
    setCloudClientsState('loading');
    try {
      setCloudClients(await listCloudProjects());
      setCloudClientsState('ready');
    } catch {
      setCloudClientsState('error');
    }
  };

  const applyExistingClient = async (item: CloudProject) => {
    setApplyingClientId(item.id);
    setAnalysisError('');
    try {
      const profile = await readCloudClientProfile(item.id);
      if (!profile) {
        setAnalysisError('Aucune fiche client lisible pour « ' + item.name + ' » : pars du site ou de la saisie rapide.');
        return;
      }
      setClientName(profile.name);
      setProjectName('');
      if (profile.activityCategory) { setCategoryManual(true); setActivityCategory(profile.activityCategory as ActivityCategory); }
      if (profile.visitType) setVisitType(profile.visitType as VisitType);
      setWebsite(profile.website || ''); setAddress(profile.address || ''); setCity(profile.city || '');
      setPhone(profile.phone || ''); setEmail(profile.email || '');
      setBookingUrl(profile.bookingUrl || ''); setFacebook(profile.facebook || ''); setInstagram(profile.instagram || '');
      setSourceUrl(profile.website || '');
      if (isImmospheraClientName(profile.name)) {
        // Client Immosphera existant : on raccroche un nouveau bien, skin
        // Immosphera et VR, sans repasser par une recherche.
        setImmospheraProperty(true);
        setCategoryManual(true);
        setActivityCategory('immobilier');
        setVisitType('hybrid');
        setSkinId('immosphera');
        setSkinColors(creationSkin('immosphera').colors);
        setBarEdited(false);
        setBarButtons(defaultBarButtons('immosphera', false));
      }
      setIntroTitle(profile.name);
      if (profile.stylePreference) setStyleId(profile.stylePreference as StyleId);
      if (profile.logoUrl) {
        setLogoUrl(profile.logoUrl);
        try {
          const extracted = await analyzeLogoColors(profile.logoUrl);
          setLogoColors(extracted);
          setSeedColor(extracted.primary);
          const branded = logoBrandColors(extracted, detected?.colors);
          if (branded) setColors(current => withManualColors(branded, current));
        } catch { setLogoColors(null); }
      }
      setFlowStep(2);
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : String(err));
    } finally {
      setApplyingClientId('');
    }
  };

  // Enchaînement automatique : analyse terminée et fiche remplie -> skin
  // choisi depuis la catégorie, intro iris créée, puis panoramas (l'import
  // des fichiers reste le seul geste manuel, impossible à automatiser).
  useEffect(() => {
    if (!autoPilot || analyzing || analysisError) return;
    if (flowStep === 2 && detected && clientName.trim()) {
      const timer = window.setTimeout(() => {
        if (!immospheraProperty) selectSkin(autoSkinForCategory(activityCategory));
        createIrisIntro();
        setShowAnalysis(false);
        setFlowStep(3);
      }, 1400);
      return () => window.clearTimeout(timer);
    }
    if (flowStep === 3 && introCreated) {
      const timer = window.setTimeout(() => { setOpenSection(null); setFlowStep(4); }, 1600);
      return () => window.clearTimeout(timer);
    }
  }, [autoPilot, analyzing, analysisError, flowStep, detected, clientName, activityCategory, immospheraProperty, introCreated]);

  const clientLabel = (item: CloudProject) => item.clientName?.trim() || item.name;
  const visibleCloudClients = useMemo(() => {
    const term = clientSearch.trim().toLowerCase();
    const seen = new Set<string>();
    return cloudClients.filter(item => {
      const label = clientLabel(item);
      if (term && !label.toLowerCase().includes(term) && !item.name.toLowerCase().includes(term)) return false;
      const key = label.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }).slice(0, 6);
  }, [cloudClients, clientSearch]);

  // Recalculer les couleurs en changeant de style prédéfini
  const handleStyleChange = (newStyle: StyleId) => {
    setStyleId(newStyle);
    const branded = logoColors && logoBrandColors(logoColors, detected?.colors);
    const styled = generateBrand(seedColor, newStyle);
    const next = branded ? {...styled, primary: branded.primary, secondary: branded.secondary,
      accent: branded.accent, glow: branded.glow, btnRest: branded.btnRest,
      btnHover: branded.btnHover, btnPressed: branded.btnPressed} : styled;
    setColors(current => withManualColors(next, current));
  };

  // Modification manuelle d'une couleur dans la palette
  const handleColorUpdate = (key: keyof BrandColors, val: string) => {
    setManualColorKeys(prev => new Set([...prev, key]));
    setColors((prev) => ({...prev, [key]: val}));
  };

  // Basculer une langue
  const toggleLanguage = (lang: StudioLanguage) => {
    if (selectedLanguages.includes(lang)) {
      if (selectedLanguages.length <= 1) return;
      setSelectedLanguages(selectedLanguages.filter((l) => l !== lang));
    } else {
      setSelectedLanguages([...selectedLanguages, lang]);
    }
  };

  // Télécharger le pack complet ZIP avec toutes les icônes en HD PNG et SVG
  const downloadZip = async () => {
    setPackBusy(`Génération du pack ZIP (${iconResolution}px)…`);
    setPackMessage('');
    try {
      const JSZipModule = await import('jszip');
      const JSZip = JSZipModule.default || JSZipModule;
      const zip = new JSZip();

      const folderName = `novastudio-icons-${iconShape}-${iconResolution}px`;
      const rootFolder = zip.folder(folderName) || zip;
      const pngFolder = rootFolder.folder(`png-${iconResolution}px`);
      const svgFolder = rootFolder.folder('svg-vectoriel');

      let totalFiles = 0;
      for (const spec of allIconSpecs) {
        for (const state of ICON_STATES) {
          const svgCode = iconSvg(spec, iconColors, iconShape, state);
          const baseName = `${spec.key}_${state}`;

          svgFolder?.file(`${baseName}.svg`, svgCode);

          const pngDataUrl = await svgToPng(svgCode, iconResolution);
          const base64Data = pngDataUrl.replace(/^data:image\/png;base64,/, '');
          pngFolder?.file(`${baseName}.png`, base64Data, {base64: true});

          totalFiles++;
        }
      }

      const blob = await zip.generateAsync({
        type: 'blob',
        compression: 'DEFLATE',
        compressionOptions: {level: 6}
      });

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${folderName}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      setPackMessage(`✓ Archive ZIP téléchargée avec succès (${totalFiles} PNG HD + ${totalFiles} SVG vectoriels) !`);
    } catch (err) {
      setPackMessage('Échec du téléchargement ZIP : ' + (err instanceof Error ? err.message : String(err)));
    } finally {
      setPackBusy('');
    }
  };

  // Génération d'une icône sur mesure par prompt textuel
  const generateCustomIcon = () => {
    const prompt = customPrompt.trim();
    if (!prompt) return;

    const key = prompt.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 30) || 'custom-icon';
    if (allIconSpecs.some((s) => s.key === key)) {
      setPackMessage(`L’icône « ${prompt} » existe déjà dans la liste.`);
      return;
    }

    const lower = prompt.toLowerCase();
    let nodes: BrandIconSpec['nodes'] = [
      ['circle', {cx: 12, cy: 12, r: 4}],
      ['path', {d: 'M12 2v4m0 12v4M2 12h4m12 0h4'}]
    ];

    if (/borne|recharge|prise|electrique|charge|plug/i.test(lower)) {
      nodes = [
        ['path', {d: 'M12 22v-5'}],
        ['path', {d: 'M9 8V2'}],
        ['path', {d: 'M15 2v6'}],
        ['path', {d: 'M6 8h12a2 2 0 0 1 2 2v3a6 6 0 0 1-6 6H10a6 6 0 0 1-6-6v-3a2 2 0 0 1 2-2z'}]
      ];
    } else if (/terrasse|vue|panoram|mer|horizon|plage/i.test(lower)) {
      nodes = [
        ['path', {d: 'm2 16 20 0'}],
        ['path', {d: 'm6 16-2 5'}],
        ['path', {d: 'm18 16 2 5'}],
        ['path', {d: 'M12 5a7 7 0 0 1 7 7H5a7 7 0 0 1 7-7Z'}]
      ];
    } else if (/bar|cocktail|boisson|verre|aperitif/i.test(lower)) {
      nodes = [
        ['path', {d: 'm8 22 8 0'}],
        ['path', {d: 'm12 15 0 7'}],
        ['path', {d: 'm19 3-14 0 7 12 7-12z'}]
      ];
    } else if (/velo|cycl|bike/i.test(lower)) {
      nodes = [
        ['circle', {cx: 18.5, cy: 17.5, r: 3.5}],
        ['circle', {cx: 5.5, cy: 17.5, r: 3.5}],
        ['path', {d: 'M15 6a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm-3 11.5 3.5-7h3l2 3'}],
        ['path', {d: 'm5.5 17.5 4-7h5'}]
      ];
    } else if (/wifi|internet|connexion/i.test(lower)) {
      nodes = [
        ['path', {d: 'M2.5 9a15 15 0 0 1 19 0M5.8 12.5a10 10 0 0 1 12.4 0M9 16a5 5 0 0 1 6 0'}],
        ['circle', {cx: 12, cy: 19, r: 1}]
      ];
    }

    const newSpec: BrandIconSpec = {
      key,
      label: prompt.slice(0, 32),
      nodes
    };

    setCustomIcons((prev) => [...prev, newSpec]);
    setCustomPrompt('');
    setPackMessage(`✓ Icône personnalisée « ${prompt} » générée et ajoutée aux 3 états !`);
  };

  // Intégration directe des icônes dans le projet
  const integrateIconsIntoProject = async () => {
    setPackBusy('Génération des 3 états pour le projet…');
    setPackMessage('');
    try {
      const iconsToAdd: CustomIcon[] = [];
      const buttonSetsToAdd: ImportedButtonSet[] = [];

      for (const spec of allIconSpecs) {
        const {normal: normalData, hover: hoverData, pressed: pressedData} = await iconStatesFor(spec, colors, iconShape, iconFinish, glossyColors);

        const normalId = crypto.randomUUID();
        const hoverId = crypto.randomUUID();
        const pressedId = crypto.randomUUID();

        iconsToAdd.push(
          {id: normalId, name: `${spec.label} · Normal`, dataUrl: normalData},
          {id: hoverId, name: `${spec.label} · Survol`, dataUrl: hoverData},
          {id: pressedId, name: `${spec.label} · Pressé`, dataUrl: pressedData}
        );

        buttonSetsToAdd.push({
          id: crypto.randomUUID(),
          name: spec.label,
          iconId: normalId,
          hoverIconId: hoverId,
          pressedIconId: pressedId,
          iconSize: 48,
        });
      }

      setAppliedPack(true);
      setPackMessage(`✓ ${allIconSpecs.length} packs d'icônes intégrés (${iconsToAdd.length} fichiers Normal / Survol / Pressé) !`);
    } catch (err) {
      setPackMessage('Erreur d’intégration : ' + (err instanceof Error ? err.message : String(err)));
    } finally {
      setPackBusy('');
    }
  };

  // Validation finale et application au projet (Phases 1, 2 et 3)
  const handleApply = async () => {
    if (!clientName.trim()) {
      setFlowStep(2);
      setAnalysisError('Le nom commercial du client est obligatoire.');
      return;
    }

    if (introEnabled && useExternalIntro && !externalIntroUrl) {
      setFlowStep(3);
      setOpenSection('intro');
      setIntroLinkError('Colle le lien HTTPS de l’introduction Vercel, ou choisis l’introduction NovaStudio.');
      return;
    }

    setCreating(true);
    try {
      await createVisit();
    } catch (err) {
      setFlowStep(8);
      setAnalysisError(err instanceof Error ? err.message : String(err));
    } finally {
      setCreating(false);
    }
  };

  // Logo de la fiche client : jamais de logoUrl invalide dans le projet créé.
  // Un logo importé trop lourd est réduit en WebP ; sinon il est retiré
  // proprement (initiales sur la carte Cloud) plutôt que de bloquer plus tard.
  const normalizeClientLogo = async (raw: string): Promise<string | undefined> => {
    const url = raw.trim();
    if (!url) return undefined;
    if (isValidClientLogoUrl(url)) return url;
    if (!(url as string).startsWith('data:image/')) return undefined;
    try {
      const img = new Image();
      await new Promise<void>((resolve, reject) => { img.onload = () => resolve(); img.onerror = () => reject(new Error('logo illisible')); img.src = url; });
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return undefined;
      for (const maxEdge of [512, 384, 256, 192]) {
        const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight));
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const reduced = canvas.toDataURL('image/webp', 0.86);
        if (reduced.length <= CLIENT_LOGO_MAX_CHARS && isValidClientLogoUrl(reduced)) return reduced;
      }
    } catch { /* logo retiré proprement ci-dessous */ }
    return undefined;
  };

  const createVisit = async () => {
    const clientLogoUrl = await normalizeClientLogo(logoUrl);
    const brandKit: BrandKit = {
      styleId,
      colors,
      validated: true,
      seed: seedColor,
    };

    const clientProfile: ClientProfile = {
      novagenId: project.clientProfile?.novagenId || '',
      name: clientName.trim(),
      category: ACTIVITY_CATEGORIES.find((c) => c.id === activityCategory)?.label || activityCategory,
      address: address.trim(),
      city: city.trim(),
      phone: phone.trim(),
      email: email.trim(),
      website: website.trim(),
      facebook: facebook.trim(),
      instagram: instagram.trim(),
      otherLinks: '',
      description: detected?.description || '',
      bookingUrl: bookingUrl.trim() || undefined,
      openingHours: detected?.openingHours || project.clientProfile?.openingHours || undefined,
      services: detected?.services?.length ? detected.services.join(', ') : project.clientProfile?.services || undefined,
      logoUrl: clientLogoUrl,
      photoUrls: chosenDetectedPhotos.length ? chosenDetectedPhotos.slice(0, 30) : project.clientProfile?.photoUrls || [],
      preferredSkinId: skinId,
      sourceNotes: detected?.notes?.length ? detected.notes : project.clientProfile?.sourceNotes || [],
      activityCategory,
      stylePreference: styleId,
      visitType,
    };

    // Préparation des icônes pour le projet
    const iconsToAdd: CustomIcon[] = [...project.icons];
    const buttonSetsToAdd: ImportedButtonSet[] = [...(project.buttonSets || [])];
    const iconIdMap: Record<string, {normal: string; hover: string; pressed: string}> = {};

    // Ancienne bibliothèque : pack complet seulement s'il a été appliqué explicitement.
    const selectedIcons = new Set<string>();
    for (const spec of allIconSpecs) {
      if(!appliedPack&&!selectedIcons.has(spec.key))continue;
      const {normal: normalData, hover: hoverData, pressed: pressedData} = await iconStatesFor(spec, colors, iconShape, iconFinish, glossyColors);

      const normalId = crypto.randomUUID();
      const hoverId = crypto.randomUUID();
      const pressedId = crypto.randomUUID();

      iconIdMap[spec.key] = {
        normal: normalId,
        hover: hoverId,
        pressed: pressedId,
      };

      iconsToAdd.push(
          {id: normalId, name: `${spec.label} · Normal`, dataUrl: normalData},
          {id: hoverId, name: `${spec.label} · Survol`, dataUrl: hoverData},
          {id: pressedId, name: `${spec.label} · Pressé`, dataUrl: pressedData}
        );

      if (appliedPack) {
        buttonSetsToAdd.push({
          id: crypto.randomUUID(),
          name: spec.label,
          iconId: normalId,
          hoverIconId: hoverId,
          pressedIconId: pressedId,
          iconSize: 48,
        });
      }
    }

    const mediaLibrary = [
      ...chosenDetectedPhotos.map((url, index) => ({
        id: crypto.randomUUID(), kind: 'photo' as const,
        name: (photoNames[url]?.trim() || 'Photo ' + (index + 1)).slice(0, 200),
        url, provider: 'web' as const,
      })),
      ...importedPhotos.filter(photo => photo.selected).map(photo => ({
        id: photo.id, kind: 'photo' as const, name: photo.name.slice(0, 200),
        url: '', provider: 'local' as const, data: photo.dataUrl,
      })),
      ...(detected?.videoUrls ?? []).filter(isSafeMediaUrl).map((url, index) => ({
        id: crypto.randomUUID(), kind: 'video' as const, name: 'Vidéo ' + (index + 1),
        url, provider: 'web' as const,
      })),
    ];

    // Icônes des 5 boutons du skin, générées en 3 états depuis la bibliothèque propre
    // (action · pictogramme · jeu d'icônes choisis à l'étape Skin).
    const barIconIds: Array<{normal: string; hover: string; pressed: string}> = [];
    for (const btn of barButtons) {
      const spec = PICTOGRAMS.find(item => item.name === btn.pictogram);
      const states = await renderGeneralIcon({
        motif: spec?.glyph ?? 'Information',
        shape: 'round',
        finish: btn.iconSet.startsWith('Sable') ? 'matte' : 'glossy',
        background: skinColors.button,
        outline: skinColors.outline,
        foreground: skinColors.icon,
      });
      const ids = {normal: crypto.randomUUID(), hover: crypto.randomUUID(), pressed: crypto.randomUUID()};
      barIconIds.push(ids);
      const label = `${buttonAction(btn.actionKey).title} · ${btn.pictogram} · ${btn.iconSet}`;
      iconsToAdd.push(
        {id: ids.normal, name: `${label} · Normal`, dataUrl: states.normal},
        {id: ids.hover, name: `${label} · Survol`, dataUrl: states.hover},
        {id: ids.pressed, name: `${label} · Pressé`, dataUrl: states.pressed},
      );
    }

    // Barre du bas du skin choisi, boutons paramétrés dans la bibliothèque.
    const infoText = [detected?.description, [address, city].filter(Boolean).join(', '),
      phone && 'Téléphone : ' + phone, email && 'E-mail : ' + email,
      detected?.openingHours && 'Horaires : ' + detected.openingHours].filter(Boolean).join('\n\n').slice(0, 3500);
    const cleanPhone = phone.replace(/[\s().-]/g, '');
    const actionUrl = (key: string): string => {
      switch (key) {
        case 'carte': return menuUrl.trim();
        case 'reserver': return bookingUrl.trim();
        case 'appeler': return /^\+?\d{6,15}$/.test(cleanPhone) ? 'tel:' + cleanPhone : '';
        case 'email': return email.trim() ? 'mailto:' + email.trim() : '';
        case 'siteweb': return website.trim();
        case 'facebook': return facebook.trim();
        case 'instagram': return instagram.trim();
        case 'itineraire': return [address, city].filter(Boolean).length
          ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent([clientName, address, city].filter(Boolean).join(', ')) : '';
        default: return '';
      }
    };
    const newBottomBar: BottomBarItem[] = barButtons.map((btn, index) => {
      const item = buttonAction(btn.actionKey);
      const url = actionUrl(btn.actionKey);
      const type = btn.actionKey === 'carte' && url ? 'lien' as const : item.type;
      return {
        id: crypto.randomUUID(),
        title: (menuCustomTitles[btn.actionKey]?.trim() || item.title).slice(0, 120),
        type,
        ...(type === 'photos' ? {photos: mediaLibrary.filter(media => media.kind === 'photo')} : {}),
        url,
        text: type === 'information' ? (btn.actionKey === 'horaires' ? (detected?.openingHours || infoText) : infoText) : '',
        target: '',
        iconId: barIconIds[index]?.normal,
        hoverIconId: barIconIds[index]?.hover,
        pressedIconId: barIconIds[index]?.pressed,
        builtinIcon: item.builtinIcon,
        useCustomIcon: true,
        iconSize: 48,
      };
    });

    // Configuration de l'introduction native (Module 5)
    const appliedIntro: IntroDesign = {
      enabled: introEnabled,
      styleId: introStyleId,
      animation: introCreated ? 'iris' : introAnimation,
      title: (cleanClientName(introTitle, website) || cleanClientName(clientName, website) || 'Établissement').slice(0, 80),
      subtitle: introSubtitle.trim().slice(0, 160),
      buttonLabel: (introButtonLabel.trim() || 'Découvrir').slice(0, 30),
      backgroundColor: introVersion === 3 ? '#f3ead9' : colors.background,
      buttonColor: colors.btnRest,
      welcomeColor: introWelcomeColor(colors.accent, introVersion === 3 ? '#f3ead9' : colors.background),
      logoShape: introVersion === 1 ? 'round' : introLogoShape,
      logoDataUrl: clientLogoUrl,
      version: introCreated ? introVersion : undefined,
      backgroundImageUrl: introVersion === 2 ? (introBackground || detectedPhotos[0] || undefined) : undefined,
    };

    // Configuration du style de la barre (Module 7)
    const appliedBarStyle = {
      ...buildBarStyle(colors, barLayout, project.barStyle),
      background: skinColors.background, outline: skinColors.outline,
      button: skinColors.button, buttonOutline: skinColors.outline, icon: skinColors.icon,
      useBarGlyphs: false,
    };
    const audioTracks = importedMusic.map(track => ({
      id: track.id, name: track.name.slice(0, 150),
      dataUrl: track.dataUrl.replace('data:audio/x-m4a;', 'data:audio/mp4;'),
      volume: CREATION_MUSIC_VOLUME, loop: true,
    }));
    const scenes = importedPanoramas.map(pano => ({
      id: pano.id, name: pano.name.slice(0, 120) || 'Panorama', dataUrl: pano.dataUrl, hotspots: [],
      // En-tête de visite « Pièce | surface » : nom + superficie automatiques.
      ...(pano.surfaceM2 ? {surfaceM2: pano.surfaceM2} : {}),
      showRoomName: true, showRoomNameVr: true,
      ...(audioTracks[0] ? {musicTrackId: audioTracks[0].id, audioVolume: CREATION_MUSIC_VOLUME} : {}),
    }));
    // Plan 2D cliquable : chaque pièce est un raccourci vers sa sphère,
    // nom et surface définis automatiquement (Giraffe), positions proposées.
    const planPoints = proposePlanLayout(scenes as never).map(point => {
      const scene = scenes.find(sc => sc.id === point.sceneId);
      const room = giraffeRooms.find(r => r.name === scene?.name);
      return {...point, label: scene?.name, surfaceM2: scene?.surfaceM2 ?? room?.surfaceM2};
    });
    const floorPlans = importedPlans.map(plan => ({
      id: plan.id, name: plan.name.slice(0, 120) || 'Plan', imageDataUrl: plan.dataUrl,
      points: planPoints,
      rooms: scenes.map(scene => ({sceneId: scene.id, name: scene.name, surfaceM2: scene.surfaceM2})),
    }));

    const visit: StudioProject = {
      ...project,
      scenes,
      floorPlans,
      floorPlan: floorPlans[0],
      audioTracks,
      defaultMusicTrackId: audioTracks[0]?.id,
      mediaLibrary,
      preparationComplete: true,
      name: cleanClientName(projectName, website) || cleanClientName(clientName, website) || 'Visite 360°',
      clientProfile,
      brandKit,
      introDesign: appliedIntro,
      introUrl: introEnabled && useExternalIntro ? externalIntroUrl : '',
      introEnabled: appliedIntro.enabled,
      introDuration,
      bottomBar: newBottomBar,
      barStyle: appliedBarStyle,
      languages: selectedLanguages,
      // Version casque toujours cochée par défaut pour Immosphera.
      vrEnabled: immospheraMode || immospheraProperty || visitType === 'vr' || visitType === 'hybrid' || /immosphera/i.test((clientName + ' ' + projectName).normalize('NFD').replace(/[\u0300-\u036f]/g, '')),
      hideRoomNames: false, hideRoomNamesVr: false,
      planMiniMap: {enabled: true, position: 'top-right' as const},
      roomHeader: {enabled: true, showSurface: true},
      ...(giraffePlan3dUrl ? {giraffePlan3dUrl} : {}),
      icons: iconsToAdd,
      buttonSets: buttonSetsToAdd,
    };

    await onApply(visit);
    clearExpressDraft();
    onClose();
  };

  const close = () => { if (!creating) onClose(); };

  const giraffeBlock = (
              <div className={`nv-ai-express-block nv-ai-giraffe-block ${immospheraMode ? 'is-highlighted' : ''}`}>
                <label className="nv-ai-express-label" htmlFor="nv-ai-giraffe-link">Importer depuis Giraffe360</label>
                <p className="nv-ai-express-hint">{immospheraMode ? 'Mode Immosphera actif, skin Immosphera déjà appliqué. Colle ton lien Giraffe : la création de toute la visite immersive part de ce lien, panoramas dans l’ordre Giraffe, noms et surfaces des pièces, photos et plans récupérés au maximum, sans adresse ni logo à fournir.' : 'Colle le lien public de la visite Giraffe, le lien du projet dans le tableau de bord, ou l’identifiant du projet. NovaStudio reconnaît le projet et prépare l’import en un clic : panoramas dans l’ordre Giraffe, noms des pièces, photos, plans et surfaces.'}</p>
                <div className="nv-ai-express-row">
                  <input
                    id="nv-ai-giraffe-link"
                    type="text"
                    className="nv-ai-input nv-ai-express-input"
                    placeholder="https://tour.giraffe360.com/… ou https://dashboard.giraffe360.com/…/projects/…"
                    value={giraffeLink}
                    onChange={(e) => { setGiraffeLink(e.target.value); setGiraffeNotice(''); setGiraffeImported(false); }}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void startGiraffeImport(); } }}
                  />
                  <button
                    type="button"
                    className="nv-ai-btn-primary nv-ai-express-cta"
                    disabled={giraffeBusy || !giraffeParsed?.ok}
                    onClick={() => void startGiraffeImport()}
                  >
                    <FolderDown size={16} />
                    <span>{giraffeBusy ? 'Import Giraffe en cours…' : 'Importer depuis Giraffe'}</span>
                  </button>
                </div>
                {giraffeParsed && (giraffeParsed.ok ? (
                  <p className="nv-ai-express-note" role="status">
                    <CheckCircle2 size={15} /> {giraffeParsed.ref.label} reconnu — identifiant <strong>{giraffeParsed.ref.id}</strong>
                    {giraffeParsed.ref.workspace ? <> · espace <strong>{giraffeParsed.ref.workspace}</strong></> : null}
                    {giraffeImportConfigured() ? ' · import API prêt.' : " · import automatique en attente du token API Giraffe."}
                  </p>
                ) : (
                  <p className="nv-ai-express-note" role="alert">
                    <AlertTriangle size={15} /> {giraffeParsed.error}
                  </p>
                ))}
                {giraffeNotice && (
                  <div className={`nv-ai-alert ${giraffeImported ? 'nv-ai-alert-success' : 'nv-ai-alert-info'}`} role="status">
                    {giraffeImported ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
                    <span>{giraffeNotice}</span>
                  </div>
                )}
                {giraffeParsed?.ok && !giraffeImported && (
                  <button type="button" className="nv-ai-btn-ghost" onClick={continueWithoutGiraffeImport}>
                    <span>Continuer sans import automatique — je déposerai les panoramas à l'étape 4</span>
                    <ArrowRight size={16} />
                  </button>
                )}
              </div>
  );

  return (
    <div className="nv-ai-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className="nv-ai-modal" role="dialog" aria-modal="true" aria-label="NovaStudio AI">
        {/* Entête */}
        <header className="nv-ai-header">
          <div className="nv-ai-title-wrap">
            <img className="nv-ai-brand-logo" src="/brand/novatour-logo.png" alt="NovaTour" />
            <div className="nv-ai-title-text">
              <h2>Novastudio — Création intelligente</h2>
              <p>Assistant de création de visite immersive</p>
            </div>
          </div>
          <button type="button" className="nv-ai-close-btn" onClick={close} title="Fermer (Échap)" aria-label="Fermer">
            <X size={18} />
          </button>
          <p className="nv-ai-draft-saved" aria-live="polite">
            {draftSavedAt ? `Brouillon enregistré à ${draftSavedAt}` : 'Brouillon auto-sauvegardé'}
          </p>
        </header>

        {/* Parcours express : 3 temps, aucun onglet tronqué */}
        <ol className="nv-ai-progress nv-ai-progress-8" aria-label="Flux de création en 8 étapes" style={{'--nv-progress-fill': `${((flowStep - 1) / 7) * 87.5}%`} as React.CSSProperties}>
          {CREATION_STEPS.map(step => (
            <li key={step.n} className={flowStep === step.n ? 'is-active' : flowStep > step.n ? 'is-done' : ''}
              aria-current={flowStep === step.n ? 'step' : undefined}>
              <span>{flowStep > step.n ? '✓' : step.n}</span>
              <small>{step.label}</small>
            </li>
          ))}
        </ol>

        {/* Corps de la modale */}
        <div className="nv-ai-body">
          {(() => {
            const headings: Record<number, [string, string]> = {
              1: ['Génération ultra-rapide', "Colle le lien du client et lance l'automatisation complète : analyse, fiche, logo, couleurs, langues et menus se remplissent tout seuls."],
              2: ['Analyse automatique', "Tout est pré-rempli depuis le site. Corrige seulement ce qui manque, sinon l'assistant continue tout seul."],
              3: ['Skin et introduction automatiques', "Le skin est choisi depuis l'activité du client et l'intro iris est créée automatiquement. Tu peux ajuster, ou laisser continuer."],
              4: ['Panoramas 360°', 'Dépose tes panoramas : ils sont nommés automatiquement. Tu peux aussi passer cette étape et la compléter plus tard dans l’éditeur.'],
              5: ['Photos de la visite', 'Les photos détectées sur le site sont déjà cochées. Décoche ou renomme si besoin, ou ajoute les tiennes.'],
              6: ['Plans', 'Ajoute le ou les plans du lieu, ou passe cette étape.'],
              7: ['Musique', "Ajoute une musique sans droits d'auteur : le volume est toujours réglé à 50 %. Étape passable."],
              8: ['Récapitulatif final', 'Tout est prêt : vérifie les coches, puis publie. Tu pourras encore tout retoucher dans l’éditeur.'],
            };
            const [title, text] = headings[flowStep];
            return (
              <div className="nv-ai-step-heading">
                <p className="nv-ai-step-kicker">Étape {flowStep} sur 8 · {CREATION_STEPS.find(step => step.n === flowStep)?.label}</p>
                <h3>{title}</h3>
                <p className="nv-ai-step-lead">{text}</p>
              </div>
            );
          })()}
          {/* DÉPART EXPRESS : un seul champ pour démarrer */}
          {flowStep === 1 && (
            <div className="nv-ai-express-start">
              {draftRestored && (
                <div className="nv-ai-alert nv-ai-alert-success">
                  <CheckCircle2 size={16} />
                  <span>Brouillon repris là où tu t'étais arrêté. <button type="button" className="nv-ai-link-btn" onClick={() => setFlowStep(2)}>Aller à la fiche client</button> ou <button type="button" className="nv-ai-link-btn" onClick={resetExpress}>recommencer à zéro</button>.</span>
                </div>
              )}
              <button
                type="button"
                className={`nv-ai-immosphera-mode-card ${immospheraMode ? 'is-selected' : ''}`}
                aria-pressed={immospheraMode}
                onClick={toggleImmospheraMode}
              >
                <span className="nv-ai-immosphera-mode-check" aria-hidden="true">{immospheraMode ? <Check size={18} /> : null}</span>
                <span className="nv-ai-immosphera-mode-text">
                  <strong>Test Immosphera — visite immersive complète</strong>
                  <small>{immospheraMode
                    ? 'Mode sélectionné : skin Immosphera appliqué, VR activée, Français + English. Colle ton lien Giraffe juste en dessous, la création part de ce lien. Reclique pour revenir aux autres modes.'
                    : 'Sélectionne ce mode pour les premiers tests agence : aucune adresse ni logo à fournir, tu colles ton lien Giraffe et la visite complète se crée avec le skin Immosphera.'}</small>
                </span>
              </button>
              {immospheraMode && giraffeBlock}

              <label className="nv-ai-express-label" htmlFor="nv-ai-source-url">Colle le site du client</label>
              <p className="nv-ai-express-hint">L'analyse pré-remplit nom, coordonnées, logo, couleurs, intro et menus. Tu ne corrigeras que ce qui manque.</p>
              <div className="nv-ai-express-row">
                <input
                  id="nv-ai-source-url"
                  type="url"
                  className="nv-ai-input nv-ai-express-input"
                  placeholder="https://www.etablissement.fr, Facebook ou Instagram…"
                  value={sourceUrl}
                  autoFocus
                  onChange={(e) => setSourceUrl(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void startAnalysis(); } }}
                />
                <button
                  type="button"
                  className="nv-ai-btn-primary nv-ai-express-cta"
                  disabled={analyzing || (!sourceUrl.trim() && !htmlFile)}
                  onClick={() => void startAnalysis()}
                >
                  <Sparkles size={16} />
                  <span>Lancer l'automatisation complète</span>
                </button>
              </div>

              {(analyzing || detected) && (() => {
                const checks = automationChecks({
                  analyzed: !!detected, languages: selectedLanguages.length,
                  logo: !!logoUrl, colors: !!logoColors || !!detected,
                  menus: !!detected,
                });
                const percent = automationProgress(checks, analyzing, analysisStage);
                return (
                  <div className="nv-ai-auto-panel" role="status" aria-live="polite">
                    <div className="nv-ai-auto-head">
                      <strong>{analyzing ? 'Automatisation en cours…' : 'Automatisation terminée'}</strong>
                      <span>{percent} %</span>
                    </div>
                    <div className="nv-ai-auto-bar" aria-hidden="true"><span style={{width: `${percent}%`}} /></div>
                    <ul className="nv-ai-auto-checks">
                      {checks.map(check => (
                        <li key={check.key} className={check.done ? 'is-done' : ''}>
                          {check.done ? <CheckCircle2 size={15} /> : <span className="nv-ai-analysis-dot" />}
                          {check.label}
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })()}

              <div className="nv-ai-field is-full nv-ai-start-languages">
                <label>Langues de la visite <small>(détectées et activées automatiquement, tu peux ajuster)</small></label>
                <div className="nv-ai-languages-selector">
                  {STUDIO_LANGUAGES.map((lang) => (
                    <button key={lang.code} type="button" className={`nv-ai-lang-chip ${selectedLanguages.includes(lang.code) ? 'is-selected' : ''}`} onClick={() => toggleLanguage(lang.code)}>
                      <span className="nv-ai-lang-flag">{lang.flag}</span>
                      <span>{lang.name}</span>
                      {selectedLanguages.includes(lang.code) && <Check size={14} />}
                    </button>
                  ))}
                </div>
              </div>

              <div
                className="nv-ai-dropzone"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); handleDropFiles(e.dataTransfer.files); }}
              >
                <Upload size={18} />
                <span>ou dépose ici un <strong>logo</strong> ou un <strong>fichier HTML</strong> de la page du client</span>
                <span className="nv-ai-dropzone-actions">
                  <label className="nv-ai-btn-ghost nv-ai-file-label">
                    Logo
                    <input type="file" accept="image/png,image/jpeg,image/svg+xml,image/webp" style={{display: 'none'}} onChange={handleLogoUpload} />
                  </label>
                  <label className="nv-ai-btn-ghost nv-ai-file-label">
                    Fichier HTML
                    <input key={htmlInputKey} type="file" accept=".html,.htm,text/html" style={{display: 'none'}} onChange={(e) => setHtmlFile(e.target.files?.[0] ?? null)} />
                  </label>
                </span>
              </div>
              {htmlFile && (
                <p className="nv-ai-express-note">Fichier HTML prêt : <strong>{htmlFile.name}</strong>. Indique l'adresse d'origine ci-dessus si la page contient des liens relatifs. <button type="button" className="nv-ai-link-btn" onClick={() => { setHtmlFile(null); setHtmlInputKey(key => key + 1); }}>Retirer</button></p>
              )}
              {logoUrl && (
                <div className="nv-ai-logo-row">
                  <div className="nv-ai-logo-preview"><img src={logoUrl} alt="Logo client" onError={handleLogoError} /></div>
                  {logoColors && (
                    <span className="nv-ai-extracted-chip">
                      Couleurs du logo : <span className="nv-ai-swatch" style={{background: logoColors.primary}} /> {logoColors.primary} · <span className="nv-ai-swatch" style={{background: logoColors.accent}} /> {logoColors.accent}
                    </span>
                  )}
                  <button type="button" className="nv-ai-btn-ghost" onClick={() => setFlowStep(2)}>Continuer avec ce logo</button>
                  <button type="button" className="nv-ai-link-btn" onClick={() => { setLogoUrl(''); setLogoColors(null); }}>Retirer le logo</button>
                </div>
              )}

              {!immospheraMode && giraffeBlock}

              {!immospheraMode && (
              <div className="nv-ai-express-block nv-ai-immosphera-block">
                <span className="nv-ai-express-label">Ajouter un bien Immosphera</span>
                <p className="nv-ai-express-hint">Raccroche le bien ici et continue directement les étapes — fiche du bien, skin Immosphera, panoramas, photos, plans, musique — sans analyse ni recherche de site.</p>
                <div className="nv-ai-express-row">
                  <input
                    id="nv-ai-immosphera-property"
                    type="text"
                    className="nv-ai-input nv-ai-express-input"
                    aria-label="Nom du bien Immosphera"
                    placeholder="Nom du bien ou du mandat, ex. Mandat 265"
                    value={propertyName}
                    onChange={(e) => setPropertyName(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); startImmospheraProperty(); } }}
                  />
                  <button type="button" className="nv-ai-btn-primary nv-ai-express-cta" onClick={startImmospheraProperty}>
                    <span>Ajouter un bien Immosphera</span>
                    <ArrowRight size={16} />
                  </button>
                </div>
              </div>

              )}

              {cloudConfigured && (
                <div className="nv-ai-express-block">
                  <label className="nv-ai-express-label" htmlFor="nv-ai-existing-client">Client existant</label>
                  <p className="nv-ai-express-hint">Réutilise identité, logo et coordonnées d'une visite déjà dans le Cloud, sans analyse.</p>
                  <input
                    id="nv-ai-existing-client"
                    type="search"
                    className="nv-ai-input"
                    placeholder="Rechercher parmi tes projets Cloud…"
                    value={clientSearch}
                    onFocus={() => void loadCloudClients()}
                    onChange={(e) => { setClientSearch(e.target.value); void loadCloudClients(); }}
                  />
                  {cloudClientsState === 'loading' && <p className="nv-ai-express-note">Chargement de tes projets Cloud…</p>}
                  {cloudClientsState === 'error' && <p className="nv-ai-express-note">Projets Cloud illisibles pour le moment (session ou connexion) : pars du site ou de la saisie rapide.</p>}
                  {cloudClientsState === 'ready' && clientSearch.trim() && visibleCloudClients.length === 0 && (
                    <p className="nv-ai-express-note">Aucun client trouvé pour « {clientSearch.trim()} ».</p>
                  )}
                  {visibleCloudClients.length > 0 && (clientSearch.trim() || cloudClientsState === 'ready') && (
                    <ul className="nv-ai-client-results">
                      {visibleCloudClients.map(item => (
                        <li key={item.id}>
                          <button type="button" disabled={!!applyingClientId} onClick={() => void applyExistingClient(item)}>
                            <strong>{clientLabel(item)}</strong>
                            <span>{applyingClientId === item.id ? 'Lecture de la fiche client…' : item.name}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              <div className="nv-ai-express-block">
                {!quickEntry ? (
                  <button type="button" className="nv-ai-link-btn nv-ai-quick-toggle" onClick={() => setQuickEntry(true)}>
                    Sans site : saisie rapide (nom + catégorie)
                  </button>
                ) : (
                  <>
                    <span className="nv-ai-express-label">Saisie rapide</span>
                    <div className="nv-ai-grid">
                      <div className="nv-ai-field">
                        <label htmlFor="nv-ai-quick-name">Nom commercial du client <span className="is-required">*</span></label>
                        <input id="nv-ai-quick-name" type="text" className="nv-ai-input" placeholder="Ex. Le Mas des Oliviers" value={clientName} onChange={(e) => setClientName(e.target.value)} />
                      </div>
                      <div className="nv-ai-field">
                        <label htmlFor="nv-ai-quick-category">Catégorie d'activité</label>
                        <select id="nv-ai-quick-category" className="nv-ai-select" value={activityCategory} onChange={(e) => changeCategory(e.target.value as ActivityCategory)}>
                          {ACTIVITY_CATEGORIES.map((cat) => <option key={cat.id} value={cat.id}>{cat.label}</option>)}
                        </select>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="nv-ai-btn-primary"
                      disabled={!clientName.trim()}
                      onClick={() => { setAnalysisError(''); setFlowStep(2); }}
                    >
                      <span>Préparer la visite</span>
                      <ArrowRight size={16} />
                    </button>
                  </>
                )}
              </div>

              {analysisError && (
                <div className="nv-ai-alert nv-ai-alert-error" role="alert">
                  <AlertTriangle size={16} />
                  <span>{analysisError}</span>
                </div>
              )}
            </div>
          )}

          {/* ANALYSE NON BLOQUANTE */}
          {flowStep === 2 && showAnalysis && (
            <div className="nv-ai-express-analyzing">
              <h3>Analyse en cours…</h3>
              <p className="nv-ai-express-hint">Tu peux déjà corriger le nom, la catégorie et le type de visite, ou passer directement au récapitulatif : l'analyse continuera en arrière-plan et remplira ce qui manque.</p>
              <ol className="nv-ai-analysis-steps" aria-live="polite">
                {['Lecture du site', 'Identité et coordonnées', 'Logo et couleurs', 'Intro et menus'].map((label, index) => (
                  <li key={label} className={index < analysisStage ? 'is-done' : index === analysisStage ? 'is-active' : ''}>
                    {index < analysisStage ? <CheckCircle2 size={16} /> : <span className="nv-ai-analysis-dot" />}
                    {label}
                  </li>
                ))}
              </ol>
              {(() => {
                const checks = automationChecks({
                  analyzed: !!detected, languages: selectedLanguages.length,
                  logo: !!logoUrl, colors: !!logoColors || !!detected, menus: !!detected,
                });
                const percent = automationProgress(checks, analyzing, analysisStage);
                return (
                  <div className="nv-ai-auto-panel" role="status" aria-live="polite">
                    <div className="nv-ai-auto-head"><strong>Automatisation en cours…</strong><span>{percent} %</span></div>
                    <div className="nv-ai-auto-bar" aria-hidden="true"><span style={{width: `${percent}%`}} /></div>
                    <ul className="nv-ai-auto-checks">
                      {checks.map(check => (
                        <li key={check.key} className={check.done ? 'is-done' : ''}>
                          {check.done ? <CheckCircle2 size={15} /> : <span className="nv-ai-analysis-dot" />}{check.label}
                        </li>
                      ))}
                    </ul>
                    <p className="nv-ai-express-note">Dès que l'analyse est terminée, l'assistant enchaîne tout seul : skin, introduction, puis panoramas. Zéro saisie manuelle.</p>
                  </div>
                );
              })()}
              <div className="nv-ai-grid">
                <div className="nv-ai-field">
                  <label htmlFor="nv-ai-analyzing-name">Nom commercial du client</label>
                  <input id="nv-ai-analyzing-name" type="text" className="nv-ai-input" placeholder="Détecté automatiquement si tu le laisses vide" value={clientName} onChange={(e) => setClientName(e.target.value)} />
                </div>
                <div className="nv-ai-field">
                  <label htmlFor="nv-ai-analyzing-category">Catégorie d'activité</label>
                  <select id="nv-ai-analyzing-category" className="nv-ai-select" value={activityCategory} onChange={(e) => changeCategory(e.target.value as ActivityCategory)}>
                    {ACTIVITY_CATEGORIES.map((cat) => <option key={cat.id} value={cat.id}>{cat.label}</option>)}
                  </select>
                </div>
                <div className="nv-ai-field">
                  <label htmlFor="nv-ai-analyzing-type">Type de visite souhaité</label>
                  <select id="nv-ai-analyzing-type" className="nv-ai-select" value={visitType} onChange={(e) => setVisitType(e.target.value as VisitType)}>
                    {VISIT_TYPES.map((t) => <option key={t.id} value={t.id}>{t.label} — {t.description}</option>)}
                  </select>
                </div>
              </div>
              <button type="button" className="nv-ai-btn-primary" onClick={() => setShowAnalysis(false)}>
                <span>Passer, je remplirai moi-même</span>
                <ArrowRight size={16} />
              </button>
            </div>
          )}

          {/* RÉCAPITULATIF UNIQUE ÉDITABLE */}
          {flowStep === 2 && !showAnalysis && (
            <div className="nv-ai-express-recap">
              {analyzing && (
                <div className="nv-ai-alert nv-ai-alert-info" role="status">
                  <Sparkles size={16} />
                  <span>Analyse toujours en cours en arrière-plan : les champs détectés se rempliront tout seuls.</span>
                </div>
              )}
              {analysisError && (
                <div className="nv-ai-alert nv-ai-alert-error" role="alert">
                  <AlertTriangle size={16} />
                  <span>{analysisError}</span>
                </div>
              )}
              {detected && (
                <div className="nv-ai-alert nv-ai-alert-success">
                  <CheckCircle2 size={16} />
                  <div>
                    <strong>Détecté sur le site :</strong> {detected.photoUrls.length} photo(s), {detected.logoUrls.length} logo(s), {detected.videoUrls?.length ?? 0} vidéo(s).
                    {(detected.services?.length ?? 0) > 0 && <span> Prestations : {(detected.services ?? []).slice(0, 4).join(', ')}.</span>}
                    {detected.notes && detected.notes.length > 0 && <span> {detected.notes[0]}</span>}
                  </div>
                </div>
              )}

              {immospheraProperty && (
                <div className="nv-ai-alert nv-ai-alert-info" role="status">
                  <CheckCircle2 size={16} />
                  <span>Bien Immosphera raccroché au parcours : complète la fiche du bien ci-dessous, le skin Immosphera est déjà choisi à l'étape suivante. Aucune recherche de site nécessaire.</span>
                </div>
              )}

              <div className="nv-ai-reset-row">
                <button type="button" className="nv-ai-btn-ghost nv-ai-reset-btn" onClick={resetFiche}>
                  Réinitialiser la fiche
                </button>
                <span>Remet nom, catégorie, type, langues, coordonnées, logo, palette, intro et menus à zéro. Le lien du site et les médias importés sont conservés.</span>
              </div>

              <div className="nv-ai-grid">
                <div className="nv-ai-field">
                  <label htmlFor="nv-ai-client-name">Nom commercial du client <span className="is-required">*</span>{!clientName.trim() && <span className="nv-ai-missing">À compléter</span>}</label>
                  <input id="nv-ai-client-name" type="text" className="nv-ai-input" placeholder="Ex. Le Mas des Oliviers, Hôtel Spa Grand Large..." value={clientName} onChange={(e) => setClientName(e.target.value)} />
                </div>
                <div className="nv-ai-field">
                  <label htmlFor="nv-ai-project-name">Nom du projet / de la visite</label>
                  <input id="nv-ai-project-name" type="text" className="nv-ai-input" placeholder="Reprend le nom du client" value={projectName || clientName} onChange={(e) => setProjectName(e.target.value)} />
                </div>
                <div className="nv-ai-field">
                  <label htmlFor="nv-ai-category">Catégorie d'activité</label>
                  <select id="nv-ai-category" className="nv-ai-select" value={activityCategory} onChange={(e) => changeCategory(e.target.value as ActivityCategory)}>
                    {ACTIVITY_CATEGORIES.map((cat) => <option key={cat.id} value={cat.id}>{cat.label}</option>)}
                  </select>
                </div>
                <div className="nv-ai-field">
                  <label htmlFor="nv-ai-visit-type">Type de visite souhaité</label>
                  <select id="nv-ai-visit-type" className="nv-ai-select" value={visitType} onChange={(e) => setVisitType(e.target.value as VisitType)}>
                    {VISIT_TYPES.map((t) => <option key={t.id} value={t.id}>{t.label} — {t.description}</option>)}
                  </select>
                </div>
                <div className="nv-ai-field is-full">
                  <label>Langues souhaitées pour la visite</label>
                  <div className="nv-ai-languages-selector">
                    {STUDIO_LANGUAGES.map((lang) => (
                      <button key={lang.code} type="button" className={`nv-ai-lang-chip ${selectedLanguages.includes(lang.code) ? 'is-selected' : ''}`} onClick={() => toggleLanguage(lang.code)}>
                        <span className="nv-ai-lang-flag">{lang.flag}</span>
                        <span>{lang.name}</span>
                        {selectedLanguages.includes(lang.code) && <Check size={14} />}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="nv-ai-recap-cards">
                <section className="nv-ai-recap-card" aria-label="Logo et palette">
                  <h4>Logo et palette</h4>
                  <div className="nv-ai-logo-row">
                    {logoUrl ? (
                      <div className="nv-ai-logo-preview"><img src={logoUrl} alt="Logo client" onError={handleLogoError} /></div>
                    ) : (
                      <span className="nv-ai-recap-empty">Aucun logo {!logoUrl && <span className="nv-ai-missing">À compléter</span>}</span>
                    )}
                    <span className="nv-ai-palette-swatches" aria-label="Palette de la visite">
                      <span style={{background: colors.primary}} title={colors.primary} />
                      <span style={{background: colors.secondary}} title={colors.secondary} />
                      <span style={{background: colors.accent}} title={colors.accent} />
                      <span style={{background: colors.btnRest}} title={colors.btnRest} />
                    </span>
                  </div>
                  {logoWarning && <p className="nv-ai-recap-empty">{logoWarning}</p>}
                  {detected && !detected.colorsReliable && !logoColors && (
                    <p className="nv-ai-recap-empty">Palette à définir : couleurs du site non relevées de façon fiable, proposition neutre de la catégorie en attendant.</p>
                  )}
                  <div className="nv-ai-recap-actions">
                    <label className="nv-ai-btn-ghost nv-ai-file-label">
                      {logoUrl ? 'Changer le logo' : 'Importer un logo'}
                      <input type="file" accept="image/png,image/jpeg,image/svg+xml,image/webp" style={{display: 'none'}} onChange={handleLogoUpload} />
                    </label>
                    {logoUrl && <button type="button" className="nv-ai-link-btn" onClick={() => { setLogoUrl(''); setLogoColors(null); }}>Retirer</button>}
                  </div>
                </section>

                <section className="nv-ai-recap-card" aria-label="Introduction proposée">
                  <h4>Introduction proposée</h4>
                  {introEnabled ? (
                    <div className="nv-ai-intro-mini" style={{backgroundColor: colors.background, color: colors.text}}>
                      {logoUrl && <img src={logoUrl} alt="" onError={handleLogoError} />}
                      <strong>{introTitle || clientName || 'Établissement'}</strong>
                      <small style={{color: colors.accent}}>{introSubtitle}</small>
                      <span style={{backgroundColor: colors.btnRest, color: readableOn(colors.btnRest)}}>{introButtonLabel || 'Découvrir'}</span>
                    </div>
                  ) : (
                    <p className="nv-ai-recap-empty">Introduction désactivée.</p>
                  )}
                </section>

                <section className="nv-ai-recap-card" aria-label="Menus proposés">
                  <h4>Menus proposés</h4>
                  <div className="nv-ai-menu-chips">
                    {selectedProposals.map(proposal => <span key={proposal.key}>{proposalTitle(proposal)}</span>)}
                  </div>
                </section>
              </div>

              <details className="nv-ai-recap-details" open={!phone.trim() || !email.trim()}>
                <summary>Coordonnées détectées{(!phone.trim() || !email.trim()) && <span className="nv-ai-missing">À compléter</span>}</summary>
                <div className="nv-ai-grid">
                  <div className="nv-ai-field">
                    <label htmlFor="nv-ai-address"><Building2 size={14} /> Adresse postale</label>
                    <input id="nv-ai-address" type="text" className="nv-ai-input" placeholder="Ex. 12 avenue de la Plage" value={address} onChange={(e) => setAddress(e.target.value)} />
                  </div>
                  <div className="nv-ai-field">
                    <label htmlFor="nv-ai-city">Ville &amp; Code postal</label>
                    <input id="nv-ai-city" type="text" className="nv-ai-input" placeholder="Ex. 13260 Cassis" value={city} onChange={(e) => setCity(e.target.value)} />
                  </div>
                  <div className="nv-ai-field">
                    <label htmlFor="nv-ai-phone"><Phone size={14} /> Téléphone{!phone.trim() && <span className="nv-ai-missing">À compléter</span>}</label>
                    <input id="nv-ai-phone" type="tel" className="nv-ai-input" placeholder="Ex. +33 4 42 01 02 03" value={phone} onChange={(e) => setPhone(e.target.value)} />
                  </div>
                  <div className="nv-ai-field">
                    <label htmlFor="nv-ai-email"><Mail size={14} /> Adresse e-mail{!email.trim() && <span className="nv-ai-missing">À compléter</span>}</label>
                    <input id="nv-ai-email" type="email" className="nv-ai-input" placeholder="contact@etablissement.com" value={email} onChange={(e) => setEmail(e.target.value)} />
                  </div>
                  <div className="nv-ai-field">
                    <label htmlFor="nv-ai-website">Site internet</label>
                    <input id="nv-ai-website" type="url" className="nv-ai-input" placeholder="https://www.etablissement.fr" value={website} onChange={(e) => setWebsite(e.target.value)} />
                  </div>
                  <div className="nv-ai-field">
                    <label htmlFor="nv-ai-booking"><Calendar size={14} /> Lien de réservation (optionnel)</label>
                    <input id="nv-ai-booking" type="url" className="nv-ai-input" placeholder="https://etablissement.com/reserver" value={bookingUrl} onChange={(e) => setBookingUrl(e.target.value)} />
                  </div>
                  <div className="nv-ai-field">
                    <label htmlFor="nv-ai-facebook">Facebook</label>
                    <input id="nv-ai-facebook" type="url" className="nv-ai-input" placeholder="https://facebook.com/…" value={facebook} onChange={(e) => setFacebook(e.target.value)} />
                  </div>
                  <div className="nv-ai-field">
                    <label htmlFor="nv-ai-instagram">Instagram</label>
                    <input id="nv-ai-instagram" type="url" className="nv-ai-input" placeholder="https://instagram.com/…" value={instagram} onChange={(e) => setInstagram(e.target.value)} />
                  </div>
                </div>
              </details>

              <div className="nv-ai-personalize" aria-label="Personnaliser (optionnel)">
                <h4>Personnaliser <small>(optionnel — les réglages proposés conviennent déjà)</small></h4>
                <div className="nv-ai-personalize-list">
                  {([
                    ['brand', 'Charte & couleurs'],
                  ] as const).map(([section, label]) => (
                    <button
                      key={section}
                      type="button"
                      className={`nv-ai-personalize-btn ${openSection === section ? 'is-open' : ''}`}
                      aria-expanded={openSection === section}
                      onClick={() => setOpenSection(current => current === section ? null : section)}
                    >
                      <span>{label}</span>
                      <span aria-hidden="true">{openSection === section ? '−' : '+'}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ÉTAPE 3 : SKIN + INTRODUCTION */}
          {flowStep === 3 && (
            <div className="nv-ai-flow-step">
              <section className="nv-ai-flow-card" aria-label="Introduction">
                <h3>Introduction</h3>
                <p className="nv-ai-express-hint">L'iris NovaTour s'ouvre en tournant sur l'univers du client, puis s'arrête sur l'interface révélée. Signature en une ligne, en bas à droite.</p>
                <div className="nv-ai-flow-actions">
                  <button type="button" className="nv-ai-btn-primary" onClick={createIrisIntro}>
                    <Sparkles size={16} /><span>Créer l'intro iris avec Muse</span>
                  </button>
                  {introCreated && <span className="nv-ai-flow-ok">Intro créée par Muse · {INTRO_VERSIONS.find(v => v.id === introVersion)?.label}</span>}
                </div>
                <p className="nv-ai-choose-intro">Choisis l'introduction :</p>
                <div className="nv-ai-flow-versions" role="group" aria-label="Version de l'introduction">
                  {INTRO_VERSIONS.map(version => (
                    <button key={version.id} type="button" aria-pressed={introVersion === version.id}
                      className={`nv-ai-flow-version ${introVersion === version.id ? 'is-active' : ''}`}
                      onClick={() => { setIntroVersion(version.id); setIrisReplay(n => n + 1); }}>
                      <span className={`nv-ai-version-preview is-v${version.id}`} aria-hidden="true">
                        {version.id === 2 && (introBackground || detectedPhotos[0])
                          ? <img src={introBackground || detectedPhotos[0]} alt="" />
                          : version.id === 1 && logoUrl
                            ? <img className="nv-ai-version-badge" src={logoUrl} alt="" />
                            : <span className="nv-ai-version-name">{cleanClientName(clientName, website) || 'Établissement'}</span>}
                      </span>
                      <strong>{version.label}</strong><small>{version.description}</small>
                      <span className="nv-ai-version-pill">{introVersion === version.id ? '✓ Sélectionnée' : 'Choisir cette version'}</span>
                    </button>
                  ))}
                </div>
                <div className={`nv-ai-iris-preview is-version-${introVersion}`} key={irisReplay} aria-label="Aperçu animé de l'introduction iris">
                  {(introVersion === 2 && (introBackground || detectedPhotos[0])) && (
                    <img className="nv-ai-iris-bg" src={introBackground || detectedPhotos[0]} alt="" />
                  )}
                  {introVersion === 2 && <span className="nv-ai-iris-veil" aria-hidden="true" />}
                  <div className="nv-ai-iris-content">
                    {introVersion !== 3 && logoUrl && <img className={introVersion === 1 ? 'nv-ai-iris-badge' : 'nv-ai-iris-logo'} src={logoUrl} alt="" onError={handleLogoError} />}
                    <strong>{introTitle || clientName || 'Établissement'}</strong>
                    <small>{introSubtitle}</small>
                  </div>
                  <IntroIris />
                  <p className="nv-ai-iris-signature">Visite immersive by <strong>NovaVisio</strong></p>
                </div>
                {introVersion === 2 && (
                  <div className="nv-ai-flow-bg nv-ai-bg-card">
                    <h4>Photo de fond — version 2 plein écran</h4>
                    <p className="nv-ai-express-hint">Choisis la photo du lieu qui s'affichera en plein écran après l'ouverture de l'iris, ou prenez-en une parmi les photos détectées sur le site.</p>
                    <label className="nv-ai-btn-ghost nv-ai-file-label">
                      Choisir la photo de fond
                      <input type="file" accept={CREATION_FILE_ACCEPT.introBackground} className="nv-ai-file-input"
                        onClick={e => { e.currentTarget.value = ''; }}
                        onChange={e => void importMediaFiles(e.target.files, 'introBackground')} />
                    </label>
                    <div className="nv-ai-bg-thumbs">
                      {detectedPhotos.slice(0, 8).map((url, index) => (
                        <button key={url} type="button" className={`nv-ai-flow-thumb-btn ${introBackground === url ? 'is-active' : ''}`}
                          aria-label={`Photo détectée ${index + 1} en fond d'intro`} aria-pressed={introBackground === url}
                          onClick={() => { setIntroBackground(url); setIrisReplay(n => n + 1); }}>
                          <img src={url} alt="" />
                          <span>Photo {index + 1}</span>
                        </button>
                      ))}
                    </div>
                    <small>Voile semi-transparent automatique, plus dense au centre, pour garder le nom lisible.</small>
                  </div>
                )}
                <div className="nv-ai-field">
                  <label htmlFor="nv-ai-intro-prompt">Consigne pour ajuster l'intro (prompt)</label>
                  <div className="nv-ai-express-row">
                    <input id="nv-ai-intro-prompt" type="text" className="nv-ai-input" placeholder="Ex. fond plus clair, logo plus grand…"
                      value={introPrompt} onChange={e => setIntroPrompt(e.target.value)} />
                    <button type="button" className="nv-ai-btn-ghost" onClick={createIrisIntro}>Régénérer</button>
                  </div>
                </div>
              </section>

              <section className="nv-ai-flow-card" aria-label="Skins">
                <h3>Choisis le skin</h3>
                <div className="nv-ai-skin-grid">
                  {CREATION_SKINS.map(skin => (
                    <button key={skin.id} type="button" disabled={!skin.available} aria-pressed={skinId === skin.id}
                      className={`nv-ai-skin-card ${skinId === skin.id ? 'is-active' : ''} ${!skin.available ? 'is-coming' : ''}`}
                      onClick={() => selectSkin(skin.id)}>
                      <strong>{skin.name}{!skin.available && <span className="nv-ai-missing">À venir</span>}</strong>
                      <span className="nv-ai-skin-mini" style={{background: skin.colors.background, borderColor: skin.colors.outline}}>
                        {defaultBarButtons(skin.id, !!bookingUrl.trim()).map((btn, i) => {
                          const Glyph = glyphFor(btn.pictogram);
                          return <span key={i} className="nv-ai-skin-mini-btn" style={{background: skin.colors.button, color: skin.colors.icon}}><Glyph size={15} /></span>;
                        })}
                      </span>
                      <small>{skin.description}</small>
                    </button>
                  ))}
                </div>

                <div className="nv-ai-skin-colors">
                  <span>Couleurs du skin{creationSkin(skinId).fixedColors ? ' (fixes pour Immosphera, jamais adaptées)' : ' (adaptables à la charte du client)'}</span>
                  {([['background', 'Fond'], ['outline', 'Contour'], ['button', 'Boutons'], ['icon', 'Icônes']] as Array<[keyof SkinColors, string]>).map(([key, label]) => (
                    <label key={key} className="nv-ai-skin-color">
                      <input type="color" aria-label={`Couleur ${label} du skin`} value={skinColors[key]}
                        disabled={creationSkin(skinId).fixedColors}
                        onChange={e => setSkinColors(prev => ({...prev, [key]: e.target.value}))} />
                      {label}
                    </label>
                  ))}
                </div>

                <p className="nv-ai-express-hint">Barre du bas visiteur, icônes seules, 5 boutons identiques. Touche un bouton pour ouvrir la bibliothèque et le paramétrer.</p>
                <div className="nv-ai-bar-preview" style={{background: skinColors.background, borderColor: skinColors.outline}} role="group" aria-label="Barre du bas du skin, boutons modifiables">
                  {barButtons.map((btn, index) => {
                    const Glyph = glyphFor(btn.pictogram);
                    return (
                      <button key={index} type="button" aria-label={`Bouton ${index + 1} : ${buttonAction(btn.actionKey).title}, ouvrir la bibliothèque`}
                        aria-pressed={libraryIndex === index}
                        className={`nv-ai-bar-btn ${libraryIndex === index ? 'is-selected' : ''}`}
                        style={{background: skinColors.button, color: skinColors.icon, borderColor: skinColors.outline}}
                        onClick={() => { setLibraryIndex(libraryIndex === index ? null : index); setLibraryTab('action'); }}>
                        <Glyph size={22} />
                      </button>
                    );
                  })}
                </div>
                <div className="nv-ai-flow-actions">
                  <button type="button" className="nv-ai-btn-ghost" onClick={() => { setBarButtons(defaultBarButtons(skinId, !!bookingUrl.trim())); setBarEdited(false); }}>
                    Remettre les boutons d'origine
                  </button>
                  <span className="nv-ai-express-note">{barButtons.map(btn => buttonAction(btn.actionKey).title).join(' · ')}</span>
                </div>

                {libraryIndex !== null && (
                  <div className="nv-ai-library" aria-label="Bibliothèque de boutons">
                    <div className="nv-ai-library-head">
                      <strong>Bibliothèque de boutons — emplacement {libraryIndex + 1} : {buttonAction(barButtons[libraryIndex].actionKey).title} · {barButtons[libraryIndex].pictogram} · {barButtons[libraryIndex].iconSet}</strong>
                      <button type="button" className="nv-ai-link-btn" onClick={() => setLibraryIndex(null)}>Fermer</button>
                    </div>
                    <div className="nv-ai-library-tabs" role="tablist" aria-label="Niveaux de la bibliothèque">
                      {([['action', `Action (${BUTTON_ACTIONS.length})`], ['pictogramme', `Pictogramme (${PICTOGRAMS.length})`], ['jeu', `Jeu d'icônes (${BUTTON_ICON_SETS.length} + style)`]] as const).map(([tab, label]) => (
                        <button key={tab} type="button" role="tab" aria-selected={libraryTab === tab}
                          className={libraryTab === tab ? 'is-active' : ''} onClick={() => setLibraryTab(tab)}>{label}</button>
                      ))}
                    </div>
                    {libraryTab === 'action' && (
                      <div className="nv-ai-library-grid">
                        {BUTTON_ACTIONS.map(item => {
                          const Glyph = glyphFor(item.pictogram);
                          const present = barButtons.some(btn => btn.actionKey === item.key);
                          return (
                            <button key={item.key} type="button" aria-pressed={barButtons[libraryIndex].actionKey === item.key}
                              className={barButtons[libraryIndex].actionKey === item.key ? 'is-active' : ''}
                              onClick={() => { setBarButtons(chooseBarAction(barButtons, libraryIndex, item.key)); setBarEdited(true); }}>
                              <Glyph size={18} /><span>{item.title}</span>
                              {present && barButtons[libraryIndex].actionKey !== item.key && <small>échanger</small>}
                            </button>
                          );
                        })}
                      </div>
                    )}
                    {libraryTab === 'pictogramme' && (
                      <>
                        <div className="nv-ai-express-row">
                          <input type="search" className="nv-ai-input" placeholder="Rechercher un pictogramme (ex. piscine)…"
                            aria-label="Rechercher un pictogramme" value={pictoSearch} onChange={e => setPictoSearch(e.target.value)} />
                          <select className="nv-ai-select" aria-label="Famille de pictogrammes" value={pictoFamily} onChange={e => setPictoFamily(e.target.value)}>
                            <option value="">Toutes les familles</option>
                            {PICTOGRAM_FAMILIES.map(family => <option key={family} value={family}>{family}</option>)}
                          </select>
                        </div>
                        <div className="nv-ai-library-grid is-pictos">
                          {searchPictograms(pictoSearch, pictoFamily || undefined).map(picto => {
                            const Glyph = glyphFor(picto.name);
                            return (
                              <button key={picto.name} type="button" aria-pressed={barButtons[libraryIndex].pictogram === picto.name}
                                className={barButtons[libraryIndex].pictogram === picto.name ? 'is-active' : ''}
                                onClick={() => { setBarButtons(chooseBarPictogram(barButtons, libraryIndex, picto.name)); setBarEdited(true); }}>
                                <Glyph size={18} /><span>{picto.name}</span><small>{picto.family}</small>
                              </button>
                            );
                          })}
                        </div>
                      </>
                    )}
                    {libraryTab === 'jeu' && (
                      <div className="nv-ai-library-grid">
                        {[SKIN_ICON_SET, ...BUTTON_ICON_SETS].map(setName => {
                          const Glyph = glyphFor(barButtons[libraryIndex].pictogram);
                          return (
                            <button key={setName} type="button" aria-pressed={barButtons[libraryIndex].iconSet === setName}
                              className={barButtons[libraryIndex].iconSet === setName ? 'is-active' : ''}
                              onClick={() => { setBarButtons(chooseBarIconSet(barButtons, libraryIndex, setName)); setBarEdited(true); }}>
                              <span className="nv-ai-icon-states" aria-hidden="true">
                                <span style={{background: skinColors.button, color: skinColors.icon}}><Glyph size={14} /></span>
                                <span className="is-hover" style={{background: skinColors.button, color: skinColors.icon}}><Glyph size={14} /></span>
                                <span className="is-pressed" style={{background: skinColors.button, color: skinColors.icon}}><Glyph size={14} /></span>
                              </span>
                              <span>{setName}</span><small>Normal · Survol · Pressé</small>
                            </button>
                          );
                        })}
                      </div>
                    )}
                    <button type="button" className="nv-ai-link-btn" onClick={() => setOpenSection(openSection === 'icons' ? null : 'icons')}>
                      Ancienne bibliothèque (conservée, projets existants intacts)
                    </button>
                  </div>
                )}

                <div className="nv-ai-personalize" aria-label="Réglages fins du skin">
                  <h4>Réglages fins <small>(optionnel)</small></h4>
                  <div className="nv-ai-personalize-list">
                    {([
                      ['icons', 'Icônes & boutons'],
                      ['intro', 'Introduction'],
                      ['menu', 'Interface & menus'],
                    ] as const).map(([section, label]) => (
                      <button key={section} type="button"
                        className={`nv-ai-personalize-btn ${openSection === section ? 'is-open' : ''}`}
                        aria-expanded={openSection === section}
                        onClick={() => setOpenSection(current => current === section ? null : section)}>
                        <span>{label}</span><span aria-hidden="true">{openSection === section ? '−' : '+'}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* ÉTAPE 4 : PANORAMAS */}
          {flowStep === 4 && (
            <div className="nv-ai-flow-step">
              <h3>Panoramas 360°</h3>
              <p className="nv-ai-express-hint">Ajoute les panoramas de la visite depuis ton ordinateur (40 Mo par fichier). Tu peux aussi les ajouter plus tard dans l’éditeur.</p>
              {giraffeParsed?.ok && !giraffeImported && (
                <div className="nv-ai-alert nv-ai-alert-info" role="status">
                  <FolderDown size={16} />
                  <span>Projet Giraffe reconnu ({giraffeParsed.ref.id}) : dépose ici les panoramas téléchargés depuis Giraffe, dans leur ordre, ils seront renommés automatiquement. L'import direct en un clic s'activera dès que le token API Giraffe sera branché.</span>
                </div>
              )}
              {giraffeImported && (
                <div className="nv-ai-alert nv-ai-alert-success" role="status">
                  <CheckCircle2 size={16} />
                  <span>Panoramas importés depuis Giraffe, dans l'ordre du projet. Tu peux renommer ou retirer, puis continuer.</span>
                </div>
              )}
              <label className="nv-ai-btn-primary nv-ai-file-label">
                <Upload size={16} /><span>Ajouter un panorama</span>
                <input type="file" multiple accept={CREATION_FILE_ACCEPT.panorama} className="nv-ai-file-input"
                  onClick={e => { e.currentTarget.value = ''; }}
                  onChange={e => void importMediaFiles(e.target.files, 'panorama')} />
              </label>
              {mediaError && <div className="nv-ai-alert nv-ai-alert-error" role="alert"><AlertTriangle size={16} /><span>{mediaError}</span></div>}
              <ul className="nv-ai-media-list">
                {importedPanoramas.map(item => (
                  <li key={item.id}>
                    <img src={item.dataUrl} alt="" />
                    <label className="nv-ai-media-name"><span>Nom du panorama</span>
                    <input type="text" className="nv-ai-input" aria-label="Nom du panorama" value={item.name}
                      onChange={e => setImportedPanoramas(prev => prev.map(p => p.id === item.id ? {...p, name: e.target.value} : p))} />
                    </label>
                    <button type="button" className="nv-ai-link-btn" onClick={() => setImportedPanoramas(prev => prev.filter(p => p.id !== item.id))}>Retirer</button>
                  </li>
                ))}
              </ul>
              {importedPanoramas.length === 0 && <p className="nv-ai-recap-empty">Aucun panorama pour l'instant.</p>}
            </div>
          )}

          {/* ÉTAPE 5 : PHOTOS */}
          {flowStep === 5 && (
            <div className="nv-ai-flow-step">
              <h3>Photos</h3>
              <p className="nv-ai-express-hint">Coche les photos à garder, renomme-les si besoin, ou ajoute les tiennes. Étape passable.</p>
              <label className="nv-ai-btn-primary nv-ai-file-label">
                <Upload size={16} /><span>Ajouter des photos</span>
                <input type="file" multiple accept={CREATION_FILE_ACCEPT.photo} className="nv-ai-file-input"
                  onClick={e => { e.currentTarget.value = ''; }}
                  onChange={e => void importMediaFiles(e.target.files, 'photo')} />
              </label>
              {mediaError && <div className="nv-ai-alert nv-ai-alert-error" role="alert"><AlertTriangle size={16} /><span>{mediaError}</span></div>}
              <ul className="nv-ai-media-list">
                {detectedPhotos.map((url, index) => {
                  const checked = selectedPhotoUrls === null || selectedPhotoUrls.includes(url);
                  return (
                    <li key={url}>
                      <input type="checkbox" aria-label={`Garder la photo détectée ${index + 1}`} checked={checked}
                        onChange={e => setSelectedPhotoUrls(prev => {
                          const current = prev === null ? detectedPhotos : prev;
                          return e.target.checked ? [...new Set([...current, url])] : current.filter(u => u !== url);
                        })} />
                      <img src={url} alt="" />
                      <label className="nv-ai-media-name"><span>Nom de la photo</span>
                      <input type="text" className="nv-ai-input" aria-label="Nom de la photo" value={photoNames[url] ?? `Photo ${index + 1}`}
                        onChange={e => setPhotoNames(prev => ({...prev, [url]: e.target.value}))} />
                      </label>
                    </li>
                  );
                })}
                {importedPhotos.map(item => (
                  <li key={item.id}>
                    <input type="checkbox" aria-label={`Garder ${item.name}`} checked={item.selected}
                      onChange={e => setImportedPhotos(prev => prev.map(p => p.id === item.id ? {...p, selected: e.target.checked} : p))} />
                    <img src={item.dataUrl} alt="" />
                    <label className="nv-ai-media-name"><span>Nom de la photo</span>
                    <input type="text" className="nv-ai-input" aria-label="Nom de la photo" value={item.name}
                      onChange={e => setImportedPhotos(prev => prev.map(p => p.id === item.id ? {...p, name: e.target.value} : p))} />
                    </label>
                    <button type="button" className="nv-ai-link-btn" onClick={() => setImportedPhotos(prev => prev.filter(p => p.id !== item.id))}>Retirer</button>
                  </li>
                ))}
              </ul>
              {detectedPhotos.length === 0 && importedPhotos.length === 0 && <p className="nv-ai-recap-empty">Aucune photo détectée ni importée.</p>}
              <p className="nv-ai-express-note">{chosenPhotoCount} photo(s) retenue(s).</p>
            </div>
          )}

          {/* ÉTAPE 6 : PLANS */}
          {flowStep === 6 && (
            <div className="nv-ai-flow-step">
              <h3>Plans</h3>
              <p className="nv-ai-express-hint">Ajoute le ou les plans du lieu depuis ton ordinateur. Les points des panoramas se placeront dans l'éditeur. Étape passable.</p>
              <label className="nv-ai-btn-primary nv-ai-file-label">
                <Upload size={16} /><span>Ajouter un plan</span>
                <input type="file" multiple accept={CREATION_FILE_ACCEPT.plan} className="nv-ai-file-input"
                  onClick={e => { e.currentTarget.value = ''; }}
                  onChange={e => void importMediaFiles(e.target.files, 'plan')} />
              </label>
              {mediaError && <div className="nv-ai-alert nv-ai-alert-error" role="alert"><AlertTriangle size={16} /><span>{mediaError}</span></div>}
              <ul className="nv-ai-media-list">
                {importedPlans.map(item => (
                  <li key={item.id}>
                    <img src={item.dataUrl} alt="" />
                    <label className="nv-ai-media-name"><span>Nom du plan</span>
                    <input type="text" className="nv-ai-input" aria-label="Nom du plan" value={item.name}
                      onChange={e => setImportedPlans(prev => prev.map(p => p.id === item.id ? {...p, name: e.target.value} : p))} />
                    </label>
                    <button type="button" className="nv-ai-link-btn" onClick={() => setImportedPlans(prev => prev.filter(p => p.id !== item.id))}>Retirer</button>
                  </li>
                ))}
              </ul>
              {importedPlans.length === 0 && <p className="nv-ai-recap-empty">Aucun plan pour l'instant.</p>}
            </div>
          )}

          {/* ÉTAPE 7 : MUSIQUE */}
          {flowStep === 7 && (
            <div className="nv-ai-flow-step">
              <h3>Musique</h3>
              <p className="nv-ai-express-hint">Importe uniquement des musiques <strong>sans droits d'auteur</strong>. Volume toujours réglé à <strong>{CREATION_MUSIC_VOLUME} %</strong>, non réglable. Étape passable.</p>
              <label className="nv-ai-btn-primary nv-ai-file-label">
                <Upload size={16} /><span>Ajouter une musique</span>
                <input type="file" multiple accept={CREATION_FILE_ACCEPT.music} className="nv-ai-file-input"
                  onClick={e => { e.currentTarget.value = ''; }}
                  onChange={e => void importMediaFiles(e.target.files, 'music')} />
              </label>
              {mediaError && <div className="nv-ai-alert nv-ai-alert-error" role="alert"><AlertTriangle size={16} /><span>{mediaError}</span></div>}
              <ul className="nv-ai-media-list">
                {importedMusic.map(item => (
                  <li key={item.id}>
                    <label className="nv-ai-media-name"><span>Nom de la musique</span>
                    <input type="text" className="nv-ai-input" aria-label="Nom de la musique" value={item.name}
                      onChange={e => setImportedMusic(prev => prev.map(p => p.id === item.id ? {...p, name: e.target.value} : p))} />
                    </label>
                    <span className="nv-ai-express-note">Volume {CREATION_MUSIC_VOLUME} %</span>
                    <button type="button" className="nv-ai-link-btn" onClick={() => setImportedMusic(prev => prev.filter(p => p.id !== item.id))}>Retirer</button>
                  </li>
                ))}
              </ul>
              {importedMusic.length === 0 && <p className="nv-ai-recap-empty">Aucune musique pour l'instant.</p>}
            </div>
          )}

          {/* ÉTAPE 8 : RÉCAPITULATIF FINAL */}
          {flowStep === 8 && (
            <div className="nv-ai-flow-step">
              <h3>Récapitulatif final</h3>
              {analysisError && <div className="nv-ai-alert nv-ai-alert-error" role="alert"><AlertTriangle size={16} /><span>{analysisError}</span></div>}
              <ul className="nv-ai-auto-checks nv-ai-final-checks" aria-label="Contrôles automatiques">
                {[
                  ['Fiche client remplie', !!clientName.trim()],
                  ['Skin et introduction prêts', introCreated],
                  ['Panoramas ajoutés', importedPanoramas.length > 0],
                  ['Photos retenues', chosenPhotoCount > 0],
                  ['Langues activées', selectedLanguages.length > 0],
                  ['Version casque VR activée', immospheraMode || immospheraProperty || visitType === 'vr' || visitType === 'hybrid'],
                  ['Plan 2D cliquable (mini-carte haut à droite)', importedPlans.length > 0 && importedPanoramas.length > 0],
                ].map(([label, done]) => (
                  <li key={label as string} className={done ? 'is-done' : ''}>
                    {done ? <CheckCircle2 size={15} /> : <span className="nv-ai-analysis-dot" />}
                    {label}{done ? '' : ' — à compléter dans l’éditeur'}
                  </li>
                ))}
              </ul>
              <div className="nv-ai-recap-cards">
                <section className="nv-ai-recap-card" aria-label="Fiche client">
                  <h4>{clientName || 'Client à compléter'}{!clientName.trim() && <span className="nv-ai-missing">À compléter</span>}</h4>
                  <p className="nv-ai-recap-empty">{[address, city].filter(Boolean).join(', ') || 'Adresse à compléter'}</p>
                  <p className="nv-ai-recap-empty">{phone || 'Téléphone à compléter'}{email ? ` · ${email}` : ''}</p>
                  <p className="nv-ai-recap-empty">Langues : {selectedLanguages.map(code => STUDIO_LANGUAGES.find(l => l.code === code)?.name ?? code).join(', ')}</p>
                </section>
                <section className="nv-ai-recap-card" aria-label="Skin et introduction">
                  <h4>Skin {creationSkin(skinId).name}</h4>
                  <p className="nv-ai-recap-empty">Introduction : {introCreated ? `iris créée par Muse, ${INTRO_VERSIONS.find(v => v.id === introVersion)?.label}` : 'iris non créée (étape Skin)'}</p>
                  <p className="nv-ai-recap-empty">{INTRO_SIGNATURE}</p>
                  <ul className="nv-ai-final-buttons">
                    {barButtons.map((btn, index) => (
                      <li key={index}>{index + 1}. {buttonAction(btn.actionKey).title} · {btn.pictogram} · {btn.iconSet}</li>
                    ))}
                  </ul>
                </section>
                <section className="nv-ai-recap-card" aria-label="Médias">
                  <h4>Médias</h4>
                  <p className="nv-ai-recap-empty">{importedPanoramas.length} panorama(s) · {chosenPhotoCount} photo(s) · {importedPlans.length} plan(s) · {importedMusic.length} musique(s) à {CREATION_MUSIC_VOLUME} %</p>
                  <p className="nv-ai-recap-empty">Rien n'est publié : la visite est créée en brouillon, à relire dans l'éditeur.</p>
                  <p className="nv-ai-recap-empty">Plan 2D cliquable en mini-carte en haut à droite de la visite : chaque pièce est un raccourci vers sa sphère, noms et surfaces définis automatiquement{giraffeRooms.length ? ` (${giraffeRooms.length} pièce(s) Giraffe)` : ''}. En haut de chaque sphère : nom de la pièce | superficie. Version casque VR activée par défaut.{giraffePlan3dUrl ? ' Plan 3D + Sun Path Giraffe intégré via son lien visionneuse.' : ''}</p>
                </section>
              </div>
            </div>
          )}

          {/* ONGLET 2 : Charte & Couleurs */}
          {flowStep === 2 && openSection === 'brand' && (
            <div className="nv-ai-brand-section">
              <label style={{fontSize: '0.85rem', fontWeight: 600, color: '#cbd5e1', display: 'block', marginBottom: '0.5rem'}}>
                Choisis un style prédéfini adapté au client :
              </label>
              <div className="nv-ai-styles-grid">
                {STYLES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    className={`nv-ai-style-card ${styleId === st.id ? 'is-active' : ''}`}
                    onClick={() => handleStyleChange(st.id)}
                  >
                    <div className="nv-ai-style-card-head">
                      <strong>{st.label}</strong>
                    </div>
                    <div className="nv-ai-style-swatches">
                      <span style={{background: colors.primary}} />
                      <span style={{background: colors.secondary}} />
                      <span style={{background: colors.accent}} />
                    </div>
                  </button>
                ))}
              </div>

              <label style={{fontSize: '0.85rem', fontWeight: 600, color: '#cbd5e1', display: 'block', marginTop: '1.25rem', marginBottom: '0.5rem'}}>
                Palette personnalisée des 10 couleurs (clique pour ajuster) :
              </label>
              <div className="nv-ai-colors-grid">
                {(Object.keys(BRAND_COLOR_LABELS) as (keyof BrandColors)[]).map((key) => (
                  <div key={key} className="nv-ai-color-item">
                    <span className="nv-ai-color-name">{BRAND_COLOR_LABELS[key]}</span>
                    <div className="nv-ai-color-controls">
                      <input
                        type="color"
                        className="nv-ai-color-picker"
                        value={colors[key]}
                        onChange={(e) => handleColorUpdate(key, e.target.value)}
                      />
                      <input
                        type="text"
                        className="nv-ai-color-hex"
                        value={colors[key]}
                        onChange={(e) => handleColorUpdate(key, e.target.value)}
                        maxLength={7}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Aperçu interactif en direct */}
              <label style={{fontSize: '0.85rem', fontWeight: 600, color: '#cbd5e1', display: 'block', marginBottom: '0.5rem'}}>
                Aperçu en direct de l'identité visuelle
              </label>
              <div
                className="nv-ai-live-preview"
                style={{
                  background: colors.background,
                  color: colors.text,
                  borderColor: colors.border,
                }}
              >
                <div className="nv-ai-preview-head">
                  <div>
                    <h3 style={{color: colors.text}}>{clientName || 'Nom de l’établissement'}</h3>
                    <small style={{color: colors.text, opacity: 0.75}}>
                      {address || 'Visite immersive 360°'} · Style {STYLES.find((s) => s.id === styleId)?.label}
                    </small>
                  </div>
                  <div style={{display: 'flex', gap: '0.5rem'}}>
                    <span
                      style={{
                        padding: '0.2rem 0.65rem',
                        borderRadius: '999px',
                        fontSize: '0.75rem',
                        background: colors.primary,
                        color: readableOn(colors.primary),
                        fontWeight: 700,
                      }}
                    >
                      Primaire
                    </span>
                    <span
                      style={{
                        padding: '0.2rem 0.65rem',
                        borderRadius: '999px',
                        fontSize: '0.75rem',
                        background: colors.secondary,
                        color: readableOn(colors.secondary),
                        fontWeight: 700,
                      }}
                    >
                      Secondaire
                    </span>
                  </div>
                </div>

                <div className="nv-ai-preview-buttons">
                  <span
                    className="nv-ai-preview-btn"
                    style={{
                      background: colors.btnRest,
                      color: readableOn(colors.btnRest),
                      borderColor: colors.border,
                    }}
                  >
                    Bouton au repos
                  </span>
                  <span
                    className="nv-ai-preview-btn"
                    style={{
                      background: colors.btnHover,
                      color: readableOn(colors.btnHover),
                      borderColor: colors.glow,
                      boxShadow: `0 0 12px ${colors.glow}77`,
                    }}
                  >
                    Bouton au survol ✨
                  </span>
                  <span
                    className="nv-ai-preview-btn"
                    style={{
                      background: colors.btnPressed,
                      color: readableOn(colors.btnPressed),
                      borderColor: colors.border,
                      transform: 'scale(0.96)',
                      opacity: 0.9,
                    }}
                  >
                    Bouton à l’appui
                  </span>
                </div>
              </div>

              {/* Contrôle de contraste WCAG */}
              <div className="nv-ai-contrast-box">
                {contrastIssues.length === 0 ? (
                  <div className="nv-ai-contrast-ok">
                    <CheckCircle2 size={16} />
                    <span>Conformité WCAG AA validée : excellents contrastes et lisibilité irréprochable.</span>
                  </div>
                ) : (
                  contrastIssues.map((issue, idx) => (
                    <div
                      key={idx}
                      className={issue.level === 'error' ? 'nv-ai-contrast-error' : 'nv-ai-contrast-warn'}
                    >
                      {issue.level === 'error' ? <XCircle size={16} /> : <AlertTriangle size={16} />}
                      <span>{issue.text}</span>
                    </div>
                  ))
                )}
                <div style={{color: '#94a3b8', fontSize: '0.78rem', marginTop: '0.2rem'}}>
                  Contraste Texte sur Fond :{' '}
                  <strong>{contrastRatio(colors.text, colors.background).toFixed(1)} : 1</strong> (Seuil minimal recommandé : 4.5:1)
                </div>
              </div>
            </div>
          )}

          {/* ONGLET 3 : Boutons & Icônes IA (3 états) */}
          {flowStep === 3 && openSection === 'icons' && (
            <div>
              <p className="nv-ai-extracted-chip">{logoColors ? 'Palette des boutons issue du logo client' : 'Palette des boutons : importe le logo dans le récapitulatif pour reprendre ses couleurs.'}
                {logoColors && <>{' · '}<span className="nv-ai-swatch" style={{background:logoColors.primary}} /> {logoColors.primary} <span className="nv-ai-swatch" style={{background:logoColors.accent}} /> {logoColors.accent}</>}
              </p>
              <div className="nv-ai-icons-toolbar">
                <div className="nv-ai-toolbar-group">
                  <label>Forme :</label>
                  <div className="nv-ai-pill-selector">
                    {ICON_SHAPES.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        className={`nv-ai-pill-btn ${iconShape === s.id ? 'is-active' : ''}`}
                        onClick={() => setIconShape(s.id)}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="nv-ai-toolbar-group">
                  <label>Finition :</label>
                  <div className="nv-ai-pill-selector">
                    <button
                      type="button"
                      className={`nv-ai-pill-btn ${iconFinish === 'plat' ? 'is-active' : ''}`}
                      onClick={() => setIconFinish('plat')}
                    >
                      Plat épuré
                    </button>
                    <button
                      type="button"
                      className={`nv-ai-pill-btn ${iconFinish === 'glossy' ? 'is-active' : ''}`}
                      onClick={() => setIconFinish('glossy')}
                    >
                      Brillant (Glossy)
                    </button>
                  </div>
                </div>

                {iconFinish === 'glossy' && (
                  <div className="nv-ai-pill-selector" aria-label="Couleurs du brillant">
                    <label>Fond <input type="color" value={glossyColors.background} onChange={e => setGlossyColors({...glossyOverrides, background: e.target.value})}/></label>
                    <label>Pictogramme <input type="color" value={glossyColors.pictogram} onChange={e => setGlossyColors({...glossyOverrides, pictogram: e.target.value})}/></label>
                    <label>Contour <input type="color" value={glossyColors.outline} onChange={e => setGlossyColors({...glossyOverrides, outline: e.target.value})}/></label>
                  </div>
                )}

                <div className="nv-ai-toolbar-group">
                  <label>Résolution PNG :</label>
                  <div className="nv-ai-pill-selector">
                    {([256, 512, 1024] as const).map((res) => (
                      <button
                        key={res}
                        type="button"
                        className={`nv-ai-pill-btn ${iconResolution === res ? 'is-active' : ''}`}
                        onClick={() => setIconResolution(res)}
                      >
                        {res} × {res}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="nv-ai-state-switcher">
                  <span style={{fontSize: '0.8rem', color: '#94a3b8', fontWeight: 600}}>État simulé :</span>
                  {ICON_STATE_OPTIONS.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      className={`nv-ai-state-btn ${previewState === st.id ? 'is-active' : ''}`}
                      onClick={() => setPreviewState(st.id)}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Générateur d'icônes sur mesure par prompt textuel */}
              <div className="nv-ai-custom-box">
                <div className="nv-ai-custom-head">
                  <h4>
                    <Wand2 size={16} />
                    <span>Générateur d'icône IA personnalisée</span>
                  </h4>
                  <small style={{color: '#94a3b8', fontSize: '0.75rem'}}>
                    Génère une icône vectorielle sur mesure avec ses 3 états coordonnés
                  </small>
                </div>
                <div className="nv-ai-custom-row">
                  <input
                    type="text"
                    className="nv-ai-input"
                    placeholder="Ex. Borne de recharge électrique, terrasse vue mer, bar cocktail, wifi..."
                    value={customPrompt}
                    onChange={(e) => setCustomPrompt(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') generateCustomIcon(); }}
                  />
                  <button
                    type="button"
                    className="nv-ai-btn-action"
                    disabled={!customPrompt.trim()}
                    onClick={generateCustomIcon}
                  >
                    <Sparkles size={15} />
                    <span>Générer l'icône IA</span>
                  </button>
                </div>
              </div>

              {/* Grille des icônes avec 3 états interactifs */}
              <div className="nv-ai-icons-grid">
                {allIconSpecs.map((spec) => {
                  let effectiveState = previewState;
                  if (activeCardKey === spec.key) {
                    effectiveState = 'pressed';
                  } else if (hoveredCardKey === spec.key && previewState === 'normal') {
                    effectiveState = 'hover';
                  }

                  const svgCode = iconSvg(spec, iconColors, iconShape, effectiveState);
                  const svgUri = `data:image/svg+xml;utf8,${encodeURIComponent(svgCode)}`;

                  return (
                    <div
                      key={spec.key}
                      className="nv-ai-icon-card"
                      onMouseEnter={() => setHoveredCardKey(spec.key)}
                      onMouseLeave={() => {
                        setHoveredCardKey(null);
                        setActiveCardKey(null);
                      }}
                      onMouseDown={() => setActiveCardKey(spec.key)}
                      onMouseUp={() => setActiveCardKey(null)}
                    >
                      <div className="nv-ai-icon-badge">
                        <img src={svgUri} alt={spec.label} />
                      </div>
                      <div className="nv-ai-icon-info">
                        <span className="nv-ai-icon-label" title={spec.label}>
                          {spec.label}
                        </span>
                        <span className="nv-ai-icon-filename">
                          {spec.key}_{effectiveState}.png
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Barre d'exportation et d'intégration */}
              <div className="nv-ai-export-bar" style={{marginTop: '1.25rem'}}>
                <div style={{display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap'}}>
                  <button
                    type="button"
                    className="nv-ai-btn-ghost"
                    disabled={!!packBusy}
                    onClick={downloadZip}
                    title="Télécharge l'archive ZIP contenant tous les PNG (256/512/1024px) et SVG vectoriels"
                  >
                    <Download size={16} style={{display: 'inline', marginRight: 6}} />
                    <span>Télécharger le pack ZIP ({iconResolution}px + SVG)</span>
                  </button>

                  <button
                    type="button"
                    className="nv-ai-btn-primary"
                    style={{background: appliedPack ? '#059669' : undefined}}
                    disabled={!!packBusy}
                    onClick={integrateIconsIntoProject}
                    title="Ajoute les 36 packs de 3 états directement dans la visite pour la barre, les flèches et la VR"
                  >
                    <FolderDown size={16} style={{display: 'inline', marginRight: 6}} />
                    <span>{appliedPack ? '✓ Icônes intégrées au projet' : 'Intégrer les 36 packs au projet'}</span>
                  </button>
                </div>

                {packMessage && (
                  <span style={{fontSize: '0.8rem', color: '#38bdf8', fontWeight: 600}}>
                    {packMessage}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* ONGLET 4 : Introduction automatique personnalisée (Module 5) */}
          {flowStep === 3 && openSection === 'intro' && (
            <div className="nv-ai-intro-container">
              {/* Bannière d'activation */}
              <div className="nv-ai-switch-banner">
                <div className="nv-ai-switch-info">
                  <h4>Écran d’introduction de la visite immersive</h4>
                  <p>Affiche un écran d’accueil immersif élégant avant la première vue panoramique 360°</p>
                </div>
                <label className="nv-ai-toggle" aria-label="Activer l'introduction">
                  <input
                    type="checkbox"
                    checked={introEnabled}
                    onChange={(e) => setIntroEnabled(e.target.checked)}
                  />
                  <span className="nv-ai-toggle-slider" />
                </label>
              </div>

              {introEnabled && (
                <>
                  <div className="nv-ai-intro-card">
                    <h4><Sparkles size={16}/> Intro iris NovaTour</h4>
                    <div className="nv-ai-anim-pills" role="group" aria-label="Source de l’introduction">
                      <button type="button" className={`nv-ai-anim-pill ${!useExternalIntro ? 'is-active' : ''}`}
                        aria-pressed={!useExternalIntro} onClick={() => {setUseExternalIntro(false); setIntroAnimation('iris'); setIntroLinkError('');}}>
                        Utiliser l’iris NovaTour
                      </button>
                      <button type="button" className={`nv-ai-anim-pill ${useExternalIntro ? 'is-active' : ''}`}
                        aria-pressed={useExternalIntro} onClick={() => setUseExternalIntro(true)}>
                        Utiliser l’intro Vercel
                      </button>
                    </div>
                    <div className="nv-ai-field">
                      <label htmlFor="nv-ai-iris-vercel">Lien Vercel de l’intro (facultatif avec l’iris natif)</label>
                      <input id="nv-ai-iris-vercel" className="nv-ai-input" type="url" placeholder="https://intro-….vercel.app/"
                        value={introVercelLink} aria-invalid={!!introLinkError}
                        onChange={event => {setIntroVercelLink(event.target.value); setIntroLinkError(''); setPromptCopyStatus('');}}/>
                      {introLinkError && <p role="alert">{introLinkError}</p>}
                      <small>{useExternalIntro
                        ? 'Colle le lien public de la page d’introduction seule, pas le lien de la visite complète. L’intro Vercel remplace l’iris natif.'
                        : 'L’iris natif reste actif. Le lien sert uniquement dans le prompt, sauf si tu choisis l’intro Vercel.'}</small>
                      {useExternalIntro && externalIntroUrl && <a href={externalIntroUrl} target="_blank" rel="noopener noreferrer">Ouvrir l’introduction Vercel</a>}
                    </div>
                    <details>
                      <summary>Prompt iris NovaTour à réutiliser</summary>
                      <div className="nv-ai-field" style={{marginTop: '0.75rem'}}>
                        <label htmlFor="nv-ai-iris-prompt">Prompt à copier dans le chat</label>
                        <textarea id="nv-ai-iris-prompt" className="nv-ai-input" readOnly rows={8} value={irisPrompt}
                          onFocus={event => event.currentTarget.select()}/>
                        <div>
                          <button type="button" className="nv-ai-btn-action" onClick={async () => {
                            try {await navigator.clipboard.writeText(irisPrompt); setPromptCopyStatus('Prompt copié.');}
                            catch {
                              const field = document.getElementById('nv-ai-iris-prompt');
                              if (field instanceof HTMLTextAreaElement) {field.focus(); field.select();}
                              setPromptCopyStatus('Prompt sélectionné. Copie-le avec ton clavier.');
                            }
                          }}>Copier le prompt</button>
                        </div>
                        {promptCopyStatus && <span role="status">{promptCopyStatus}</span>}
                      </div>
                    </details>
                    {useExternalIntro && <div className="nv-ai-duration-row">
                      <label htmlFor="nv-ai-vercel-duration">Durée avant le premier panorama</label>
                      <input id="nv-ai-vercel-duration" type="range" min={2} max={60} value={introDuration}
                        className="nv-ai-duration-slider" onChange={event => setIntroDuration(Number(event.target.value))}/>
                      <span className="nv-ai-duration-val">{introDuration} s</span>
                    </div>}
                  </div>

                  {!useExternalIntro && <div className="nv-ai-intro-grid">
                    {/* Bloc Styles & Animations */}
                    <div className="nv-ai-intro-card">
                      <h4>
                        <Sparkles size={16} />
                        <span>Style visuel de l'introduction</span>
                      </h4>
                      <div className="nv-ai-intro-styles">
                        {INTRO_STYLES.map((st) => (
                          <button
                            key={st.id}
                            type="button"
                            className={`nv-ai-intro-style-btn ${introStyleId === st.id ? 'is-active' : ''}`}
                            onClick={() => setIntroStyleId(st.id)}
                          >
                            {st.label}
                          </button>
                        ))}
                      </div>

                      <h4 style={{marginTop: '0.5rem'}}>
                        <Layers size={16} />
                        <span>Animation d'entrée & transition</span>
                      </h4>
                      <div className="nv-ai-anim-pills">
                        {INTRO_ANIMATIONS.map((anim) => (
                          <button
                            key={anim.id}
                            type="button"
                            className={`nv-ai-anim-pill ${introAnimation === anim.id ? 'is-active' : ''}`}
                            aria-pressed={introAnimation === anim.id}
                            onClick={() => setIntroAnimation(anim.id)}
                          >
                            {anim.label}
                          </button>
                        ))}
                      </div>

                      <h4 style={{marginTop: '0.5rem'}}>
                        <Eye size={16} />
                        <span>Forme du logo</span>
                      </h4>
                      <div className="nv-ai-anim-pills">
                        {INTRO_LOGO_SHAPES.map((shape) => (
                          <button
                            key={shape.id}
                            type="button"
                            className={`nv-ai-anim-pill ${introLogoShape === shape.id ? 'is-active' : ''}`}
                            onClick={() => setIntroLogoShape(shape.id)}
                          >
                            {shape.label}
                          </button>
                        ))}
                      </div>

                      <div className="nv-ai-duration-row">
                        <label style={{fontSize: '0.82rem', color: '#cbd5e1', fontWeight: 600}}>
                          Durée d'affichage :
                        </label>
                        <input
                          type="range"
                          min={2}
                          max={60}
                          value={introDuration}
                          className="nv-ai-duration-slider"
                          onChange={(e) => setIntroDuration(Number(e.target.value))}
                        />
                        <span className="nv-ai-duration-val">{introDuration} s</span>
                      </div>
                    </div>

                    {/* Bloc Textes & Aperçu interactif */}
                    <div className="nv-ai-intro-card">
                      <h4>
                        <Building2 size={16} />
                        <span>Textes de l'écran d'accueil</span>
                      </h4>

                      <div className="nv-ai-field">
                        <label>Titre de l'établissement</label>
                        <input
                          type="text"
                          className="nv-ai-input"
                          maxLength={80}
                          placeholder={clientName || 'Nom de l’établissement'}
                          value={introTitle}
                          onChange={(e) => setIntroTitle(e.target.value)}
                        />
                      </div>

                      <div className="nv-ai-field">
                        <label>Phrase d'accueil / Sous-titre</label>
                        <input
                          type="text"
                          className="nv-ai-input"
                          maxLength={160}
                          placeholder="Bienvenue dans ta visite immersive 360°"
                          value={introSubtitle}
                          onChange={(e) => setIntroSubtitle(e.target.value)}
                        />
                      </div>

                      <div className="nv-ai-field">
                        <label>Libellé du bouton d'action</label>
                        <input
                          type="text"
                          className="nv-ai-input"
                          maxLength={30}
                          placeholder="Découvrir"
                          value={introButtonLabel}
                          onChange={(e) => setIntroButtonLabel(e.target.value)}
                        />
                      </div>

                      {/* Aperçu miniature */}
                      <label style={{fontSize: '0.8rem', color: '#94a3b8', fontWeight: 600, marginTop: '0.25rem'}}>
                        Aperçu miniature :
                      </label>
                      <div
                        className="nv-ai-intro-preview-frame"
                        style={{
                          backgroundColor: colors.background,
                          color: colors.text,
                        }}
                      >
                        {logoUrl && (
                          <img
                            src={logoUrl}
                            alt="Logo client"
                            className="nv-ai-intro-preview-logo"
                            style={{
                              borderRadius: introLogoShape === 'round' ? '999px' : introLogoShape === 'square' ? '6px' : '0'
                            }}
                          />
                        )}
                        <h3 className="nv-ai-intro-preview-title" style={{color: colors.text}}>
                          {introTitle || clientName || 'Établissement'}
                        </h3>
                        <p className="nv-ai-intro-preview-sub" style={{color: colors.accent}}>
                          {introSubtitle}
                        </p>
                        <button
                          type="button"
                          className="nv-ai-intro-preview-btn"
                          style={{
                            backgroundColor: colors.btnRest,
                            color: readableOn(colors.btnRest),
                          }}
                        >
                          {introButtonLabel || 'Découvrir'}
                        </button>
                      </div>

                      <div className="nv-ai-test-intro-action">
                        <button
                          type="button"
                          className="nv-ai-btn-action"
                          onClick={() => setPreviewIntroActive(true)}
                        >
                          <Play size={15} />
                          <span>Tester l'introduction en plein écran</span>
                        </button>
                      </div>
                    </div>
                  </div>}
                </>
              )}
            </div>
          )}

          {/* ONGLET 5 : Interface & Menus automatiques (Module 7) */}
          {flowStep === 3 && openSection === 'menu' && (
            <div className="nv-ai-menu-container">
              {/* Disposition de la barre */}
              <div>
                <label style={{fontSize: '0.85rem', fontWeight: 600, color: '#cbd5e1', display: 'block', marginBottom: '0.5rem'}}>
                  Style et disposition de la barre de navigation :
                </label>
                <div className="nv-ai-layouts-grid">
                  {AUTO_BAR_LAYOUTS.map((layout) => (
                    <div
                      key={layout.id}
                      className={`nv-ai-layout-card ${barLayout === layout.id ? 'is-active' : ''}`}
                      onClick={() => setBarLayout(layout.id)}
                    >
                      <strong>{layout.label}</strong>
                      <small>{layout.description}</small>
                    </div>
                  ))}
                </div>
              </div>

              <div className="nv-ai-field">
                <label htmlFor="nv-ai-menu-sector">Secteur de la visite</label>
                <select id="nv-ai-menu-sector" className="nv-ai-select" value={sector||'custom'}
                  onChange={event=>{setPickedMenuSector(event.target.value as MenuSector|'custom');setCustomMenuSlots(null);setMenuCustomTitles({});}}>
                  <option value="custom">Autre secteur · menu personnalisé</option>
                  <option value="restaurant">Se restaurer</option>
                  <option value="hebergement">Hébergement</option>
                </select>
                <p>Cinq boutons sont prêts à l’emploi. Change un bouton pour le remplacer, ou choisis un bouton déjà présent pour échanger leurs places.</p>
              </div>

              {/* Aperçu en direct de la barre de navigation */}
              <div>
                <label style={{fontSize: '0.85rem', fontWeight: 600, color: '#cbd5e1', display: 'block', marginBottom: '0.5rem'}}>
                  Aperçu en direct de ta barre de visite immersive :
                </label>
                <div className="nv-ai-live-bar-preview">
                  <div
                    className="nv-ai-simulated-bar nv-ai-five-preview"
                    style={{
                      backgroundColor: colors.background,
                      borderColor: colors.border,
                      borderWidth: barLayout === 'minimal' ? 1 : 2,
                      borderStyle: 'solid',
                      borderRadius: barLayout === 'floating' ? 80 : barLayout === 'minimal' ? 24 : 60,
                      color: colors.text,
                    }}
                  >
                    {selectedProposals.map((proposal) => {
                      const spec = allIconSpecs.find(s=>s.key===catalogIconKey(proposal.iconKey)) || allIconSpecs.find(s=>s.key==='informations')!;
                      const svgCode = iconSvg(spec, iconColors, iconShape, 'normal');
                      const svgUri = `data:image/svg+xml;utf8,${encodeURIComponent(svgCode)}`;

                      return (
                        <div key={proposal.key} className="nv-ai-simulated-btn">
                          <div className="nv-ai-simulated-btn-badge">
                            <img
                              src={svgUri}
                              alt={proposal.title}
                              style={{width: 36, height: 36, maxWidth: 36, maxHeight: 36, objectFit: 'contain', display: 'block'}}
                            />
                          </div>
                          <span style={{color: colors.text}}>
                            {proposalTitle(proposal)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div>
                <div className="nv-ai-five-heading">
                  <strong>Tes cinq boutons</strong>
                  <button type="button" className="nv-ai-pill-btn" onClick={()=>{setCustomMenuSlots(null);setMenuCustomTitles({});}}>
                    Réinitialiser les cinq boutons
                  </button>
                </div>
                <div className="nv-ai-proposals-list">
                  {selectedProposals.map((prop,index)=>{
                    const spec=allIconSpecs.find(s=>s.key===catalogIconKey(prop.iconKey))||allIconSpecs.find(s=>s.key==='informations')!;
                    const svgUri='data:image/svg+xml;utf8,'+encodeURIComponent(iconSvg(spec,iconColors,iconShape,'normal'));
                    const fields={
                      carte:{label:'Lien de la carte',type:'url',value:menuUrl,set:setMenuUrl},
                      reservation:{label:'Lien de réservation',type:'url',value:bookingUrl,set:setBookingUrl},
                      telephone:{label:'Numéro pour le bouton Appel',type:'tel',value:phone,set:setPhone},
                      siteweb:{label:'Adresse du site internet',type:'url',value:website,set:setWebsite},
                      email:{label:'Adresse e-mail',type:'email',value:email,set:setEmail},
                    };
                    const field=fields[prop.key as keyof typeof fields];
                    return <div key={index} className="nv-ai-proposal-row is-selected nv-ai-five-row">
                      <div className="nv-ai-proposal-icon"><img src={svgUri} alt=""/></div>
                      <div className="nv-ai-proposal-info">
                        <div className="nv-ai-five-fields">
                          <label>Choix du bouton {index+1}
                            <select className="nv-ai-select" value={prop.key} onChange={e=>chooseMenuButton(index,e.target.value)}>
                              {menuModel.options.map(option=><option key={option.key} value={option.key}>{option.title}</option>)}
                            </select>
                          </label>
                          <label>Libellé du bouton {index+1}
                            <input type="text" className="nv-ai-proposal-input" maxLength={120}
                              value={menuCustomTitles[prop.key]??prop.title}
                              onChange={e=>setMenuCustomTitles(prev=>({...prev,[prop.key]:e.target.value}))}/>
                          </label>
                          {field&&<label>{field.label}
                            <input className="nv-ai-input" type={field.type} value={field.value} onChange={e=>field.set(e.target.value)}/>
                          </label>}
                        </div>
                        <small className="nv-ai-proposal-desc">{prop.description}{field&&!prop.url?' À renseigner ici ou dans l’éditeur.':''}</small>
                      </div>
                    </div>;
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Pied de page du flux 8 étapes : Retour / Suivant page par page,
            bouton « Créer la visite » uniquement en dernière étape. */}
        <footer className="nv-ai-footer">
          <div className="nv-ai-footer-left">
            <span>Étape {flowStep} sur 8 — {CREATION_STEPS.find(step => step.n === flowStep)?.label}</span>
            {hasContrastError && <span style={{color: '#f43f5e'}}> · ⚠️ Contrastes WCAG à surveiller</span>}
            {appliedPack && <span style={{color: '#34d399'}}> · ✓ Packs 3 états prêts</span>}
          </div>
          <div className="nv-ai-footer-right">
            {flowStep === 1 && (clientName.trim() || sourceUrl.trim()) && (
              <button type="button" className="nv-ai-btn-ghost" onClick={resetExpress}>Effacer le brouillon</button>
            )}
            <button type="button" className="nv-ai-btn-ghost" onClick={close}>Annuler</button>
            {flowStep > 1 && (
              <button type="button" className="nv-ai-btn-ghost" onClick={() => { setShowAnalysis(false); setFlowStep((flowStep - 1) as CreationStep); }}>
                <ArrowLeft size={16} /><span>Retour</span>
              </button>
            )}
            {flowStep >= 4 && flowStep <= 7 && (
              <button type="button" className="nv-ai-btn-ghost"
                onClick={() => { setShowAnalysis(false); setOpenSection(null); setFlowStep((flowStep + 1) as CreationStep); }}>
                <span>Passer</span>
              </button>
            )}
            {flowStep >= 2 && flowStep < 8 && (
              <button type="button" className="nv-ai-btn-primary"
                disabled={flowStep === 2 && !clientName.trim()}
                title={flowStep === 2 && !clientName.trim() ? 'Renseigne le nom commercial du client pour continuer' : undefined}
                onClick={() => { setShowAnalysis(false); setOpenSection(null); setFlowStep((flowStep + 1) as CreationStep); }}>
                <span>Continuer automatiquement</span><ArrowRight size={16} />
              </button>
            )}
            {flowStep === 8 && (
              <button type="button" className="nv-ai-btn-primary nv-ai-btn-create" onClick={handleApply}
                disabled={creating || !clientName.trim()}
                title={!clientName.trim() ? 'Renseigne le nom commercial du client pour créer la visite' : undefined}>
                <Sparkles size={16} />
                <span>{creating ? 'Publication en cours…' : 'Publier maintenant'}</span>
              </button>
            )}
          </div>
        </footer>
      </div>

      {/* Prévisualisation plein écran de l'intro native */}
      {previewIntroActive && (
        <div className="nv-ai-fullscreen-intro">
          <button
            type="button"
            className="nv-ai-fullscreen-close"
            onClick={() => setPreviewIntroActive(false)}
          >
            ✕ Quitter l'aperçu
          </button>
          <NativeIntro
            design={{
              enabled: true,
              styleId: introStyleId,
              animation: introCreated ? 'iris' : introAnimation,
              title: cleanClientName(introTitle, website) || cleanClientName(clientName, website) || 'Établissement',
              subtitle: introSubtitle.trim(),
              buttonLabel: introButtonLabel.trim() || 'Découvrir',
              backgroundColor: colors.background,
              buttonColor: colors.btnRest,
              welcomeColor: introWelcomeColor(colors.accent, colors.background),
              logoShape: introLogoShape,
              logoDataUrl: logoUrl || undefined,
            }}
            durationSec={introDuration}
            onDone={() => setPreviewIntroActive(false)}
          />
        </div>
      )}
    </div>
  );
}
