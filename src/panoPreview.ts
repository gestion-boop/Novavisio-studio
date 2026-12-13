/**
 * Aperçus réduits des panoramas (2048 px de large) pour une apparition rapide.
 *
 * Problème : un panorama Giraffe fait 25-30 Mo (8192×4096, soit ~134 Mo décodés). À chaque
 * changement de scène, le navigateur décode l'image entière et l'envoie au GPU avant le premier
 * affichage : plusieurs secondes d'attente, même pour un panorama déjà visité.
 *
 * Correctif : en arrière-plan (voisins de la scène courante), on prépare une copie réduite
 * 2048×1024 (~16 fois moins de pixels à décoder/transférer). Au changement de scène, si l'aperçu
 * est prêt, il s'affiche d'abord (quasi immédiat), puis la pleine résolution le remplace en place,
 * même position et même zoom. Les originaux stockés ne sont jamais modifiés ni dégradés :
 * l'aperçu n'existe qu'en mémoire, le temps de la session.
 */
export const PANORAMA_PREVIEW_WIDTH = 2048;
/** En dessous de ce poids, le panorama s'affiche déjà vite : aucun aperçu à préparer. */
const MIN_BYTES_FOR_PREVIEW = 1_500_000;
/** Nombre d'aperçus gardés en mémoire (les plus récemment utilisés). */
const MAX_PREVIEWS = 5;

const keyOf = (url: string): string =>
  url.length < 300 ? url : url.length + ':' + url.slice(0, 64) + ':' + url.slice(-64);

const cache = new Map<string, string>(); // clé -> object URL de l'aperçu
const noPreview = new Set<string>(); // clés pour lesquelles un aperçu est inutile/impossible
const inFlight = new Map<string, Promise<string | undefined>>();
let generationQueue: Promise<unknown> = Promise.resolve();

/** Enregistre un aperçu (utilisé par le générateur, et par les tests). Révoque l'ancien si remplacé. */
export function cachePanoramaPreview(sourceUrl: string, previewUrl: string): void {
  const key = keyOf(sourceUrl);
  const old = cache.get(key);
  if (old === previewUrl) return;
  if (old) URL.revokeObjectURL(old);
  cache.delete(key);
  cache.set(key, previewUrl);
  while (cache.size > MAX_PREVIEWS) {
    const first = cache.keys().next();
    if (first.done) break;
    const evicted = cache.get(first.value)!;
    cache.delete(first.value);
    if (evicted.startsWith('blob:')) URL.revokeObjectURL(evicted);
  }
}

/** Aperçu réduit déjà prêt pour ce panorama, ou undefined (jamais d'attente ici). */
export function getCachedPanoramaPreview(sourceUrl: string): string | undefined {
  if (!sourceUrl || sourceUrl.startsWith('data:image/svg')) return undefined;
  const key = keyOf(sourceUrl);
  const hit = cache.get(key);
  if (hit) { cache.delete(key); cache.set(key, hit); } // LRU : remonte en fin
  return hit;
}

async function generate(sourceUrl: string): Promise<string | undefined> {
  const key = keyOf(sourceUrl);
  try {
    const response = await fetch(sourceUrl);
    if (!response.ok) { noPreview.add(key); return undefined; }
    const blob = await response.blob();
    if (blob.size < MIN_BYTES_FOR_PREVIEW) { noPreview.add(key); return undefined; }
    let bitmap: ImageBitmap;
    try {
      bitmap = await createImageBitmap(blob, { resizeWidth: PANORAMA_PREVIEW_WIDTH, resizeHeight: PANORAMA_PREVIEW_WIDTH / 2, resizeQuality: 'high' });
    } catch {
      bitmap = await createImageBitmap(blob);
    }
    try {
      if (bitmap.width <= PANORAMA_PREVIEW_WIDTH) { noPreview.add(key); return undefined; }
      const canvas = document.createElement('canvas');
      canvas.width = PANORAMA_PREVIEW_WIDTH;
      canvas.height = Math.max(1, Math.round(PANORAMA_PREVIEW_WIDTH * bitmap.height / bitmap.width));
      const ctx = canvas.getContext('2d');
      if (!ctx) { noPreview.add(key); return undefined; }
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const out = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.82));
      if (!out) { noPreview.add(key); return undefined; }
      const previewUrl = URL.createObjectURL(out);
      cachePanoramaPreview(sourceUrl, previewUrl);
      return previewUrl;
    } finally { bitmap.close(); }
  } catch {
    noPreview.add(key);
    return undefined;
  }
}

/**
 * Prépare l'aperçu réduit d'un panorama, en file séquentielle (un seul décodage à la fois,
 * pour ne pas concurrencer l'affichage de la scène courante). Ne rejette jamais.
 */
export function ensurePanoramaPreview(sourceUrl: string): Promise<string | undefined> {
  if (!sourceUrl || !/^(https?:|data:|blob:)/i.test(sourceUrl)) return Promise.resolve(undefined);
  const ready = getCachedPanoramaPreview(sourceUrl);
  if (ready) return Promise.resolve(ready);
  const key = keyOf(sourceUrl);
  if (noPreview.has(key)) return Promise.resolve(undefined);
  const active = inFlight.get(key);
  if (active) return active;
  const job = generationQueue.then(() => generate(sourceUrl)).finally(() => inFlight.delete(key));
  inFlight.set(key, job);
  generationQueue = job.catch(() => {});
  return job;
}

/** Vide le cache (tests, fermeture de visite). */
export function clearPanoramaPreviews(): void {
  for (const url of cache.values()) if (url.startsWith('blob:')) URL.revokeObjectURL(url);
  cache.clear();
  noPreview.clear();
  inFlight.clear();
}
