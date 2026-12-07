import React, {useState, useMemo} from 'react';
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
  inferCategory
} from './novaStudioAI';
import {
  STYLES,
  BRAND_COLOR_LABELS,
  generateBrand,
  checkContrast,
  contrastRatio,
  readableOn,
  sourceBrandColors,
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
  newProject,
  readImage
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
  sectorMenu, menuSectorForCategory, type MenuSector,
  buildBarStyle,
  AUTO_BAR_LAYOUTS,
  type AutoBarLayout,
  type AutoButtonItem
} from './autoMenu';
import { NativeIntro } from './nativeIntro';

const BRAND_PRESENTATIONS = [
  {id:'signature', label:'Signature', detail:'Logo centré, composition symétrique, boutons ronds.', intro:'premium', animation:'fade', bar:'discrete', icons:'circle'},
  {id:'plein-cadre', label:'Plein cadre', detail:'Photo mise en avant, titre en bas, barre intégrée.', intro:'cinematic', animation:'zoom', bar:'full', icons:'rounded'},
  {id:'editorial', label:'Éditorial', detail:'Texte et photo côte à côte, bouton rectangulaire.', intro:'moderne', animation:'slide', bar:'full', icons:'minimal'},
  {id:'atelier', label:'Atelier', detail:'Photo encadrée, espaces généreux et boutons flottants.', intro:'nature', animation:'fade', bar:'floating', icons:'rounded'},
  {id:'essentiel', label:'Essentiel', detail:'Logo aligné à gauche, photo en vignette et menu compact.', intro:'minimal', animation:'fade', bar:'minimal', icons:'minimal'},
] as const satisfies readonly {
  id:string; label:string; detail:string; intro:IntroStyleId; animation:IntroAnimation; bar:AutoBarLayout; icons:IconShape;
}[];
type BrandPresentation = (typeof BRAND_PRESENTATIONS)[number];

