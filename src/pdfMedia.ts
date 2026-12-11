/** Limit imports to 5 MiB for the existing standard Cloud upload path. */
export const PDF_MAX_BYTES = 5 * 1024 * 1024;
const DATA_PREFIX = 'data:application/pdf;base64,';
const hasHeader = (s: string) => /^%PDF-(?:1\.[0-7]|2\.0)/.test(s);
export const pdfPlaceholder = DATA_PREFIX + 'JVBERi0xLjcK'; // Used only when checking a shared project snapshot.

export function isSafePdfData(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > DATA_PREFIX.length+4*Math.ceil(PDF_MAX_BYTES/3) || !value.startsWith(DATA_PREFIX)) return false;
  const data = value.slice(DATA_PREFIX.length);
  if (data.length < 12 || data.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) return false;
  const bytes = data.length * 3 / 4 - (data.endsWith('==') ? 2 : data.endsWith('=') ? 1 : 0);
  return bytes <= PDF_MAX_BYTES && hasHeader(atob(data.slice(0,12)));
}

export async function assertPdfFile(file: Blob) {
  if (file.size > PDF_MAX_BYTES) throw new Error('PDF trop lourd (5 Mo maximum).');
  if (!hasHeader(new TextDecoder().decode(await file.slice(0,8).arrayBuffer()))) throw new Error('ce fichier n’est pas un PDF valide.');
}

/** Convert the app's validated data URI, signed-media blob or exported ZIP
 * attachment into a typed PDF URL. Never embed or trust arbitrary web URLs. */
export async function openableLocalPdf(source: string, signal?: AbortSignal): Promise<Blob> {
  const blobUrl = source.startsWith('blob:') && new URL(source).origin === window.location.origin;
  const zipPath = /^media\/galerie\/bouton-\d+-\d+\.pdf$/.test(source);
  if (!isSafePdfData(source) && !blobUrl && !zipPath) throw new Error('Fichier PDF indisponible.');
  const response = await fetch(source,{signal});
  if (!response.ok) throw new Error('Fichier PDF indisponible.');
  const blob = await response.blob();
  await assertPdfFile(blob);
  return new Blob([blob],{type:'application/pdf'});
}
