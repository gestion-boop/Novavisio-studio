import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {defaultBarStyle,newProject,updateBarStyle,validateProject} from '../src/storage';

/**
 * Options « Barre pilule » (barStyle.barrePilule) et « Bouton Plan en haut à droite »
 * (barStyle.planHautDroite) : validées par Sylvain le 2026-12-15 au soir sur maquettes,
 * à essayer sur un projet de test SANS rien changer à ses visites réelles. Les deux
 * options sont donc par projet et désactivées par défaut : absentes ou non strictement
 * égales à true, la visite garde exactement son aspect et son comportement actuels.
 * Correction de Sylvain : pas de « logos dorés » — en mode pilule, les boutons restent
 * blancs/creux avec l'icône dans la couleur du skin ; seul l'état actif se remplit de
 * la couleur du skin. Le bouton Plan réutilise la fenêtre plein écran du plan existante.
 */
const read=(name:string)=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8');

describe('barrePilule et planHautDroite : options par projet, désactivées par défaut',()=>{
  it('le style de barre par défaut ne porte aucune des deux options',()=>{
    expect(defaultBarStyle().barrePilule).toBeUndefined();
    expect(defaultBarStyle().planHautDroite).toBeUndefined();
    expect(newProject().barStyle.barrePilule).toBeUndefined();
    expect(newProject().barStyle.planHautDroite).toBeUndefined();
  });

  it('barrePilule survit à la validation et à l’aller-retour JSON, l’absence reste une absence',()=>{
    const actif=validateProject({...newProject(),barStyle:{...defaultBarStyle(),barrePilule:true}});
    expect(actif.barStyle.barrePilule).toBe(true);
    const relu=validateProject(JSON.parse(JSON.stringify(actif)));
    expect(relu.barStyle.barrePilule).toBe(true);
    const absent=validateProject({...newProject(),barStyle:defaultBarStyle()});
    expect(absent.barStyle.barrePilule).toBeUndefined();
  });

  it('planHautDroite survit à la validation et à l’aller-retour JSON, l’absence reste une absence',()=>{
    const actif=validateProject({...newProject(),barStyle:{...defaultBarStyle(),planHautDroite:true}});
    expect(actif.barStyle.planHautDroite).toBe(true);
    const relu=validateProject(JSON.parse(JSON.stringify(actif)));
    expect(relu.barStyle.planHautDroite).toBe(true);
    const absent=validateProject({...newProject(),barStyle:defaultBarStyle()});
    expect(absent.barStyle.planHautDroite).toBeUndefined();
  });

  it('cocher les options ne bascule pas les boutons en pictogrammes intégrés',()=>{
    const stylePilule=updateBarStyle(defaultBarStyle(),{barrePilule:true});
    expect(stylePilule.barrePilule).toBe(true);
    expect(stylePilule.useBarGlyphs).toBe(false);
    const stylePlan=updateBarStyle(defaultBarStyle(),{planHautDroite:true});
    expect(stylePlan.planHautDroite).toBe(true);
    expect(stylePlan.useBarGlyphs).toBe(false);
  });

  it('tour.tsx ne pose la classe pilule que si l’option vaut strictement true',()=>{
    const tour=read('tour.tsx');
    expect(tour).toContain("theme.barrePilule===true?' nv-barre-pilule':''");
    expect(tour).not.toContain('barrePilule!==false');
  });

  it('le libellé sous les boutons n’est rendu qu’en mode pilule',()=>{
    const tour=read('tour.tsx');
    expect(tour).toContain('theme.barrePilule===true&&<span className="tour-bar-label">');
  });

  it('le bouton Plan haut droite bascule le plan existant et reste au-dessus de sa fenêtre',()=>{
    const tour=read('tour.tsx');
    expect(tour).toContain('theme.planHautDroite===true');
    expect(tour).toContain("className={'tour-plan-pill'+(floorPlanOpen?' is-open':'')");
    expect(tour).toContain('onClick={()=>setFloorPlanOpen(o=>!o)}');
    expect(tour).toContain('aria-pressed={floorPlanOpen}');
    const css=read('visitor.css');
    const pill=css.match(/\.tour-plan-pill\{[^}]*\}/)?.[0]??'';
    expect(pill).toContain('z-index:100004');
    expect(pill).toContain('background:#fff');
  });

  it('la mini-carte permanente est masquée quand le bouton Plan haut droite est actif',()=>{
    const tour=read('tour.tsx');
    expect(tour).toContain('theme.planHautDroite!==true&&<PlanMiniMap');
  });

  it('visitor.css réserve la pilule à la classe et ne touche pas les règles de base',()=>{
    const css=read('visitor.css');
    const conteneur=css.match(/\.tour-app\.nv-barre-pilule \.tour-bottom-bar\{[^}]*\}/)?.[0]??'';
    expect(conteneur).toContain('background:#fff');
    // La hauteur fixe imposée par media.css (var(--nv-bar-height)) doit être libérée,
    // sinon les libellés sous les boutons sont rognés par le défilement de la barre.
    expect(conteneur).toContain('height:auto');
    const actif=css.match(/\.tour-app\.nv-barre-pilule \.tour-bar-button\.is-active \.tour-bar-icon\{[^}]*\}/)?.[0]??'';
    expect(actif).toContain('background:var(--nv-button-bg');
    // La règle de base des boutons ronds reste celle d’avant l’option.
    const base=css.match(/\.tour-bar-button\{[^}]*\}/)?.[0]??'';
    expect(base).toContain('radial-gradient(ellipse at 42% 12%');
    expect(base).toContain('0 2px 6px #0005');
    // Aucun médaillon doré imposé : le cercle pilule est blanc, l’icône garde la couleur du skin.
    const cercle=css.match(/\.tour-app\.nv-barre-pilule \.tour-bar-icon\{[^}]*\}/)?.[0]??'';
    expect(cercle).toContain('background:#fff');
  });

  it('les cases des réglages de la barre suivent le même repli décoché, aux deux endroits',()=>{
    const main=read('main.tsx');
    expect((main.match(/checked=\{project\.barStyle\.barrePilule===true\}/g)??[]).length).toBe(2);
    expect((main.match(/checked=\{project\.barStyle\.planHautDroite===true\}/g)??[]).length).toBe(2);
    expect(main).toContain('Barre pilule : barre du bas blanche en pilule, libellés sous les boutons, bouton actif rempli de la couleur du skin');
    expect(main).toContain('Bouton Plan en haut à droite : le plan s’affiche en grand au clic et se referme au second clic');
  });
});
