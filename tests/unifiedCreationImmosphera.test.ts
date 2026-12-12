import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';
import {
  creationSkin, defaultBarButtons, immospheraPropertyPreset, isImmospheraClientName,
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
    expect(immospheraPropertyPreset('  ').projectName).toBe('Nouveau bien Immosphera');
    expect(creationSkin('immosphera').fixedColors).toBe(true);
    expect(defaultBarButtons('immosphera', false).map(b => b.actionKey))
      .toEqual(['plan', 'photos', 'espaces', 'appeler', 'informations']);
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

describe('interface blanche unifiée de « Préparer mon projet »', () => {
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