export type NovaStudioAIProps = {
  onApply: (visit: StudioProject) => Promise<void>;
  onClose: () => void;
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

export function NovaStudioAIAssistant({onApply, onClose}: NovaStudioAIProps) {
  const [project] = useState(() => ({...newProject(), name: '', introEnabled: true}) as StudioProject);
  const [activeTab, setActiveTab] = useState<'info' | 'brand' | 'icons' | 'intro' | 'menu'>('info');
  const [creating, setCreating] = useState(false);

  // ==========================================
  // Champs Module 1 — Création et analyse
  // ==========================================
  const [clientName, setClientName] = useState(project.clientProfile?.name || project.name || '');
  const [projectName, setProjectName] = useState(project.name || '');
  const [activityCategory, setActivityCategory] = useState<ActivityCategory>(
    (project.clientProfile?.activityCategory as ActivityCategory) || 'autre'
  );
  const [website, setWebsite] = useState(project.clientProfile?.website || '');
  const [address, setAddress] = useState(project.clientProfile?.address || '');
  const [city, setCity] = useState(project.clientProfile?.city || '');
  const [phone, setPhone] = useState(project.clientProfile?.phone || '');
  const [email, setEmail] = useState(project.clientProfile?.email || '');
  const [bookingUrl, setBookingUrl] = useState(project.clientProfile?.bookingUrl || '');
  const [facebook, setFacebook] = useState(project.clientProfile?.facebook || '');
  const [instagram, setInstagram] = useState(project.clientProfile?.instagram || '');
  const [visitType, setVisitType] = useState<VisitType>(
    (project.clientProfile?.visitType as VisitType) || (project.vrEnabled ? 'hybrid' : 'premium')
  );
  const [selectedLanguages, setSelectedLanguages] = useState<StudioLanguage[]>(
    project.languages && project.languages.length ? project.languages : ['fr', 'en']
  );
  const [logoUrl, setLogoUrl] = useState<string>(project.clientProfile?.logoUrl || '');
  const [logoColors, setLogoColors] = useState<{primary: string; accent: string} | null>(null);
  const [presentationId, setPresentationId] = useState<BrandPresentation['id'] | null>(null);
  const [manualColorKeys, setManualColorKeys] = useState<Set<keyof BrandColors>>(new Set());

  // Données détectées
  const [htmlInputKey, setHtmlInputKey] = useState(0);
  const [sourceUrl, setSourceUrl] = useState('');
  const [htmlFile, setHtmlFile] = useState<File | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [detected, setDetected] = useState<DetectedInfo | null>(null);
  const [analysisError, setAnalysisError] = useState('');
  const [sourceDescription, setSourceDescription] = useState('');
  const [excludedPhotos, setExcludedPhotos] = useState<Set<string>>(new Set());
  const sourcePhotos = useMemo(() => (detected?.photoUrls ?? []).filter(isSafeMediaUrl).slice(0, 60), [detected]);
  const selectedPhotos = useMemo(() => sourcePhotos.filter(url => !excludedPhotos.has(url)), [sourcePhotos, excludedPhotos]);
  const toggleSourcePhoto = (url: string) => setExcludedPhotos(current => {
    const next = new Set(current);
    if (next.has(url)) next.delete(url);
    else next.add(url);
    return next;
  });

  // ==========================================
  // Module 2 — Charte graphique
  // ==========================================
  const [styleId, setStyleId] = useState<StyleId>(
    (project.brandKit?.styleId as StyleId) || 'moderne'
  );
  const [seedColor, setSeedColor] = useState<string>(
    project.brandKit?.seed && isHex(project.brandKit.seed) ? project.brandKit.seed : '#2f8fb5'
  );
  const [colors, setColors] = useState<BrandColors>(
    project.brandKit?.colors || generateBrand('#2f8fb5', 'moderne')
  );

  // ==========================================
  // Module 3 — Icônes et Boutons (Phase 2)
  // ==========================================
  const [iconShape, setIconShape] = useState<IconShape>('circle');
  const [iconFinish, setIconFinish] = useState<'plat' | 'glossy'>('plat');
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
    project.introDesign?.animation || initialIntroPreset.animation
  );
  const [introTitle, setIntroTitle] = useState<string>(
    project.introDesign?.title || clientName || project.name || ''
  );
  const [introSubtitle, setIntroSubtitle] = useState<string>(
    project.introDesign?.subtitle || initialIntroPreset.subtitle
  );
  const [introButtonLabel, setIntroButtonLabel] = useState<string>(
    project.introDesign?.buttonLabel || initialIntroPreset.buttonLabel
  );
  const [introDuration, setIntroDuration] = useState<number>(
    project.introDuration ?? 6
  );
  const [introLogoShape, setIntroLogoShape] = useState<IntroLogoShape>(
    project.introDesign?.logoShape || 'original'
  );
  const [previewIntroActive, setPreviewIntroActive] = useState(false);

  // ==========================================
  // Module 7 — Interface & Menus automatiques (Phase 3)
  // ==========================================
  const [barLayout, setBarLayout] = useState<AutoBarLayout>('discrete');
  const applyBrandPresentation = (presentation: BrandPresentation) => {
    setPresentationId(presentation.id);
    setIntroStyleId(presentation.intro);
    setIntroAnimation(presentation.animation);
    setBarLayout(presentation.bar);
    setIconShape(presentation.icons);
  };
  const reviewedColors = [...manualColorKeys].map(key => colors[key]).filter(isHex);
  const officialColors = [
    ...(logoColors ? [logoColors.primary, logoColors.accent] : []),
    ...(detected?.colors ?? []),
  ].filter(isHex);
  const comparisonColors = [...new Set([...reviewedColors, ...officialColors])].slice(0, 8);
  const previewAccent = comparisonColors[0] || '#f4f4f4';
  const previewPhoto = selectedPhotos[0];
  const [menuCustomTitles, setMenuCustomTitles] = useState<Record<string, string>>({});

  const [pickedMenuSector,setPickedMenuSector]=useState<MenuSector|'custom'|null>(null);
  const [menuUrl,setMenuUrl]=useState('');
  const sector=pickedMenuSector??menuSectorForCategory(activityCategory);
  const sectorSelected=sector==='restaurant'||sector==='hebergement';
  const menuProposals: AutoButtonItem[] = useMemo(() => {
    if(sector==='restaurant'||sector==='hebergement')return sectorMenu(sector,{
      menuUrl,bookingUrl,phone,email,address:[address,city].filter(Boolean).join(', '),
      description:detected?sourceDescription:undefined,hours:detected?.openingHours,
    });
    return generateAutoMenuProposals({
      category: activityCategory,
      clientName: clientName || project.name || 'Établissement',
      bookingUrl: bookingUrl || undefined,
      phone: phone || undefined,
      email: email || undefined,
      website: website || undefined,
      address: address || city ? [address, city].filter(Boolean).join(', ') : undefined,
      sourceDescription: detected ? sourceDescription : undefined,
      hasSource: !!detected,
      services: detected?.services,
      openingHours: detected?.openingHours,
      hasPhotos: selectedPhotos.length > 0 || (project.scenes?.length ?? 0) > 0,
    });
  }, [sector, menuUrl, activityCategory, clientName, project.name, bookingUrl, phone, email, website, address, city, detected, sourceDescription, selectedPhotos, project.scenes]);

  const recommendedMenuKeys = useMemo(
    () => new Set(menuProposals.filter(p => p.recommended).map(p => p.key)),
    [menuProposals],
  );
  const [customMenuKeys, setSelectedMenuKeys] = useState<Set<string> | null>(null);
  const selectedMenuKeys = sectorSelected ? recommendedMenuKeys : customMenuKeys ?? recommendedMenuKeys;

  const toggleMenuProposal = (key: string) => {
    setSelectedMenuKeys(previous => {
      const next = new Set(previous ?? recommendedMenuKeys);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  // Ratios et alertes WCAG
  const contrastIssues = useMemo(() => checkContrast(colors), [colors]);
  const hasContrastError = contrastIssues.some((i) => i.level === 'error');

  // Liste de toutes les icônes (les 36 standard + personnalisées)
  const allIconSpecs = useMemo(() => [...BRAND_ICON_SET, ...customIcons], [customIcons]);

  const runSourceAnalysis = async () => {
    setAnalyzing(true);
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
      const palette = detectedLogoColors;
      setDetected(data);
      setSourceDescription(data.description || '');
      setExcludedPhotos(new Set());
      const detectedName = data.name;
      if (detectedName) setClientName(current => current.trim() ? current : detectedName);
      if (!address && data.address) setAddress(data.address);
      if (!city && data.city) setCity(data.city);
      if (!phone && data.phone) setPhone(data.phone);
      if (!email && data.email) setEmail(data.email);
      if (!bookingUrl && data.bookingUrl) setBookingUrl(data.bookingUrl);
      if (data.website) {
        const hostname = new URL(data.website).hostname;
        if (/(^|\.)(facebook\.com|fb\.com)$/.test(hostname)) setFacebook(data.website);
        else if (/(^|\.)instagram\.com$/.test(hostname)) setInstagram(data.website);
        else setWebsite(current => current.trim() ? current : data.website || '');
      }
      if (data.facebook && !facebook) setFacebook(data.facebook);
      if (data.instagram && !instagram) setInstagram(data.instagram);
      if (selectedLogo) {
        setLogoUrl(selectedLogo);
        setLogoColors(detectedLogoColors);
      }

      const name = clientName.trim() || data.name || 'Visite 360°';
      const category = activityCategory === 'autre' ? inferCategory(name, data.description, data.services) : activityCategory;
      setActivityCategory(category);
      if (!introTitle.trim()) setIntroTitle(name);
      const sourceColors = palette ? logoBrandColors(palette,data.colors) : sourceBrandColors(data.colors);
      if (sourceColors) {
        setSeedColor(sourceColors.primary);
        setColors(current => ({...sourceColors, ...Object.fromEntries([...manualColorKeys].map(key => [key, current[key]]))}));
      }

      const intro = generateAutoIntroPreset({category, clientName: name, colors: sourceColors ?? colors, logoUrl: selectedLogo});
      setIntroSubtitle(intro.subtitle);
      setIntroButtonLabel(intro.buttonLabel);
      if (!presentationId) {
        setIntroStyleId(intro.styleId);
        setIntroAnimation(intro.animation);
      }
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : String(err));
    } finally {
      setAnalyzing(false);
    }
  };

  // Traiter l'import d'un logo par fichier
  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readImage(file);
      setLogoUrl(dataUrl);
      setLogoColors(null);
      setAnalysisError('');
      const extracted = await analyzeLogoColors(dataUrl);
      setLogoColors(extracted);
      setSeedColor(extracted.primary);
      const sourceColors = logoBrandColors(extracted,detected?.colors);
      if (sourceColors) setColors(current => ({
        ...sourceColors, ...Object.fromEntries([...manualColorKeys].map(key => [key, current[key]])),
      }));
    } catch (err) {
      setAnalysisError('Échec de la lecture du logo : ' + String(err));
    }
  };

  // Recalculer les couleurs en changeant de style prédéfini
  const handleStyleChange = (newStyle: StyleId) => {
    setStyleId(newStyle);
    setColors(current => ({...(logoColors ? logoBrandColors(logoColors,detected?.colors) ?? current : generateBrand(seedColor, newStyle)), ...Object.fromEntries([...manualColorKeys].map(key => [key, current[key]]))}));
  };

  // Modification manuelle d'une couleur dans la palette
  const handleColorUpdate = (key: keyof BrandColors, val: string) => {
    setManualColorKeys(current => new Set([...current, key]));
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
      setActiveTab('info');
      setAnalysisError('Le nom commercial du client est obligatoire.');
      return;
    }

    setCreating(true);
    try {
      await createVisit();
    } catch (err) {
      setActiveTab('info');
      setAnalysisError(err instanceof Error ? err.message : String(err));
    } finally {
      setCreating(false);
    }
  };

  const createVisit = async () => {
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
      description: sourceDescription.trim(),
      bookingUrl: bookingUrl.trim() || undefined,
      openingHours: detected?.openingHours || project.clientProfile?.openingHours || undefined,
      services: detected?.services?.length ? detected.services.join(', ') : project.clientProfile?.services || undefined,
      logoUrl: logoUrl.trim() || undefined,
      photoUrls: detected ? selectedPhotos.slice(0, 30) : project.clientProfile?.photoUrls || [],
      sourceNotes: detected?.notes?.length ? detected.notes : project.clientProfile?.sourceNotes || [],
      activityCategory,
      stylePreference: styleId,
      visitType,
    };

    // Préparation des icônes pour le projet
    const iconsToAdd: CustomIcon[] = [...project.icons];
    const buttonSetsToAdd: ImportedButtonSet[] = [...(project.buttonSets || [])];
    const iconIdMap: Record<string, {normal: string; hover: string; pressed: string}> = {};

    // Si le pack d'icônes est activé ou pour alimenter les boutons automatiques
    const selectedProposals = menuProposals.filter(p => selectedMenuKeys.has(p.key));
    const catalogKeys=new Set(allIconSpecs.map(spec=>spec.key));
    const keyFor=(key:string)=>catalogKeys.has(key)?key:key==='galerie'?'galerie-photos':key==='siteweb'?'site-internet':'informations';
    const selectedIcons = new Set(selectedProposals.map(p=>keyFor(p.iconKey)));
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

    const mediaLibrary = (['photo', 'video'] as const).flatMap(kind =>
      (kind === 'photo' ? selectedPhotos : detected?.videoUrls)?.filter(isSafeMediaUrl).map((url, index) => ({
        id: crypto.randomUUID(),
        kind,
        name: kind === 'photo' ? 'Photo ' + (index + 1) : 'Vidéo ' + (index + 1),
        url,
        provider: 'web' as const,
      })) ?? [],
    );

    // Construction de la barre du bas avec les boutons automatiques sélectionnés
    const newBottomBar: BottomBarItem[] = selectedProposals.map((proposal) => {
      const iconIds = iconIdMap[keyFor(proposal.iconKey)];
      return {
        id: crypto.randomUUID(),
        title: menuCustomTitles[proposal.key] || proposal.title,
        type: proposal.type,
        ...(proposal.type === 'photos' ? {photos: mediaLibrary.filter(media => media.kind === 'photo')} : {}),
        url: proposal.url || '',
        text: proposal.text || '',
        target: '',
        iconId: iconIds?.normal,
        hoverIconId: iconIds?.hover,
        pressedIconId: iconIds?.pressed,
        builtinIcon: proposal.iconKey,
        useCustomIcon: !!iconIds,
        iconSize: 48,
      };
    });

    // Configuration de l'introduction native (Module 5)
    const appliedIntro: IntroDesign = {
      enabled: introEnabled,
      styleId: introStyleId,
      animation: introAnimation,
      title: (introTitle.trim() || clientName.trim() || project.name).slice(0, 80),
      subtitle: introSubtitle.trim().slice(0, 160),
      buttonLabel: (introButtonLabel.trim() || 'Découvrir').slice(0, 30),
      backgroundColor: colors.background,
      buttonColor: colors.btnRest,
      welcomeColor: introWelcomeColor(colors.accent, colors.background),
      logoShape: introLogoShape,
      logoDataUrl: logoUrl || undefined,
    };

    // Configuration du style de la barre (Module 7)
    const appliedBarStyle = buildBarStyle(colors, barLayout, project.barStyle);

    const visit: StudioProject = {
      ...project,
      mediaLibrary,
      preparationComplete: true,
      name: projectName.trim() || clientName.trim(),
      clientProfile,
      brandKit,
      introDesign: appliedIntro,
      introEnabled: appliedIntro.enabled,
      introDuration,
      bottomBar: newBottomBar.length > 0 ? newBottomBar : project.bottomBar,
      barStyle: appliedBarStyle,
      languages: selectedLanguages,
      vrEnabled: visitType === 'vr' || visitType === 'hybrid' || /immosphera/i.test((clientName + ' ' + projectName).normalize('NFD').replace(/[\u0300-\u036f]/g, '')),
      icons: iconsToAdd,
      buttonSets: buttonSetsToAdd,
    };

    await onApply(visit);
    onClose();
  };

  const close = () => { if (!creating) onClose(); };

  return (
    <div className="nv-ai-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className="nv-ai-modal" role="dialog" aria-modal="true" aria-label="NovaStudio AI">
        {/* Entête */}
        <header className="nv-ai-header">
          <div className="nv-ai-title-wrap">
            <div className="nv-ai-badge">
              <Sparkles size={16} />
              <span>NovaStudio AI</span>
            </div>
            <h2>Création intelligente de visite immersive 360°</h2>
          </div>
          <button className="nv-ai-close-btn" onClick={close} title="Fermer" aria-label="Fermer">
            <X size={18} />
          </button>
        </header>

        {/* Onglets d'étapes (Phases 1, 2 et 3) */}
        <nav className="nv-ai-tabs" aria-label="Étapes de création">
          <button
            type="button"
            className={`nv-ai-tab ${activeTab === 'info' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('info')}
          >
            <span className="nv-ai-tab-step">1</span>
            <span>Client & Analyse</span>
          </button>
          <button
            type="button"
            className={`nv-ai-tab ${activeTab === 'brand' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('brand')}
          >
            <span className="nv-ai-tab-step">2</span>
            <span>Charte & Couleurs</span>
          </button>
          <button
            type="button"
            className={`nv-ai-tab ${activeTab === 'icons' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('icons')}
          >
            <span className="nv-ai-tab-step">3</span>
            <span>Icônes & Boutons (3 états)</span>
          </button>
          <button
            type="button"
            className={`nv-ai-tab ${activeTab === 'intro' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('intro')}
          >
            <span className="nv-ai-tab-step">4</span>
            <span>Introduction personnalisée</span>
          </button>
          <button
            type="button"
            className={`nv-ai-tab ${activeTab === 'menu' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('menu')}
          >
            <span className="nv-ai-tab-step">5</span>
            <span>Interface & Menus automatiques</span>
          </button>
        </nav>

        {/* Corps de la modale */}
        <div className="nv-ai-body">
          {/* ONGLET 1 : Client & Analyse */}
          {activeTab === 'info' && (
            <div>
              <div className="nv-ai-grid">
              <div className="nv-ai-field">
                <label>
                  Nom commercial du client <span className="is-required">*</span>
                </label>
                <input
                  type="text"
                  className="nv-ai-input"
                  placeholder="Ex. Le Mas des Oliviers, Hôtel Spa Grand Large..."
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  autoFocus
                />
              </div>

              <div className="nv-ai-field">
                <label>Nom du projet / de la visite</label>
                <input
                  type="text"
                  className="nv-ai-input"
                  placeholder="Ex. Visite immersive 360°, Saison 2026..."
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                />
              </div>

              <div className="nv-ai-field">
                <label>Catégorie d'activité</label>
                <select
                  className="nv-ai-select"
                  value={activityCategory}
                  onChange={(e) => {
                    const cat = e.target.value as ActivityCategory;
                    setActivityCategory(cat);
                    const cfg = ACTIVITY_CATEGORIES.find((c) => c.id === cat);
                    if (cfg) {
                      setStyleId(cfg.defaultStyle);
                      setSeedColor(cfg.defaultSeed);
                      if (!detected && !logoUrl && manualColorKeys.size === 0) setColors(generateBrand(cfg.defaultSeed, cfg.defaultStyle));
                    }
                  }}
                >
                  {ACTIVITY_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="nv-ai-field">
                <label>Type de visite souhaité</label>
                <select
                  className="nv-ai-select"
                  value={visitType}
                  onChange={(e) => setVisitType(e.target.value as VisitType)}
                >
                  {VISIT_TYPES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label} — {t.description}
                    </option>
                  ))}
                </select>
              </div>

              <div className="nv-ai-field is-full">
                <label htmlFor="nv-ai-source-url">Lien public du client</label>
                <input
                  id="nv-ai-source-url"
                  type="url"
                  className="nv-ai-input"
                  placeholder="Site web, Facebook, Instagram…"
                  value={sourceUrl}
                  disabled={analyzing}
                  onChange={(e) => setSourceUrl(e.target.value)}
                />
                <label htmlFor="nv-ai-source-html">Fichier HTML</label>
                <input
                  key={htmlInputKey}
                  id="nv-ai-source-html"
                  type="file"
                  accept=".html,.htm,text/html"
                  disabled={analyzing}
                  className="nv-ai-input"
                  onChange={(e) => setHtmlFile(e.target.files?.[0] ?? null)}
                />
                {htmlFile && <>
                  <small>Indique l’adresse d’origine de la page si le fichier contient des liens relatifs.</small>
                  <button type="button" className="nv-ai-btn-ghost" disabled={analyzing} onClick={() => {
                    setHtmlFile(null);
                    setHtmlInputKey(key => key + 1);
                  }}>Retirer le fichier HTML</button>
                </>}
                <button
                  type="button"
                  className="nv-ai-btn-primary"
                  disabled={analyzing || (!sourceUrl.trim() && !htmlFile)}
                  onClick={runSourceAnalysis}
                >
                  <Sparkles size={16} />
                  {analyzing ? 'Import en cours…' : 'Importer depuis le site'}
                </button>
              </div>

              {analysisError && (
                <div className="nv-ai-alert nv-ai-alert-error is-full">
                  <AlertTriangle size={16} />
                  <span>{analysisError}</span>
                </div>
              )}

              {detected && (
                <div className="nv-ai-alert nv-ai-alert-success is-full">
                  <CheckCircle2 size={16} />
                  <div>
                    <strong>Informations et médias détectés</strong>
                    <ul>
                      <li>{selectedPhotos.length} / {sourcePhotos.length} photo(s) retenue(s)</li>
                      <li>{detected.logoUrls.length} logo(s)</li>
                      <li>{detected.videoUrls?.length ?? 0} vidéo(s)</li>
                    </ul>
                    <div style={{fontSize: '0.82rem', marginTop: '0.25rem'}}>
                      {(detected.services?.length ?? 0) > 0 && (
                        <span>Prestations identifiées : {(detected.services ?? []).slice(0, 4).join(', ')}. </span>
                      )}
                      {detected.notes && detected.notes.length > 0 && (
                        <span>{detected.notes[0]}</span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {detected && (
                <div className="nv-ai-field is-full nv-ai-source-review">
                  <label htmlFor="nv-ai-source-description">Description pour le point Informations</label>
                  <textarea id="nv-ai-source-description" className="nv-ai-input" rows={3}
                    value={sourceDescription} onChange={(e) => setSourceDescription(e.target.value)} />
                  <small>Vérifie les informations récupérées. Rien n’est publié depuis cet écran.</small>
                  {detected.colors.length > 0 && (
                    <small>Couleurs détectées : {detected.colors.slice(0, 6).join(', ')}</small>
                  )}
                  {detected.fonts.length > 0 && (
                    <small>Polices détectées : {detected.fonts.join(', ')}</small>
                  )}
                  {sourcePhotos.length > 0 && (
                    <fieldset>
                      <legend>Photos de la galerie</legend>
                      <small>Décoche les photos à exclure. Garde uniquement celles que tu peux réutiliser.</small>
                      <div className="nv-ai-source-photos">
                        {sourcePhotos.map((url, index) => (
                          <label key={url} className="nv-ai-source-photo">
                            <img src={url} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" />
                            <span>
                              <input type="checkbox" checked={!excludedPhotos.has(url)}
                                onChange={() => toggleSourcePhoto(url)} />
                              Photo {index + 1}
                            </span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  )}
                </div>
              )}

              <div className="nv-ai-field is-full">
                <label>Logo du client</label>
                <div className="nv-ai-logo-row">
                  {logoUrl ? (
                    <div className="nv-ai-logo-preview">
                      <img src={logoUrl} alt="Logo client" />
                      <button
                        type="button"
                        className="nv-ai-btn-remove"
                        onClick={() => {
                          setLogoUrl('');
                          setLogoColors(null);
                        }}
                      >
                        Retirer
                      </button>
                    </div>
                  ) : (
                    <label className="nv-ai-upload-btn">
                      <Upload size={16} />
                      <span>Importer un fichier logo (PNG, JPG, SVG)</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/svg+xml,image/webp"
                        style={{display: 'none'}}
                        onChange={handleLogoUpload}
                      />
                    </label>
                  )}
                  {logoColors && (
                    <span className="nv-ai-extracted-chip">
                      Couleurs du logo :{' '}
                      <span className="nv-ai-swatch" style={{background: logoColors.primary}} />
                      {logoColors.primary} ·{' '}
                      <span className="nv-ai-swatch" style={{background: logoColors.accent}} />
                      {logoColors.accent}
                    </span>
                  )}
                </div>
              </div>

              <div className="nv-ai-field">
                <label>
                  <Building2 size={14} style={{display: 'inline', marginRight: 4}} />
                  Adresse postale
                </label>
                <input
                  type="text"
                  className="nv-ai-input"
                  placeholder="Ex. 12 avenue de la Plage"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>

              <div className="nv-ai-field">
                <label>Ville & Code postal</label>
                <input
                  type="text"
                  className="nv-ai-input"
                  placeholder="Ex. 13260 Cassis"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                />
              </div>

              <div className="nv-ai-field">
                <label>
                  <Phone size={14} style={{display: 'inline', marginRight: 4}} />
                  Téléphone
                </label>
                <input
                  type="tel"
                  className="nv-ai-input"
                  placeholder="Ex. +33 4 42 01 02 03"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>

              <div className="nv-ai-field">
                <label>
                  <Mail size={14} style={{display: 'inline', marginRight: 4}} />
                  Adresse e-mail
                </label>
                <input
                  type="email"
                  className="nv-ai-input"
                  placeholder="contact@etablissement.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="nv-ai-field is-full">
                <label>
                  <Calendar size={14} style={{display: 'inline', marginRight: 4}} />
                  Lien direct de réservation en ligne (optionnel)
                </label>
                <input
                  type="url"
                  className="nv-ai-input"
                  placeholder="https://booking.com/... ou https://etablissement.com/reserver"
                  value={bookingUrl}
                  onChange={(e) => setBookingUrl(e.target.value)}
                />
              </div>

              <div className="nv-ai-field is-full">
                <label>Langues souhaitées pour la visite</label>
                <div className="nv-ai-languages-selector">
                  {STUDIO_LANGUAGES.map((lang) => (
                    <button
                      key={lang.code}
                      type="button"
                      className={`nv-ai-lang-chip ${selectedLanguages.includes(lang.code) ? 'is-selected' : ''}`}
                      onClick={() => toggleLanguage(lang.code)}
                    >
                      <span className="nv-ai-lang-flag">{lang.flag}</span>
                      <span>{lang.name}</span>
                      {selectedLanguages.includes(lang.code) && <Check size={14} />}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
          )}

          {/* ONGLET 2 : Charte & Couleurs */}
          {activeTab === 'brand' && (
            <div className="nv-ai-brand-section">
              <section className="nv-ai-brand-presentations" aria-labelledby="nv-brand-presentations-title">
                <h3 id="nv-brand-presentations-title">Une charte, cinq présentations</h3>
                <p>Mêmes logo, contenus et couleurs repérées : seules la composition et la forme des boutons changent.</p>
                {comparisonColors.length > 0 ? (
                  <div className="nv-ai-brand-source-colors">
                    <small>{reviewedColors.length > 0 ? 'Couleurs saisies et repérées, à vérifier' : 'Couleurs relevées dans le logo ou le site, à vérifier'}</small>
                    {comparisonColors.map(color => <span key={color}><i style={{background: color}} />{color}</span>)}
                  </div>
                ) : <p>Aucune couleur de marque détectée. Compare les mises en page en neutre, puis saisis les couleurs officielles ci-dessous.</p>}
                <div className="nv-ai-brand-present-grid">
                  {BRAND_PRESENTATIONS.map(variant => (
                    <button key={variant.id} type="button" aria-pressed={presentationId === variant.id}
                      className="nv-ai-brand-present-card" onClick={() => applyBrandPresentation(variant)}>
                      <div className={'nv-ai-brand-mock is-' + variant.id}
                        style={{'--nv-brand-ink': previewAccent, '--nv-brand-on': readableOn(previewAccent)} as React.CSSProperties}>
                        <span className="nv-ai-brand-mock-logo">{logoUrl ? <img src={logoUrl} alt="Logo original" loading="lazy" referrerPolicy="no-referrer" /> : 'Logo non fourni'}</span>
                        <span className="nv-ai-brand-mock-photo">{previewPhoto ? <img src={previewPhoto} alt="" loading="lazy" referrerPolicy="no-referrer" /> : 'Photo à ajouter'}</span>
                        <span className="nv-ai-brand-mock-title">{clientName || 'Nom de l’établissement'}</span>
                        <span className="nv-ai-brand-mock-cta">{introButtonLabel || 'Découvrir'}</span>
                        <span className="nv-ai-brand-mock-menu"><span>Informations</span><span>Galerie photos</span></span>
                      </div>
                      <strong>{variant.label}</strong>
                      <small>{variant.detail}</small>
                      {presentationId === variant.id && <span className="nv-ai-brand-present-chosen">Sélectionnée</span>}
                    </button>
                  ))}
                </div>
                <small>Le choix règle l’introduction, la forme des icônes et le style de la barre. Il ne modifie ni le logo, ni les couleurs, ni les textes. Les réglages restent modifiables dans les étapes suivantes.</small>
                {comparisonColors.length > 0 && <small>Les neutres servent uniquement à la lisibilité et ne font pas partie des couleurs relevées.</small>}
              </section>

              {!detected && !logoUrl && comparisonColors.length === 0 && (
                <details className="nv-ai-brand-generic">
                  <summary>Styles génériques (sans charte client)</summary>
                  <div className="nv-ai-styles-grid">
                    {STYLES.map(st => <button key={st.id} type="button"
                      className={`nv-ai-style-card ${styleId === st.id ? 'is-active' : ''}`}
                      onClick={() => handleStyleChange(st.id)}>{st.label}</button>)}
                  </div>
                </details>
              )}

              <label style={{fontSize: '0.85rem', fontWeight: 600, color: '#cbd5e1', display: 'block', marginTop: '1.25rem', marginBottom: '0.5rem'}}>
                Couleurs de la visite (modifiables) :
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
                    <h3 style={{color: colors.text}}>{clientName || 'Nom de votre établissement'}</h3>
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
          {activeTab === 'icons' && (
            <div>
              <p className="nv-ai-extracted-chip">{logoColors ? 'Palette des boutons issue du logo client' : 'Palette des boutons : importe le logo dans Client & Analyse pour reprendre ses couleurs.'}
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
                    Générez une icône vectorielle sur mesure avec ses 3 états coordonnés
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
          {activeTab === 'intro' && (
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
                  <div className="nv-ai-intro-grid">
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
                          max={15}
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
                          placeholder={clientName || 'Nom de votre établissement'}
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
                          placeholder="Bienvenue dans votre visite immersive 360°"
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
                  </div>
                </>
              )}
            </div>
          )}

          {/* ONGLET 5 : Interface & Menus automatiques (Module 7) */}
          {activeTab === 'menu' && (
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
                  onChange={event=>{setPickedMenuSector(event.target.value as MenuSector|'custom');setSelectedMenuKeys(null);setMenuCustomTitles({});}}>
                  <option value="custom">Autre secteur · menu personnalisé</option>
                  <option value="restaurant">Se restaurer</option>
                  <option value="hebergement">Hébergement</option>
                </select>
                {sectorSelected&&<>
                  <p>Les cinq boutons s’affichent dans l’ordre ci-dessous. Tu peux compléter les liens et le numéro maintenant ou dans l’éditeur.</p>
                  <label htmlFor="nv-ai-sector-link">{sector==='restaurant'?'Lien de la carte':'Lien de réservation'}</label>
                  <input id="nv-ai-sector-link" className="nv-ai-input" type="url" placeholder="https://…" value={sector==='restaurant'?menuUrl:bookingUrl}
                    onChange={event=>sector==='restaurant'?setMenuUrl(event.target.value):setBookingUrl(event.target.value)}/>
                  <label htmlFor="nv-ai-sector-phone">Numéro pour le bouton Appel</label>
                  <input id="nv-ai-sector-phone" className="nv-ai-input" type="tel" value={phone} onChange={event=>setPhone(event.target.value)}/>
                </>}
              </div>

              {/* Aperçu en direct de la barre de navigation */}
              <div>
                <label style={{fontSize: '0.85rem', fontWeight: 600, color: '#cbd5e1', display: 'block', marginBottom: '0.5rem'}}>
                  Aperçu en direct de votre barre de visite immersive :
                </label>
                <div className="nv-ai-live-bar-preview">
                  <div
                    className="nv-ai-simulated-bar"
                    style={{
                      backgroundColor: colors.background,
                      borderColor: colors.border,
                      borderWidth: barLayout === 'minimal' ? 1 : 2,
                      borderStyle: 'solid',
                      borderRadius: barLayout === 'floating' ? 80 : barLayout === 'minimal' ? 24 : 60,
                      color: colors.text,
                    }}
                  >
                    {menuProposals.filter((p) => selectedMenuKeys.has(p.key)).map((proposal) => {
                      const spec = allIconSpecs.find((s) => s.key === proposal.iconKey) || allIconSpecs[0];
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
                            {menuCustomTitles[proposal.key] || proposal.title}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Liste des boutons intelligents proposés */}
              <div>
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem'}}>
                  <label style={{fontSize: '0.85rem', fontWeight: 600, color: '#cbd5e1'}}>
                    {sectorSelected?'Les cinq boutons du secteur :':'Boutons intelligents recommandés par l’IA (cochez et personnalisez) :'}
                  </label>
                  {!sectorSelected&&<div className="nv-ai-proposals-actions">
                    <button
                      type="button"
                      className="nv-ai-pill-btn"
                      onClick={() => setSelectedMenuKeys(new Set(menuProposals.map((p) => p.key)))}
                    >
                      Tout cocher
                    </button>
                    <button
                      type="button"
                      className="nv-ai-pill-btn"
                      onClick={() => setSelectedMenuKeys(null)}
                    >
                      Recommandés uniquement
                    </button>
                  </div>}
                </div>

                <div className="nv-ai-proposals-list">
                  {menuProposals.map((prop) => {
                    const isSelected = selectedMenuKeys.has(prop.key);
                    const spec = allIconSpecs.find((s) => s.key === prop.iconKey) || allIconSpecs[0];
                    const svgCode = iconSvg(spec, iconColors, iconShape, isSelected ? 'hover' : 'normal');
                    const svgUri = `data:image/svg+xml;utf8,${encodeURIComponent(svgCode)}`;

                    return (
                      <div
                        key={prop.key}
                        className={`nv-ai-proposal-row ${isSelected ? 'is-selected' : ''}`}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          disabled={sectorSelected}
                          aria-label={prop.title}
                          onChange={() => toggleMenuProposal(prop.key)}
                          style={{accentColor: '#38bdf8', width: 18, height: 18, cursor: 'pointer', flexShrink: 0}}
                        />
                        <div className="nv-ai-proposal-icon">
                          <img
                            src={svgUri}
                            alt={prop.title}
                            style={{width: 40, height: 40, maxWidth: 40, maxHeight: 40, objectFit: 'contain', display: 'block'}}
                          />
                        </div>
                        <div className="nv-ai-proposal-info">
                          <div className="nv-ai-proposal-info-top">
                            <input
                              type="text"
                              className="nv-ai-proposal-input"
                              value={menuCustomTitles[prop.key] ?? prop.title}
                              onChange={(e) => {
                                const val = e.target.value;
                                setMenuCustomTitles((prev) => ({...prev, [prop.key]: val}));
                              }}
                            />
                            {prop.recommended && (
                              <span className="nv-ai-proposal-badge is-rec">Recommandé</span>
                            )}
                            <span className="nv-ai-proposal-badge">
                              {prop.type === 'lien' ? 'Lien externe' : prop.type === 'photos' || prop.type === 'gallery' ? 'Galerie' : prop.type === 'plan' ? 'Plan interactif' : 'Information'}
                            </span>
                          </div>
                          <span className="nv-ai-proposal-desc">{prop.description}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Pied de page d'action multi-étapes */}
        <footer className="nv-ai-footer">
          <div className="nv-ai-footer-left">
            <span>NovaStudio AI · Assistant global</span>
            {hasContrastError && <span style={{color: '#f43f5e'}}> · ⚠️ Contrastes WCAG à surveiller</span>}
            {appliedPack && <span style={{color: '#34d399'}}> · ✓ Packs 3 états prêts</span>}
            {selectedMenuKeys.size > 0 && <span style={{color: '#38bdf8'}}> · {selectedMenuKeys.size} boutons actifs</span>}
          </div>
          <div className="nv-ai-footer-right">
            {activeTab === 'info' && (
              <>
                <button type="button" className="nv-ai-btn-ghost" onClick={close}>
                  Annuler
                </button>
                <button
                  type="button"
                  className="nv-ai-btn-primary"
                  disabled={analyzing}
                  onClick={() => {
                    if (!clientName.trim()) {
                      setAnalysisError('Renseigne le nom commercial du client avant de continuer.');
                      return;
                    }
                    setAnalysisError('');
                    setActiveTab('brand');
                  }}
                >
                  <span>Continuer vers la Charte</span>
                  <ArrowRight size={16} style={{display: 'inline', marginLeft: 4}} />
                </button>
              </>
            )}

            {activeTab === 'brand' && (
              <>
                <button type="button" className="nv-ai-btn-ghost" onClick={() => setActiveTab('info')}>
                  <ArrowLeft size={16} style={{display: 'inline', marginRight: 4}} />
                  Précédent
                </button>
                <button
                  type="button"
                  className="nv-ai-btn-primary"
                  onClick={() => setActiveTab('icons')}
                >
                  <span>Continuer vers les Icônes</span>
                  <ArrowRight size={16} style={{display: 'inline', marginLeft: 4}} />
                </button>
              </>
            )}

            {activeTab === 'icons' && (
              <>
                <button type="button" className="nv-ai-btn-ghost" onClick={() => setActiveTab('brand')}>
                  <ArrowLeft size={16} style={{display: 'inline', marginRight: 4}} />
                  Précédent
                </button>
                <button
                  type="button"
                  className="nv-ai-btn-primary"
                  onClick={() => setActiveTab('intro')}
                >
                  <span>Continuer vers l'Introduction</span>
                  <ArrowRight size={16} style={{display: 'inline', marginLeft: 4}} />
                </button>
              </>
            )}

            {activeTab === 'intro' && (
              <>
                <button type="button" className="nv-ai-btn-ghost" onClick={() => setActiveTab('icons')}>
                  <ArrowLeft size={16} style={{display: 'inline', marginRight: 4}} />
                  Précédent
                </button>
                <button
                  type="button"
                  className="nv-ai-btn-primary"
                  onClick={() => setActiveTab('menu')}
                >
                  <span>Continuer vers les Menus</span>
                  <ArrowRight size={16} style={{display: 'inline', marginLeft: 4}} />
                </button>
              </>
            )}

            {activeTab === 'menu' && (
              <>
                <button type="button" className="nv-ai-btn-ghost" onClick={() => setActiveTab('intro')}>
                  <ArrowLeft size={16} style={{display: 'inline', marginRight: 4}} />
                  Précédent
                </button>
                <button
                  type="button"
                  className="nv-ai-btn-primary"
                  onClick={handleApply}
                  disabled={creating || analyzing}
                >
                  <Sparkles size={16} />
                  <span>{creating ? 'Création en cours…' : 'Créer la nouvelle visite'}</span>
                </button>
              </>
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
              animation: introAnimation,
              title: introTitle.trim() || clientName.trim() || 'Établissement',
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
