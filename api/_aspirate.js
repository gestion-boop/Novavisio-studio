/* Aspirateur de site : lit la page d'accueil et quelques pages utiles d'un établissement et en tire
 * coordonnées, réseaux sociaux, horaires, photos et logos. Fonctions pures (testables sans réseau) :
 * la récupération des pages est injectée (fetchPage), l'endpoint /api/aspirate fournit une version sécurisée.
 */

const SOCIALS = [
  ['facebook', /(?:^|\.)(?:facebook\.com|fb\.com|fb\.me)$/i],
  ['instagram', /(?:^|\.)instagram\.com$/i],
  ['linkedin', /(?:^|\.)linkedin\.com$/i],
  ['tiktok', /(?:^|\.)tiktok\.com$/i],
  ['youtube', /(?:^|\.)(?:youtube\.com|youtu\.be)$/i],
  ['tripadvisor', /(?:^|\.)tripadvisor\.[a-z.]+$/i],
];
const BOOKING_HOSTS = /(?:doctolib|planity|calendly|thefork|lafourchette|booking\.com|airbnb|abritel|gites-de-france|resalib|bookeo|simplybook|reservation|mindbody|treatwell|fresha|zenchef|guestready|lodgify|beds24)/i;
const USEFUL_PAGE = /(contact|horaire|ouvert|galerie|gallery|photo|album|tarif|prix|menu|carte|service|prestation|soin|a-propos|apropos|about|presentation|equipe|reserv|acces|hebergement|chambre|appartement|activite)/i;
const DAYS = '(?:lun|mar|mer|jeu|ven|sam|dim)[a-zéèû]*\\.?';
const TIME = '\\d{1,2}\\s*[h:]\\s*\\d{0,2}';
const HOURS_LINE = new RegExp(`${DAYS}[^\\n<]{0,40}?${TIME}[^\\n<]{0,6}?(?:-|–|—|à|a|/)[^\\n<]{0,6}?${TIME}[^\\n<]{0,60}`, 'i');
const CLOSED_LINE = new RegExp(`^${DAYS}[^\\n<]{0,20}ferm`, 'i');
const BAD_IMAGE = /(?:^|[^a-z])(?:sprite|favicon|spacer|pixel|1x1|blank|loader|loading|spinner|placeholder|avatar|emoji|flag|arrow|icons?|badge|captcha|tracking|gravatar|visa|mastercard|paypal)(?:[^a-z]|$)/i;
const GOOD_EXT = /\.(?:jpe?g|png|webp)(?:$|\?|#)/i;

export const decode = (s) => String(s ?? '')
  .replace(/&nbsp;|&#160;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&#x27;/g, "'")
  .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
const clean = (s, max = 400) => decode(s).replace(/\s+/g, ' ').trim().slice(0, max);
const norm = (s) => clean(s, 300).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const tokens = (s) => new Set(norm(s).split(' ').filter((t) => t.length > 2 && !['les', 'des', 'the', 'and', 'pour', 'avec'].includes(t)));
const overlap = (a, b) => { const tb = tokens(b); return [...tokens(a)].filter((t) => tb.has(t)).length; };
const titleLead = (s) => clean(String(s || '').split(/\s*(?:·|\||–|—)\s*|\s+-\s+/)[0], 160);
const GENERIC_SEGMENTS = new Set(['', 'index', 'index.html', 'home', 'accueil', 'contact', 'contacts', 'horaires', 'galerie', 'gallery', 'photos', 'menu', 'carte', 'tarifs', 'services', 'a-propos', 'apropos', 'about', 'presentation', 'equipe', 'reservation', 'reservations', 'acces', 'fr', 'en', 'es', 'de', 'nl', 'it', 'pt', 'fr-fr', 'en-gb', 'en-us']);
function pageIdentity(pageUrl) {
  try {
    const u = new URL(pageUrl);
    const segments = u.pathname.split('/').filter(Boolean).map((s) => decodeURIComponent(s).toLowerCase());
    // Un préfixe de langue (/fr/, /en/…) est la page d'accueil traduite, pas un établissement.
    const meaningful = segments.filter((seg) => !/^(?:fr|en|es|de|nl|it|pt)(?:-[a-z]{2})?$/.test(seg));
    const slug = meaningful.at(-1) || '';
    return {slug, isSubpage: meaningful.length > 0 && !GENERIC_SEGMENTS.has(slug)};
  } catch { return {slug: '', isSubpage: false}; }
}
const slugName = (slug) => clean(slug.replace(/\.[a-z]+$/i, '').replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()), 160);

/** Un nom candidat qui ressemble à une URL ou un domaine n'est jamais un nom d'établissement. */
export function isUrlLikeName(value) {
  const v = String(value || '').trim();
  if (!v) return false;
  if (/^https?:\/\//i.test(v) || /^www\./i.test(v)) return true;
  if (/[?#]/.test(v) && /\./.test(v)) return true;
  if (!/\s/.test(v) && /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(v)
    && /\.(?:fr|com|net|org|eu|be|ch|lu|es|it|de|nl|co|io|site|online|restaurant|hotel)$/i.test(v)) return true;
  return false;
}
const DOMAIN_WORDS = ['grill', 'lounge', 'restaurant', 'hotel', 'cafe', 'bar', 'brasserie', 'bistrot',
  'pizza', 'sushi', 'burger', 'maison', 'chateau', 'domaine', 'camping', 'spa', 'salon', 'studio',
  'agence', 'immo', 'tour', 'visite', 'chez', 'le', 'la', 'les', 'du', 'des', 'au', 'aux', 'et'];
/** grilllounge.fr -> « Grill Lounge ». */
export function domainDisplayName(hostname) {
  const base = String(hostname || '').toLowerCase().replace(/^www\./, '').split('.')[0].replace(/[^a-z0-9-]/g, '');
  if (!base) return '';
  const words = [];
  for (const part of base.split('-').filter(Boolean)) {
    let rest = part;
    while (rest.length > 3) {
      const word = DOMAIN_WORDS.find((w) => rest.startsWith(w) && rest.length > w.length);
      if (!word) break;
      words.push(word); rest = rest.slice(word.length);
    }
    if (rest) words.push(rest);
  }
  return clean(words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' '), 80);
}
/** Nom propre : candidat rejeté s'il ressemble à une URL, repli titre/domaine segmenté. */
export function sanitizeClientName(candidate, siteUrl) {
  const raw = clean(candidate || '', 200);
  if (raw && !isUrlLikeName(raw)) {
    const parts = raw.split(/\s*(?:·|\|)\s*|\s+[-–—]\s+/);
    const tail = parts.slice(1).join(' ');
    const lead = clean(parts[0], 160);
    if (lead && tail && /(steakhouse|grillades?|restaurant|bistrot|brasserie|hôtel|hotel|camping|spa|à\s+[A-ZÀ-Þ])/i.test(tail)
      && !isUrlLikeName(lead)) return lead;
    return raw;
  }
  for (const source of [isUrlLikeName(raw) ? raw : '', String(siteUrl || '')]) {
    if (!source) continue;
    try {
      const url = new URL(/^https?:\/\//i.test(source) ? source : 'https://' + source);
      const segmented = domainDisplayName(url.hostname);
      if (segmented) return segmented;
    } catch { /* source illisible */ }
  }
  return '';
}

export function absolute(raw, base) {
  if (!String(raw ?? '').trim()) return '';
  try {
    const u = new URL(decode(raw).trim(), base || undefined);
    if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password || u.href.length > 2048) return '';
    u.hash = '';
    return u.href;
  } catch { return ''; }
}

const TRACKING_PARAMS = /^(?:utm_\w+|gad_source|gad_campaignid|gclid|dclid|gbraid|wbraid|fbclid|msclkid|yclid|_ga|_gl|mc_cid|mc_eid)$/i;
/** Retire les paramètres de suivi publicitaire d'une URL stockée (site, réservation, logo). */
export function cleanTrackingParams(raw) {
  try {
    const u = new URL(raw);
    for (const key of [...u.searchParams.keys()]) if (TRACKING_PARAMS.test(key)) u.searchParams.delete(key);
    return u.href;
  } catch { return String(raw || ''); }
}

/** Un logo présentable : https, image plausible (PNG/JPG/WebP, y compris URLs Wix
 * static.wixstatic.com/media/…~mv2.png/v1/fill/…), pas un pixel/favicon/placeholder. */
export function isPlausibleLogoUrl(raw) {
  let u;
  try { u = new URL(raw); } catch { return false; }
  if (u.protocol !== 'https:' || u.username || u.password || u.href.length > 2048) return false;
  const path = decodeURIComponent(u.pathname).toLowerCase();
  if (!/\.(?:png|jpe?g|webp)(?:\/|~|$)/.test(path)) return false;
  if (/(?:favicon|sprite|spacer|pixel|placeholder|blank|1x1|tracking|captcha)/.test(path)) return false;
  if (/[,\/]w_[01](?:,|\/|$)/.test(path) || /[,\/]h_[01](?:,|\/|$)/.test(path)) return false;
  return true;
}

const attr = (tag, name) => {
  const m = new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag);
  return m ? decode(m[1] ?? m[2] ?? m[3] ?? '') : '';
};
const tags = (html, name) => html.match(new RegExp(`<${name}\\b[^>]*>`, 'gi')) ?? [];

/** Plus grande image d'un attribut srcset. */
export function bestFromSrcset(srcset, base) {
  let best = '', bestW = -1;
  for (const part of String(srcset || '').split(',')) {
    const [u, d] = part.trim().split(/\s+/);
    if (!u) continue;
    const w = d ? parseFloat(d) * (d.endsWith('x') ? 1000 : 1) : 0;
    if (w >= bestW) { best = u; bestW = w; }
  }
  return best ? absolute(best, base) : '';
}

/** Retire les suffixes de miniature WordPress (-300x200) pour regrouper les versions d'une même photo. */
const imageKey = (url) => url.replace(/[?#].*$/, '').replace(/-\d{2,4}x\d{2,4}(?=\.[a-z]+$)/i, '').toLowerCase();

function jsonLdBlocks(html) {
  const out = [];
  for (const m of html.matchAll(/<script[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const data = JSON.parse(m[1].trim());
      const stack = Array.isArray(data) ? [...data] : [data];
      while (stack.length) {
        const item = stack.shift();
        if (!item || typeof item !== 'object') continue;
        if (Array.isArray(item['@graph'])) stack.push(...item['@graph']);
        out.push(item);
      }
    } catch { /* JSON-LD invalide : ignoré */ }
  }
  return out;
}
const asArray = (v) => (Array.isArray(v) ? v : v == null ? [] : [v]);
const dayName = (d) => String(d).replace(/^.*\//, '').replace(/s$/i, '');
const DAY_FR = {Monday: 'Lundi', Tuesday: 'Mardi', Wednesday: 'Mercredi', Thursday: 'Jeudi', Friday: 'Vendredi', Saturday: 'Samedi', Sunday: 'Dimanche'};

/* Adresse et horaires dans le texte visible (en-tête, pied de page, bloc contact) :
 * beaucoup de sites les affichent sans données structurées. Le texte visible ne sert
 * qu'en complément : il ne remplace jamais une valeur structurée déjà trouvée. */
const STREET_TYPE = '(?:rue|avenue|av\\.|boulevard|bd\\.|place|impasse|chemin|route|allée|allee|quai|cours|passage|square|montée|descente|traverse)';
const CITY_WORD = "[A-ZÀ-ÖØ-Þ][A-Za-zÀ-ÖØ-öø-ÿ'’-]*";
const CITY_NAME = `${CITY_WORD}(?:[- ](?:${CITY_WORD}|le|la|les|de|des|du|sur|en|aux?)){0,3}`;
const cleanCity = (s) => clean(s, 80).replace(/\s+(?:France|Tél|Tel|Phone|Contact)$/i, '').trim();
const validPostal = (s) => /^(?:0[1-9]|[1-8]\d|9[0-8])\d{3}$/.test(s);

export function extractVisibleAddress(plain) {
  const text = plain.replace(/\s+/g, ' ');
  const re = new RegExp(`\\b(\\d{1,4}(?:\\s*(?:bis|ter|quater))?)\\s*,?\\s+(${STREET_TYPE})\\s+([^,;|•]{2,60}?)(?=\\s*,|\\s+-\\s|\\s+\\d{5}\\b|\\s+(?:0\\d|\\+33)\\b|$)`, 'gi');
  let best = null;
  for (const m of text.matchAll(re)) {
    let name = clean(m[3], 80);
    let city = '', postal = '';
    const inName = new RegExp(`^(.*?)\\s+à\\s+(${CITY_NAME})$`).exec(name);
    if (inName) { name = inName[1]; city = cleanCity(inName[2]); }
    if (!/[A-Za-zÀ-ÿ]{2}/.test(name) || /^(?:de la carte|du menu|des prix)\b/i.test(name)) continue;
    const tail = text.slice(m.index + m[0].length, m.index + m[0].length + 90);
    let t;
    if ((t = new RegExp(`^\\s*,?\\s*(\\d{5})\\s+(${CITY_NAME})`).exec(tail)) && validPostal(t[1])) {
      postal = t[1]; city = cleanCity(t[2]);
    } else if ((t = new RegExp(`^\\s*,\\s*(${CITY_NAME})\\s*,?\\s*(\\d{5})\\b`).exec(tail)) && validPostal(t[2])) {
      city = cleanCity(t[1]); postal = t[2];
    } else if ((t = new RegExp(`^\\s*,\\s*(${CITY_NAME})(?=\\s*(?:[-–—|•]|$)|\\s+(?:0\\d|\\+33)\\b)`).exec(tail))) {
      city = cleanCity(t[1]);
    }
    const street = clean(`${m[1]} ${m[2].toLowerCase()} ${name}`, 160);
    const score = (postal ? 4 : 0) + (city ? 3 : 0) + (/(?:0\d|\+33)[\s.-]?\d/.test(tail) ? 1 : 0);
    if (!best || score > best.score) best = {address: postal ? `${street} ${postal}` : street, city, score};
  }
  // Lieu-dit sans numéro de rue : « Château l'Hospitalet Route de, 11100 Narbonne ».
  const lieuRe = new RegExp(`\\b((?:Château|Domaine|Mas|Route|Lieu-dit|Ferme|Moulin|Abbaye|Hameau)\\b[^,;|•]{0,60}?),\\s*(\\d{5})\\s+(${CITY_NAME})`, 'gi');
  for (const m of text.matchAll(lieuRe)) {
    if (!validPostal(m[2])) continue;
    let phrase = clean(m[1], 120);
    const lastKeyword = [...phrase.matchAll(/\b(?:Château|Domaine|Mas|Lieu-dit|Ferme|Moulin|Abbaye|Hameau)\b/gi)].at(-1);
    if (lastKeyword && phrase.split(' ').length > 7) phrase = phrase.slice(lastKeyword.index);
    const candidate = {address: `${phrase} ${m[2]}`, city: cleanCity(m[3]), score: 7};
    if (!best || candidate.score > best.score) best = candidate;
  }
  return best ? {address: best.address, city: best.city} : {address: '', city: ''};
}

const DAY_INDEX = {lundi: 0, mardi: 1, mercredi: 2, jeudi: 3, vendredi: 4, samedi: 5, dimanche: 6};
const DAY_LABEL = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
const DAY_FULL = '(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)';
const expandDays = (from, to) => {
  const days = [];
  for (let d = from; ; d = (d + 1) % 7) { days.push(d); if (d === to || days.length > 7) break; }
  return days;
};
const timeLabel = (h, min) => `${Number(h)}h${min && min !== '00' ? min : ''}`;

export function extractVisibleHours(plain) {
  const text = plain.replace(/\s+/g, ' ');
  const out = [];
  const dayRe = new RegExp(`\\b(?:du\\s+|de\\s+|le\\s+|les\\s+)?${DAY_FULL}(?:\\s+(?:midi|soir|matin))?(?:\\s+(?:au|à|-|–|—)\\s+(?:le\\s+)?${DAY_FULL}(?:\\s+(?:midi|soir|matin))?)?(?:\\s+et\\s+(?:le\\s+)?${DAY_FULL})?`, 'gi');
  for (const m of text.matchAll(dayRe)) {
    const before = text.slice(Math.max(0, m.index - 45), m.index);
    if (/ferm/i.test(before)) continue;
    const window = text.slice(m.index + m[0].length, m.index + m[0].length + 110)
      .split(new RegExp(`\\b${DAY_FULL}\\b`, 'i'))[0];
    const ranges = [];
    for (const r of window.matchAll(/(\d{1,2})(?:\s*[h:]\s*(\d{2})?)?\s*(?:à|-|–|—)\s*(\d{1,2})(?:\s*[h:]\s*(\d{2})?)?/g)) {
      if (!/[h:]/.test(r[0])) continue;
      const [, h1, min1, h2, min2] = r;
      if (Number(h1) > 23 || Number(h2) > 24 || Number(min1 || 0) > 59 || Number(min2 || 0) > 59) continue;
      ranges.push(`${timeLabel(h1, min1)}–${timeLabel(h2, min2)}`);
      if (ranges.length >= 3) break;
    }
    if (!ranges.length) continue;
    const from = DAY_INDEX[m[1].toLowerCase()];
    const days = m[2] ? expandDays(from, DAY_INDEX[m[2].toLowerCase()])
      : m[3] ? [from, DAY_INDEX[m[3].toLowerCase()]] : [from];
    const label = m[2] ? `${DAY_LABEL[from]} au ${m[2].toLowerCase()}`
      : m[3] ? `${DAY_LABEL[from]} et ${m[3].toLowerCase()}` : DAY_LABEL[from];
    out.push({label: `${label} : ${[...new Set(ranges)].join(', ')}`, days, ranges: [...new Set(ranges)]});
  }
  for (const m of text.matchAll(/\b(ferm(?:é|ée|és|ées|eture))\b([^.;•]{0,80})/gi)) {
    const segment = clean(`${m[1]}${m[2]}`, 110).replace(/\s*[-–—]\s*$/, '');
    const days = [...segment.matchAll(new RegExp(DAY_FULL, 'gi'))].map((d) => DAY_INDEX[d[1].toLowerCase()]);
    if (!days.length) continue;
    out.push({label: segment.charAt(0).toUpperCase() + segment.slice(1), days: [...new Set(days)], ranges: [], closed: true});
  }
  return out;
}

/** Analyse d'UNE page : renvoie tout ce qui est utile, sans rien décider. */
export function parsePage(html, pageUrl) {
  const found = {
    title: '', description: '', name: '', siteName: '', isSubpage: false, logoWarning: '', socialWarning: '',
    phones: [], emails: [], address: '', city: '',
    socials: {}, booking: '', hours: [], images: [], logos: [], videos: [], links: [], services: [],
  };
  const text = html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ');

  found.title = clean((/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html) || [])[1] || '', 200);
  const meta = (key) => {
    for (const t of tags(html, 'meta')) {
      if ([attr(t, 'property'), attr(t, 'name')].some((v) => v.toLowerCase() === key)) return attr(t, 'content');
    }
    return '';
  };
  if (!pageUrl) {
    const canonical = tags(html, 'link').find(tag => attr(tag, 'rel').toLowerCase() === 'canonical');
    pageUrl = absolute(meta('og:url') || (canonical ? attr(canonical, 'href') : ''), undefined);
  }
  found.description = clean(meta('og:description') || meta('description'), 1200);
  found.siteName = isUrlLikeName(meta('og:site_name')) ? '' : sanitizeClientName(meta('og:site_name'), '');
  const ogTitle = clean(meta('og:title'), 200);
  const h1 = clean((/<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(text) || [])[1]?.replace(/<[^>]+>/g, ' ') || '', 160);
  const identity = pageIdentity(pageUrl);
  found.isSubpage = identity.isSubpage;
  const entities = [];
  const ogImage = absolute(meta('og:image:secure_url') || meta('og:image') || meta('twitter:image'), pageUrl);
  if (ogImage) found.images.push({url: ogImage, score: 80});

  const addVideo = (raw) => {
    const url = absolute(raw, pageUrl);
    if (!url) return;
    const {hostname,pathname} = new URL(url);
    const direct = /\.(mp4|webm|mov|m4v)$/i.test(pathname);
    const youtube = /^(?:www\.)?youtube(?:-nocookie)?\.com$/i.test(hostname) && pathname.startsWith('/embed/');
    const vimeo = hostname === 'player.vimeo.com' && pathname.startsWith('/video/');
    if (direct || youtube || vimeo) found.videos.push(url);
  };
  addVideo(meta('og:video:secure_url') || meta('og:video:url') || meta('og:video'));
  for (const video of text.matchAll(/<video\b[^>]*>(?:[\s\S]*?<\/video>|)/gi)) {
    const opening = tags(video[0], 'video')[0];
    addVideo(attr(opening, 'src') || attr(opening, 'data-src'));
    for (const source of tags(video[0], 'source')) addVideo(attr(source, 'src'));
  }
  for (const frame of tags(text, 'iframe')) addVideo(attr(frame, 'src'));

  // JSON-LD : la source la plus fiable quand elle existe.
  for (const item of jsonLdBlocks(html)) {
    const type = asArray(item['@type']).join(' ');
    if (/\bVideoObject\b/i.test(type)) addVideo(item.contentUrl || item.embedUrl);
    if (!/(Business|Organization|Restaurant|Hotel|Store|Service|Place|Camp|Lodging|Salon|Spa|Clinic|Dentist|Physician|Gym|Cafe|Bar)/i.test(type)) continue;
    const entity = {
      name: sanitizeClientName(item.name || '', ''), type,
      url: clean(item.url || item['@id'] || '', 500),
      phones: asArray(item.telephone).filter(Boolean).map((t) => clean(t, 40)),
      emails: asArray(item.email).filter(Boolean).map((e) => clean(String(e).replace(/^mailto:/i, ''), 120)),
      address: '', city: '', logo: '',
    };
    if (item.address && typeof item.address === 'object') {
      entity.address = clean([item.address.streetAddress, item.address.postalCode].filter(Boolean).join(' '), 300);
      entity.city = clean(item.address.addressLocality || '', 100);
    } else if (typeof item.address === 'string') entity.address = clean(item.address, 300);
    const entityLogo = typeof item.logo === 'string' ? item.logo : item.logo?.url;
    if (entityLogo) entity.logo = absolute(entityLogo, pageUrl);
    entities.push(entity);
    if (item.description && !found.description) found.description = clean(item.description, 1200);
    for (const t of asArray(item.telephone)) if (t) found.phones.push(clean(t, 40));
    for (const e of asArray(item.email)) if (e) found.emails.push(clean(String(e).replace(/^mailto:/i, ''), 120));
    const a = item.address;
    if (a && typeof a === 'object') {
      found.address ||= clean([a.streetAddress, a.postalCode].filter(Boolean).join(' '), 300);
      found.city ||= clean(a.addressLocality || '', 100);
    } else if (typeof a === 'string') found.address ||= clean(a, 300);
    for (const s of asArray(item.sameAs)) found.links.push(String(s));
    for (const o of asArray(item.openingHours)) if (o) found.hours.push(clean(o, 120));
    for (const spec of asArray(item.openingHoursSpecification)) {
      const days = asArray(spec?.dayOfWeek).map((d) => DAY_FR[dayName(d)] || dayName(d)).join(', ');
      if (days && spec.opens && spec.closes) found.hours.push(`${days} : ${spec.opens}–${spec.closes}`);
    }
    const logo = typeof item.logo === 'string' ? item.logo : item.logo?.url;
    if (logo) { const u = absolute(logo, pageUrl); if (u) found.logos.push({url: cleanTrackingParams(u), score: 90, label: `${entity.name} ${u}`}); }
    for (const im of asArray(item.image)) {
      const u = absolute(typeof im === 'string' ? im : im?.url, pageUrl);
      if (u) found.images.push({url: u, score: 70});
    }
    if (item.makesOffer) for (const o of asArray(item.makesOffer)) { const n = o?.itemOffered?.name || o?.name; if (n) found.services.push(clean(n, 120)); }
  }

  // Liens : réseaux sociaux, réservation, téléphone, courriel, pages utiles.
  for (const m of text.matchAll(/<a\b[^>]*>/gi)) {
    const href = attr(m[0], 'href');
    if (!href) continue;
    if (/^tel:/i.test(href)) { found.phones.push(clean(href.replace(/^tel:/i, ''), 40)); continue; }
    if (/^mailto:/i.test(href)) { found.emails.push(clean(href.replace(/^mailto:/i, '').split('?')[0], 120)); continue; }
    const u = absolute(href, pageUrl);
    if (u) found.links.push(u);
  }
  const socialCandidates = {};
  for (const link of found.links) {
    let host = '';
    try { host = new URL(link).hostname.toLowerCase(); } catch { continue; }
    for (const [key, re] of SOCIALS) {
      if (!re.test(host)) continue;
      // Exclut les boutons de partage et les modules intégrés.
      if (/(sharer|share|dialog|plugins|intent|embed|login|tr\?|\/p\/|\/reel|\/watch)/i.test(link) && key !== 'youtube') continue;
      const cleanLink = link.split('?')[0].replace(/\/+$/, '');
      (socialCandidates[key] ||= []).push(cleanLink);
    }
    if (!found.booking && BOOKING_HOSTS.test(link) && !SOCIALS.some(([, re]) => re.test(host))) found.booking = cleanTrackingParams(link);
  }
  for (const [key, candidates] of Object.entries(socialCandidates)) {
    const unique = [...new Set(candidates)];
    // Sous-page d'établissement : le compte dont l'identifiant reprend le slug passe avant celui de la maison mère.
    unique.sort((a, b) => overlap(b, identity.slug) - overlap(a, identity.slug));
    found.socials[key] = unique[0];
  }

  // Téléphones lisibles dans le texte (France) si aucun lien tel:.
  const plain = decode(text.replace(/<[^>]+>/g, '\n'));
  if (!found.phones.length) {
    for (const m of plain.matchAll(/(?:(?:\+|00)33\s?|0)[1-9](?:[\s.-]?\d{2}){4}/g)) found.phones.push(m[0].trim());
  }

  // Adresse dans le texte visible, en complément des données structurées.
  // Une adresse réduite au code postal (« 11100 ») est incomplète : le texte la complète.
  if (!found.address || /^\d{5}$/.test(found.address.trim()) || !found.city) {
    const visible = extractVisibleAddress(plain);
    if ((!found.address || /^\d{5}$/.test(found.address.trim())) && visible.address) found.address = visible.address;
    if (!found.city && visible.city) found.city = visible.city;
  }

  // Horaires en texte libre : jour(s) et plages, même répartis sur plusieurs éléments
  // (« du mercredi au samedi » puis « de 12h à 13h30 et de 19h30 à 21h30 »).
  // Les horaires structurés déjà trouvés priment : on ne complète que les jours absents.
  const structuredDays = new Set();
  for (const h of found.hours) {
    for (const d of h.matchAll(new RegExp(DAY_FULL, 'gi'))) structuredDays.add(DAY_INDEX[d[1].toLowerCase()]);
    for (const d of h.matchAll(/\b(Mo|Tu|We|Th|Fr|Sa|Su)\b/g)) structuredDays.add(['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].indexOf(d[1]));
  }
  const visibleHours = extractVisibleHours(plain)
    .filter((h) => h.closed || !h.days.every((d) => structuredDays.has(d)));
  for (const h of visibleHours) if (!found.hours.includes(h.label)) found.hours.push(h.label);
  // Lignes brutes en repli (formats abrégés « lun. 9h-12h »), sans doublon avec ce qui précède.
  for (const line of plain.split('\n')) {
    const l = line.replace(/\s+/g, ' ').trim();
    if (l.length < 6 || l.length > 150) continue;
    if (!(HOURS_LINE.test(l) || CLOSED_LINE.test(l))) continue;
    const lineDays = [...l.matchAll(new RegExp(DAY_FULL, 'gi'))].map((d) => DAY_INDEX[d[1].toLowerCase()]);
    if (lineDays.length && lineDays.every((d) => structuredDays.has(d))) continue;
    if (lineDays.length && visibleHours.some((h) => lineDays.every((d) => h.days.includes(d)))) continue;
    if (!found.hours.includes(l)) found.hours.push(l);
  }

  // Images : <img>, data-src, srcset, <source>, fonds CSS.
  // Logo d'en-tête (cas Wix : nom de fichier opaque, alt = nom de l'établissement).
  const headerRanges = [...text.matchAll(/<header\b[\s\S]*?<\/header>/gi)].map((m) => [m.index, m.index + m[0].length]);
  const inHeader = (index) => headerRanges.some(([a, b]) => index >= a && index < b);
  for (const m of text.matchAll(/<(?:img|source)\b[^>]*>/gi)) {
    const t = m[0];
    const w = parseInt(attr(t, 'width'), 10) || 0, h = parseInt(attr(t, 'height'), 10) || 0;
    const srcset = attr(t, 'srcset') || attr(t, 'data-srcset');
    const src = bestFromSrcset(srcset, pageUrl) ||
      absolute(attr(t, 'data-src') || attr(t, 'data-lazy-src') || attr(t, 'data-original') || attr(t, 'src'), pageUrl);
    if (!src || src.startsWith('data:')) continue;
    const meta2 = `${src} ${attr(t, 'alt')} ${attr(t, 'class')} ${attr(t, 'id')}`;
    const isLogo = /logo/i.test(meta2) && !/(partenaire|partner|sponsor|client|label|certif)/i.test(meta2);
    if (isLogo) { found.logos.push({url: cleanTrackingParams(src), score: 60, label: meta2}); continue; }
    const alt = attr(t, 'alt');
    if (inHeader(m.index) && alt && (overlap(alt, found.siteName) > 0 || overlap(alt, found.title) > 0)
      && !/(partenaire|partner|sponsor|label|certif)/i.test(meta2)) {
      found.logos.push({url: cleanTrackingParams(src), score: 55, label: meta2});
      continue;
    }
    if ((w && w < 120) || (h && h < 120) || (!GOOD_EXT.test(src) && !/^<img\b/i.test(t)) || BAD_IMAGE.test(src)) continue;
    found.images.push({url: src, score: 30 + Math.min(40, Math.round(w / 40)) + (attr(t, 'alt') ? 5 : 0)});
  }
  for (const m of text.matchAll(/background(?:-image)?\s*:[^;"']*url\(\s*['"]?([^'")\s]+)['"]?\s*\)/gi)) {
    const u = absolute(m[1], pageUrl);
    if (u && GOOD_EXT.test(u) && !BAD_IMAGE.test(u)) found.images.push({url: u, score: 35});
  }
  for (const t of tags(html, 'link')) {
    const rel = attr(t, 'rel').toLowerCase();
    if (/apple-touch-icon|^icon$|shortcut icon/.test(rel)) {
      const u = absolute(attr(t, 'href'), pageUrl);
      if (u && !/\.svg(\?|$)/i.test(u) && !/\.ico(\?|$)/i.test(u)) found.logos.push({url: cleanTrackingParams(u), score: 40, label: `${found.siteName} ${u}`});
    }
  }
  // Identité : sur une sous-page d'établissement, la page prime sur la maison mère
  // (og:site_name, logo d'en-tête, coordonnées génériques du site).
  const lead = titleLead(found.title);
  const ogLead = titleLead(ogTitle);
  const entityScore = (e) => {
    let score = 0;
    if (identity.isSubpage) {
      score += overlap(e.name, identity.slug) * 30;
      score += overlap(e.name, lead) * 20;
      score += overlap(e.url, identity.slug) * 20;
      if (/(Restaurant|LocalBusiness|Hotel|Store|Cafe|Bar|Place|Lodging|Camp|Spa|Salon|Clinic|Gym)/i.test(e.type)) score += 15;
      if (found.siteName && norm(e.name) === norm(found.siteName)) score -= 25;
    } else if (found.siteName && norm(e.name) === norm(found.siteName)) score += 20;
    return score;
  };
  const chosen = [...entities].sort((a, b) => entityScore(b) - entityScore(a))[0];
  const chosenMatchesPage = chosen && (overlap(chosen.name, identity.slug) > 0 || overlap(chosen.name, lead) > 0 || overlap(chosen.url, identity.slug) > 0);
  if (identity.isSubpage) {
    found.name = (chosenMatchesPage && chosen.name) ||
      (lead && norm(lead) !== norm(found.siteName) ? lead : '') ||
      (h1 && norm(h1) !== norm(found.siteName) ? h1 : '') ||
      (ogLead && norm(ogLead) !== norm(found.siteName) ? ogLead : '') ||
      slugName(identity.slug) || found.siteName;
  } else {
    found.name = found.siteName || chosen?.name || ogLead || lead || h1;
  }
  found.name = sanitizeClientName(found.name, pageUrl);
  if (isUrlLikeName(found.title)) found.title = found.name;
  if (chosen && (!identity.isSubpage || chosenMatchesPage)) {
    const phoneKey = (p) => p.replace(/\D/g, '');
    found.phones = [...chosen.phones, ...found.phones.filter((p) => !chosen.phones.some((c) => phoneKey(c) === phoneKey(p)))];
    found.emails = [...chosen.emails, ...found.emails.filter((e) => !chosen.emails.includes(e))];
    if (chosen.address && !/^\d{5}$/.test(chosen.address.trim())) found.address = chosen.address;
    if (chosen.city) found.city = chosen.city;
  }
  if (identity.isSubpage && found.siteName && norm(found.name) !== norm(found.siteName)) {
    let hasPageLogo = false;
    for (const logo of found.logos) {
      const pageMatch = overlap(logo.label || logo.url, identity.slug) + overlap(logo.label || logo.url, found.name);
      const siteMatch = overlap(logo.label || logo.url, found.siteName);
      if (pageMatch > siteMatch) { logo.score += 50; hasPageLogo = true; }
      else if (siteMatch > 0) logo.score -= 30;
    }
    if (found.logos.length && !hasPageLogo) {
      found.logoWarning = `Logo à vérifier : celui détecté semble être celui de ${found.siteName} (maison mère), pas de ${found.name} — remplace-le par le logo de l'établissement.`;
    }
    const parentSocials = Object.entries(found.socials)
      .filter(([, url]) => overlap(url, identity.slug) === 0 && overlap(url, found.siteName) > 0)
      .map(([key]) => key);
    if (parentSocials.length) {
      found.socialWarning = `Réseaux à vérifier : ${parentSocials.join(', ')} semble${parentSocials.length > 1 ? 'nt' : ''} appartenir à ${found.siteName} (maison mère).`;
    }
  }
  return found;
}

/** Pages du même site qui méritent d'être lues (contact, horaires, galerie…). */
export function usefulLinks(links, startUrl, limit = 5) {
  let host = '';
  try { host = new URL(startUrl).hostname.replace(/^www\./, ''); } catch { return []; }
  const out = [];
  for (const l of links) {
    try {
      const u = new URL(l);
      if (u.hostname.replace(/^www\./, '') !== host) continue;
      if (/\.(?:jpe?g|png|webp|gif|pdf|zip|svg|mp4)$/i.test(u.pathname)) continue;
      if (!USEFUL_PAGE.test(u.pathname)) continue;
      const key = u.origin + u.pathname.replace(/\/+$/, '');
      if (key === new URL(startUrl).origin + new URL(startUrl).pathname.replace(/\/+$/, '')) continue;
      if (!out.some((x) => x.key === key)) out.push({key, href: u.href});
    } catch { /* lien invalide */ }
  }
  return out.slice(0, limit).map((x) => x.href);
}

const uniqueBy = (list, keyOf) => { const seen = new Set(); return list.filter((x) => { const k = keyOf(x); if (!k || seen.has(k)) return false; seen.add(k); return true; }); };
const rank = (list, keyOf, limit) => {
  // Une même photo peut exister en plusieurs tailles : on garde la mieux notée.
  const best = new Map();
  for (const item of list) {
    const k = keyOf(item.url);
    if (!best.has(k) || item.score > best.get(k).score) best.set(k, item);
  }
  return [...best.values()].sort((a, b) => b.score - a.score).slice(0, limit).map((x) => x.url);
};

/**
 * Parcourt le site : page d'accueil + au plus `maxPages - 1` pages utiles.
 * fetchPage(url) → {html, finalUrl} ; lève une erreur si la page est inaccessible (la page est alors ignorée).
 */
export async function crawlSite(startUrl, fetchPage, {maxPages = 6, maxPhotos = 60, followLinks = true} = {}) {
  const pages = [];
  const notes = [];
  const results = [];
  const queue = [startUrl];
  const visited = new Set();
  while (queue.length && pages.length < maxPages) {
    const url = queue.shift();
    if (visited.has(url)) continue;
    visited.add(url);
    try {
      const {html, finalUrl} = await fetchPage(url);
      const parsed = parsePage(html, finalUrl || url);
      results.push(parsed);
      pages.push(finalUrl || url);
      if (followLinks && pages.length === 1) {
        for (const next of usefulLinks(parsed.links, finalUrl || url, maxPages - 1)) if (!visited.has(next)) queue.push(next);
      }
    } catch (e) {
      notes.push(`Page ignorée : ${url} (${String(e?.message || e).slice(0, 80)})`);
    }
  }
  if (!results.length) return {ok: false, notes: notes.length ? notes : ['Site inaccessible.'], pages};

  const first = results[0];
  const phones = uniqueBy(results.flatMap((r) => r.phones), (p) => p.replace(/\D/g, ''));
  const emails = uniqueBy(results.flatMap((r) => r.emails), (e) => e.toLowerCase());
  const hours = uniqueBy(results.flatMap((r) => r.hours), (h) => h.toLowerCase()).slice(0, 14);
  const socials = {};
  for (const r of results) for (const [k, v] of Object.entries(r.socials)) socials[k] ||= v;
  const fiche = {
    nom: sanitizeClientName(first.name || first.title, startUrl),
    adresse: results.map((r) => r.address).find(Boolean) || '',
    ville: results.map((r) => r.city).find(Boolean) || '',
    tel: phones[0] || '',
    email: emails[0] || '',
    site: cleanTrackingParams(startUrl),
    facebook: socials.facebook || '',
    instagram: socials.instagram || '',
    booking: results.map((r) => r.booking).find(Boolean) || '',
    description: results.map((r) => r.description).find(Boolean) || '',
    horaires: hours,
    services: uniqueBy(results.flatMap((r) => r.services), (s) => s.toLowerCase()).slice(0, 30),
    autres: Object.fromEntries(Object.entries(socials).filter(([k]) => !['facebook', 'instagram'].includes(k))),
  };
  const photos = rank(results.flatMap((r) => r.images).map((im) => ({...im, url: cleanTrackingParams(im.url)})), imageKey, maxPhotos);
  const logos = rank(results.flatMap((r) => r.logos).filter((l) => isPlausibleLogoUrl(l.url)).map((l) => ({...l, url: cleanTrackingParams(l.url)})), imageKey, 8);
  // Avertissements d'identité en tête : l'assistant affiche la première note dans le récapitulatif.
  if (first.logoWarning) notes.unshift(first.logoWarning);
  if (first.socialWarning) notes.splice(first.logoWarning ? 1 : 0, 0, first.socialWarning);
  if (!logos.length) notes.push('Aucun logo fiable détecté sur le site — ajoute le logo du client manuellement.');
  if (!hours.length) notes.push('Aucun horaire trouvé sur le site.');
  if (!fiche.facebook && !fiche.instagram) notes.push('Aucun lien Facebook ou Instagram trouvé sur le site.');
  if (!photos.length) notes.push('Aucune photo exploitable trouvée sur le site.');
  const videos = [...new Set(results.flatMap((r) => r.videos).map(cleanTrackingParams))].slice(0, 30);
  return {ok: true, fiche, photos, logos, videos, notes, pages, emails, phones};
}
