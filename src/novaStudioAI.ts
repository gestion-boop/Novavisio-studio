import {askAspirate, fetchAspiratedImage} from './aspirate';
import {type BrandKit, type StyleId, generateBrand, isHex} from './brandKit';
import {paletteFromLogo} from './svgIcons';
import {cleanClientName, cleanTrackingUrl} from './creationFlow';

export type ActivityCategory =
  | 'restaurant'
  | 'hotel'
  | 'camping'
  | 'immobilier'
  | 'airbnb'
  | 'gite'
  | 'commerce'
  | 'spa'
  | 'musee'
  | 'tourisme'
  | 'autre';

export const ACTIVITY_CATEGORIES: ReadonlyArray<{
  id: ActivityCategory;
  label: string;
  defaultStyle: StyleId;
  defaultSeed: string;
}> = [
  {id: 'restaurant', label: 'Restaurant', defaultStyle: 'luxe', defaultSeed: '#8f2d2f'},
  {id: 'hotel', label: 'Hôtel', defaultStyle: 'luxe', defaultSeed: '#c79c5a'},
  {id: 'camping', label: 'Camping', defaultStyle: 'nature', defaultSeed: '#536e28'},
  {id: 'immobilier', label: 'Immobilier', defaultStyle: 'moderne', defaultSeed: '#176a91'},
  {id: 'airbnb', label: 'Airbnb', defaultStyle: 'familial', defaultSeed: '#e8734a'},
  {id: 'gite', label: 'Gîte', defaultStyle: 'nature', defaultSeed: '#688e4e'},
  {id: 'commerce', label: 'Commerce', defaultStyle: 'moderne', defaultSeed: '#2b5876'},
  {id: 'spa', label: 'Spa / institut', defaultStyle: 'elegant', defaultSeed: '#8e5b7b'},
  {id: 'musee', label: 'Musée', defaultStyle: 'classique', defaultSeed: '#2c3e50'},
  {id: 'tourisme', label: 'Tourisme', defaultStyle: 'mediterraneen', defaultSeed: '#1f8a85'},
  {id: 'autre', label: 'Autre', defaultStyle: 'moderne', defaultSeed: '#2f8fb5'},
];

export type VisitType = 'classic' | 'premium' | 'vr' | 'hybrid';

export const VISIT_TYPES: ReadonlyArray<{
  id: VisitType;
  label: string;
  description: string;
  tag: string;
}> = [
  {id: 'classic', label: 'Classique 360°', description: 'Visite immersive interactive web standard', tag: '360°'},
  {id: 'premium', label: 'Premium', description: 'Visite haut de gamme avec médias HD et intro animée', tag: 'HD'},
  {id: 'vr', label: 'VR (Casque)', description: 'Optimisée pour casques WebXR (Meta Quest, etc.)', tag: 'WebXR'},
  {id: 'hybrid', label: 'Mixte', description: 'Expérience complète : Ordinateur, Mobile et Casque VR', tag: 'Complet'},
];

export type DetectedInfo = {
  name?: string;
  description?: string;
  website?: string;
  colors: string[];
  colorsReliable?: boolean;
  themeColor?: string;
  fonts: string[];
  logoUrls: string[];
  photoUrls: string[];
  videoUrls?: string[];
  address?: string;
  city?: string;
  phone?: string;
  email?: string;
  bookingUrl?: string;
  facebook?: string;
  instagram?: string;
  openingHours?: string;
  services?: string[];
  notes?: string[];
  raw?: unknown;
};

/** Analyse automatique du site internet public via le crawler serveur NovaStudio */
export async function analyzeWebsite(url: string, signal?: AbortSignal, html?: string): Promise<DetectedInfo> {
  const result = await askAspirate(url, signal, html);
  const fiche = result.fiche || {};
  const brand = result.brand;

  const colors: string[] = [];
  if (brand?.themeColor && isHex(brand.themeColor)) colors.push(brand.themeColor);
  if (Array.isArray(brand?.colors)) {
    for (const c of brand.colors) {
      if (c?.hex && isHex(c.hex) && !colors.includes(c.hex)) {
        colors.push(c.hex);
      }
    }
  }

  const fonts: string[] = [];
  if (Array.isArray(brand?.fonts)) {
    for (const f of brand.fonts) {
      if (f?.name && !fonts.includes(f.name)) fonts.push(f.name);
    }
  }

  const openingHours = Array.isArray(fiche.horaires) && fiche.horaires.length
    ? fiche.horaires.join(' · ')
    : undefined;

  return {
    name: cleanClientName(fiche.nom, fiche.site || url) || undefined,
    description: fiche.description || undefined,
    website: cleanTrackingUrl(fiche.site || url),
    colors,
    colorsReliable: Boolean(brand?.reliable),
    themeColor: brand?.themeColor || undefined,
    fonts,
    logoUrls: result.logos || [],
    photoUrls: result.photos || [],
    videoUrls: result.videos || [],
    address: fiche.adresse || undefined,
    city: fiche.ville || undefined,
    phone: fiche.tel || undefined,
    email: fiche.email || undefined,
    bookingUrl: fiche.booking ? cleanTrackingUrl(fiche.booking) : undefined,
    facebook: fiche.facebook ? cleanTrackingUrl(fiche.facebook) : undefined,
    instagram: fiche.instagram ? cleanTrackingUrl(fiche.instagram) : undefined,
    openingHours,
    services: fiche.services || [],
    notes: [
      ...(result.notes || []),
      ...(brand && !brand.reliable
        ? ['Palette à définir : les couleurs du site n’ont pas pu être relevées de façon fiable, proposition neutre de la catégorie en attendant.']
        : []),
    ],
    raw: result,
  };
}

