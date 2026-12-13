import {describe, expect, it} from 'vitest';
import {
  BUTTON_ACTIONS, BUTTON_ICON_SETS, CREATION_FILE_ACCEPT, CREATION_MUSIC_VOLUME, CREATION_SKINS, CREATION_STEPS,
  INTRO_VERSIONS, PICTOGRAMS, PICTOGRAM_FAMILIES, SKIN_ICON_SET,
  chooseBarAction, chooseBarIconSet, chooseBarPictogram, cleanClientName, cleanTrackingUrl, creationFileLabel, creationSkin, looksLikeUrlOrDomain, segmentDomainName,
  defaultBarButtons, defaultSkinActionKeys, isZipFile, searchPictograms, selectZipImagePaths,
  classifyGiraffeMedia, mapWithConcurrency, mediaSourceKey,
} from '../src/creationFlow';

describe('flux de création en 8 étapes', () => {
  it('garde l’ordre verrouillé, création en dernier', () => {
    expect(CREATION_STEPS.map(s => s.label)).toEqual([
      'Départ', 'Analyse', 'Skin', 'Panoramas', 'Photos', 'Plans', 'Musique', 'Récapitulatif',
    ]);
  });

  it('musique toujours à 50 %', () => {
    expect(CREATION_MUSIC_VOLUME).toBe(50);
  });

  it('trois versions d’intro iris', () => {
    expect(INTRO_VERSIONS.map(v => v.id)).toEqual([1, 2, 3]);
  });

  it('skins actifs et à venir, Immosphera couleurs fixes', () => {
    expect(CREATION_SKINS.filter(s => s.available).map(s => s.id)).toEqual(['restaurant', 'immosphera', 'camping']);
    expect(CREATION_SKINS.filter(s => !s.available).map(s => s.name)).toEqual(['Commerce', 'Airbnb', 'Professionnel', 'Tourisme']);
    expect(creationSkin('immosphera').fixedColors).toBe(true);
    expect(creationSkin('immosphera').colors).toEqual({background: '#f8f2e4', outline: '#d9c69c', button: '#171717', icon: '#e9b558'});
    expect(creationSkin('restaurant').fixedColors).toBe(false);
    expect(creationSkin('camping').fixedColors).toBe(false);
  });

  it('barre Restaurant : Espaces au centre, Réserver si lien sinon Appeler', () => {
    expect(defaultSkinActionKeys('restaurant', true)).toEqual(['carte', 'photos', 'espaces', 'reserver', 'informations']);
    expect(defaultSkinActionKeys('restaurant', false)).toEqual(['carte', 'photos', 'espaces', 'appeler', 'informations']);
    expect(defaultSkinActionKeys('immosphera', false)).toEqual(['plan', 'photos', 'espaces', 'appeler', 'informations']);
    expect(defaultSkinActionKeys('camping', false)).toEqual(['reserver', 'photos', 'plan', 'appeler', 'informations']);
  });
});

describe('bibliothèque de boutons propre', () => {
  it('27 actions uniques', () => {
    expect(BUTTON_ACTIONS).toHaveLength(27);
    expect(new Set(BUTTON_ACTIONS.map(a => a.key)).size).toBe(27);
  });

  it('109 pictogrammes uniques en 7 familles', () => {
    expect(PICTOGRAMS).toHaveLength(109);
    expect(new Set(PICTOGRAMS.map(p => p.name)).size).toBe(109);
    expect(PICTOGRAM_FAMILIES).toHaveLength(7);
    const counts = PICTOGRAM_FAMILIES.map(f => PICTOGRAMS.filter(p => p.family === f).length);
    expect(counts).toEqual([21, 15, 11, 20, 13, 17, 12]);
  });

  it('recherche insensible aux accents', () => {
    expect(searchPictograms('piscine').map(p => p.name)).toContain('Piscine');
    expect(searchPictograms('telephone').map(p => p.name)).toContain('Téléphone');
    expect(searchPictograms('', 'Médias')).toHaveLength(15);
  });

  it('16 jeux Mes icônes + Style du skin', () => {
    expect(BUTTON_ICON_SETS).toHaveLength(16);
    expect(BUTTON_ICON_SETS).toContain('Sable — Images');
    expect(SKIN_ICON_SET).toBe('Style du skin');
  });

  it('choisir une action déjà présente échange les positions, sans doublon', () => {
    const buttons = defaultBarButtons('restaurant', false);
    const next = chooseBarAction(buttons, 0, 'photos');
    expect(next.map(b => b.actionKey)).toEqual(['photos', 'carte', 'espaces', 'appeler', 'informations']);
    expect(new Set(next.map(b => b.actionKey)).size).toBe(5);
  });

  it('pictogramme et jeu se changent sans changer l’action', () => {
    const buttons = defaultBarButtons('restaurant', false);
    const next = chooseBarIconSet(chooseBarPictogram(buttons, 1, 'Piscine'), 1, 'Sable — Images');
    expect(next[1]).toEqual({actionKey: 'photos', pictogram: 'Piscine', iconSet: 'Sable — Images'});
  });

  it('remettre les boutons d’origine restaure la barre du skin', () => {
    const changed = chooseBarAction(defaultBarButtons('restaurant', true), 0, 'video');
    expect(changed[0].actionKey).toBe('video');
    expect(defaultBarButtons('restaurant', true).map(b => b.actionKey))
      .toEqual(['carte', 'photos', 'espaces', 'reserver', 'informations']);
  });
});

