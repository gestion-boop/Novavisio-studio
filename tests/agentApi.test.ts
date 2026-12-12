import {describe, expect, it} from 'vitest';
import {validateProject} from '../src/storage';
import {
  agentKeyMatches, agentRoute, buildDraftProject, createAgentHandlers, inferCategory,
  normalizeClientSite, validateDraftInput, validatePrepareInput,
} from '../api/_agent.js';

const CONFIG = {
  apiKey: 'cle-agent-de-test',
  ownerId: 'owner-1',
  supabaseUrl: 'https://exemple.supabase.co',
  serviceKey: 'service-role-de-test',
};

function mockRes() {
  const res: any = {statusCode: 0, body: null, headers: {}};
  res.setHeader = (k: string, v: string) => { res.headers[k] = v; };
  res.status = (code: number) => { res.statusCode = code; return res; };
  res.json = (body: unknown) => { res.body = body; return res; };
  return res;
}
const req = (over: Record<string, unknown> = {}) => ({
  method: 'GET', headers: {}, query: {}, body: undefined, ...over,
});
const authed = (over: Record<string, unknown> = {}) =>
  req({headers: {authorization: 'Bearer cle-agent-de-test'}, ...over});

function mockDb() {
  const created: any[] = [];
  return {
    created,
    async listProjects() {
      return {
        total: 1,
        rows: [{
          id: '11111111-1111-4111-8111-111111111111', name: 'Le Mas des Oliviers',
          created_at: '2026-12-01T10:00:00Z', working_version: 3,
          working_updated_at: '2026-12-10T10:00:00Z',
          client_name: 'Le Mas des Oliviers', client_city: 'Cassis', category: 'hotel',
        }],
      };
    },
    async activePublicationIds() { return new Set<string>(); },
    async getProject(id: string) {
      if (id !== '11111111-1111-4111-8111-111111111111') return null;
      return {
        id, name: 'Le Mas des Oliviers', created_at: '2026-12-01T10:00:00Z',
        working_version: 3, working_updated_at: '2026-12-10T10:00:00Z',
        working: {
          name: 'Le Mas des Oliviers', languages: ['fr', 'en'], scenes: [{name: 'Terrasse'}],
          spaces: [{name: 'Extérieur', sceneIds: ['s1']}],
          bottomBar: [{title: 'Photos'}, {title: 'Informations'}],
          clientProfile: {name: 'Le Mas des Oliviers', activityCategory: 'hotel', city: 'Cassis', phone: '0400', email: ''},
          brandKit: {styleId: 'luxe', colors: {primary: '#8f2d2f'}},
          introDesign: {enabled: true, title: 'Le Mas des Oliviers', subtitle: 'Bienvenue', buttonLabel: 'Découvrir'},
          preparationComplete: false,
        },
      };
    },
    async findDraft() { return null; },
    async createProject({name, snapshot, now}: any) {
      const row = {
        id: '22222222-2222-4222-8222-222222222222', name,
        created_at: now.toISOString(), working: snapshot, working_version: 1,
        working_updated_at: now.toISOString(),
      };
      created.push(row);
      return row;
    },
  };
}

const detectedSite = {
  name: 'Le Mas des Oliviers',
  description: 'Hôtel spa avec chambres et suites face à la mer.',
  website: 'https://mas-oliviers.example.fr/',
  colors: ['#7a3b2e', '#e8dcc8', '#c79c5a'],
  themeColor: '#7a3b2e',
  fonts: ['Cormorant Garamond'],
  logoUrls: ['https://mas-oliviers.example.fr/logo.png'],
  photoUrls: ['https://mas-oliviers.example.fr/piscine.jpg'],
  videoUrls: [],
  address: '12 avenue de la Plage', city: '13260 Cassis',
  phone: '04 42 01 02 03', email: 'contact@mas-oliviers.example.fr',
  bookingUrl: 'https://mas-oliviers.example.fr/reservation',
  facebook: 'https://facebook.com/masoliviers', instagram: '',
  openingHours: 'Lundi – Dimanche : 8h – 22h',
  services: ['Spa', 'Piscine', 'Restaurant'],
  notes: [], pages: ['https://mas-oliviers.example.fr/'],
};

