import {makePanoramaVariant, panoramaVariantOf, PANORAMA_THUMB_QUALITY, PANORAMA_THUMB_WIDTH} from './panoVariants';

/**
 * Vignettes légères des panoramas (demande de Sylvain, 2026-12-16) : partout où
 * un panorama s'affiche en petit — grille des panoramas, texture des sphères
 * « bulles », aperçus — on sert une vignette de 640 px, jamais l'image pleine
 * taille. Avant, la grille et les sphères téléchargeaient le panorama entier
 * (plusieurs Mo, parfois 25 Mo) pour un affichage de quelques centaines de
 * pixels : les vignettes lointaines restaient sombres de longues secondes.
 *
 * Résolution d'une vignette, de la source la plus légère à la plus lourde :
 *  1. la variante stockée « thumb » 640 (générée à l'envoi / à la régénération) ;
 *  2. la variante stockée « preview » 2048, réduite à 640 en mémoire ;
 *  3. une source locale (blob:/data:, déjà téléchargée par le chargeur de la
 *     visite) réduite en mémoire — aucun réseau ;
 *  4. en tout dernier recours seulement (aucune variante stockée n'existe,
 *     visite ancienne), la source elle-même, téléchargée une fois, réduite
 *     en mémoire et mise en cache : l'affichage reste la vignette de 640 px.
 *
 * Le service traite les demandes par priorité (les vignettes visibles
 * d'abord), avec une concurrence bornée, un cache LRU et une notification
 * à chaque vignette prête (l'affichage se met à jour au fil de l'eau).
 */
export type ThumbFetcher = (candidate: string) => Promise<Blob | null>;

/** Candidats de téléchargement d'une vignette, du plus léger au plus lourd. */
export function thumbCandidates(source: string): string[] {
  if (!source) return [];
  if (/^(data:|blob:)/i.test(source)) return [source];
  const out: string[] = [];
  for (const kind of ['thumb', 'preview'] as const) {
    const variant = panoramaVariantOf(source, kind);
    if (variant && variant !== source && !out.includes(variant)) out.push(variant);
  }
  out.push(source);
  return out;
}

type ThumbEntry = {
  source: string;
  status: 'queued' | 'working' | 'done' | 'failed';
  thumbUrl?: string;
  lightUrl?: string;
  ownLight?: boolean;
};

export type PanoThumbService = {
  /** Vignette prête (URL blob:) pour une scène, ou undefined. Lecture synchrone, pensée pour les boucles de rendu. */
  get: (sceneId: string) => string | undefined;
  /** Source légère téléchargée (blob:) ayant servi à la vignette : alimente les vues perspectives de la grille. */
  getLightSource: (sceneId: string) => string | undefined;
  /** Déclare (ou met à jour) la source d'un panorama et demande sa vignette. */
  request: (sceneId: string, source: string) => void;
  /** Réordonne la file : les scènes listées (visibles) passent devant, dans l'ordre donné. */
  setPriority: (sceneIds: readonly string[]) => void;
  /** Notifié à chaque vignette prête ou source mise à jour. Renvoie le désabonnement. */
  subscribe: (cb: () => void) => () => void;
  dispose: () => void;
};

