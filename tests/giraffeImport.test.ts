import {describe, expect, it, vi} from 'vitest';
import {
  giraffeApiUrl, importGiraffeProject, normalizeGiraffeProject, parseGiraffeLink,
} from '../src/giraffeImport';

const TOUR_ID = '1e9dcd05646741eeb930dfe6eea7e1a3';
const PROJECT_ID = 'b3215aa3a87a4a018b4e60ef74f192ea';

describe('détection des liens Giraffe360 à l’étape 1', () => {
  it('reconnaît le lien public de visite et extrait l’identifiant', () => {
    const result = parseGiraffeLink(`https://tour.giraffe360.com/${TOUR_ID}/`);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.ref.kind).toBe('visite');
    expect(result.ref.id).toBe(TOUR_ID);
    expect(result.ref.tourUrl).toBe(`https://tour.giraffe360.com/${TOUR_ID}/`);
    expect(result.ref.apiUrl).toBe(giraffeApiUrl(TOUR_ID));
  });

  it('reconnaît le lien tableau de bord avec langue et espace de travail', () => {
    const result = parseGiraffeLink(`https://dashboard.giraffe360.com/fr/conseils-finances/projects/${PROJECT_ID}/`);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.ref.kind).toBe('tableau-de-bord');
    expect(result.ref.id).toBe(PROJECT_ID);
    expect(result.ref.workspace).toBe('conseils-finances');
    expect(result.ref.apiUrl).toBe(`https://api.giraffe360.com/api/v2/projects/${PROJECT_ID}/`);
  });

  it('reconnaît le lien tableau de bord sans préfixe de langue', () => {
    const result = parseGiraffeLink(`dashboard.giraffe360.com/conseils-finances/projects/${PROJECT_ID}`);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.ref.workspace).toBe('conseils-finances');
    expect(result.ref.id).toBe(PROJECT_ID);
  });

  it('reconnaît le lien API et le plan 3D', () => {
    const api = parseGiraffeLink(`https://api.giraffe360.com/api/v2/projects/${PROJECT_ID}/`);
    expect(api.ok && api.ref.kind).toBe('api');
    const plan = parseGiraffeLink('https://view.giraffe360.com/3d-floor-plan/16b3a6d2e1e04cd9b1a62eec8a1d7e5e/?lsf=1');
    expect(plan.ok && plan.ref.kind).toBe('plan-3d');
  });

  it('accepte un identifiant seul, hexadécimal ou UUID', () => {
    const bare = parseGiraffeLink(PROJECT_ID.toUpperCase());
    expect(bare.ok && bare.ref.id).toBe(PROJECT_ID);
    const uuid = parseGiraffeLink('b3215aa3-a87a-4a01-8b4e-60ef74f192ea');
    expect(uuid.ok && uuid.ref.kind).toBe('identifiant');
  });

  it('refuse les liens non Giraffe et les formats inconnus, en français', () => {
    for (const raw of ['', 'https://www.etablissement.fr', 'https://dashboard.giraffe360.com/fr/conseils-finances/projects/', 'pas un lien']) {
      const result = parseGiraffeLink(raw);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.length).toBeGreaterThan(10);
    }
  });
});

