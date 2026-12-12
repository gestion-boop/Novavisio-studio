/* API agent NovaStudio (v1) : permet à l'agent personnel de Syl (Muse) de contrôler et
 * préparer des visites immersives sans passer par l'interface.
 *
 * Périmètre volontairement limité :
 * - lecture des projets de Syl (métadonnées et résumé, jamais le snapshot complet) ;
 * - préparation d'un brouillon de visite depuis le site du client (fiche client, logo,
 *   charte graphique, intro et menus proposés, tout au bon endroit dans le modèle existant) ;
 * - création d'un brouillon simple sans site.
 * Aucune suppression, publication, partage ou modification destructive en v1.
 *
 * Authentification : clé dédiée NOVASTUDIO_AGENT_API_KEY, côté serveur uniquement,
 * comparaison à temps constant. Sans cette variable, l'API est désactivée (503).
 * Accès base : clé service_role Supabase côté serveur uniquement
 * (NOVASTUDIO_SUPABASE_SERVICE_ROLE_KEY), requêtes bornées au propriétaire
 * NOVASTUDIO_AGENT_OWNER_ID (repli : NOVAGEN_DIRECTORY_OWNER_ID, déjà utilisé par
 * l'aspirateur). La clé privilégiée n'est jamais renvoyée ni journalisée.
 * Voir docs/api-agent.md.
 */
import {createHash, randomUUID, timingSafeEqual} from 'node:crypto';
import {crawlSite, sanitizeClientName, cleanTrackingParams} from './_aspirate.js';
import {safeFetch} from './_net.js';
import {analyzeSiteBrand, collectStylesheetUrls} from '../shared/siteBrandCore.js';

export const AGENT_API_VERSION = 1;
const MAX_BODY_BYTES = 64 * 1024;
const MAX_PAGE_BYTES = 1.5 * 1024 * 1024;
const MAX_CSS_BYTES = 300 * 1024;

export const CATEGORIES = {
  restaurant: {label: 'Restaurant', styleId: 'luxe', seed: '#8f2d2f'},
  hotel: {label: 'Hôtel', styleId: 'luxe', seed: '#c79c5a'},
  camping: {label: 'Camping', styleId: 'nature', seed: '#536e28'},
  immobilier: {label: 'Immobilier', styleId: 'moderne', seed: '#176a91'},
  airbnb: {label: 'Airbnb', styleId: 'familial', seed: '#e8734a'},
  gite: {label: 'Gîte', styleId: 'nature', seed: '#688e4e'},
  commerce: {label: 'Commerce', styleId: 'moderne', seed: '#2b5876'},
  spa: {label: 'Spa / institut', styleId: 'elegant', seed: '#8e5b7b'},
  musee: {label: 'Musée', styleId: 'classique', seed: '#2c3e50'},
  tourisme: {label: 'Tourisme', styleId: 'mediterraneen', seed: '#1f8a85'},
  autre: {label: 'Autre', styleId: 'moderne', seed: '#2f8fb5'},
};
const VISIT_TYPES = ['classic', 'premium', 'vr', 'hybrid'];
const LANGUAGES = ['fr', 'en', 'es', 'de', 'nl', 'it'];
const BOOKING_CATEGORIES = ['restaurant', 'hotel', 'camping', 'airbnb', 'gite', 'spa'];

export class AgentError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
const badRequest = (message) => new AgentError(400, 'invalid_request', message);

/* ------------------------------------------------------------------ auth */

const sha256 = (value) => createHash('sha256').update(String(value)).digest();

/** Comparaison à temps constant (les empreintes ont toujours la même longueur). */
export function agentKeyMatches(provided, expected) {
  if (!provided || !expected) return false;
  return timingSafeEqual(sha256(provided), sha256(expected));
}

export function readAgentKey(req) {
  const header = String(req.headers?.['x-api-key'] || '').trim();
  if (header) return header.slice(0, 512);
  const match = /^Bearer\s+(\S+)$/i.exec(String(req.headers?.authorization || '').slice(0, 4096));
  return match ? match[1].slice(0, 512) : '';
}

export function agentConfig(env = process.env) {
  return {
    apiKey: env.NOVASTUDIO_AGENT_API_KEY || '',
    ownerId: env.NOVASTUDIO_AGENT_OWNER_ID || env.NOVAGEN_DIRECTORY_OWNER_ID || '',
    supabaseUrl: (env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/+$/, ''),
    serviceKey: env.NOVASTUDIO_SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SERVICE_ROLE_KEY || '',
  };
}

function requireAgent(req, config) {
  if (!config.apiKey) {
    throw new AgentError(503, 'agent_disabled', 'API agent désactivée : variable NOVASTUDIO_AGENT_API_KEY absente côté serveur.');
  }
  if (!agentKeyMatches(readAgentKey(req), config.apiKey)) {
    throw new AgentError(401, 'unauthorized', 'Clé API agent absente ou invalide.');
  }
}

function requireDatabase(config) {
  if (!config.supabaseUrl || !config.serviceKey || !config.ownerId) {
    throw new AgentError(503, 'agent_not_configured',
      'API agent incomplète côté serveur : il manque l’accès base ou le propriétaire (voir docs/api-agent.md).');
  }
}