describe('authentification agent', () => {
  it('compare les clés sans fuite de longueur', () => {
    expect(agentKeyMatches('bonne-cle', 'bonne-cle')).toBe(true);
    expect(agentKeyMatches('mauvaise', 'bonne-cle')).toBe(false);
    expect(agentKeyMatches('', 'bonne-cle')).toBe(false);
    expect(agentKeyMatches('bonne-cle', '')).toBe(false);
  });

  it('refuse sans clé (401) et accepte avec la bonne clé', async () => {
    const handlers = createAgentHandlers({config: CONFIG, db: mockDb()});
    await expect(handlers.health(req(), mockRes())).rejects.toMatchObject({status: 401});
    const res = mockRes();
    await handlers.health(authed(), res);
    expect(res.statusCode).toBe(200);
    expect(res.body).toMatchObject({ok: true, api: 'novastudio-agent', version: 1});
    expect(JSON.stringify(res.body)).not.toContain('cle-agent-de-test');
  });

  it('API désactivée si la variable serveur est absente (503)', async () => {
    const handlers = createAgentHandlers({config: {...CONFIG, apiKey: ''}, db: mockDb()});
    await expect(handlers.health(authed(), mockRes())).rejects.toMatchObject({status: 503, code: 'agent_disabled'});
  });

  it('enveloppe : méthode refusée et erreur JSON cohérente', async () => {
    const route = agentRoute('GET', 'health', {config: CONFIG, db: mockDb()});
    const res = mockRes();
    await route(req({method: 'POST'}), res);
    expect(res.statusCode).toBe(405);
    expect(res.body.error.code).toBe('method_not_allowed');
    expect(res.headers['Cache-Control']).toBe('no-store');
  });
});

describe('validation des entrées', () => {
  it('normalise le site client et refuse les adresses internes', () => {
    expect(normalizeClientSite('mas-oliviers.example.fr')).toBe('https://mas-oliviers.example.fr/');
    expect(() => normalizeClientSite('http://localhost/admin')).toThrow();
    expect(() => normalizeClientSite('https://user:pass@example.fr/')).toThrow();
    expect(() => normalizeClientSite('ftp://example.fr/')).toThrow();
  });

  it('refuse les champs inconnus et les valeurs hors liste', () => {
    expect(() => validatePrepareInput({site: 'example.fr', publish: true})).toThrow(/Champ inconnu/);
    expect(() => validatePrepareInput({site: 'example.fr', category: 'nimporte'})).toThrow();
    expect(() => validatePrepareInput({site: 'example.fr', languages: ['xx']})).toThrow();
    expect(() => validateDraftInput({clientName: ''})).toThrow();
    expect(() => validatePrepareInput({site: 'example.fr'})).toThrow(/Langues de la visite requises.*fr, en, es, de, nl, it/);
    expect(() => validateDraftInput({clientName: 'Atelier du Canal'})).toThrow(/Langues de la visite requises/);
    expect(validateDraftInput({clientName: 'Atelier du Canal', languages: ['fr', 'es']}))
      .toMatchObject({category: 'autre', visitType: 'premium', languages: ['fr', 'es']});
  });
});

describe('lecture des projets', () => {
  it('liste les métadonnées avec pagination et état de publication', async () => {
    const handlers = createAgentHandlers({config: CONFIG, db: mockDb()});
    const res = mockRes();
    await handlers.listProjects(authed({query: {limit: '10', offset: '0'}}), res);
    expect(res.statusCode).toBe(200);
    expect(res.body.pagination).toEqual({limit: 10, offset: 0, total: 1});
    expect(res.body.projects[0]).toMatchObject({
      name: 'Le Mas des Oliviers', clientName: 'Le Mas des Oliviers', published: false,
    });
  });

  it('résume un projet sans renvoyer le snapshot complet', async () => {
    const handlers = createAgentHandlers({config: CONFIG, db: mockDb()});
    const res = mockRes();
    await handlers.getProject(authed({query: {id: '11111111-1111-4111-8111-111111111111'}}), res);
    expect(res.body.project).toMatchObject({panoramas: 1, sceneNames: ['Terrasse'], menus: ['Photos', 'Informations']});
    expect(res.body.client).toMatchObject({hasPhone: true, hasEmail: false});
    expect(JSON.stringify(res.body)).not.toContain('"working":');
    await expect(handlers.getProject(authed({query: {id: 'pas-un-uuid'}}), mockRes()))
      .rejects.toMatchObject({status: 400});
    await expect(handlers.getProject(authed({query: {id: '33333333-3333-4333-8333-333333333333'}}), mockRes()))
      .rejects.toMatchObject({status: 404});
  });
});

