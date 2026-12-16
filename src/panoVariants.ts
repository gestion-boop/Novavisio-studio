/**
 * Variantes allégées des panoramas Cloud (générées à l'envoi, stockées à côté du maître).
 *
 * Problème : le maître fait jusqu'à 8192×4096 (25-30 Mo chez Giraffe, ~134 Mo décodés).
 * Le viewer public le téléchargeait en entier avant le moindre affichage : plusieurs
 * secondes à chaque première entrée dans une pièce.
 *
 * Correctif : à l'envoi dans le Cloud, deux variantes JPEG sont stockées à côté du maître,
 * à des chemins DÉDUITS du chemin du maître (aucun champ ajouté aux projets, donc les
 * visites déjà publiées restent valides — sans variante, le viewer retombe sur le maître) :
 *  - « web » 4096 px : qualité par défaut du viewer web (4 fois moins de pixels) ;
 *  - « preview » 2048 px : affichée immédiatement à l'arrivée sur une pièce, puis
 *    remplacée en place par la qualité web, même position et même zoom ;
 *  - « thumb » 640 px : vignette des petits affichages (grille, sphères).
 * Le maître 8192 n'est jamais modifié ; le mode VR/casque continue de le charger.
 */
export const PANORAMA_WEB_WIDTH = 4096;
export const PANORAMA_WEB_QUALITY = 0.88;
export const PANORAMA_STORED_PREVIEW_WIDTH = 2048;
export const PANORAMA_STORED_PREVIEW_QUALITY = 0.82;
/**
 * Vignette 640 px : pour tous les petits affichages (grille des panoramas,
 * texture des sphères « bulles », aperçus) — jamais le panorama pleine taille.
 * Générée comme les autres variantes à l'envoi et à la régénération ; les
 * visites publiées avant son existence retombent sur l'aperçu 2048, puis le maître.
 */
export const PANORAMA_THUMB_WIDTH = 640;
export const PANORAMA_THUMB_QUALITY = 0.78;

export type PanoramaVariantKind = 'web' | 'preview' | 'thumb';
const VARIANT_SUFFIX: Record<PanoramaVariantKind, string> = {
  web: '.web' + PANORAMA_WEB_WIDTH,
  preview: '.preview' + PANORAMA_STORED_PREVIEW_WIDTH,
  thumb: '.thumb' + PANORAMA_THUMB_WIDTH,
};

/**
 * Chemin (ou référence `nvmedia:`) de la variante d'un panorama, déduit du maître :
 * on insère le suffixe de la variante avant l'extension. undefined si la valeur
 * n'a pas d'extension reconnaissable (la variante est alors introuvable, repli maître).
 */
export function panoramaVariantOf(value: string, kind: PanoramaVariantKind): string | undefined {
  const match = /^(.*)(\.[a-z0-9]+)$/i.exec(value);
  if (!match) return undefined;
  return match[1] + VARIANT_SUFFIX[kind] + match[2];
}

export type PanoramaQualityMode = 'web' | 'master';

/**
 * Référence à télécharger pour la pleine qualité d'affichage :
 * la variante web par défaut ; le maître en mode VR, si la variante web est
 * connue absente (projet ancien), ou si son chemin n'est pas déductible.
 */
export function choosePanoramaTarget(masterRef: string, mode: PanoramaQualityMode, webVariantFailed: boolean): string {
  if (mode === 'master' || webVariantFailed) return masterRef;
  return panoramaVariantOf(masterRef, 'web') ?? masterRef;
}

/**
 * Fabrique une variante JPEG réduite d'un panorama. Renvoie null si la source
 * n'est pas plus large que la cible (la variante n'apporterait rien) ou si le
 * décodage échoue (image illisible, vidéo prise pour une image…) : dans tous
 * les cas le maître reste seul maître à bord.
 */
export async function makePanoramaVariant(blob: Blob, targetWidth: number, quality: number): Promise<Blob | null> {
  if (!blob.type.startsWith('image/')) return null;
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(blob);
  } catch {
    return null;
  }
  try {
    if (bitmap.width <= targetWidth) return null;
    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = Math.max(1, Math.round(targetWidth * bitmap.height / bitmap.width));
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));
  } catch {
    return null;
  } finally {
    bitmap.close();
  }
}