export function createPanoThumbService(opts: {
  fetchBlob: ThumbFetcher;
  /** Réduction d'un blob en vignette (injectable pour les tests ; défaut : la vraie réduction canvas). */
  makeVariant?: (blob: Blob, width: number, quality: number) => Promise<Blob>;
  concurrency?: number;
  maxCache?: number;
  width?: number;
}): PanoThumbService {
  const makeVariant = opts.makeVariant ?? ((blob: Blob, w: number, q: number) => makePanoramaVariant(blob, w, q));
  const concurrency = Math.max(1, opts.concurrency ?? 3);
  const maxCache = Math.max(8, opts.maxCache ?? 64);
  const width = opts.width ?? PANORAMA_THUMB_WIDTH;
  const entries = new Map<string, ThumbEntry>();
  const queue: string[] = [];
  const listeners = new Set<() => void>();
  let running = 0;
  let disposed = false;

  const notify = () => { for (const cb of [...listeners]) cb(); };

  const evictOverflow = () => {
    let done = [...entries.entries()].filter(([, e]) => e.status === 'done');
    while (done.length > maxCache) {
      const [sceneId, entry] = done[0];
      entries.delete(sceneId);
      if (entry.thumbUrl && entry.thumbUrl !== entry.lightUrl) URL.revokeObjectURL(entry.thumbUrl);
      if (entry.ownLight && entry.lightUrl) URL.revokeObjectURL(entry.lightUrl);
      done = done.slice(1);
    }
  };

  const process = async (sceneId: string) => {
    const entry = entries.get(sceneId);
    if (!entry || entry.status !== 'working') return;
    const source = entry.source;
    let blob: Blob | null = null;
    let local = false;
    let storedThumb = false;
    const thumbCandidate = panoramaVariantOf(source, 'thumb');
    for (const candidate of thumbCandidates(source)) {
      try { blob = await opts.fetchBlob(candidate); } catch { blob = null; }
      if (disposed) return;
      if (blob) { local = /^(data:|blob:)/i.test(candidate); storedThumb = candidate === thumbCandidate; break; }
    }
    if (!blob) {
      entry.status = 'failed';
      return;
    }
    // La source légère téléchargée sert aussi aux vues perspectives (grille).
    entry.lightUrl = local ? source : URL.createObjectURL(blob);
    entry.ownLight = !local;
    // La vignette stockée est déjà à la bonne taille : pas de seconde réduction.
    const reduced = storedThumb ? null : await makeVariant(blob, width, PANORAMA_THUMB_QUALITY).catch(() => null);
    if (disposed) return;
    entry.thumbUrl = reduced ? URL.createObjectURL(reduced) : entry.lightUrl;
    entry.status = 'done';
    evictOverflow();
    notify();
  };

  const pump = () => {
    if (disposed) return;
    while (running < concurrency && queue.length) {
      const sceneId = queue.shift()!;
      const entry = entries.get(sceneId);
      if (!entry || entry.status !== 'queued') continue;
      entry.status = 'working';
      running++;
      void process(sceneId).finally(() => { running--; pump(); });
    }
  };

  return {
    get: sceneId => {
      const entry = entries.get(sceneId);
      return entry?.status === 'done' ? entry.thumbUrl : undefined;
    },
    getLightSource: sceneId => {
      const entry = entries.get(sceneId);
      return entry?.status === 'done' ? entry.lightUrl : undefined;
    },
    request: (sceneId, source) => {
      if (disposed || !sceneId || !source) return;
      const existing = entries.get(sceneId);
      if (existing) {
        // Même panorama : une vignette déjà prête reste valable (la source
        // hydratée peut passer d'un aperçu à la qualité web sans la refaire).
        if (existing.source === source || existing.status === 'done') return;
        existing.source = source;
        if (existing.status === 'failed') { existing.status = 'queued'; queue.push(sceneId); pump(); }
        return;
      }
      entries.set(sceneId, { source, status: 'queued' });
      queue.push(sceneId);
      pump();
    },
    setPriority: sceneIds => {
      if (disposed) return;
      const front = [...new Set(sceneIds)].filter(id => entries.get(id)?.status === 'queued');
      if (!front.length) return;
      const rest = queue.filter(id => !front.includes(id));
      queue.length = 0;
      queue.push(...front, ...rest);
    },
    subscribe: cb => { listeners.add(cb); return () => { listeners.delete(cb); }; },
    dispose: () => {
      disposed = true;
      listeners.clear();
      queue.length = 0;
      for (const entry of entries.values()) {
        if (entry.thumbUrl && entry.thumbUrl !== entry.lightUrl) URL.revokeObjectURL(entry.thumbUrl);
        if (entry.ownLight && entry.lightUrl) URL.revokeObjectURL(entry.lightUrl);
      }
      entries.clear();
    },
  };
}

/** Récupération réseau par défaut (visites exportées : adresses https directes). */
export const fetchBlobFromUrl: ThumbFetcher = async candidate => {
  try {
    const response = await fetch(candidate);
    if (!response.ok) return null;
    return await response.blob();
  } catch { return null; }
};