describe('préparation d’une visite depuis le site du client', () => {
  it('crée fiche client, charte, intro et menus au bon endroit, sans publication', async () => {
    const db = mockDb();
    const handlers = createAgentHandlers({
      config: CONFIG, db, analyze: async () => detectedSite,
      now: () => new Date('2026-12-12T10:00:00Z'),
    });
    const res = mockRes();
    await handlers.prepareFromSite(authed({
      method: 'POST', body: {site: 'mas-oliviers.example.fr', category: 'hotel', languages: ['fr', 'es'], idempotencyKey: 'mas-2026-12-12'},
    }), res);
    expect(res.statusCode).toBe(201);
    expect(res.body.project).toMatchObject({status: 'draft', published: false});
    expect(res.body.client).toMatchObject({
      name: 'Le Mas des Oliviers', category: 'hotel', city: '13260 Cassis',
      logoUrl: 'https://mas-oliviers.example.fr/logo.png',
    });
    expect(res.body.brand.colors.primary).toBe('#7a3b2e');
    expect(res.body.menus).toContain('Réservation');
    expect(res.body.menus).toContain('Photos');
    expect(res.body.missing).toEqual(['panoramas']);
    expect(res.body.deduplicated).toBe(false);

    const snapshot = db.created[0].working;
    expect(snapshot.clientProfile).toMatchObject({
      name: 'Le Mas des Oliviers', category: 'Hôtel', activityCategory: 'hotel',
      phone: '04 42 01 02 03', bookingUrl: 'https://mas-oliviers.example.fr/reservation',
    });
    expect(snapshot.brandKit.colors.primary).toBe('#7a3b2e');
    expect(snapshot.introDesign.title).toBe('Le Mas des Oliviers');
    expect(snapshot.scenes).toEqual([]);
    expect(snapshot.languages).toEqual(['fr', 'es']);
    expect(snapshot.preparationComplete).toBe(false);
    expect(snapshot.agentPreparation).toMatchObject({
      source: 'agent-api', sourceUrl: 'https://mas-oliviers.example.fr/', idempotencyKey: 'mas-2026-12-12',
    });
    expect(snapshot.bottomBar.every((b: any) => b.id && b.title && b.type)).toBe(true);
    expect(snapshot.mediaLibrary).toHaveLength(1);
    // Le brouillon doit s'ouvrir dans l'éditeur : même validation que les projets existants.
    expect(() => validateProject(snapshot)).not.toThrow();
  });

  it('dédoublonne un brouillon déjà préparé depuis le même site', async () => {
    const db = mockDb();
    const existing = {
      id: '22222222-2222-4222-8222-222222222222', name: 'Le Mas des Oliviers',
      created_at: '2026-12-12T09:00:00Z', working_updated_at: '2026-12-12T09:00:00Z',
      working: {clientProfile: {name: 'Le Mas des Oliviers'}, bottomBar: [], agentPreparation: {missing: ['panoramas']}},
    };
    (db as any).findDraft = async () => existing;
    let analyzed = false;
    const handlers = createAgentHandlers({
      config: CONFIG, db, analyze: async () => { analyzed = true; return detectedSite; },
    });
    const res = mockRes();
    await handlers.prepareFromSite(authed({method: 'POST', body: {site: 'mas-oliviers.example.fr', languages: ['fr']}}), res);
    expect(res.statusCode).toBe(200);
    expect(res.body.deduplicated).toBe(true);
    expect(analyzed).toBe(false);
    expect(db.created).toHaveLength(0);
  });

  it('signale les champs manquants quand le site est pauvre', () => {
    const built = buildDraftProject({
      input: validatePrepareInput({site: 'atelier.example.fr', languages: ['fr']}),
      detected: {name: 'Atelier du Canal', colors: [], logoUrls: [], photoUrls: [], services: []},
      now: new Date('2026-12-12T10:00:00Z'),
    });
    expect(built.missing).toEqual(expect.arrayContaining(['phone', 'email', 'address', 'city', 'logo', 'panoramas']));
    expect(built.project.brandKit.colors.primary).toMatch(/^#[0-9a-f]{6}$/);
    expect(built.project.bottomBar.map((b: any) => b.title)).toContain('Informations');
  });
});

describe('brouillon simple sans site', () => {
  it('crée un brouillon non publié avec les informations fournies', async () => {
    const db = mockDb();
    const handlers = createAgentHandlers({config: CONFIG, db, now: () => new Date('2026-12-12T10:00:00Z')});
    const res = mockRes();
    await handlers.createDraft(authed({
      method: 'POST',
      body: {clientName: 'Atelier du Canal', category: 'commerce', languages: ['fr'], city: 'Arles', phone: '04 90 00 00 00'},
    }), res);
    expect(res.statusCode).toBe(201);
    expect(res.body.project.published).toBe(false);
    expect(db.created[0].working.clientProfile).toMatchObject({
      name: 'Atelier du Canal', category: 'Commerce', city: 'Arles',
    });
    expect(res.body.missing).toContain('logo');
  });
});

describe('catégorie et nom Grill Lounge', () => {
  it('reconnaît Restaurant : steakhouse, grillades, réservation de table', () => {
    expect(inferCategory('Grill Lounge', 'Steakhouse & Grillades à Narbonne', [])).toBe('restaurant');
    expect(inferCategory('Chez Nous', 'Réservation de table, burgers et couscous', [])).toBe('restaurant');
  });

  it('ne stocke jamais l’URL comme nom de client ni de projet', () => {
    const url = 'https://grilllounge.fr/fr/?utm_source=google-ads&gclid=CjwK';
    const built = buildDraftProject({
      input: {site: url, languages: ['fr']},
      detected: {name: url, website: url, description: 'Steakhouse et grillades'},
      uuid: () => 'id-test',
      now: new Date('2026-12-12T10:00:00Z'),
    });
    expect(built.clientName).toBe('Grill Lounge');
    expect(built.project.name).toBe('Grill Lounge');
    expect(built.project.introDesign.title).toBe('Grill Lounge');
    expect(built.category).toBe('restaurant');
    expect(JSON.stringify(built.project.clientProfile)).not.toContain('gclid');
  });
});
