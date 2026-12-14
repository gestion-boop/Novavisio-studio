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

/** Reduce a 360° panorama only when the derivative actually weighs less. */
export async function makePanoramaPreview(blob: Blob): Promise<Blob | undefined> {
  if (blob.size < MIN_BYTES_FOR_PREVIEW) return;
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(blob, { resizeWidth: PANORAMA_PREVIEW_WIDTH, resizeQuality: 'high' });
  } catch {
    bitmap = await createImageBitmap(blob);
  }
  try {
    // When Chromium resizes at decode time, bitmap.width is already 2048.
    // That is the successful path, not a reason to discard the preview.
    if(bitmap.width<PANORAMA_PREVIEW_WIDTH || Math.abs(bitmap.width/bitmap.height-2)>.03)return;
    const canvas = document.createElement('canvas');
    canvas.width = Math.min(bitmap.width, PANORAMA_PREVIEW_WIDTH);
    canvas.height = Math.max(1, Math.round(canvas.width * bitmap.height / bitmap.width));
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.82, 0.72]) {
      const out = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));
      if (out && out.size <= 750_000 && out.size < blob.size / 2) return out;
    }
  } finally { bitmap.close(); }
}

async function generate(sourceUrl: string): Promise<string | undefined> {
  const key = keyOf(sourceUrl);
  try {
    const response = await fetch(sourceUrl);
    const out = response.ok ? await makePanoramaPreview(await response.blob()) : undefined;
    if (out) {
      const previewUrl = URL.createObjectURL(out);
      cachePanoramaPreview(sourceUrl, previewUrl);
      return previewUrl;
    }
  } catch { /* An unsupported image keeps the original fallback. */ }
  noPreview.add(key);
}

/** Prepare persisted previews for a public revision, never in the working draft. */
export async function withPublishedPanoramaPreviews<T extends {scenes: {dataUrl:string;dayPreviewDataUrl?:string;kind?:string}[]}>(project:T, progress:(status:string)=>void):Promise<T> {
  const scenes:T['scenes']=[];
  for (const [i,scene] of project.scenes.entries()) {
    const {dayPreviewDataUrl: _obsolete,...next}=scene;
    if(scene.kind!=='video360' && /^data:image\/(jpeg|png|webp);base64,/.test(scene.dataUrl) && scene.dataUrl.length>=MIN_BYTES_FOR_PREVIEW*4/3){
      progress('Préparation des aperçus 360° '+(i+1)+'/'+project.scenes.length+'…');
      try{
        const out=await makePanoramaPreview(await (await fetch(scene.dataUrl)).blob());
        if(out)scenes.push({...next,dayPreviewDataUrl:await new Promise<string>((resolve,reject)=>{
          const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(reader.error);reader.readAsDataURL(out);
        })});
        else scenes.push(next);
      }catch{ scenes.push(next); } // Publishing remains possible if a derivative cannot be made.
    }else scenes.push(next);
  }
  return {...project,scenes};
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