/* -------------------------------------------------------------- validation */

function parseBody(req) {
  let body = req.body;
  if (typeof body === 'string') {
    if (Buffer.byteLength(body) > MAX_BODY_BYTES) throw new AgentError(413, 'payload_too_large', 'Corps de requête trop volumineux.');
    try { body = body.trim() ? JSON.parse(body) : {}; } catch { throw badRequest('Corps JSON invalide.'); }
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw badRequest('Corps JSON objet attendu.');
  if (Buffer.byteLength(JSON.stringify(body)) > MAX_BODY_BYTES) {
    throw new AgentError(413, 'payload_too_large', 'Corps de requête trop volumineux.');
  }
  return body;
}

function rejectUnknown(body, allowed) {
  for (const key of Object.keys(body)) {
    if (!allowed.includes(key)) throw badRequest(`Champ inconnu refusé : ${key}.`);
  }
}

function optString(body, key, max, {required = false} = {}) {
  const value = body[key];
  if (value === undefined || value === null || value === '') {
    if (required) throw badRequest(`Champ requis : ${key}.`);
    return '';
  }
  if (typeof value !== 'string') throw badRequest(`Champ texte attendu : ${key}.`);
  const clean = value.replace(/\s+/g, ' ').trim();
  if (clean.length > max) throw badRequest(`Champ trop long (max ${max}) : ${key}.`);
  if (required && !clean) throw badRequest(`Champ requis : ${key}.`);
  return clean;
}

function optEnum(body, key, values, fallback) {
  const value = body[key];
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value !== 'string' || !values.includes(value)) {
    throw badRequest(`Valeur invalide pour ${key} : ${values.join(', ')} attendues.`);
  }
  return value;
}

/* Les langues sont demandées dès le départ (décision de Syl) : aucun défaut silencieux.
 * Exemple : Le Palais du Vin, français + espagnol -> "languages": ["fr", "es"]. */
function requiredLanguages(body) {
  const value = body.languages;
  if (value === undefined || value === null) {
    throw badRequest(
      'Langues de la visite requises dès le départ : préciser "languages" ' +
      `(ex. ["fr", "es"] pour français + espagnol). Langues supportées : ${LANGUAGES.join(', ')}.`);
  }
  if (!Array.isArray(value) || !value.length || value.length > LANGUAGES.length ||
      value.some((l) => !LANGUAGES.includes(l))) {
    throw badRequest(
      `Langues invalides : choisir parmi ${LANGUAGES.join(', ')} (ex. ["fr", "es"]).`);
  }
  return [...new Set(value)];
}

function optBoolean(body, key) {
  const value = body[key];
  if (value === undefined || value === null) return false;
  if (typeof value !== 'boolean') throw badRequest(`Booléen attendu : ${key}.`);
  return value;
}

function optIdempotencyKey(body) {
  const value = optString(body, 'idempotencyKey', 120);
  if (value && !/^[A-Za-z0-9._:-]+$/.test(value)) throw badRequest('idempotencyKey : lettres, chiffres, . _ : - uniquement.');
  return value;
}

/** Normalise l'adresse du site client ; la protection SSRF est assurée par safeFetch à la lecture. */
export function normalizeClientSite(raw) {
  let value = String(raw || '').trim().slice(0, 2048);
  if (!value) return '';
  if (!/^https?:\/\//i.test(value)) value = 'https://' + value;
  let url;
  try { url = new URL(value); } catch { throw badRequest('Adresse web du client invalide.'); }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password ||
      !url.hostname.includes('.') || url.hostname === 'localhost' ||
      url.hostname.endsWith('.local') || url.hostname.endsWith('.internal')) {
    throw badRequest('Adresse web du client refusée : site public http/https uniquement.');
  }
  url.hash = '';
  return url.href;
}

const PREPARE_FIELDS = ['site', 'clientName', 'projectName', 'category', 'visitType', 'languages', 'idempotencyKey', 'forceNew'];
const DRAFT_FIELDS = ['clientName', 'projectName', 'category', 'visitType', 'languages',
  'address', 'city', 'phone', 'email', 'website', 'idempotencyKey', 'forceNew'];

export function validatePrepareInput(body) {
  rejectUnknown(body, PREPARE_FIELDS);
  const site = normalizeClientSite(optString(body, 'site', 2048, {required: true}));
  return {
    site,
    clientName: optString(body, 'clientName', 160),
    projectName: optString(body, 'projectName', 200),
    category: optEnum(body, 'category', Object.keys(CATEGORIES), ''),
    visitType: optEnum(body, 'visitType', VISIT_TYPES, 'premium'),
    languages: requiredLanguages(body),
    idempotencyKey: optIdempotencyKey(body),
    forceNew: optBoolean(body, 'forceNew'),
  };
}

