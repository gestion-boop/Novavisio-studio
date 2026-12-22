import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';
import {
  creationSkin, defaultBarButtons, immospheraMandatName, immospheraPropertyPreset, isImmospheraClientName,
} from '../src/creationFlow';

const read = (path: string) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

describe('bien Immosphera raccroché au parcours unifié', () => {
  it('prépare client, catégorie, skin et VR sans recherche de site', () => {
    expect(immospheraPropertyPreset('Mandat 265')).toEqual({
      clientName: 'Immosphera',
      projectName: 'Mandat 265',
      category: 'immobilier',
      visitType: 'hybrid',
      skinId: 'immosphera',
    });
    expect(immospheraPropertyPreset('  ').projectName).toBe('Mandat XXX');
    expect(creationSkin('immosphera').fixedColors).toBe(true);
    expect(defaultBarButtons('immosphera', false).map(b => b.actionKey))
      .toEqual(['photos', 'espaces', 'appeler', 'informations']);
  });

  it('reconnaît le client Immosphera existant, accents ignorés', () => {
    expect(isImmospheraClientName('Immosphera')).toBe(true);
    expect(isImmospheraClientName('Agence Immosphéra')).toBe(true);
    expect(isImmospheraClientName('La Cave à Manger')).toBe(false);
    expect(isImmospheraClientName(null)).toBe(false);
  });

  it('entrée visible à l’étape Départ, continuation directe à la fiche', () => {
    const assistant = read('src/NovaStudioAIAssistant.tsx');
    expect(assistant).toContain('Ajouter un bien Immosphera');
    expect(assistant).toContain('sans analyse ni recherche de site');
    expect(assistant).toContain('startImmospheraProperty');
    // Le parcours site client reste inchangé à côté.
    expect(assistant).toContain('Colle le site du client');
    expect(assistant).toContain('Analyser et préparer la visite');
  });
});