describe('couche d’import Giraffe', () => {
  const parsed = parseGiraffeLink(`https://dashboard.giraffe360.com/fr/conseils-finances/projects/${PROJECT_ID}/`);
  if (!parsed.ok) throw new Error('lien de test illisible');
  const ref = parsed.ref;

  it('sans token : aucun appel réseau, état token-manquant honnête', async () => {
    const fetchImpl = vi.fn();
    const outcome = await importGiraffeProject(ref, {token: '', fetchImpl: fetchImpl as never});
    expect(outcome.status).toBe('token-manquant');
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('avec token : appelle l’endpoint projet en Bearer et normalise dans l’ordre', async () => {
    const payload = {
      id: PROJECT_ID,
      title: '251 quarante',
      tour_url: `https://tour.giraffe360.com/${TOUR_ID}/`,
      total_surface_m2: 499.5,
      bedrooms: 4,
      panoramas: [
        {id: 'PAN001', room_name: 'Extérieur', url: 'https://cdn.example/pan001.jpg'},
        {id: 'PAN002', room_name: 'Entrée', floor: 'Étage 0', url: 'https://cdn.example/pan002.jpg'},
        {id: 'PAN003', room_name: 'Sans fichier'},
      ],
      photos: [{id: 'STILL001', name: 'STILL001', url: 'https://cdn.example/still001.jpg'}],
      floor_plans: [{id: 'plan-0', name: 'Étage 0', url: 'https://cdn.example/plan0.png', surface_m2: 282.3}],
    };
    const fetchImpl = vi.fn(async () => ({ok: true, status: 200, json: async () => payload}));
    const outcome = await importGiraffeProject(ref, {token: 'token-test', fetchImpl: fetchImpl as never});
    expect(fetchImpl).toHaveBeenCalledWith(ref.apiUrl, {
      headers: {Authorization: 'Bearer token-test', Accept: 'application/json'},
    });
    expect(outcome.status).toBe('ok');
    if (outcome.status !== 'ok') return;
    expect(outcome.project.title).toBe('251 quarante');
    expect(outcome.project.panoramas.map(p => p.name)).toEqual(['Extérieur', 'Entrée']);
    expect(outcome.project.photos).toHaveLength(1);
    expect(outcome.project.plans[0].surfaceM2).toBe(282.3);
    expect(outcome.project.totalSurfaceM2).toBe(499.5);
  });

  it('token refusé et projet introuvable : messages clairs, pas de fausses données', async () => {
    const unauthorized = await importGiraffeProject(ref, {
      token: 'mauvais', fetchImpl: (async () => ({ok: false, status: 401, json: async () => ({})})) as never,
    });
    expect(unauthorized.status).toBe('erreur');
    const missing = await importGiraffeProject(ref, {
      token: 'token-test', fetchImpl: (async () => ({ok: false, status: 404, json: async () => ({})})) as never,
    });
    expect(missing.status).toBe('erreur');
    if (missing.status === 'erreur') expect(missing.message).toContain('étape 4');
  });

  it('pièces, surfaces et plan 3D : prêts pour plan cliquable et en-tête visite', () => {
    const project = normalizeGiraffeProject({
      panoramas: [
        {id: 'PAN001', room_name: 'Cuisine', surface_m2: 8.7, url: 'https://cdn.example/pan001.jpg'},
        {id: 'PAN002', room_name: 'Séjour', url: 'https://cdn.example/pan002.jpg'},
      ],
      floor_plans: [{
        id: 'plan-0', name: 'Étage 0', url: 'https://cdn.example/plan0.png', surface_m2: 282.3,
        rooms: [
          {name: 'Cuisine', surface_m2: 8.7, panorama_id: 'PAN001'},
          {name: 'Séjour', surface_m2: 18.7, panorama_id: 'PAN002'},
        ],
      }],
      floor_plan_3d_url: 'https://view.giraffe360.com/3d-floor-plan/16b3a6d2e1e04cd9b1a62eec8a1d7e5e/?lsf=1',
    }, ref);
    expect(project.panoramas[0].surfaceM2).toBe(8.7);
    expect(project.rooms).toEqual([
      {name: 'Cuisine', surfaceM2: 8.7, floor: undefined, panoramaId: 'PAN001'},
      {name: 'Séjour', surfaceM2: 18.7, floor: undefined, panoramaId: 'PAN002'},
    ]);
    expect(project.plans[0].rooms).toHaveLength(2);
    expect(project.plan3dUrl).toContain('3d-floor-plan');
  });

  it('normalisation défensive : réponse vide = listes vides, rien d’inventé', () => {
    const project = normalizeGiraffeProject({}, ref);
    expect(project.panoramas).toEqual([]);
    expect(project.photos).toEqual([]);
    expect(project.plans).toEqual([]);
    expect(project.title).toBe('');
    expect(project.id).toBe(PROJECT_ID);
  });
});