export function validateDraftInput(body) {
  rejectUnknown(body, DRAFT_FIELDS);
  const websiteRaw = optString(body, 'website', 2048);
  return {
    clientName: optString(body, 'clientName', 160, {required: true}),
    projectName: optString(body, 'projectName', 200),
    category: optEnum(body, 'category', Object.keys(CATEGORIES), 'autre'),
    visitType: optEnum(body, 'visitType', VISIT_TYPES, 'premium'),
    languages: requiredLanguages(body),
    address: optString(body, 'address', 300),
    city: optString(body, 'city', 160),
    phone: optString(body, 'phone', 40),
    email: optString(body, 'email', 200),
    website: websiteRaw ? normalizeClientSite(websiteRaw) : '',
    idempotencyKey: optIdempotencyKey(body),
    forceNew: optBoolean(body, 'forceNew'),
  };
}

export function validateProjectId(raw) {
  const id = String(raw || '').trim();
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    throw badRequest('Identifiant de projet invalide (UUID attendu).');
  }
  return id;
}

export function validatePagination(query = {}) {
  const limitRaw = query.limit === undefined ? 50 : Number(query.limit);
  const offsetRaw = query.offset === undefined ? 0 : Number(query.offset);
  if (!Number.isInteger(limitRaw) || limitRaw < 1 || limitRaw > 200) throw badRequest('limit : entier entre 1 et 200.');
  if (!Number.isInteger(offsetRaw) || offsetRaw < 0 || offsetRaw > 100000) throw badRequest('offset : entier positif.');
  return {limit: limitRaw, offset: offsetRaw};
}

/* ------------------------------------------------- charte, intro et menus */
/* Portages fidèles, en JS serveur, de la logique pure existante :
 * src/brandKit.ts (generateBrand, sourceBrandColors), src/novaStudioAI.ts
 * (inferCategory, catégories), src/autoMenu.ts (intro et menus proposés). */

const HEX = /^#[0-9a-f]{6}$/i;
export const isHex = (v) => typeof v === 'string' && HEX.test(v);