describe('coquille blanche conservée pour Mes skins / Information', () => {
  const css = read('src/preparation.css');
  const controls = read('src/PreparationControls.tsx');

  it('même coquille que l’assistant 8 étapes : en-tête pétrole, croix centrée', () => {
    expect(controls).toContain('nv-preparation-title');
    expect(controls).toContain('/brand/novatour-logo.png');
    expect(css).toContain('linear-gradient(120deg,#0a2e37 0%,#0d4a57 55%,#0e7d8c 100%)');
    expect(css).toMatch(/\.nv-preparation-dialog>header\{[^}]*grid-template-columns:1fr auto 1fr/);
    expect(css).toMatch(/\.nv-preparation-dialog>header>button\{[^}]*border-radius:50%/);
  });

  it('fenêtre blanche, cartes claires, boutons pilule lisibles', () => {
    expect(css).toMatch(/\.nv-preparation-dialog\{[^}]*background:#ffffff;color:#14272c/);
    expect(css).toMatch(/\.nv-preparation-dialog \.nv-setup-next\{background:#0a2e37[^}]*color:#fff/);
    expect(css).toMatch(/\.nv-setup-layout>nav\{background:#f4f7f7/);
    expect(css).toMatch(/\.nv-skin-card\{background:#f4f7f7/);
  });

  it('pied toujours visible : seul le contenu central défile', () => {
    expect(css).toMatch(/\.nv-setup-step\{flex:1 1 auto;min-height:0;max-height:none/);
    expect(css).toMatch(/\.nv-setup-main>footer\{flex:none/);
    expect(css).toContain('env(safe-area-inset-bottom');
  });
});

describe('fenêtre « Préparer mon projet » supprimée (décision Sylvain 2026-12-12)', () => {
  const main = read('src/main.tsx');
  const assistant = read('src/NovaStudioAIAssistant.tsx');

  it('plus aucun point d’entrée vers l’ancien parcours 12 étapes', () => {
    expect(main).not.toContain('ProjectPreparation');
    expect(main).not.toContain('preparationOpen');
    expect(main).not.toContain('setPreparationOpen');
  });

  it('tous les départs mènent au parcours blanc 8 étapes', () => {
    // Nouvelle visite, écran vide, ouverture auto, bien depuis l’annuaire.
    expect(main).toContain('setAssistantInitial(undefined);setAiAssistantOpen(true);');
    expect(main).toContain("'Créer une visite'");
    expect(main).toContain('setAssistantInitial({profile:clientProfile');
    expect(main).toContain('initialClient={assistantInitial}');
    expect(assistant).toContain('initialClient ? 2');
    expect(assistant).toContain("initialClient?.immosphera ? 'immosphera'");
  });

  it('réglages utiles raccrochés dans l’éditeur, pas perdus', () => {
    expect(main).toContain('MediaIconDefaults project={project}');
    expect(main).toContain('Icônes des popups photo et vidéo par défaut');
    expect(main).toContain('Autoriser le mode casque VR dans cette visite');
    // Lot P1 : les dimensions de la barre ne vivent plus que dans le panneau
    // canonique « Barre et icônes » (bloc BarDimensions câblé en slot) — le
    // réglage est conservé, à un seul endroit.
    expect(main).toContain('dimensions={barDimensionsBlock}');
  });
});

describe('panneau Lien public en blanc/bleu', () => {
  it('même coquille, fonctionnalités conservées', () => {
    const share = read('src/SharePanel.tsx');
    const css = read('src/novastudioWhiteBlue.css');
    expect(share).toContain('nv-share-cloud');
    expect(css).toContain('.nv-share-cloud>h2');
    expect(css).toContain('background:var(--nv-editor-surface, #ffffff)!important');
    expect(share).toContain('Mettre à jour maintenant');
    expect(share).toContain('Mettre à jour ce lien à chaque enregistrement');
    expect(share).toContain('LIEN PERMANENT · NOVATOUR & NOVAWEB');
  });
});

describe('panneau Lien privé en blanc/bleu', () => {
  it('même coquille, cases alignées à gauche, fonctionnalités conservées', () => {
    const priv = read('src/PrivatePanel.tsx');
    const css = read('src/novastudioWhiteBlue.css');
    expect(priv).toContain('nv-private-cloud');
    expect(css).toContain('.nv-share-cloud .toggle-row>input[type=checkbox]');
    expect(css).toContain('accent-color:#0e9aa7!important');
    expect(priv).toContain('Partager avec cet utilisateur');
    expect(priv).toContain('Donner également accès aux espaces du projet');
    expect(priv).toContain('Donner aussi la main pour enregistrer');
  });
});

describe('cartes Cloud : logo rond uniquement', () => {
  it('aucun rectangle derrière le logo ou les initiales', () => {
    const css = read('src/cloudCards.css');
    expect(css).toMatch(/\.nv-cloud2-thumb\.has-logo,\s*\.nv-cloud-cards \.nv-cloud2-item\.is-current \.nv-cloud2-thumb\{[^}]*background:transparent/);
    expect(css).toContain('.nv-cloud2-thumb::before,.nv-cloud-cards .nv-cloud2-thumb::after{content:none}');
    expect(css).toMatch(/\.nv-cloud2-thumb \.nv-cloud2-initials\{[^}]*border-radius:50%/);
  });
});

describe('Lien public/privé : blanc/bleu, croix sans recouvrir le titre', () => {
  it('bandeau, fond, cartes et croix sans recouvrir le titre', () => {
    const css = read('src/novastudioWhiteBlue.css');
    expect(css).toContain('.overlay>.modal.cloud-panel.nv-share-cloud');
    expect(css).toMatch(/\.nv-share-cloud>h2\{[^}]*linear-gradient\(120deg,#0a2e37[^}]*padding:22px 88px/);
    expect(css).toMatch(/\.nv-share-cloud>p\.warning-inline\{background:#fdf1e3!important/);
  });
});

describe('interface blanche/bleue de l’assistant partout', () => {
  it('création, Cloud, partage, Clients, skins, Outils et réglages en blanc/bleu', () => {
    const ai = read('src/novaStudioAI.css');
    const css = read('src/novastudioWhiteBlue.css');
    const main = read('src/main.tsx');
    expect(ai).toContain('.nv-ai-modal{max-width:1120px;max-height:calc(100dvh - 28px);min-height:0;background:var(--nv-editor-surface, #ffffff)');
    expect(ai).not.toContain('.nv-ai-modal{background:#0b1d32!important');
    expect(main).toContain("import './novastudioWhiteBlue.css';");
    expect(css).toContain('linear-gradient(120deg,#0a2e37 0%,#0d4a57 55%,#0e7d8c 100%)');
    expect(css).toContain('.nv-cloud-cards .nv-cloud2-head');
    expect(css).toContain('.nv-share-cloud>h2');
    expect(css).toContain('.nv-directory-shell');
    expect(css).toContain('.nv-preparation-dialog');
    expect(css).toContain('.nv-tools-curtain');
    expect(css).toContain('.right.panel');
    expect(css).toContain('.nv-navigation-drawer');
    expect(css).toContain('.topbar.nv-topbar-v3');
    expect(css).toContain('background:var(--nv-editor-card, #f4f7f7)!important');
    expect(css).toContain('border-radius:999px!important');
    expect(css).not.toContain('background:#0b1d32!important');
  });
});

describe('règle de nommage Immosphera : Mandat + numéro (Sylvain, 2026-12-13)', () => {
  it('extrait le numéro du titre Giraffe, chiffres et lettres', () => {
    expect(immospheraMandatName('251 quarante')).toBe('Mandat 251 40');
    expect(immospheraMandatName('Mandat 265')).toBe('Mandat 265');
    expect(immospheraMandatName('247')).toBe('Mandat 247');
    expect(immospheraPropertyPreset('251 quarante').projectName).toBe('Mandat 251 40');
  });
  it('sans numéro : Mandat XXX, à renommer ensuite', () => {
    expect(immospheraMandatName('Villa Soleil')).toBe('Mandat XXX');
    expect(immospheraMandatName('')).toBe('Mandat XXX');
    expect(immospheraMandatName(null)).toBe('Mandat XXX');
  });
  it('nom éditable au récapitulatif Giraffe avant création', () => {
    const assistant = read('src/NovaStudioAIAssistant.tsx');
    expect(assistant).toContain('Nom du projet (modifiable)');
    expect(assistant).toContain('placeholder="Mandat XXX"');
  });
});
