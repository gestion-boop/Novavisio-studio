import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {defaultBarStyle,newProject,updateBarStyle,validateProject} from '../src/storage';

/**
 * Options « Barre pilule » (barStyle.barrePilule) et « Bouton Plan en haut à droite »
 * (barStyle.planHautDroite) : validées par Sylvain le 2026-12-15 au soir sur maquettes,
 * à essayer sur un projet de test SANS rien changer à ses visites réelles. Les deux
 * options sont donc par projet et désactivées par défaut : absentes ou non strictement
 * égales à true, la visite garde exactement son aspect et son comportement actuels.
 * Correction de Sylvain : pas de « logos dorés » — en mode pilule, les boutons sont des
 * segments PLATS de la barre blanche (icône au-dessus, libellé dessous, aucun cercle),
 * comme sur la photo de référence validée (interface bleue « Séjour ») ; seul l'état
 * actif devient une capsule remplie de la couleur du skin, icône et libellé en blanc.
 * Une première version gardant les anciens boutons ronds dans la pilule a été rejetée
 * (« pas du tout le design de la photo »). Le bouton Plan réutilise la fenêtre plein
 * écran du plan existante.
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
    // Segments plats, comme la photo : en mode pilule, l’icône n’a NI fond rond,
    // NI bordure, NI ombre — elle se pose directement sur le blanc de la barre.
    const icone=css.match(/\.tour-app\.nv-barre-pilule \.tour-bar-icon\{[^}]*\}/)?.[0]??'';
    expect(icone).toContain('background:none');
    expect(icone).toContain('border-radius:0');
    expect(icone).toContain('box-shadow:none');
    expect(icone).not.toContain('border-radius:50%');
    // L’état actif est une capsule remplie (le bouton entier, icône + libellé),
    // pas un cercle : fond couleur du skin sur le bouton, libellé en blanc.
    const bouton=css.match(/\.tour-app\.nv-barre-pilule \.tour-bar-button\{[^}]*\}/)?.[0]??'';
    expect(bouton).toContain('border-radius:999px');
    const actif=css.match(/\.tour-app\.nv-barre-pilule \.tour-bar-button\.is-active\{[^}]*\}/)?.[0]??'';
    expect(actif).toContain('background:var(--nv-button-bg');
    const actifLibelle=css.match(/\.tour-app\.nv-barre-pilule \.tour-bar-button\.is-active \.tour-bar-label\{[^}]*\}/)?.[0]??'';
    expect(actifLibelle).toContain('color:#fff');
    // La règle de base des boutons ronds reste celle d’avant l’option.
    const base=css.match(/\.tour-bar-button\{[^}]*\}/)?.[0]??'';
    expect(base).toContain('radial-gradient(ellipse at 42% 12%');
    expect(base).toContain('0 2px 6px #0005');
  });

  it('les cases des réglages de la barre suivent le même repli décoché, aux deux endroits',()=>{
    const main=read('main.tsx');
    expect((main.match(/checked=\{project\.barStyle\.barrePilule===true\}/g)??[]).length).toBe(2);
    expect((main.match(/checked=\{project\.barStyle\.planHautDroite===true\}/g)??[]).length).toBe(2);
    expect(main).toContain('Barre pilule : barre du bas blanche en pilule, libellés sous les boutons, bouton actif rempli de la couleur du skin');
    expect(main).toContain('Bouton Plan en haut à droite : le plan s’affiche en grand au clic et se referme au second clic');
  });
});
