import {describe, expect, it} from 'vitest';
import {readFileSync} from 'node:fs';
import {
  fitProjectName,
  PROJECT_NAME_FIELD_CHROME,
  PROJECT_NAME_FIELD_MAX,
  PROJECT_NAME_FIELD_MIN,
  PROJECT_NAME_FONT_MAX,
  PROJECT_NAME_FONT_MIN,
} from '../src/projectNameFit';

/**
 * Nom du projet dans la barre du haut de l'éditeur (demandes de Sylvain,
 * 2026-12-14) : le matin, la pilule du nom était figée à 208 px et les noms
 * longs étaient tronqués — le champ a été élargi (jusqu'à 560 px, texte
 * 16 px). Le soir, nouvelle capture (projet « Inaya.b ») : « tout en haut
 * équilibre le texte en fonction de la taille » — la largeur du champ suit
 * désormais la longueur du nom, et si le nom dépasse la place disponible,
 * la taille du texte se réduit juste assez pour l'afficher en entier.
 */
const read = (name: string) => readFileSync(new URL('../src/' + name, import.meta.url), 'utf8');

describe('barre du haut : le nom du projet tient en entier', () => {
  it('le champ du nom existe toujours, avec son libellé accessible', () => {
    const field = read('ProjectNameField.tsx');
    expect(field).toContain('className="nv-v3-name"');
    expect(field).toContain('aria-label="Nom du projet"');
    const main = read('main.tsx');
    expect(main).toContain('<ProjectNameField name={project.name}');
  });

  it('l’ancien plafond de 208 px a disparu', () => {
    const css = read('style.css');
    expect(css).not.toContain('flex:0 1 208px');
  });

  it('le champ n’a plus de largeur flexible fixe : sa largeur vient du calcul d’équilibrage', () => {
    const css = read('style.css');
    expect(css).not.toContain('.nv-v3-name{display:flex;align-items:center;gap:8px;flex:1 1 380px');
    expect(css).toContain(
      '.nv-topbar-v3 .nv-v3-name{display:flex;align-items:center;gap:8px;flex:0 1 auto;min-width:180px;max-width:min(560px,100%)',
    );
    const field = read('ProjectNameField.tsx');
    expect(field).toContain('fitProjectName(measureProjectNameWidth(name), available, editing)');
    expect(field).toContain('style={{width: fit.fieldWidth}}');
    expect(field).toContain('style={{fontSize: fit.fontSize}}');
  });

  it('le texte du nom garde sa base de 16 px gras quand il tient en entier', () => {
    const css = read('style.css');
    expect(css).toContain(
      '.nv-topbar-v3 .nv-v3-name input{flex:1;min-width:0;width:100%;background:transparent;border:0;outline:0;color:#e6f6f8;font:700 16px/1 system-ui,sans-serif',
    );
    expect(PROJECT_NAME_FONT_MAX).toBe(16);
  });

  it('sur petit écran, le champ peut toujours rétrécir', () => {
    const css = read('style.css');
    expect(css).toContain('.nv-topbar-v3 .nv-v3-name{min-width:80px}');
    expect(css).toContain('.nv-topbar-v3 .nv-v3-name{flex:1 1 0;min-width:0;max-width:none;width:auto}');
  });

  it('la barre garde ses trois zones (gauche, centre, droite)', () => {
    const css = read('style.css');
    expect(css).toContain('grid-template-columns:minmax(0,1fr) auto minmax(0,1fr)');
    const main = read('main.tsx');
    expect(main).toContain('className="nv-v3-center"');
    expect(main).toContain('className="nv-v3-right"');
  });
});

describe('équilibrage du nom : largeur selon le contenu, texte jamais tronqué', () => {
  it('un nom court garde un champ au minimum, pas un champ démesuré', () => {
    // « Inaya.b » : ~60 px de texte mesuré à 16 px.
    const fit = fitProjectName(60, 2000);
    expect(fit.fontSize).toBe(PROJECT_NAME_FONT_MAX);
    expect(fit.fieldWidth).toBe(PROJECT_NAME_FIELD_MIN);
    expect(fit.fieldWidth).toBeLessThan(380);
  });

  it('un nom moyen obtient un champ à sa mesure', () => {
    const fit = fitProjectName(300, 2000);
    expect(fit.fontSize).toBe(PROJECT_NAME_FONT_MAX);
    expect(fit.fieldWidth).toBe(300 + PROJECT_NAME_FIELD_CHROME);
  });

  it('la largeur ne dépasse jamais le maximum de la barre, même avec beaucoup de place', () => {
    const fit = fitProjectName(490, 4000);
    expect(fit.fieldWidth).toBeLessThanOrEqual(PROJECT_NAME_FIELD_MAX);
    expect(fit.fontSize).toBe(PROJECT_NAME_FONT_MAX);
  });

  it('la place réellement disponible dans la barre borne le champ', () => {
    const fit = fitProjectName(300, 400);
    expect(fit.fieldWidth).toBe(300 + PROJECT_NAME_FIELD_CHROME);
    expect(fit.fieldWidth).toBeLessThanOrEqual(400);
  });

  it('un nom long réduit la taille du texte juste assez pour tenir en entier', () => {
    const textWidth = 700;
    const fit = fitProjectName(textWidth, 2000);
    expect(fit.fieldWidth).toBe(PROJECT_NAME_FIELD_MAX);
    expect(fit.fontSize).toBeLessThan(PROJECT_NAME_FONT_MAX);
    expect(fit.fontSize).toBeGreaterThanOrEqual(PROJECT_NAME_FONT_MIN);
    // À la taille calculée, le texte tient dans la zone utile du champ.
    const rendered = (textWidth * fit.fontSize) / PROJECT_NAME_FONT_MAX;
    expect(rendered).toBeLessThanOrEqual(fit.fieldWidth - PROJECT_NAME_FIELD_CHROME + 0.5);
  });

  it('pour toute longueur réaliste, le nom affiché n’est jamais tronqué', () => {
    for (const textWidth of [10, 80, 200, 320, 480, 620, 760, 900]) {
      const fit = fitProjectName(textWidth, 1400);
      const rendered = (textWidth * fit.fontSize) / PROJECT_NAME_FONT_MAX;
      expect(rendered).toBeLessThanOrEqual(fit.fieldWidth - PROJECT_NAME_FIELD_CHROME + 0.5);
      expect(fit.fontSize).toBeGreaterThanOrEqual(PROJECT_NAME_FONT_MIN);
    }
  });

  it('la taille du texte ne descend jamais sous le plancher de lisibilité', () => {
    const fit = fitProjectName(5000, 2000);
    expect(fit.fontSize).toBe(PROJECT_NAME_FONT_MIN);
    expect(fit.fieldWidth).toBe(PROJECT_NAME_FIELD_MAX);
  });

  it('pendant la saisie, le champ s’élargit pour rester confortable', () => {
    const fit = fitProjectName(60, 2000, true);
    expect(fit.fieldWidth).toBeGreaterThan(PROJECT_NAME_FIELD_MIN);
    expect(fit.fontSize).toBe(PROJECT_NAME_FONT_MAX);
    // …sans jamais dépasser la place disponible.
    const narrow = fitProjectName(60, 300, true);
    expect(narrow.fieldWidth).toBeLessThanOrEqual(300);
  });

  it('une place disponible absente ou invalide retombe sur le maximum habituel', () => {
    const fit = fitProjectName(300, 0);
    expect(fit.fieldWidth).toBe(300 + PROJECT_NAME_FIELD_CHROME);
    expect(fit.fontSize).toBe(PROJECT_NAME_FONT_MAX);
  });
});
