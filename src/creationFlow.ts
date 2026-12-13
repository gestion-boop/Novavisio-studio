import type {BottomBarItem} from './storage';

/**
 * Flux de création Novastudio en 8 étapes (modèle validé par Sylvain le 2026-12-12).
 * Logique pure : étapes, skins, bibliothèque de boutons propre (action / pictogramme /
 * jeu d'icônes), versions d'intro iris et règles d'import. L'ancienne bibliothèque
 * d'icônes reste accessible à côté, sans toucher aux projets existants.
 */

export const CREATION_STEPS = [
  {n: 1, label: 'Départ'},
  {n: 2, label: 'Analyse'},
  {n: 3, label: 'Skin'},
  {n: 4, label: 'Panoramas'},
  {n: 5, label: 'Photos'},
  {n: 6, label: 'Plans'},
  {n: 7, label: 'Musique'},
  {n: 8, label: 'Récapitulatif'},
] as const;
export type CreationStep = typeof CREATION_STEPS[number]['n'];

/** Volume de la musique de visite : toujours 50 %, non réglable (règle Sylvain). */
export const CREATION_MUSIC_VOLUME = 50;

/**
 * Sélecteurs de fichier natifs : types acceptés par étape.
 * Panoramas / photos / plans acceptent aussi les archives .zip telles
 * qu'exportées de Giraffe360 : elles sont décompressées dans le navigateur,
 * sans que l'utilisateur ait à les ouvrir sur son ordinateur.
 */
const CREATION_IMAGE_OR_ZIP_ACCEPT = 'image/jpeg,image/png,image/webp,.zip,application/zip,application/x-zip-compressed';
export const CREATION_FILE_ACCEPT = {
  panorama: CREATION_IMAGE_OR_ZIP_ACCEPT,
  photo: CREATION_IMAGE_OR_ZIP_ACCEPT,
  plan: CREATION_IMAGE_OR_ZIP_ACCEPT,
  music: 'audio/mpeg,audio/mp3,audio/ogg,audio/wav,audio/webm,audio/mp4,.mp3,.ogg,.wav,.m4a',
  introBackground: 'image/jpeg,image/png,image/webp',
} as const;

/** Vrai si le fichier déposé est une archive .zip (export Giraffe360). */
export function isZipFile(fileName: string, fileType = ''): boolean {
  return /\.zip$/i.test(fileName.trim())
    || fileType === 'application/zip'
    || fileType === 'application/x-zip-compressed';
}

const ZIP_IMAGE_EXT = /\.(?:jpe?g|png|webp)$/i;

/**
 * Images à garder dans une archive .zip, triées par nom (ordre naturel :
 * PAN002 avant PAN010). Dossiers, __MACOSX et fichiers cachés écartés.
 * Plans Giraffe : quand des plans par étage existent (…-FLOOR00.png,
 * …-FLOOR01.png…), le fichier combiné qui réunit tous les étages sur une
 * même image (…-BUILD01.png, préfixe des plans par étage) est écarté.
 */
export function selectZipImagePaths(paths: string[], kind: 'panorama' | 'photo' | 'plan'): string[] {
  const images = paths.filter(path => {
    const base = path.split('/').pop() ?? '';
    return base !== '' && !base.startsWith('.')
      && !path.split('/').includes('__MACOSX')
      && ZIP_IMAGE_EXT.test(base);
  });
  let kept = images;
  if (kind === 'plan') {
    const stem = (path: string) => (path.split('/').pop() ?? '').replace(/\.[^.]+$/, '');
    const floorStems = images.map(stem).filter(name => /FLOOR\d+/i.test(name));
    if (floorStems.length) {
      kept = images.filter(path => {
        const name = stem(path);
        if (/FLOOR\d+/i.test(name)) return true;
        // Combiné : son nom est le préfixe d'un plan par étage
        // (BUILD01 face à BUILD01-FLOOR00) ; un autre plan est gardé.
        return !floorStems.some(floor => floor.startsWith(name) && floor.length > name.length);
      });
    }
  }
  return [...kept].sort((a, b) => a.localeCompare(b, 'fr', {numeric: true, sensitivity: 'base'}));
}

/** Nom lisible d'un fichier importé : sans extension, tirets/underscores en espaces. */
export type GiraffeMediaKind = 'panorama' | 'photo' | 'plan';

