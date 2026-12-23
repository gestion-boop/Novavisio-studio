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

const keyOf = (url: string): string => url;

const cache = new Map<string, string>(); // clé -> object URL de l'aperçu
const noPreview = new Set<string>(); // clés pour lesquelles un aperçu est inutile/impossible
const inFlight = new Map<string, Promise<string | undefined>>();
let generationQueue: Promise<unknown> = Promise.resolve();
const pinned=new Map<string,number>(),retired=new Set<string>();
function retirePreview(url:string){if(!url.startsWith('blob:'))return;if(pinned.has(url))retired.add(url);else URL.revokeObjectURL(url);}
/** An iframe may still be starting when its entry leaves the LRU. */
export function retainPanoramaPreview(url:string):()=>void{
  pinned.set(url,(pinned.get(url)??0)+1);
  return ()=>{const count=pinned.get(url)??0;if(count>1)pinned.set(url,count-1);else{pinned.delete(url);if(retired.delete(url))URL.revokeObjectURL(url);}};
}

const markNoPreview=(key:string)=>{noPreview.add(key);while(noPreview.size>MAX_PREVIEWS*2)noPreview.delete(noPreview.values().next().value!);};

/** Enregistre un aperçu (utilisé par le générateur, et par les tests). Révoque l'ancien si remplacé. */
export function cachePanoramaPreview(sourceUrl: string, previewUrl: string): void {
  const key = keyOf(sourceUrl);
  const old = cache.get(key);
  if (old === previewUrl) return;
  if (old) retirePreview(old);
  cache.delete(key);
  cache.set(key, previewUrl);
  while (cache.size > MAX_PREVIEWS) {
    const first = cache.keys().next();
    if (first.done) break;
    const evicted = cache.get(first.value)!;
    cache.delete(first.value);
    retirePreview(evicted);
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
    if (!response.ok) { markNoPreview(key); return undefined; }
    const blob = await response.blob();
    if (blob.size < MIN_BYTES_FOR_PREVIEW) { markNoPreview(key); return undefined; }
    // Check native dimensions before reducing; checking the resized bitmap
    // against 2048 treated every successful resize as already small.
    const bitmap = await createImageBitmap(blob);
    try {
      if (bitmap.width <= PANORAMA_PREVIEW_WIDTH) { markNoPreview(key); return undefined; }
      const canvas = document.createElement('canvas');
      canvas.width = PANORAMA_PREVIEW_WIDTH;
      canvas.height = Math.max(1, Math.round(PANORAMA_PREVIEW_WIDTH * bitmap.height / bitmap.width));
      const ctx = canvas.getContext('2d');
      if (!ctx) { markNoPreview(key); return undefined; }
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const out = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.82));
      if (!out) { markNoPreview(key); return undefined; }
      const previewUrl = URL.createObjectURL(out);
      cachePanoramaPreview(sourceUrl, previewUrl);
      return previewUrl;
    } finally { bitmap.close(); }
  } catch {
    markNoPreview(key);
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
  for (const url of cache.values()) retirePreview(url);
  cache.clear();
  noPreview.clear();
  inFlight.clear();
}
