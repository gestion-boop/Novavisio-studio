/**
 * Import Giraffe360 en 1 clic depuis l'étape 1 « Départ » (Sylvain, 2026-12-13).
 *
 * L'utilisateur colle un lien Giraffe360 — lien public de visite, lien du
 * tableau de bord, ou identifiant de projet seul — et NovaStudio reconnaît le
 * projet, puis importe panoramas (dans l'ordre Giraffe), noms des pièces,
 * photos, plans, surfaces et lien de visite pour pré-remplir les étapes
 * suivantes.
 *
 * L'import réel passe par l'API Giraffe360 :
 *   GET https://api.giraffe360.com/api/v2/projects/{id}/
 * avec un token Bearer délivré par Giraffe (offre Content Studio Plus et +).
 * Tant que le token n'est pas configuré, aucun import n'est simulé : la
 * fonction renvoie un état « token-manquant » honnête et l'interface propose
 * le repli manuel (dépôt des panoramas à l'étape 4).
 *
 * Le token ne doit jamais être collé dans l'interface ni exposé dans le
 * navigateur en production : il sera lu côté serveur (proxy api/) le jour où
 * Giraffe le délivre. La variable VITE_GIRAFFE_API_TOKEN ne sert qu'à un test
 * local ponctuel.
 */

export type GiraffeLinkKind = 'visite' | 'tableau-de-bord' | 'api' | 'plan-3d' | 'identifiant';

export type GiraffeProjectRef = {
  kind: GiraffeLinkKind;
  /** Identifiant Giraffe extrait (projet, visite ou plan selon le lien). */
  id: string;
  /** Espace de travail Giraffe, quand le lien du tableau de bord le porte. */
  workspace?: string;
  /** Lien public de visite, quand il est connu depuis le lien collé. */
  tourUrl?: string;
  /** Lien visionneuse plan 3D + Sun Path Giraffe, quand le lien collé le porte. */
  plan3dUrl?: string;
  /** URL API du projet, prête pour l'appel authentifié. */
  apiUrl: string;
  /** Libellé lisible du type de lien reconnu. */
  label: string;
};

export type GiraffeParseResult =
  | {ok: true; ref: GiraffeProjectRef}
  | {ok: false; error: string};

const GIRAFFE_ID = /^[a-f0-9]{32}$/i;
const GIRAFFE_UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;

export const giraffeApiUrl = (id: string): string =>
  `https://api.giraffe360.com/api/v2/projects/${encodeURIComponent(id)}/`;

const isGiraffeId = (value: string): boolean => GIRAFFE_ID.test(value) || GIRAFFE_UUID.test(value);

/**
 * Reconnaît un lien Giraffe360 collé à l'étape 1 et en extrait l'identifiant.
 * Formats acceptés :
 * - visite publique : https://tour.giraffe360.com/<id>/
 * - tableau de bord : https://dashboard.giraffe360.com/fr/<espace>/projects/<id>/
 *   (avec ou sans préfixe de langue)
 * - API : https://api.giraffe360.com/api/v2/projects/<id>/
 * - plan 3D : https://view.giraffe360.com/3d-floor-plan/<id>/
 * - identifiant seul : 32 caractères hexadécimaux ou UUID
 */