/**
 * Tri automatique d'un export Giraffe360 déposé en une seule fois
 * (les 3 zip panoramas + photos + plans, ou un zip unique) :
 * …-PAN001.jpg = panorama, …-STILL001.jpg = photo,
 * …-FLOOR00.png / …-BUILD01.png = plan. Les noms d'archives
 * Giraffe (…_panoramas.zip, …_photos.zip, …_floor_plans_png.zip)
 * sont reconnus aussi. null = non reconnu, à déposer dans le
 * bouton dédié.
 */
export function classifyGiraffeMedia(fileName: string): GiraffeMediaKind | null {
  const base = (fileName.split('/').pop() ?? '').toLowerCase();
  if (/[-_]pan\d+\./.test(base) || /panorama/.test(base)) return 'panorama';
  if (/[-_]still\d+\./.test(base) || /photos?\.zip$/.test(base) || /[-_]photos?[-_.]/.test(base)) return 'photo';
  if (/floor\d+/.test(base) || /[-_]build\d+\./.test(base) || /floor[_-]?plans?/.test(base) || /[-_]plans?[-_.]/.test(base)) return 'plan';
  return null;
}

/** Clé de reprise : même nom + même taille = déjà importé, on saute. */
export const mediaSourceKey = (name: string, size: number): string =>
  name.toLowerCase() + ':' + size;

/**
 * Traitement parallèle borné, ordre d'origine conservé : la
 * décompression et la conversion des panoramas Giraffe (15-30 Mo
 * pièce) se font à plusieurs en même temps au lieu d'une par une,
 * sans saturer la mémoire du navigateur.
 */
export async function mapWithConcurrency<T, R>(
  items: T[], limit: number,
  fn: (item: T, index: number) => Promise<R>,
  onDone?: (done: number, total: number) => void,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0, done = 0;
  const workers = Array.from({length: Math.max(1, Math.min(limit, items.length))}, async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await fn(items[index], index);
      onDone?.(++done, items.length);
    }
  });
  await Promise.all(workers);
  return results;
}

export function creationFileLabel(fileName: string): string {
  const base = fileName.replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[-_]+/g, ' ').trim();
  return (base || 'Sans nom').slice(0, 80);
}

// ---------------------------------------------------------------------------
// Nom du client : jamais une URL. Un nom candidat qui ressemble à un lien ou
// à un domaine est rejeté ; repli sur le titre nettoyé ou le domaine segmenté
// (grilllounge.fr -> « Grill Lounge »). Les paramètres de suivi publicitaire
// sont retirés des URL affichées et stockées.
// ---------------------------------------------------------------------------
const TRACKING_PARAM = /^(?:utm_\w+|gad_source|gad_campaignid|gclid|dclid|gbraid|wbraid|fbclid|msclkid|yclid|_ga|_gl|mc_cid|mc_eid)$/i;