/** Analyse des couleurs dominantes d'un logo importé ou choisi */
export async function analyzeLogoColors(logoDataUrl: string): Promise<{primary: string; accent: string}> {
  return paletteFromLogo(logoDataUrl);
}

export async function analyzeSourceImage(url: string): Promise<{primary: string; accent: string}> {
  const blob = await fetchAspiratedImage(url, AbortSignal.timeout(6500));
  const objectUrl = URL.createObjectURL(blob);
  try {
    return await analyzeLogoColors(objectUrl);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/** Devine la catégorie d'activité d'après le texte descriptif ou les données trouvées */
export function inferCategory(name: string, description?: string, services?: string[], extra?: string): ActivityCategory {
  const text = `${name} ${description || ''} ${(services || []).join(' ')} ${extra || ''}`
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (/restaurant|steakhouse|grillades?|grill\b|bistrot|brasserie|pizzeria|burger|couscous|sushi|traiteur|rotisserie|carte des|notre carte|menu du|menus?\b|table|degustation|chef|cuisine|reservation de table|reserver une table/.test(text)) return 'restaurant';
  if (/hotel|chambre|suite|relais|auberge/.test(text)) return 'hotel';
  if (/camping|mobil-home|tente|caravane|bungalow|emplacement/.test(text)) return 'camping';
  if (/immo|agence immobiliere|appartement|villa|terrain|mandat/.test(text)) return 'immobilier';
  if (/airbnb|location saisonniere|court sejour/.test(text)) return 'airbnb';
  if (/gite|meuble de tourisme|chambre d'hotes/.test(text)) return 'gite';
  if (/spa|massage|institut|beaute|bien-etre|sauna|hammam|soin/.test(text)) return 'spa';
  if (/musee|galerie|exposition|monument|chateau|patrimoine/.test(text)) return 'musee';
  if (/tourisme|office de tourisme|excursion|loisir/.test(text)) return 'tourisme';
  if (/boutique|magasin|commerce|produit/.test(text)) return 'commerce';
  return 'autre';
}

/**
 * Réconcilie la catégorie affichée avec ce que le site analysé dit vraiment.
 * Un brouillon repris peut porter une ancienne catégorie (ex. « Immobilier »
 * pour Grill Lounge) : sans choix manuel explicite, une catégorie devinée
 * précise remplace l'ancienne, et les menus suivent. Un choix manuel de
 * l'utilisateur n'est jamais écrasé, et sans signal clair on ne touche à rien.
 */
export function reconcileCategory(
  current: ActivityCategory,
  manual: boolean,
  name: string,
  description?: string,
  services?: string[],
  extra?: string,
): ActivityCategory {
  if (manual) return current;
  const inferred = inferCategory(name, description, services, extra);
  return inferred !== 'autre' ? inferred : current;
}

/** Prépare la charte graphique initiale à partir des éléments détectés ou par défaut */
export function buildInitialBrandKit(
  category: ActivityCategory,
  detected?: DetectedInfo | null,
  logoColors?: {primary: string; accent: string} | null,
  styleOverride?: StyleId
): {kit: BrandKit; seed: string; styleId: StyleId} {
  const catConfig = ACTIVITY_CATEGORIES.find((c) => c.id === category) || ACTIVITY_CATEGORIES[ACTIVITY_CATEGORIES.length - 1];
  const styleId: StyleId = styleOverride || catConfig.defaultStyle;

  // Priorité pour la couleur de départ :
  // 1. Logo dominant
  // 2. Méta theme-color du site
  // 3. Première couleur CSS utile
  // 4. Couleur par défaut de la catégorie
  let seed = catConfig.defaultSeed;
  if (logoColors?.primary && isHex(logoColors.primary)) {
    seed = logoColors.primary;
  } else if (detected?.themeColor && isHex(detected.themeColor)) {
    seed = detected.themeColor;
  } else if (detected?.colorsReliable && detected.colors.length && isHex(detected.colors[0])) {
    seed = detected.colors[0];
  }

  const colors = generateBrand(seed, styleId);
  return {
    kit: {
      styleId,
      colors,
      validated: false,
      seed,
    },
    seed,
    styleId,
  };
}