function hexToHsl(hex) {
  const r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  if (max === min) return [0, 0, l * 100];
  const d = max - min, s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s * 100, l * 100];
}
function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x]
    : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  const part = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return `#${part(r)}${part(g)}${part(b)}`;
}
function luminance(hex) {
  const channel = (v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  return 0.2126 * channel(parseInt(hex.slice(1, 3), 16)) +
    0.7152 * channel(parseInt(hex.slice(3, 5), 16)) +
    0.0722 * channel(parseInt(hex.slice(5, 7), 16));
}
function contrastRatio(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
const readableOn = (bg) => (contrastRatio(bg, '#ffffff') >= contrastRatio(bg, '#111111') ? '#ffffff' : '#111111');

const STYLE_PARAMS = {
  luxe: {shift: 0, ps: 45, pl: 40, bgS: 25, bgL: 9, accS: 60, accL: 62},
  moderne: {shift: 180, ps: 70, pl: 50, bgS: 10, bgL: 96, accS: 80, accL: 55},
  nature: {shift: 90, ps: 40, pl: 35, bgS: 18, bgL: 94, accS: 55, accL: 50},
  mediterraneen: {shift: 200, ps: 65, pl: 42, bgS: 45, bgL: 95, accS: 75, accL: 60},
  elegant: {shift: 330, ps: 35, pl: 30, bgS: 12, bgL: 97, accS: 40, accL: 70},
  familial: {shift: 30, ps: 75, pl: 52, bgS: 50, bgL: 97, accS: 85, accL: 60},
  technologique: {shift: 210, ps: 85, pl: 48, bgS: 40, bgL: 10, accS: 90, accL: 62},
  classique: {shift: 220, ps: 30, pl: 32, bgS: 15, bgL: 98, accS: 35, accL: 45},
};

export function generateBrand(seedHex, styleId) {
  const seed = isHex(seedHex) ? seedHex : '#2f8fb5';
  const [h, s] = hexToHsl(seed);
  const style = STYLE_PARAMS[styleId] || null;
  const hue = style ? h + style.shift : h;
  const primary = style ? hslToHex(hue, style.ps, style.pl) : seed;
  const background = style ? hslToHex(hue, style.bgS, style.bgL) : hslToHex(hue, 12, 96);
  const accent = style ? hslToHex(hue + 25, style.accS, style.accL) : hslToHex(hue + 25, Math.max(40, s), 62);
  const secondary = hslToHex(hue - 25, 40, 40);
  const [ph, ps, pl] = hexToHsl(primary);
  return {
    primary, secondary, accent,
    text: readableOn(background), background,
    border: hslToHex(hue, 35, Math.max(20, hexToHsl(background)[2] > 50 ? 45 : 60)),
    glow: accent, btnRest: primary,
    btnHover: hslToHex(ph, ps, Math.min(90, pl + 10)),
    btnPressed: hslToHex(ph, ps, Math.max(8, pl - 12)),
  };
}

/** Charte fidèle aux couleurs relevées sur le site (miroir de sourceBrandColors). */
export function sourceBrandColors(found) {
  const values = [...new Set((found || []).filter(isHex).map((v) => v.toLowerCase()))];
  const primary = values[0];
  if (!primary) return undefined;
  const secondary = values[1] || primary;
  const accent = values[2] || secondary;
  const background = values.find((v) => contrastRatio(primary, v) >= 4.5) || readableOn(primary);
  const text = values.find((v) => contrastRatio(background, v) >= 4.5) || readableOn(background);
  return {
    primary, secondary, accent, text, background,
    border: primary, glow: accent, btnRest: primary, btnHover: secondary, btnPressed: accent,
  };
}

export function inferCategory(name, description, services, extra) {
  const text = `${name || ''} ${description || ''} ${(services || []).join(' ')} ${extra || ''}`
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

const INTRO_PRESETS = {
  restaurant: ['cinematic', 'zoom', 'Bienvenue à notre table · Découvrez notre univers culinaire', 'Découvrir le restaurant'],
  hotel: ['luxe', 'curtain', 'Bienvenue · Découvrez nos chambres d’exception et nos espaces de détente', 'Explorer l’hôtel'],
  camping: ['nature', 'fade', 'Bienvenue au domaine · Explorez nos hébergements et nos activités de plein air', 'Explorer le domaine'],
  airbnb: ['nature', 'zoom', 'Bienvenue · Découvrez votre prochain séjour en immersion totale', 'Visiter le lieu'],
  gite: ['nature', 'zoom', 'Bienvenue · Découvrez votre prochain séjour en immersion totale', 'Visiter le lieu'],
  immobilier: ['moderne', 'sweep', 'Bienvenue · Découvrez ce bien exclusif en visite immersive 360°', 'Commencer la visite'],
  spa: ['luxe', 'iris', 'Bienvenue · Un instant de sérénité, de ressourcement et de détente', 'Entrer dans l’univers bien-être'],
  commerce: ['moderne', 'slide', 'Bienvenue dans notre boutique · Explorez nos collections', 'Entrer dans la boutique'],
  musee: ['cinematic', 'curtain', 'Bienvenue · Parcourez notre patrimoine d’exception et nos collections', 'Commencer la découverte'],
  tourisme: ['cinematic', 'curtain', 'Bienvenue · Parcourez notre patrimoine d’exception et nos collections', 'Commencer la découverte'],
};

function introWelcomeColor(accent, background) {
  const fallback = readableOn(background);
  if (!isHex(accent) || contrastRatio(accent, background) >= 4.5) return isHex(accent) ? accent : fallback;
  const [hue, saturation, lightness] = hexToHsl(accent);
  const direction = fallback === '#ffffff' ? 1 : -1;
  for (let step = 1; step <= 20; step++) {
    const candidate = hslToHex(hue, saturation, Math.min(100, Math.max(0, lightness + direction * step * 4)));
    if (contrastRatio(candidate, background) >= 4.5) return candidate;
  }
  return fallback;
}

export function buildIntro(category, clientName, colors) {
  const preset = INTRO_PRESETS[category] ||
    ['premium', 'fade', `Bienvenue · Visitez ${clientName} en immersion 360°`, 'Découvrir'];
  return {
    enabled: true,
    styleId: preset[0],
    animation: preset[1],
    title: clientName.slice(0, 80),
    subtitle: preset[2].slice(0, 160),
    buttonLabel: preset[3].slice(0, 30),
    backgroundColor: colors.background,
    buttonColor: colors.btnRest,
    welcomeColor: introWelcomeColor(colors.accent, colors.background),
    logoShape: 'original',
    // Pas de logoDataUrl : le modèle n'accepte qu'une image data: ; le logo détecté
    // reste dans clientProfile.logoUrl, à appliquer dans l'éditeur.
  };
}

const SECTOR_BUTTONS = {
  restaurant: ['Carte & Menus', 'utensils', 'Consultez nos menus et notre carte du moment.'],
  hotel: ['Chambres & Suites', 'info', 'Découvrez nos chambres confortables et nos espaces privatifs.'],
  airbnb: ['Hébergements', 'info', 'Découvrez nos hébergements de plein air et emplacements.'],
  gite: ['Hébergements', 'info', 'Découvrez nos hébergements de plein air et emplacements.'],
  camping: ['Hébergements & Emplacements', 'info', 'Mobil-homes, lodges, chalets et emplacements tentes / camping-cars.'],
  immobilier: ['Caractéristiques du bien', 'info', 'Prestations clés du bien immobilier.'],
  spa: ['Soins & Massages', 'info', 'Découvrez notre univers de détente et nos rituels.'],
  commerce: ['Boutique & Produits', 'info', 'Explorez nos collections et nos produits.'],
  musee: ['Guide de visite', 'info', 'Parcourez nos collections et nos espaces.'],
  tourisme: ['Guide de visite', 'info', 'Découvrez le lieu et ses activités.'],
};

/** Menus proposés (miroir simplifié de generateAutoMenuProposals, icônes intégrées). */
export function buildMenus({category, profile, mediaLibrary, uuid}) {
  const items = [];
  const add = (title, type, builtinIcon, extra = {}) => items.push({
    id: uuid(), title, type, target: '', text: '', url: '', builtinIcon, iconSize: 48, ...extra,
  });
  if (profile.bookingUrl || BOOKING_CATEGORIES.includes(category)) {
    add('Réservation', 'lien', 'info', {url: profile.bookingUrl || ''});
  }
  const sector = SECTOR_BUTTONS[category];
  if (sector) {
    const services = profile.services ? `Prestations :\n• ${profile.services.split(', ').join('\n• ')}` : sector[2];
    add(sector[0], 'information', sector[1], {text: services.slice(0, 8000)});
  }
  const photos = mediaLibrary.filter((m) => m.kind === 'photo');
  if (photos.length) add('Photos', 'photos', 'images', {photos});
  add('Espaces', 'navigation', 'grid');
  if (profile.phone) add('Appeler', 'lien', 'phone', {url: 'tel:' + profile.phone.replace(/[^+0-9]/g, '')});
  const infoLines = [profile.description, profile.address, profile.city,
    profile.openingHours ? 'Horaires : ' + profile.openingHours : '',
    profile.phone, profile.email].filter(Boolean);
  add('Informations', 'information', 'info', {text: infoLines.join('\n').slice(0, 8000)});
  if (profile.website) add('Site internet', 'lien', 'info', {url: profile.website});
  return items.slice(0, 8);
}

/* ------------------------------------------------------ projet brouillon */

const cleanText = (value, max) => String(value || '').replace(/\s+/g, ' ').trim().slice(0, max);
const safeHttps = (value) => {
  const v = cleanText(value, 2048);
  return /^https:\/\/[^\s]+$/i.test(v) ? v : '';
};

/**
 * Construit le snapshot StudioProject complet d'un brouillon préparé par l'agent :
 * fiche client, charte, intro, menus et bibliothèque médias, aux mêmes endroits
 * que l'assistant de création express. Aucun panorama, aucune publication.
 */
export function buildDraftProject({input, detected = {}, uuid = randomUUID, now = new Date()}) {
  const category = input.category || inferCategory(detected.name || input.clientName, detected.description, detected.services);
  const cat = CATEGORIES[category] || CATEGORIES.autre;
  const clientName = sanitizeClientName(input.clientName || detected.name, input.site || detected.website) || 'Client';
  const website = cleanTrackingParams(safeHttps(detected.website) || safeHttps(input.website) || safeHttps(input.site));
  const logoUrl = (detected.logoUrls || []).map(safeHttps).find(Boolean) || '';
  const profile = {
    novagenId: '',
    name: clientName,
    category: cat.label,
    address: cleanText(input.address || detected.address, 300),
    city: cleanText(input.city || detected.city, 160),
    phone: cleanText(input.phone || detected.phone, 40),
    email: cleanText(input.email || detected.email, 200),
    website,
    facebook: safeHttps(detected.facebook),
    instagram: safeHttps(detected.instagram),
    otherLinks: '',
    description: cleanText(detected.description, 2000),
    ...(safeHttps(detected.bookingUrl) ? {bookingUrl: safeHttps(detected.bookingUrl)} : {}),
    ...(detected.openingHours ? {openingHours: cleanText(detected.openingHours, 500)} : {}),
    ...(detected.services?.length ? {services: detected.services.map((s) => cleanText(s, 120)).filter(Boolean).join(', ').slice(0, 2000)} : {}),
    ...(logoUrl ? {logoUrl} : {}),
    photoUrls: (detected.photoUrls || []).map(safeHttps).filter(Boolean).slice(0, 30),
    sourceNotes: (detected.notes || []).map((n) => cleanText(n, 300)).filter(Boolean).slice(0, 20),
    activityCategory: category,
    stylePreference: cat.styleId,
    visitType: input.visitType,
  };

  const foundColors = [detected.themeColor, ...(detected.colors || [])].filter(isHex);
  const colors = sourceBrandColors(foundColors) || generateBrand(cat.seed, cat.styleId);
  const seed = foundColors[0] || cat.seed;
  const mediaLibrary = [
    ...(detected.photoUrls || []).map(safeHttps).filter(Boolean).slice(0, 30)
      .map((url, i) => ({id: uuid(), kind: 'photo', name: 'Photo ' + (i + 1), url, provider: 'web'})),
    ...(detected.videoUrls || []).map(safeHttps).filter(Boolean).slice(0, 10)
      .map((url, i) => ({id: uuid(), kind: 'video', name: 'Vidéo ' + (i + 1), url, provider: 'web'})),
  ];
  const missing = [];
  if (!detected.name && !input.clientName) missing.push('clientName');
  if (!profile.phone) missing.push('phone');
  if (!profile.email) missing.push('email');
  if (!profile.address) missing.push('address');
  if (!profile.city) missing.push('city');
  if (!logoUrl) missing.push('logo');
  if (BOOKING_CATEGORIES.includes(category) && !profile.bookingUrl) missing.push('bookingUrl');
  missing.push('panoramas');

  const project = {
    version: 1,
    vrEnabled: input.visitType === 'vr' || input.visitType === 'hybrid',
    name: cleanText(input.projectName, 200) || clientName,
    scenes: [],
    icons: [],
    audioTracks: [],
    bottomBar: buildMenus({category, profile, mediaLibrary, uuid}),
    barStyle: {
      useBarGlyphs: true,
      background: colors.background, outline: colors.border, button: colors.btnRest,
      buttonOutline: colors.border, icon: readableOn(colors.btnRest),
      dayNightColor: colors.primary, outlineWidth: 2, buttonOutlineWidth: 1,
      roundness: 60, height: 72,
    },
    introUrl: '',
    introEnabled: true,
    introDuration: 6,
    updatedAt: now.toISOString(),
    languages: input.languages,
    clientProfile: profile,
    brandKit: {styleId: cat.styleId, colors, validated: false, seed},
    introDesign: buildIntro(category, clientName, colors),
    mediaLibrary,
    preparationComplete: false,
    agentPreparation: {
      version: AGENT_API_VERSION,
      source: 'agent-api',
      sourceUrl: input.site || '',
      idempotencyKey: input.idempotencyKey || '',
      preparedAt: now.toISOString(),
      missing,
    },
  };
  return {project, category, clientName, missing, colors, logoUrl};
}

/* ------------------------------------------------------------- base (REST) */

/** Client PostgREST minimal, clé privilégiée serveur uniquement, borné au propriétaire. */
export function createSupabaseAgentDb(config, fetchImpl = fetch) {
  const headers = {
    apikey: config.serviceKey,
    authorization: 'Bearer ' + config.serviceKey,
    'content-type': 'application/json',
    accept: 'application/json',
  };
  async function request(path, options = {}) {
    const response = await fetchImpl(config.supabaseUrl + '/rest/v1/' + path, {
      ...options,
      headers: {...headers, ...(options.headers || {})},
      signal: AbortSignal.timeout(15000),
    });
    const text = await response.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch { data = null; }
    if (!response.ok) {
      throw new AgentError(502, 'database_error', 'Base NovaStudio indisponible (' + response.status + ').');
    }
    return {data, headers: response.headers};
  }
  const owner = encodeURIComponent(config.ownerId);
  return {
    async listProjects({limit, offset}) {
      const select = 'id,name,created_at,working_version,working_updated_at,' +
        'client_name:working->clientProfile->>name,client_city:working->clientProfile->>city,' +
        'category:working->clientProfile->>activityCategory';
      const {data, headers: h} = await request(
        `nvstudio_projects?owner_id=eq.${owner}&select=${select}` +
        '&order=working_updated_at.desc.nullslast,created_at.desc',
        {headers: {range: `${offset}-${offset + limit - 1}`, prefer: 'count=exact'}});
      const range = h.get('content-range') || '';
      const total = Number(range.split('/')[1]) || (data || []).length;
      return {rows: data || [], total};
    },
    async activePublicationIds() {
      const {data} = await request(
        `nvstudio_publications?owner_id=eq.${owner}&revoked_at=is.null&select=project_id`);
      return new Set((data || []).map((r) => r.project_id));
    },
    async getProject(id) {
      const {data} = await request(
        `nvstudio_projects?id=eq.${encodeURIComponent(id)}&owner_id=eq.${owner}` +
        '&select=id,name,created_at,working_version,working_updated_at,working&limit=1');
      return (data || [])[0] || null;
    },
    async findDraft({idempotencyKey, sourceUrl}) {
      const filters = [];
      if (idempotencyKey) filters.push(`working->agentPreparation->>idempotencyKey=eq.${encodeURIComponent(idempotencyKey)}`);
      if (sourceUrl) filters.push(`working->agentPreparation->>sourceUrl=eq.${encodeURIComponent(sourceUrl)}`);
      for (const filter of filters) {
        const {data} = await request(
          `nvstudio_projects?owner_id=eq.${owner}&${filter}` +
          '&select=id,name,created_at,working_version,working_updated_at,working&limit=1');
        if ((data || [])[0]) return data[0];
      }
      return null;
    },
    async createProject({name, snapshot, now}) {
      const {data} = await request('nvstudio_projects', {
        method: 'POST',
        headers: {prefer: 'return=representation'},
        body: JSON.stringify({
          owner_id: config.ownerId,
          name: name.slice(0, 200) || 'Visite',
          working: snapshot,
          working_version: 1,
          working_updated_at: now.toISOString(),
        }),
      });
      const row = (data || [])[0];
      if (!row?.id) throw new AgentError(502, 'database_error', 'Création du brouillon impossible.');
      return row;
    },
  };
}

/* --------------------------------------------------------- analyse du site */

async function fetchPage(url, sink) {
  const {response, finalUrl} = await safeFetch(url, {accept: 'text/html,application/xhtml+xml', timeout: 9000, allowHttp: true});
  if (!response.ok) throw new Error('HTTP ' + response.status);
  const type = (response.headers.get('content-type') || '').toLowerCase();
  if (type && !/text\/html|application\/xhtml/.test(type)) throw new Error('pas une page web');
  if (Number(response.headers.get('content-length') || 0) > MAX_PAGE_BYTES) throw new Error('page trop volumineuse');
  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.length > MAX_PAGE_BYTES) throw new Error('page trop volumineuse');
  const html = buffer.toString('utf8');
  sink.push(html);
  return {html, finalUrl};
}

async function fetchStylesheets(html, baseUrl) {
  let css = '';
  for (const href of collectStylesheetUrls(html, baseUrl, 3)) {
    try {
      const {response} = await safeFetch(href, {accept: 'text/css,*/*;q=0.1', timeout: 6000, allowHttp: true});
      if (!response.ok) continue;
      const buf = Buffer.from(await response.arrayBuffer());
      if (buf.length <= MAX_CSS_BYTES) css += '\n' + buf.toString('utf8');
    } catch { /* feuille illisible : on continue */ }
  }
  return css;
}

/** Même analyse que l'assistant de création express, côté serveur (aspirateur + charte du site). */
export async function analyzeClientSite(site) {
  const social = /(^|\.)(facebook\.com|fb\.com|instagram\.com)$/.test(new URL(site).hostname);
  const pageHtml = [];
  const result = await crawlSite(site, (url) => fetchPage(url, pageHtml),
    {maxPages: social ? 1 : 6, maxPhotos: 60, followLinks: !social});
  if (!result.ok) {
    throw new AgentError(502, 'site_unreachable', 'Site du client inaccessible : ' + (result.notes[0] || 'aucune réponse') + '.');
  }
  let brand = null;
  try {
    const css = pageHtml[0] && !social ? await fetchStylesheets(pageHtml[0], result.pages[0] || site) : '';
    if (!social) brand = analyzeSiteBrand(pageHtml.join('\n'), css);
  } catch { brand = null; }
  const fiche = result.fiche || {};
  const colors = [];
  if (brand?.themeColor && isHex(brand.themeColor)) colors.push(brand.themeColor);
  for (const c of brand?.reliable ? brand.colors || [] : []) {
    if (c?.hex && isHex(c.hex) && !colors.includes(c.hex)) colors.push(c.hex);
  }
  return {
    name: fiche.nom || '',
    description: fiche.description || '',
    website: fiche.site || site,
    colors,
    themeColor: brand?.themeColor || '',
    fonts: (brand?.fonts || []).map((f) => f?.name).filter(Boolean),
    logoUrls: result.logos || [],
    photoUrls: result.photos || [],
    videoUrls: result.videos || [],
    address: fiche.adresse || '',
    city: fiche.ville || '',
    phone: fiche.tel || '',
    email: fiche.email || '',
    bookingUrl: fiche.booking || '',
    facebook: fiche.facebook || '',
    instagram: fiche.instagram || '',
    openingHours: Array.isArray(fiche.horaires) && fiche.horaires.length ? fiche.horaires.join(' · ') : '',
    services: fiche.services || [],
    notes: [
      ...(result.notes || []),
      ...(brand && !brand.reliable
        ? ['Palette à définir : les couleurs du site n’ont pas pu être relevées de façon fiable, proposition neutre de la catégorie en attendant.']
        : []),
    ],
    pages: result.pages || [],
  };
}

/* ---------------------------------------------------------------- handlers */

function projectSummary(row, publishedIds) {
  return {
    id: row.id,
    name: row.name,
    clientName: row.client_name || undefined,
    city: row.client_city || undefined,
    category: row.category || undefined,
    createdAt: row.created_at,
    updatedAt: row.working_updated_at || row.created_at,
    workingVersion: row.working_version ?? 0,
    published: publishedIds ? publishedIds.has(row.id) : undefined,
  };
}

function draftResponse({row, built, deduplicated}) {
  const snapshot = row.working || built?.project || {};
  const profile = snapshot.clientProfile || {};
  return {
    project: {
      id: row.id,
      name: row.name,
      status: 'draft',
      published: false,
      createdAt: row.created_at,
      updatedAt: row.working_updated_at || row.created_at,
    },
    client: {
      name: profile.name || built?.clientName || row.name,
      category: profile.activityCategory || built?.category || 'autre',
      city: profile.city || undefined,
      phone: profile.phone || undefined,
      email: profile.email || undefined,
      website: profile.website || undefined,
      logoUrl: profile.logoUrl || undefined,
    },
    brand: snapshot.brandKit ? {styleId: snapshot.brandKit.styleId, seed: snapshot.brandKit.seed, colors: snapshot.brandKit.colors} : undefined,
    intro: snapshot.introDesign ? {
      title: snapshot.introDesign.title, subtitle: snapshot.introDesign.subtitle,
      buttonLabel: snapshot.introDesign.buttonLabel, styleId: snapshot.introDesign.styleId,
    } : undefined,
    menus: (snapshot.bottomBar || []).map((b) => b.title),
    media: {
      photos: (snapshot.mediaLibrary || []).filter((m) => m.kind === 'photo').length,
      videos: (snapshot.mediaLibrary || []).filter((m) => m.kind === 'video').length,
    },
    missing: snapshot.agentPreparation?.missing || built?.missing || [],
    deduplicated: !!deduplicated,
  };
}

export function createAgentHandlers(deps = {}) {
  const config = deps.config || agentConfig(deps.env || process.env);
  const db = deps.db || null;
  const analyze = deps.analyze || analyzeClientSite;
  const uuid = deps.uuid || randomUUID;
  const now = deps.now || (() => new Date());
  const database = () => {
    requireDatabase(config);
    return db || createSupabaseAgentDb(config, deps.fetchImpl || fetch);
  };

  async function health(req, res) {
    requireAgent(req, config);
    return res.status(200).json({
      ok: true,
      api: 'novastudio-agent',
      version: AGENT_API_VERSION,
      capabilities: ['projects.list', 'projects.get', 'visits.prepareFromSite', 'visits.createDraft'],
      configured: {database: !!(config.supabaseUrl && config.serviceKey && config.ownerId)},
    });
  }

  async function listProjects(req, res) {
    requireAgent(req, config);
    const {limit, offset} = validatePagination(req.query || {});
    const store = database();
    const [{rows, total}, publishedIds] = await Promise.all([
      store.listProjects({limit, offset}),
      store.activePublicationIds().catch(() => new Set()),
    ]);
    return res.status(200).json({
      projects: rows.map((row) => projectSummary(row, publishedIds)),
      pagination: {limit, offset, total},
    });
  }

  async function getProject(req, res) {
    requireAgent(req, config);
    const id = validateProjectId(req.query?.id);
    const store = database();
    const [row, publishedIds] = await Promise.all([
      store.getProject(id),
      store.activePublicationIds().catch(() => new Set()),
    ]);
    if (!row) throw new AgentError(404, 'project_not_found', 'Projet introuvable pour ce propriétaire.');
    const snapshot = row.working || {};
    const profile = snapshot.clientProfile || {};
    return res.status(200).json({
      project: {
        ...projectSummary(row, publishedIds),
        languages: snapshot.languages || ['fr'],
        panoramas: Array.isArray(snapshot.scenes) ? snapshot.scenes.length : 0,
        sceneNames: (snapshot.scenes || []).slice(0, 100).map((s) => cleanText(s?.name, 120)).filter(Boolean),
        spaces: (snapshot.spaces || []).slice(0, 50).map((s) => ({
          name: cleanText(s?.name, 120), panoramas: Array.isArray(s?.sceneIds) ? s.sceneIds.length : 0,
        })),
        menus: (snapshot.bottomBar || []).map((b) => b.title),
        preparationComplete: !!snapshot.preparationComplete,
      },
      client: {
        name: profile.name || undefined,
        category: profile.activityCategory || profile.category || undefined,
        city: profile.city || undefined,
        website: profile.website || undefined,
        logoUrl: profile.logoUrl || undefined,
        hasPhone: !!profile.phone,
        hasEmail: !!profile.email,
      },
      brand: snapshot.brandKit ? {styleId: snapshot.brandKit.styleId, colors: snapshot.brandKit.colors} : undefined,
      intro: snapshot.introDesign ? {
        enabled: !!snapshot.introDesign.enabled, title: snapshot.introDesign.title,
        subtitle: snapshot.introDesign.subtitle, buttonLabel: snapshot.introDesign.buttonLabel,
      } : undefined,
    });
  }

  async function createDraftFromBuilt(store, input, built) {
    const at = now();
    const row = await store.createProject({name: built.project.name, snapshot: built.project, now: at});
    return {...row, working: built.project, working_updated_at: at.toISOString()};
  }

  async function prepareFromSite(req, res) {
    requireAgent(req, config);
    const input = validatePrepareInput(parseBody(req));
    const store = database();
    if (!input.forceNew) {
      const existing = await store.findDraft({idempotencyKey: input.idempotencyKey, sourceUrl: input.site});
      if (existing) return res.status(200).json(draftResponse({row: existing, deduplicated: true}));
    }
    const detected = await analyze(input.site);
    const built = buildDraftProject({input, detected, uuid, now: now()});
    const row = await createDraftFromBuilt(store, input, built);
    return res.status(201).json({
      ...draftResponse({row, built, deduplicated: false}),
      detected: {
        name: detected.name || undefined,
        description: cleanText(detected.description, 500) || undefined,
        pages: detected.pages || [],
        photos: (detected.photoUrls || []).length,
        logos: (detected.logoUrls || []).length,
        colors: detected.colors || [],
        fonts: detected.fonts || [],
        notes: (detected.notes || []).slice(0, 10),
      },
    });
  }

  async function createDraft(req, res) {
    requireAgent(req, config);
    const input = validateDraftInput(parseBody(req));
    const store = database();
    if (!input.forceNew && input.idempotencyKey) {
      const existing = await store.findDraft({idempotencyKey: input.idempotencyKey, sourceUrl: ''});
      if (existing) return res.status(200).json(draftResponse({row: existing, deduplicated: true}));
    }
    const built = buildDraftProject({input: {...input, site: ''}, detected: {}, uuid, now: now()});
    const row = await createDraftFromBuilt(store, input, built);
    return res.status(201).json(draftResponse({row, built, deduplicated: false}));
  }

  return {health, listProjects, getProject, prepareFromSite, createDraft};
}

/** Enveloppe commune : no-store, méthode, erreurs JSON cohérentes, aucun secret journalisé. */
export function agentRoute(method, handlerName, deps) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      if (req.method !== method) {
        res.setHeader('Allow', method);
        return res.status(405).json({error: {code: 'method_not_allowed', message: 'Méthode non autorisée.'}});
      }
      const handlers = createAgentHandlers(deps);
      return await handlers[handlerName](req, res);
    } catch (err) {
      if (err instanceof AgentError) {
        return res.status(err.status).json({error: {code: err.code, message: err.message}});
      }
      const timeout = err?.name === 'TimeoutError' || err?.name === 'AbortError';
      return res.status(timeout ? 504 : 500).json({
        error: {code: timeout ? 'timeout' : 'internal_error', message: timeout ? 'Délai dépassé.' : 'Erreur interne de l’API agent.'},
      });
    }
  };
}