export function parseGiraffeLink(raw: string): GiraffeParseResult {
  const value = String(raw || '').trim();
  if (!value) return {ok: false, error: 'Colle un lien Giraffe360 ou un identifiant de projet.'};

  if (isGiraffeId(value)) {
    return {
      ok: true,
      ref: {kind: 'identifiant', id: value.toLowerCase(), apiUrl: giraffeApiUrl(value.toLowerCase()), label: 'Identifiant de projet Giraffe'},
    };
  }

  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(value) ? value : 'https://' + value);
  } catch {
    return {ok: false, error: "Ce lien n'est pas lisible. Colle le lien Giraffe360 complet ou l'identifiant du projet."};
  }
  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  const segments = url.pathname.split('/').filter(Boolean);

  if (host === 'tour.giraffe360.com') {
    const id = segments[0] || '';
    if (!isGiraffeId(id)) return {ok: false, error: "Lien de visite Giraffe reconnu, mais l'identifiant de la visite est illisible."};
    return {
      ok: true,
      ref: {
        kind: 'visite', id: id.toLowerCase(), label: 'Lien public de visite Giraffe',
        tourUrl: `https://tour.giraffe360.com/${id.toLowerCase()}/`,
        apiUrl: giraffeApiUrl(id.toLowerCase()),
      },
    };
  }

  if (host === 'dashboard.giraffe360.com') {
    const projectsIndex = segments.indexOf('projects');
    const id = projectsIndex >= 0 ? segments[projectsIndex + 1] || '' : '';
    if (!isGiraffeId(id)) {
      return {ok: false, error: "Lien du tableau de bord Giraffe reconnu, mais aucun identifiant de projet n'y figure. Ouvre le projet dans Giraffe et copie son lien."};
    }
    // .../<langue>/<espace>/projects/<id> : l'espace précède « projects »,
    // sauf si c'est le préfixe de langue seul.
    const before = projectsIndex > 0 ? segments[projectsIndex - 1] : '';
    const workspace = before && !/^[a-z]{2}$/i.test(before) ? before : undefined;
    return {
      ok: true,
      ref: {
        kind: 'tableau-de-bord', id: id.toLowerCase(), workspace,
        label: workspace ? `Projet Giraffe de l'espace « ${workspace} »` : 'Projet Giraffe (tableau de bord)',
        apiUrl: giraffeApiUrl(id.toLowerCase()),
      },
    };
  }

  if (host === 'api.giraffe360.com') {
    const projectsIndex = segments.indexOf('projects');
    const id = projectsIndex >= 0 ? segments[projectsIndex + 1] || '' : '';
    if (!isGiraffeId(id)) return {ok: false, error: "Lien API Giraffe reconnu, mais l'identifiant du projet est illisible."};
    return {
      ok: true,
      ref: {kind: 'api', id: id.toLowerCase(), label: 'Lien API du projet Giraffe', apiUrl: giraffeApiUrl(id.toLowerCase())},
    };
  }

  if (host === 'view.giraffe360.com' && segments[0] === '3d-floor-plan') {
    const id = segments[1] || '';
    if (!isGiraffeId(id)) return {ok: false, error: "Lien de plan 3D Giraffe reconnu, mais son identifiant est illisible."};
    return {
      ok: true,
      ref: {kind: 'plan-3d', id: id.toLowerCase(), label: 'Plan 3D Giraffe', plan3dUrl: `https://view.giraffe360.com/3d-floor-plan/${id.toLowerCase()}/?lsf=1`, apiUrl: giraffeApiUrl(id.toLowerCase())},
    };
  }

  if (host.endsWith('giraffe360.com')) {
    return {ok: false, error: "C'est bien un lien Giraffe360, mais pas un lien de projet ou de visite reconnu. Colle le lien public de la visite ou le lien du projet dans le tableau de bord."};
  }
  return {ok: false, error: "Ce lien n'est pas un lien Giraffe360. Colle le lien public de la visite (tour.giraffe360.com), le lien du projet (dashboard.giraffe360.com) ou l'identifiant du projet."};
}

// ---------------------------------------------------------------------------
// Couche d'import : forme normalisée attendue par les étapes suivantes.
// ---------------------------------------------------------------------------

