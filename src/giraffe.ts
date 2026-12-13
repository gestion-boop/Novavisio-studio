import {cloudConfigured, supabase} from './cloud';
import type {GiraffeTourMeta} from '../shared/giraffeCore';

export {parseGiraffeLink, giraffeSphereHotspots, GIRAFFE_SPHERE_STYLE} from '../shared/giraffeCore';
export type {GiraffeLink, GiraffeTourMeta} from '../shared/giraffeCore';

export type GiraffeImportResult = GiraffeTourMeta & {
  kind: 'tour' | 'dashboard';
  tourId?: string;
  url?: string;
  needsPublicLink?: boolean;
  message?: string;
  limits?: string;
};

/** Lit un lien Giraffe360 via le serveur NovaStudio (métadonnées publiques). */
export async function analyzeGiraffeLink(url: string, signal?: AbortSignal): Promise<GiraffeImportResult> {
  if (!cloudConfigured) throw new Error('Le Cloud NovaStudio doit être configuré pour l’import Giraffe360.');
  const {data, error} = await supabase().auth.getSession();
  if (error || !data.session?.access_token) throw new Error('Connecte-toi au Cloud NovaStudio avant l’import Giraffe360.');
  const response = await fetch('/api/giraffe', {
    method: 'POST',
    headers: {'content-type': 'application/json', authorization: 'Bearer ' + data.session.access_token},
    body: JSON.stringify({url}), signal, cache: 'no-store',
  });
  const raw = await response.text();
  let parsed: Record<string, unknown> = {};
  try { parsed = JSON.parse(raw) as Record<string, unknown>; } catch {
    throw new Error('L’import Giraffe360 n’est pas disponible sur cette version de NovaStudio.');
  }
  if (!response.ok) throw new Error(String(parsed.error || 'Erreur Giraffe360 ' + response.status));
  return parsed as unknown as GiraffeImportResult;
}