describe('imports du flux', () => {
  it('nom lisible depuis le fichier', () => {
    expect(creationFileLabel('salon_principal-360.jpg')).toBe('salon principal 360');
    expect(creationFileLabel('plan-rdc.png')).toBe('plan rdc');
  });

  it('archives .zip Giraffe acceptées sur panoramas, photos et plans', () => {
    for (const kind of ['panorama', 'photo', 'plan'] as const) {
      expect(CREATION_FILE_ACCEPT[kind]).toContain('.zip');
      expect(CREATION_FILE_ACCEPT[kind]).toContain('image/jpeg');
    }
    expect(isZipFile('mandat-251-40_panorama.zip')).toBe(true);
    expect(isZipFile('export', 'application/zip')).toBe(true);
    expect(isZipFile('PAN001.jpg', 'image/jpeg')).toBe(false);
  });

  it('zip : images triées, dossiers et fichiers cachés ignorés', () => {
    expect(selectZipImagePaths([
      'panoramas/PAN010.jpg', 'panoramas/PAN002.jpg', '__MACOSX/._PAN002.jpg',
      'panoramas/.DS_Store', 'lisez-moi.txt', 'panoramas/', 'PAN001.JPG',
    ], 'panorama')).toEqual(['PAN001.JPG', 'panoramas/PAN002.jpg', 'panoramas/PAN010.jpg']);
  });

  it('dépôt unique Giraffe : tri automatique PAN / STILL / FLOOR', () => {
    expect(classifyGiraffeMedia('CAM02972G0-PR0205-PAN001.jpg')).toBe('panorama');
    expect(classifyGiraffeMedia('CAM02972G0-PR0205-STILL003.jpg')).toBe('photo');
    expect(classifyGiraffeMedia('CAM02972G0-PR0205-BUILD01-FLOOR00.png')).toBe('plan');
    expect(classifyGiraffeMedia('mandat-213_panoramas.zip')).toBe('panorama');
    expect(classifyGiraffeMedia('mandat-213_photos.zip')).toBe('photo');
    expect(classifyGiraffeMedia('mandat-213_floor_plans_png.zip')).toBe('plan');
    expect(classifyGiraffeMedia('inconnu.jpg')).toBeNull();
    expect(mediaSourceKey('PAN001.JPG', 123)).toBe(mediaSourceKey('pan001.jpg', 123));
  });

  it('traitement parallèle borné, ordre conservé', async () => {
    let active = 0, peak = 0;
    const out = await mapWithConcurrency([30, 10, 20, 0], 2, async (ms) => {
      active++; peak = Math.max(peak, active);
      await new Promise(r => setTimeout(r, ms));
      active--; return ms;
    });
    expect(out).toEqual([30, 10, 20, 0]);
    expect(peak).toBe(2);
  });

  it('zip plans : le combiné tous étages est écarté, les étages gardés', () => {
    const prefix = 'CAM02972G0-PR0219-BUILD01';
    expect(selectZipImagePaths([
      prefix + '.png', prefix + '-FLOOR02.png', prefix + '-FLOOR00.png', prefix + '-FLOOR01.png',
    ], 'plan')).toEqual([prefix + '-FLOOR00.png', prefix + '-FLOOR01.png', prefix + '-FLOOR02.png']);
    // Sans plan par étage, rien n'est écarté ; un autre plan reste gardé.
    expect(selectZipImagePaths([prefix + '.png'], 'plan')).toEqual([prefix + '.png']);
    expect(selectZipImagePaths([prefix + '-FLOOR00.png', 'jardin.png'], 'plan'))
      .toEqual([prefix + '-FLOOR00.png', 'jardin.png']);
  });
});

describe('nom du client : jamais une URL (cas Grill Lounge)', () => {
  const grillUrl = 'https://grilllounge.fr/fr/?utm_source=google-ads&gad_source=1&gad_campaignid=23904592723&gbraid=0AAAA&gclid=CjwK';

  it('rejette l’URL complète avec paramètres de suivi comme nom', () => {
    expect(looksLikeUrlOrDomain(grillUrl)).toBe(true);
    expect(cleanClientName(grillUrl, grillUrl)).toBe('Grill Lounge');
  });

  it('rejette un domaine nu et segmente le domaine composé', () => {
    expect(looksLikeUrlOrDomain('grilllounge.fr')).toBe(true);
    expect(segmentDomainName('grilllounge.fr')).toBe('Grill Lounge');
    expect(cleanClientName('', 'https://www.grilllounge.fr/fr/')).toBe('Grill Lounge');
    expect(cleanClientName(null, null)).toBe('');
  });

  it('garde la tête d’un titre de page et un vrai nom intact', () => {
    expect(cleanClientName('Grill Lounge - Steakhouse & Grillades à Narbonne')).toBe('Grill Lounge');
    expect(cleanClientName('La Cave à Manger')).toBe('La Cave à Manger');
    expect(looksLikeUrlOrDomain('La Cave à Manger')).toBe(false);
  });

  it('retire les paramètres de suivi des URL stockées', () => {
    expect(cleanTrackingUrl(grillUrl)).toBe('https://grilllounge.fr/fr/');
    expect(cleanTrackingUrl('https://bookings.zenchef.com/results?rid=356111&pid=1001&utm_medium=x'))
      .toBe('https://bookings.zenchef.com/results?rid=356111&pid=1001');
  });
});