export type GiraffePanorama = {
  id: string;
  /** Nom de la pièce, tel que Giraffe le nomme (renommage automatique). */
  name: string;
  floor?: string;
  /** Superficie de la pièce en m², quand Giraffe la fournit. */
  surfaceM2?: number;
  url: string;
};
/** Pièce du plan 2D : nom + surface définis automatiquement, sphère associée. */
export type GiraffeRoom = {
  name: string;
  surfaceM2?: number;
  floor?: string;
  /** Id du panorama Giraffe de cette pièce, quand il est connu. */
  panoramaId?: string;
};
export type GiraffePhoto = {id: string; name: string; url: string};
export type GiraffePlan = {id: string; name: string; url: string; surfaceM2?: number; rooms?: GiraffeRoom[]};
export type GiraffeProjectImport = {
  id: string;
  title: string;
  tourUrl: string;
  /** Panoramas dans l'ordre exact où Giraffe les a créés. */
  panoramas: GiraffePanorama[];
  photos: GiraffePhoto[];
  plans: GiraffePlan[];
  /** Surface totale en m² si Giraffe la fournit. */
  totalSurfaceM2?: number;
  bedrooms?: number;
  bathrooms?: number;
  floors?: number;
  /** Pièces (nom + surface + sphère) pour le plan 2D cliquable et l'en-tête de visite. */
  rooms: GiraffeRoom[];
  /** Lien visionneuse plan 3D + Sun Path Giraffe, intégré tel quel. */
  plan3dUrl?: string;
};

export type GiraffeImportOutcome =
  | {status: 'ok'; project: GiraffeProjectImport}
  | {status: 'token-manquant'; ref: GiraffeProjectRef}
  | {status: 'erreur'; message: string};

/** Token API Giraffe configuré pour un test local (jamais saisi dans l'UI). */
export function giraffeApiToken(): string {
  try {
    return String((import.meta as {env?: Record<string, string | undefined>}).env?.VITE_GIRAFFE_API_TOKEN || '').trim();
  } catch {
    return '';
  }
}
export const giraffeImportConfigured = (): boolean => giraffeApiToken().length > 0;

const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
const asArray = (value: unknown): unknown[] => Array.isArray(value) ? value : [];
const asString = (value: unknown): string => typeof value === 'string' ? value.trim() : '';
const asNumber = (value: unknown): number | undefined => {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) && n > 0 ? n : undefined;
};
const firstString = (record: Record<string, unknown>, keys: string[]): string => {
  for (const key of keys) {
    const value = asString(record[key]);
    if (value) return value;
  }
  return '';
};

/**
 * Normalise la réponse de GET /api/v2/projects/{id}/ vers la forme NovaStudio.
 * Lecture défensive : seuls les champs réellement présents sont repris, rien
 * n'est inventé. L'ordre des panoramas est celui renvoyé par Giraffe.
 * À ajuster sur la vraie réponse le jour où le token arrive.
 */
