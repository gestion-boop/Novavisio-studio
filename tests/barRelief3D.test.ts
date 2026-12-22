import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {defaultBarStyle,newProject,updateBarStyle,validateProject} from '../src/storage';

/**
 * Option « Boutons en relief 3D » de la barre visiteur (barStyle.boutonsRelief3D) :
 * demandée par Sylvain le 2026-12-15 au soir pour l'essayer sur un projet de test,
 * SANS rien changer à ses visites réelles. L'option est donc par projet et
 * désactivée par défaut : absente ou non strictement égale à true, la barre
 * garde exactement son relief léger actuel (.tour-bar-button de visitor.css).
 * Quand elle est active, tour.tsx pose la classe nv-relief-3d sur .tour-app et
 * la règle accentuée de visitor.css s'applique (dégradé plus profond dans la
 * couleur du skin, reflet marqué en haut, ombre portée douce et détachée).
 */
const read=(name:string)=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8');

describe('boutonsRelief3D : option par projet, désactivée par défaut',()=>{
  it('le style de barre par défaut ne porte pas l’option',()=>{
    expect(defaultBarStyle().boutonsRelief3D).toBeUndefined();
    expect(newProject().barStyle.boutonsRelief3D).toBeUndefined();
  });

  it('la valeur enregistrée survit à la validation, l’absence reste une absence',()=>{
    const actif=validateProject({...newProject(),barStyle:{...defaultBarStyle(),boutonsRelief3D:true}});
    expect(actif.barStyle.boutonsRelief3D).toBe(true);
    const inactif=validateProject({...newProject(),barStyle:{...defaultBarStyle(),boutonsRelief3D:false}});
    expect(inactif.barStyle.boutonsRelief3D).toBe(false);
    const absent=validateProject({...newProject(),barStyle:defaultBarStyle()});
    expect(absent.barStyle.boutonsRelief3D).toBeUndefined();
    // Aller-retour JSON (enregistrement Cloud puis réouverture) : l’option cochée ne se perd pas.
    const relu=validateProject(JSON.parse(JSON.stringify(actif)));
    expect(relu.barStyle.boutonsRelief3D).toBe(true);
  });

  it('cocher l’option ne bascule pas les boutons en pictogrammes intégrés',()=>{
    const style=updateBarStyle(defaultBarStyle(),{boutonsRelief3D:true});
    expect(style.boutonsRelief3D).toBe(true);
    expect(style.useBarGlyphs).toBe(false);
  });

  it('tour.tsx ne pose la classe que si l’option vaut strictement true',()=>{
    const tour=read('tour.tsx');
    expect(tour).toContain("theme.boutonsRelief3D===true?' nv-relief-3d':''");
    expect(tour).not.toContain('boutonsRelief3D!==false');
  });

  it('visitor.css réserve le relief accentué à la classe et ne touche pas la règle de base',()=>{
    const css=read('visitor.css');
    expect(css).toContain('.tour-app.nv-relief-3d .tour-bar-button{');
    const base=css.match(/\.tour-bar-button\{[^}]*\}/)?.[0]??'';
    expect(base).toContain('radial-gradient(ellipse at 42% 12%');
    expect(base).toContain('0 2px 6px #0005');
    const accentue=css.match(/\.tour-app\.nv-relief-3d \.tour-bar-button\{[^}]*\}/)?.[0]??'';
    expect(accentue).toContain('0 10px 20px #0007');
    expect(accentue).toContain('var(--nv-button-bg');
  });

  it('la case des réglages de la barre suit le même repli décoché (panneau unique « Barre et icônes »)',()=>{
    // Lot P1 : la barre ne s'édite plus qu'à un seul endroit. La case a quitté
    // les deux anciens écrans de main.tsx pour le panneau canonique, avec le
    // même repli « ===true » (décochée sans valeur enregistrée).
    const panel=read('BarIconsPanel.tsx');
    const cases=panel.match(/checked=\{style\.boutonsRelief3D===true\}/g)??[];
    expect(cases.length).toBe(1);
    const main=read('main.tsx');
    expect(main.match(/checked=\{project\.barStyle\.boutonsRelief3D===true\}/g)??[]).toEqual([]);
  });
});