/** Retire les paramètres de suivi (utm, gclid, gad…) d'une URL affichée/stockée. */
export function cleanTrackingUrl(raw: string): string {
  const value = String(raw || '').trim();
  if (!value) return '';
  try {
    const url = new URL(/^https?:\/\//i.test(value) ? value : 'https://' + value);
    for (const key of [...url.searchParams.keys()]) if (TRACKING_PARAM.test(key)) url.searchParams.delete(key);
    url.hash = '';
    return url.href;
  } catch { return value; }
}

/** Vrai si la chaîne ressemble à une URL ou à un domaine nu, pas à un nom. */
export function looksLikeUrlOrDomain(value: string): boolean {
  const v = String(value || '').trim();
  if (!v) return false;
  if (/^https?:\/\//i.test(v) || /^www\./i.test(v)) return true;
  if (/[?#]/.test(v) && /\./.test(v)) return true;
  // Domaine nu : un seul « mot » avec un point et une extension connue.
  if (!/\s/.test(v) && /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(v)
    && /\.(?:fr|com|net|org|eu|be|ch|lu|es|it|de|nl|co|io|site|online|restaurant|hotel)$/i.test(v)) return true;
  return false;
}

const DOMAIN_WORDS = ['grill', 'lounge', 'restaurant', 'hotel', 'cafe', 'bar', 'brasserie', 'bistrot',
  'pizza', 'sushi', 'burger', 'maison', 'chateau', 'domaine', 'camping', 'spa', 'salon', 'studio',
  'agence', 'immo', 'tour', 'visite', 'chez', 'le', 'la', 'les', 'du', 'des', 'au', 'aux', 'et'];

/** Segmente un nom de domaine composé : grilllounge -> Grill Lounge. */
export function segmentDomainName(hostname: string): string {
  const base = String(hostname || '').toLowerCase().replace(/^www\./, '').split('.')[0].replace(/[^a-z0-9-]/g, '');
  if (!base) return '';
  const parts = base.split('-').filter(Boolean);
  const words: string[] = [];
  for (const part of parts) {
    let rest = part;
    while (rest.length > 3) {
      const word = DOMAIN_WORDS.find(w => rest.startsWith(w) && rest.length > w.length);
      if (!word) break;
      words.push(word); rest = rest.slice(word.length);
    }
    if (rest) words.push(rest);
  }
  return words.map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ').slice(0, 80);
}

/** Nom propre depuis un candidat et/ou l'URL du site ; '' si rien d'utilisable. */
export function cleanClientName(candidate?: string | null, siteUrl?: string | null): string {
  const raw = String(candidate || '').replace(/\s+/g, ' ').trim();
  if (raw && !looksLikeUrlOrDomain(raw)) {
    // Titre de page « Grill Lounge - Steakhouse & Grillades à Narbonne » : garder la tête,
    // sans tronquer un vrai nom composé (« Maison Saint Crescent - 2* Guide Michelin »).
    const parts = raw.split(/\s*(?:·|\|)\s*|\s+[-–—]\s+/);
    const tail = parts.slice(1).join(' ');
    const lead = parts[0].trim();
    const name = lead && tail && /(steakhouse|grillades?|restaurant|bistrot|brasserie|hôtel|hotel|camping|spa|à\s+[A-ZÀ-Þ])/i.test(tail)
      && !looksLikeUrlOrDomain(lead) ? lead : raw;
    if (name && !looksLikeUrlOrDomain(name)) return name.slice(0, 120);
  }
  const fromCandidate = looksLikeUrlOrDomain(raw) ? raw : '';
  for (const source of [fromCandidate, String(siteUrl || '')]) {
    if (!source) continue;
    try {
      const url = new URL(/^https?:\/\//i.test(source) ? source : 'https://' + source);
      const segmented = segmentDomainName(url.hostname);
      if (segmented) return segmented;
    } catch { /* source illisible */ }
  }
  return '';
}

// ---------------------------------------------------------------------------
// Introduction iris : 3 versions verrouillées, iris NovaTour constant.
// ---------------------------------------------------------------------------
export type IntroVersion = 1 | 2 | 3;
export const INTRO_VERSIONS: ReadonlyArray<{id: IntroVersion; label: string; description: string}> = [
  {id: 1, label: 'Version 1 · Badge rond', description: 'Badge rond centré sur fond crème, signature en bas.'},
  {id: 2, label: 'Version 2 · Photo plein écran', description: 'Photo du lieu plein écran voilée, nom et signature lisibles.'},
  {id: 3, label: 'Version 3 · Éditoriale', description: 'Grand nom typographique sur fond crème beige.'},
];
/** Couleurs NovaTour de l'iris (signature de marque, relevées sur le logo officiel). */
export const IRIS_NOVATOUR = {turquoise: '#208090', blue: '#305090', petrol: '#005060', gold: '#f2c272', bronze: '#8f6216'} as const;
export const INTRO_SIGNATURE = 'Visite immersive by NovaVisio';

// ---------------------------------------------------------------------------
// Skins du flux de création.
// ---------------------------------------------------------------------------
export type CreationSkinId = 'restaurant' | 'immosphera' | 'camping' | 'commerce' | 'airbnb' | 'professionnel' | 'tourisme';
export type SkinColors = {background: string; outline: string; button: string; icon: string};
export type CreationSkin = {
  id: CreationSkinId;
  name: string;
  available: boolean;
  /** Immosphera garde exactement ses couleurs : jamais adaptées à la charte. */
  fixedColors: boolean;
  colors: SkinColors;
  description: string;
};
export const CREATION_SKINS: ReadonlyArray<CreationSkin> = [
  {
    id: 'restaurant', name: 'Restaurant', available: true, fixedColors: false,
    colors: {background: '#f7f2e9', outline: '#b08d57', button: '#5d131a', icon: '#f4d69a'},
    description: 'Carte · Photos · Espaces au centre · Réserver (ou Appeler) · Informations. Couleurs adaptables à la charte.',
  },
  {
    id: 'immosphera', name: 'Immosphera', available: true, fixedColors: true,
    colors: {background: '#f8f2e4', outline: '#d9c69c', button: '#171717', icon: '#e9b558'},
    description: 'Barre pilule crème, 4 boutons ronds noirs glossy : Photos · Espaces · Appeler · Informations (vitrine agent). Couleurs fixes, jamais adaptées.',
  },
  {
    id: 'camping', name: 'Camping', available: true, fixedColors: false,
    colors: {background: '#eef6f2', outline: '#b7d3c5', button: '#2f7fb8', icon: '#dff5e3'},
    description: 'Structure type Figuerota, couleurs de la charte du client, modifiables.',
  },
  {id: 'commerce', name: 'Commerce', available: false, fixedColors: false, colors: {background: '#f7f2e9', outline: '#b08d57', button: '#334155', icon: '#ffffff'}, description: 'À venir.'},
  {id: 'airbnb', name: 'Airbnb', available: false, fixedColors: false, colors: {background: '#fff7f5', outline: '#f0c6bd', button: '#c94f42', icon: '#ffffff'}, description: 'À venir.'},
  {id: 'professionnel', name: 'Professionnel', available: false, fixedColors: false, colors: {background: '#eef2f7', outline: '#b9c6d6', button: '#224a95', icon: '#ffffff'}, description: 'À venir.'},
  {id: 'tourisme', name: 'Tourisme', available: false, fixedColors: false, colors: {background: '#f3ead9', outline: '#c9b18a', button: '#6b4a2f', icon: '#f7f2e9'}, description: 'À venir.'},
];
export const creationSkin = (id: CreationSkinId): CreationSkin =>
  CREATION_SKINS.find(skin => skin.id === id) ?? CREATION_SKINS[0];

/**
 * Bien Immosphera raccroché au parcours unifié (Sylvain, 2026-12-12) :
 * depuis l'étape Départ de l'assistant, on ajoute un bien à Immosphera et on
 * continue directement les étapes, sans analyse ni recherche de site.
 * Client = Immosphera, catégorie Immobilier, skin Immosphera (couleurs
 * fixes), visite mixte avec casque VR. Le nom du bien devient le nom du
 * projet ; à défaut, un libellé propre à renommer dans la fiche.
 */
export const IMMOSPHERA_CLIENT_NAME = 'Immosphera';

/**
 * Règle de nommage Immosphera (Sylvain, 2026-12-13) : le nom du projet,
 * tout en haut, est toujours « Mandat » + numéro. Le numéro est extrait du
 * titre Giraffe quand il existe (« 251 quarante » → « Mandat 251 40 »,
 * « Mandat 265 » → « Mandat 265 ») ; sans numéro, « Mandat XXX », à
 * renommer ensuite (champ éditable au récapitulatif).
 */
const FRENCH_NUMBER_WORDS: Record<string, number> = {
  zero: 0, un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6,
  sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, treize: 13,
  quatorze: 14, quinze: 15, seize: 16, vingt: 20, trente: 30, quarante: 40,
  cinquante: 50, soixante: 60, septante: 70, huitante: 80, octante: 80,
  nonante: 90, cent: 100, cents: 100,
};
export function immospheraMandatName(title?: string | null): string {
  const raw = String(title || '').trim().slice(0, 150);
  const flat = raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const parts: string[] = [];
  for (const token of flat.split(/[^a-z0-9]+/).filter(Boolean)) {
    if (/^\d+$/.test(token)) { parts.push(token); continue; }
    if (token in FRENCH_NUMBER_WORDS) { parts.push(String(FRENCH_NUMBER_WORDS[token])); continue; }
    if (token === 'mandat' || token === 'et') continue;
    if (parts.length) break;
  }
  return parts.length ? 'Mandat ' + parts.join(' ') : 'Mandat XXX';
}

export function immospheraPropertyPreset(propertyName?: string): {
  clientName: string; projectName: string; category: 'immobilier';
  visitType: 'hybrid'; skinId: CreationSkinId;
} {
  const name = String(propertyName || '').trim().slice(0, 150);
  return {
    clientName: IMMOSPHERA_CLIENT_NAME,
    projectName: immospheraMandatName(name),
    category: 'immobilier',
    visitType: 'hybrid',
    skinId: 'immosphera',
  };
}
/** Agents Immosphera et leur vitrine : choisir le prénom au récapitulatif
 * remplit le bouton Appeler et le point Information (vitrine agent). */
export type ImmospheraAgent = {key: string; firstName: string; name: string; phone: string; vitrineUrl: string};
export const IMMOSPHERA_AGENTS: ReadonlyArray<ImmospheraAgent> = [
  {key: 'christophe', firstName: 'Christophe', name: 'Christophe Hirsch', phone: '06 13 91 22 66', vitrineUrl: 'https://novavisio-studio.vercel.app/immosphera-vitrine-christophe'},
  {key: 'isabelle', firstName: 'Isabelle', name: 'Isabelle Gensonnie', phone: '06 07 19 46 09', vitrineUrl: 'https://novavisio-studio.vercel.app/immosphera-vitrine-isabelle'},
  {key: 'karine', firstName: 'Karine', name: 'Karine Brebion', phone: '06 24 63 26 46', vitrineUrl: 'https://novavisio-studio.vercel.app/immosphera-vitrine-karine'},
  {key: 'laetitia', firstName: 'Laetitia', name: 'Laetitia Pioche', phone: '07 88 37 73 92', vitrineUrl: 'https://novavisio-studio.vercel.app/immosphera-vitrine-laetitia'},
  {key: 'pauline', firstName: 'Pauline', name: 'Pauline Segura', phone: '07 62 34 10 78', vitrineUrl: 'https://novavisio-studio.vercel.app/immosphera-vitrine-pauline'},
];
export const immospheraAgent = (key?: string | null): ImmospheraAgent | null =>
  IMMOSPHERA_AGENTS.find(a => a.key === key) ?? null;

/** Vrai si ce nom désigne le client Immosphera (accents/casse ignorés). */
export const isImmospheraClientName = (value?: string | null): boolean =>
  String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().includes('immosphera');

/** Boutons par défaut d'un skin. Immosphera : 4 boutons (consigne Sylvain
 * 2026-12-13) galerie photos à gauche, grille panoramas, appel, « i »
 * vitrine agent. Autres skins : 5 positions, centre selon le skin. */
export function defaultSkinActionKeys(skinId: CreationSkinId, hasBooking: boolean): string[] {
  if (skinId === 'immosphera') return ['photos', 'espaces', 'appeler', 'informations'];
  if (skinId === 'camping') return ['reserver', 'photos', 'plan', 'appeler', 'informations'];
  return ['carte', 'photos', 'espaces', hasBooking ? 'reserver' : 'appeler', 'informations'];
}

// ---------------------------------------------------------------------------
// Bibliothèque de boutons propre : 27 actions.
// ---------------------------------------------------------------------------
export type ButtonAction = {
  key: string;
  title: string;
  type: BottomBarItem['type'];
  builtinIcon: string;
  /** Clé dans le catalogue d'icônes de charte existant (génération 3 états). */
  brandIconKey: string;
  /** Pictogramme par défaut dans la nouvelle bibliothèque. */
  pictogram: string;
};
const action = (key: string, title: string, type: BottomBarItem['type'], builtinIcon: string, brandIconKey: string, pictogram: string): ButtonAction =>
  ({key, title, type, builtinIcon, brandIconKey, pictogram});

export const BUTTON_ACTIONS: ReadonlyArray<ButtonAction> = [
  action('carte', 'Carte', 'information', 'utensils', 'carte', 'Restaurant'),
  action('photos', 'Photos', 'photos', 'images', 'galerie-photos', 'Galerie'),
  action('espaces', 'Espaces', 'navigation', 'grid', 'plan', 'Espaces'),
  action('panoramas', 'Panoramas', 'gallery', 'panorama', 'plan', 'Panoramas'),
  action('plan', 'Plan', 'plan', 'plan', 'plan', 'Plan'),
  action('reserver', 'Réserver', 'lien', 'calendar', 'reservation', 'Réserver'),
  action('appeler', 'Appeler', 'lien', 'phone', 'telephone', 'Téléphone'),
  action('informations', 'Informations', 'information', 'info', 'informations', 'Information'),
  action('email', 'E-mail', 'lien', 'web', 'email', 'Email'),
  action('siteweb', 'Site internet', 'lien', 'web', 'site-internet', 'Site web'),
  action('facebook', 'Facebook', 'lien', 'web', 'facebook', 'Partager'),
  action('instagram', 'Instagram', 'lien', 'camera', 'instagram', 'Photo'),
  action('itineraire', 'Itinéraire', 'lien', 'map', 'itineraire', 'Itinéraire'),
  action('horaires', 'Horaires', 'information', 'info', 'horaires', 'Horaires'),
  action('chambres', 'Chambres & Suites', 'information', 'home', 'chambres', 'Chambre'),
  action('hebergements', 'Hébergements', 'information', 'home', 'hebergements', 'Hébergements'),
  action('plan-domaine', 'Plan du domaine', 'plan', 'plan', 'plan', 'Plan du domaine'),
  action('caracteristiques', 'Caractéristiques', 'information', 'info', 'caracteristiques', 'Dimensions'),
  action('plans-bien', 'Plans du bien', 'plan', 'plan', 'plan', 'Étages'),
  action('soins', 'Soins & Massages', 'information', 'star', 'soins', 'Massage'),
  action('boutique', 'Boutique & Produits', 'lien', 'web', 'boutique', 'Boutique'),
  action('guide', 'Guide de visite', 'information', 'info', 'guide', 'Livre'),
  action('plan-site', 'Plan du site', 'information', 'map', 'plan', 'Signalétique'),
  action('services', 'Services & Prestations', 'information', 'star', 'services', 'Favori'),
  action('video', 'Vidéo', 'information', 'video', 'video', 'Vidéo'),
  action('avis', 'Avis', 'lien', 'star', 'avis', 'Avis'),
  action('contact', 'Contact', 'information', 'info', 'contact', 'Messagerie'),
];
export const buttonAction = (key: string): ButtonAction =>
  BUTTON_ACTIONS.find(item => item.key === key) ?? BUTTON_ACTIONS[7];

// ---------------------------------------------------------------------------
// 109 pictogrammes en 7 familles. `glyph` = libellé du catalogue général
// existant (src/generalIconCatalog.ts) utilisé pour le dessin.
// ---------------------------------------------------------------------------
export type Pictogram = {name: string; family: string; glyph: string};
const pictoFamily = (family: string, entries: ReadonlyArray<readonly [string, string]>): Pictogram[] =>
  entries.map(([name, glyph]) => ({name, family, glyph}));
const same = (names: string[]): ReadonlyArray<readonly [string, string]> => names.map(name => [name, name] as const);

export const PICTOGRAM_FAMILIES = [
  'Navigation', 'Médias', 'Contact', 'Lieux & hébergement',
  'Restauration & bien-être', 'Transport & services', 'Immobilier & culture',
] as const;

export const PICTOGRAMS: ReadonlyArray<Pictogram> = [
  ...pictoFamily('Navigation', [
    ...same(['Avancer', 'Reculer', 'Gauche', 'Droite', 'Retour', 'Orientation', 'Plan', 'Localisation', 'Itinéraire', 'Accueil', 'Entrée', 'Signalétique', 'Destination']),
    ['Espaces', 'Plan'], ['Panorama', 'Panorama'], ['Carte', 'Plan'], ['Panoramas', 'Panorama'],
    ['Appeler', 'Téléphone'], ['Info', 'Information'], ['Hébergements', 'Chambre'], ['Plan du domaine', 'Plan'],
  ]),
  ...pictoFamily('Médias', [
    ...same(['Photo', 'Galerie', 'Vidéo', 'Lecture', 'Pause', 'Cinéma', 'Musique', 'Écran', 'Aperçu', 'Scanner']),
    ['Images', 'Galerie'], ...same(['Son activé', 'Son coupé', 'Casque', 'Langues']),
  ]),
  ...pictoFamily('Contact', [
    ...same(['Site web', 'Téléphone', 'Email', 'Messagerie', 'Réserver', 'Billetterie', 'Partager', 'Horaires', 'Avis', 'Lien', 'QR code']),
  ]),
  ...pictoFamily('Lieux & hébergement', [
    ...same(['Chambre', 'Baignoire', 'Douche', 'Caravane', 'Camping', 'Forêt', 'Montagne', 'Piscine', 'Plage', 'Soleil', 'Vélo', 'Animaux admis', 'Barbecue', 'Maison', 'Immeuble', 'Salon', 'Extérieur', 'Étages', 'Dimensions', 'Bureau']),
  ]),
  ...pictoFamily('Restauration & bien-être', [
    ...same(['Restaurant', 'Cuisine', 'Café', 'Vin', 'Cocktail', 'Pizza', 'Glaces', 'Dessert', 'Snack', 'Végétarien', 'Soins', 'Spa', 'Massage']),
  ]),
  ...pictoFamily('Transport & services', [
    ...same(['Voiture', 'Parking', 'Bus', 'Train', 'Aéroport', 'Wi-Fi', 'Recharge', 'Clés', 'Accès sécurisé', 'Sécurité', 'Consigne', 'Paiement', 'Boutique', 'Offrir', 'Favori', 'Accessibilité', 'Paramètres']),
  ]),
  ...pictoFamily('Immobilier & culture', [
    ...same(['Télévision', 'Éducation', 'Livre', 'Patrimoine', 'Spectacle', 'Santé', 'Fitness', 'Activité', 'Vestiaire', 'Hammam', 'Sauna', 'Huiles']),
  ]),
];

/** Recherche de pictogrammes, insensible aux accents et à la casse. */
export function searchPictograms(query: string, family?: string): Pictogram[] {
  const norm = (v: string) => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const term = norm(query);
  return PICTOGRAMS.filter(p =>
    (!family || p.family === family) && (!term || norm(p.name).includes(term) || norm(p.family).includes(term)));
}

// ---------------------------------------------------------------------------
// Jeux d'icônes enregistrés « Mes icônes » : 16 jeux + Style du skin,
// chacun en Normal / Survol / Pressé.
// ---------------------------------------------------------------------------
export const ICON_SET_STATES = ['Normal', 'Survol', 'Pressé'] as const;
export const SKIN_ICON_SET = 'Style du skin';
export const BUTTON_ICON_SETS: ReadonlyArray<string> = [
  'Galerie', 'Infos', 'Paramètres doré 3D', 'Photos', 'Réservation', 'Téléphone',
  'Sable — Appeler', 'Sable — Espaces', 'Sable — Images', 'Sable — Information',
  'Sable — Paramètres', 'Sable — Plan', 'Sable — Restaurant', 'Sable — Son activé',
  'Sable — Son coupé', 'Sable — Vidéo',
];

// ---------------------------------------------------------------------------
// Bouton de barre du flux : action · pictogramme · jeu d'icônes.
// ---------------------------------------------------------------------------
export type CreationBarButton = {actionKey: string; pictogram: string; iconSet: string};

export function defaultBarButtons(skinId: CreationSkinId, hasBooking: boolean): CreationBarButton[] {
  return defaultSkinActionKeys(skinId, hasBooking).map(key => ({
    actionKey: key,
    pictogram: buttonAction(key).pictogram,
    iconSet: SKIN_ICON_SET,
  }));
}

/**
 * Choisir une action déjà présente dans la barre échange les deux positions
 * au lieu de créer un doublon (comportement validé dans le modèle).
 */
export function chooseBarAction(buttons: CreationBarButton[], index: number, actionKey: string): CreationBarButton[] {
  if (index < 0 || index >= buttons.length || buttons[index].actionKey === actionKey) return buttons;
  const next = buttons.map(b => ({...b}));
  const existing = next.findIndex(b => b.actionKey === actionKey);
  const chosen: CreationBarButton = {actionKey, pictogram: buttonAction(actionKey).pictogram, iconSet: next[index].iconSet};
  if (existing >= 0) next[existing] = {...next[index]};
  next[index] = chosen;
  return next;
}

export function chooseBarPictogram(buttons: CreationBarButton[], index: number, pictogram: string): CreationBarButton[] {
  return buttons.map((b, i) => i === index ? {...b, pictogram} : b);
}

export function chooseBarIconSet(buttons: CreationBarButton[], index: number, iconSet: string): CreationBarButton[] {
  return buttons.map((b, i) => i === index ? {...b, iconSet} : b);
}