export function normalizeGiraffeProject(payload: unknown, ref: GiraffeProjectRef): GiraffeProjectImport {
  const root = asRecord(payload);
  const project = Object.keys(asRecord(root.project)).length ? asRecord(root.project) : root;
  const media = asRecord(project.media);

  const panoramas = asArray(project.panoramas ?? media.panoramas ?? project.virtual_tour_panoramas)
    .map((item, index) => {
      const record = asRecord(item);
      return {
        id: firstString(record, ['id', 'uuid', 'name']) || `panorama-${index + 1}`,
        name: firstString(record, ['room_name', 'name', 'title', 'label']) || `Panorama ${index + 1}`,
        floor: firstString(record, ['floor', 'floor_name', 'level']) || undefined,
        surfaceM2: asNumber(record.surface_m2 ?? record.area_m2 ?? record.surface ?? record.room_surface_m2),
        url: firstString(record, ['url', 'download_url', 'image_url', 'file_url', 'src']),
      };
    })
    .filter(pano => pano.url);

  const photos = asArray(project.photos ?? media.photos ?? project.still_photos)
    .map((item, index) => {
      const record = asRecord(item);
      return {
        id: firstString(record, ['id', 'uuid', 'name']) || `photo-${index + 1}`,
        name: firstString(record, ['name', 'title', 'label']) || `Photo ${index + 1}`,
        url: firstString(record, ['url', 'download_url', 'image_url', 'file_url', 'src']),
      };
    })
    .filter(photo => photo.url);

  const plans = asArray(project.floor_plans ?? media.floor_plans ?? project.plans)
    .map((item, index) => {
      const record = asRecord(item);
      return {
        id: firstString(record, ['id', 'uuid', 'name']) || `plan-${index + 1}`,
        name: firstString(record, ['name', 'title', 'label', 'floor_name']) || `Plan ${index + 1}`,
        url: firstString(record, ['url', 'download_url', 'image_url', 'file_url', 'src']),
        surfaceM2: asNumber(record.surface_m2 ?? record.area_m2 ?? record.surface),
        rooms: asArray(record.rooms ?? record.room_areas).map(room => {
          const r = asRecord(room);
          return {
            name: firstString(r, ['name', 'room_name', 'title', 'label']),
            surfaceM2: asNumber(r.surface_m2 ?? r.area_m2 ?? r.surface),
            floor: firstString(r, ['floor', 'floor_name', 'level']) || undefined,
            panoramaId: firstString(r, ['panorama_id', 'scene_id', 'panorama']) || undefined,
          };
        }).filter(room => room.name),
      };
    })
    .filter(plan => plan.url);

  const tour = asRecord(project.virtual_tour);
  // Pièces pour le plan cliquable et l'en-tête « Pièce | surface » :
  // d'abord les pièces des plans, sinon les panoramas nommés par pièce.
  const planRooms = plans.flatMap(plan => plan.rooms ?? []);
  const rooms: GiraffeRoom[] = planRooms.length ? planRooms : panoramas.map(pano => ({
    name: pano.name, surfaceM2: pano.surfaceM2, floor: pano.floor, panoramaId: pano.id,
  }));
  const plan3d = asRecord(project.floor_plan_3d ?? project.plan_3d);
  return {
    id: firstString(project, ['id', 'uuid']) || ref.id,
    title: firstString(project, ['title', 'name']) || '',
    tourUrl: firstString(project, ['tour_url', 'virtual_tour_url', 'public_url'])
      || firstString(tour, ['url', 'public_url'])
      || ref.tourUrl
      || '',
    panoramas,
    photos,
    plans,
    totalSurfaceM2: asNumber(project.total_surface_m2 ?? project.surface_m2 ?? project.living_area_m2),
    bedrooms: asNumber(project.bedrooms ?? project.bedroom_count),
    bathrooms: asNumber(project.bathrooms ?? project.bathroom_count),
    floors: asNumber(project.floors ?? project.floor_count),
    rooms,
    plan3dUrl: firstString(project, ['floor_plan_3d_url', 'plan_3d_url', 'sun_path_url'])
      || firstString(plan3d, ['url', 'viewer_url', 'public_url'])
      || ref.plan3dUrl
      || undefined,
  };
}

/**
 * Importe un projet Giraffe via l'API. Sans token configuré, renvoie
 * « token-manquant » sans aucun appel réseau et sans fausses données :
 * l'interface propose alors le dépôt manuel à l'étape 4.
 */
export async function importGiraffeProject(
  ref: GiraffeProjectRef,
  options?: {token?: string; fetchImpl?: typeof fetch},
): Promise<GiraffeImportOutcome> {
  const token = String(options?.token ?? giraffeApiToken()).trim();
  if (!token) return {status: 'token-manquant', ref};
  const fetchImpl = options?.fetchImpl ?? fetch;
  try {
    const response = await fetchImpl(ref.apiUrl, {
      headers: {Authorization: `Bearer ${token}`, Accept: 'application/json'},
    });
    if (response.status === 401 || response.status === 403) {
      return {status: 'erreur', message: "Giraffe a refusé le token API (401/403). Vérifie le token délivré par Giraffe, puis réessaie."};
    }
    if (response.status === 404) {
      return {status: 'erreur', message: "Projet Giraffe introuvable via l'API (404). Vérifie le lien collé, ou dépose les panoramas à l'étape 4."};
    }
    if (!response.ok) {
      return {status: 'erreur', message: `L'API Giraffe a répondu ${response.status}. Réessaie plus tard, ou dépose les panoramas à l'étape 4.`};
    }
    const payload = await response.json() as unknown;
    return {status: 'ok', project: normalizeGiraffeProject(payload, ref)};
  } catch {
    return {status: 'erreur', message: "Impossible de joindre l'API Giraffe pour le moment. Réessaie plus tard, ou dépose les panoramas à l'étape 4."};
  }
}
