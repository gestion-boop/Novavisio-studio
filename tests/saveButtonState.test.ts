import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';

/**
 * Disquette d'enregistrement de l'en-tête (demande de Sylvain, 2026-12-13) :
 * verte = tout est enregistré, ROUGE = modifications à enregistrer,
 * bleu pétrole = enregistrement en cours.
 *
 * Régression du 2026-12-13 au soir : la pastille rouge s'affichait mais la
 * disquette restait neutre. La couche blanche/bleue impose le fond blanc à
 * tous les boutons de la barre du haut (.nv-studio-pro .topbar
 * .nv-v3-icon-btn, spécificité 0,3,0, !important, importée après style.css),
 * ce qui écrasait les règles d'état .nv-v3-save.is-* de style.css (0,2,0).
 * Les règles d'état doivent donc aussi exister dans novastudioWhiteBlue.css
 * avec une spécificité supérieure, après la règle générique.
 */
const read=(name:string)=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8');

describe('disquette : les couleurs d’état gagnent la cascade',()=>{
  const css=read('novastudioWhiteBlue.css');
  const generic=css.indexOf('.nv-studio-pro .topbar .nv-v3-icon-btn,');

  it('la couche blanche/bleue contient des règles d’état plus spécifiques que la règle générique',()=>{
    expect(generic).toBeGreaterThan(-1);
    for(const state of ['is-clean','is-dirty','is-urgent','is-saving']){
      const rule=new RegExp(`\\.nv-studio-pro \\.topbar\\.nv-topbar-v3 \\.nv-v3-icon-btn\\.nv-v3-save\\.${state}\\{`);
      expect(css).toMatch(rule);
      expect(css.search(rule)).toBeGreaterThan(generic);
    }
  });

  it('vert quand tout est enregistré, rouge dès qu’il reste des modifications',()=>{
    expect(css).toMatch(/\.nv-v3-save\.is-clean\{[^}]*background:#1f8f4e!important/);
    expect(css).toMatch(/\.nv-v3-save\.is-dirty\{[^}]*background:#d6281f!important/);
    expect(css).toMatch(/\.nv-v3-save\.is-urgent\{[^}]*background:#b01e14!important/);
  });

  it('bleu pétrole pendant l’enregistrement, y compris bouton désactivé',()=>{
    expect(css).toMatch(/\.nv-v3-save\.is-saving\{[^}]*background:#1d6f8c!important/);
  });

  it('les règles d’origine de style.css sont toujours là (repli hors couche blanche/bleue)',()=>{
    const style=read('style.css');
    expect(style).toMatch(/\.nv-v3-save\.is-clean\{[^}]*background:#1f8f4e!important/);
    expect(style).toMatch(/\.nv-v3-save\.is-dirty\{[^}]*background:#d6281f!important/);
    expect(style).toMatch(/\.nv-v3-save\.is-saving\{[^}]*background:#1d6f8c!important/);
  });

  it('le bouton pose bien la classe d’état depuis l’état dirty (main.tsx)',()=>{
    const main=read('main.tsx');
    expect(main).toContain("'nv-v3-icon-btn nv-v3-save is-'+state");
    expect(main).toContain("savingManually?'saving':!dirty?'clean':ops>=5?'urgent':'dirty'");
  });
});
