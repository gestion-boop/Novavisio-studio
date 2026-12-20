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
 * (« pas du tout le design de la photo »). Le bouton Plan affiche le plan exactement
 * comme l'agrandi que la mini-carte montre au survol (correctif du 2026-12-16 :
 * la première version ouvrait la fenêtre plein écran, et la barre pilule paraissait
 * vide sur les vrais projets à icônes PNG — voir les gardes dédiées plus bas).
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

  it('le bouton Plan haut droite reste au-dessus de l’affichage du plan et garde son fond blanc',()=>{
    const tour=read('tour.tsx');
    expect(tour).toContain('theme.planHautDroite===true');
    const css=read('visitor.css');
    const pill=css.match(/\.tour-plan-pill\{[^}]*\}/)?.[0]??'';
    expect(pill).toContain('z-index:100004');
    expect(pill).toContain('background:#fff');
    // État ouvert : fond rempli de la couleur du skin, icône + texte blancs.
    const ouvert=css.match(/\.tour-plan-pill\.is-open\{[^}]*\}/)?.[0]??'';
    expect(ouvert).toContain('background:var(--nv-button-bg');
    expect(ouvert).toContain('color:#fff');
  });

  it('le clic sur le bouton Plan affiche l’agrandi de la mini-carte (façon survol), pas la fenêtre plein écran',()=>{
    const tour=read('tour.tsx');
    // La pilule bascule son propre état, distinct de la fenêtre plein écran (floorPlanOpen,
    // qui reste la destination du bouton Plan de la barre du bas).
    expect(tour).toContain("className={'tour-plan-pill'+(planPillOpen?' is-open':'')");
    expect(tour).toContain('onClick={()=>setPlanPillOpen(o=>!o)}');
    expect(tour).toContain('aria-pressed={planPillOpen}');
    // Et elle pilote la mini-carte en mode commandé (pillMode), qui réutilise le dépliage du survol.
    expect(tour).toContain('<PlanMiniMap pillMode expanded={planPillOpen} onExpandedChange={setPlanPillOpen}');
    // La pilule Plan prend les couleurs du SKIN (barStyle), pas les couleurs échantillonnées
    // dans les images d'icônes (popupThemeVars, pensées pour les panneaux) : avec des icônes
    // sombres, l'état ouvert sortait noir au lieu de la couleur du skin (capture de Sylvain).
    expect(tour).toContain("'--nv-button-bg':theme.button,'--nv-icon-color':theme.icon");
    const plan=read('FloorPlan.tsx');
    expect(plan).toContain('pillMode?:boolean;expanded?:boolean;onExpandedChange?:(open:boolean)=>void');
    // Le dépliage demandé par le parent passe par le même unfold que le survol.
    expect(plan).toContain('if(expanded&&zoomRef.current<=1)unfoldRef.current();');
    // L’état déplié est resynchronisé vers le parent (fermeture par numéro, extérieur, Échap…).
    expect(plan).toContain('if(pillMode)expandedCb.current?.(zoom>1);');
    // Le clic sur la pilule ne doit pas être doublé par la fermeture « appui extérieur ».
    expect(plan).toContain("closest?.('.tour-plan-pill')");
    // Au repos, le mode pilule ne montre rien et ne capte aucun toucher.
    const planCss=read('floorPlan.css');
    expect(planCss).toContain('.nv-minimap-pill .nv-minimap-body{visibility:hidden;pointer-events:none}');
    expect(planCss).toContain('.nv-minimap-pill.is-zoomed .nv-minimap-body{visibility:visible;pointer-events:auto}');
  });

  it('la mini-carte permanente n’est montrée que si le bouton Plan haut droite est inactif',()=>{
    const tour=read('tour.tsx');
    expect(tour).toContain('theme.planHautDroite!==true&&<PlanMiniMap');
  });

  it('en mode pilule, les icônes PNG personnalisées gardent une taille fixe (barre vide du 2026-12-16)',()=>{
    const css=read('visitor.css');
    // Cause racine : media.css impose width/height:100% !important au span d'icône PNG ;
    // avec un .tour-bar-icon en taille automatique, l'icône tombait à 0×0 et la barre
    // paraissait vide sur les vrais projets (icônes personnalisées), alors que la
    // maquette de contrôle (pictogrammes SVG) la montrait remplie.
    const icone=css.match(/\.tour-app\.nv-barre-pilule \.tour-bar-icon\{[^}]*\}/)?.[0]??'';
    expect(icone).toContain('width:26px');
    expect(icone).toContain('height:26px');
    expect(icone).not.toContain('width:auto');
    // L'encre des segments inactifs est dérivée de la couleur du skin (jamais une teinte
    // codée en dur) mais assombrie pour rester lisible sur la pilule blanche : le libellé
    // en --nv-icon-color (doré pâle / blanc selon les skins) était invisible sur blanc.
    expect(css).toContain('--nv-pill-ink:color-mix(in srgb,var(--nv-button-bg');
    const libelle=css.match(/\.tour-app\.nv-barre-pilule \.tour-bar-label\{[^}]*\}/)?.[0]??'';
    expect(libelle).toContain('color:var(--nv-pill-ink)');
    // La capsule active doit remplir même les boutons à icône PNG, que media.css force
    // à « background:transparent !important » : d'où le !important côté pilule.
    const actif=css.match(/\.tour-app\.nv-barre-pilule \.tour-bar-button\.is-active\{[^}]*\}/)?.[0]??'';
    expect(actif).toContain('background:var(--nv-button-bg,#305090)!important');
  });

  it('les couleurs de la pilule viennent du skin (barStyle), jamais du thème échantillonné dans les icônes',()=>{
    const css=read('visitor.css');
    // Cause racine du « bleu » vu par Sylvain le 2026-12-16 sur son téléphone :
    // sur .tour-app, --nv-button-bg vaut le thème ÉCHANTILLONNÉ dans l'image de
    // la première icône (tour.tsx y pose popupThemeVars(viewTheme) APRÈS les
    // variables du skin : disque bleu nuit #172d38 des médaillons PNG mesuré sur
    // le lecteur réel, ou bleu d'un pack d'icônes par défaut). L'encre des
    // segments était définie à ce niveau : elle prenait la couleur des icônes,
    // pas celle du skin. Elle ne doit donc plus être définie sur .tour-app.
    const appLevel=css.match(/\.tour-app\.nv-barre-pilule\{[^}]*\}/)?.[0]??'';
    expect(appLevel).not.toContain('--nv-pill-ink');
    expect(appLevel).not.toContain('--nv-pill-picto');
    // Les encres vivent dans la barre (.tour-bottom-bar), dont les variables en
    // ligne viennent du barStyle du projet (cssVars de tour.tsx, posées sur la
    // barre sans l'échantillonnage) : en mode pilule, toutes les couleurs
    // sortent du skin du projet.
    const barre=css.match(/\.tour-app\.nv-barre-pilule \.tour-bottom-bar\{[^}]*\}/)?.[0]??'';
    expect(barre).toContain('--nv-pill-picto:color-mix(in srgb,var(--nv-button-bg');
    expect(barre).toContain('--nv-pill-ink:color-mix(in srgb,var(--nv-button-bg');
    // Recette demandée par Sylvain : pictogramme des segments inactifs en jaune
    // du skin à peine assombri (part de la couleur du skin plus forte), libellé
    // dans la teinte foncée de cette même couleur (« couleur à peu près
    // Immosphera »), capsule active pleine couleur du skin.
    const picto=Number(barre.match(/--nv-pill-picto:color-mix\(in srgb,var\(--nv-button-bg[^)]*\) (\d+)%/)?.[1]??'0');
    const encre=Number(barre.match(/--nv-pill-ink:color-mix\(in srgb,var\(--nv-button-bg[^)]*\) (\d+)%/)?.[1]??'0');
    expect(picto).toBeGreaterThan(encre);
    expect(encre).toBeGreaterThan(0);
    const icone=css.match(/\.tour-app\.nv-barre-pilule \.tour-bar-icon\{[^}]*\}/)?.[0]??'';
    expect(icone).toContain('color:var(--nv-pill-picto)');
    expect(icone).not.toContain('var(--nv-icon-color)');
    const libelle=css.match(/\.tour-app\.nv-barre-pilule \.tour-bar-label\{[^}]*\}/)?.[0]??'';
    expect(libelle).toContain('color:var(--nv-pill-ink)');
    // Aucun bleu par défaut dans les règles de la pilule (ni celui des packs
    // d'icônes par défaut, ni le bleu jour/nuit du style par défaut).
    const reglesPilule=css.split('\n').filter(l=>l.includes('nv-barre-pilule')||l.includes('tour-plan-pill')).join('\n');
    expect(reglesPilule).not.toContain('#2f72b4');
    expect(reglesPilule).not.toContain('#1c7ed6');
  });

  it('le bandeau du nom de la pièce laisse la place au bouton Plan haut droite',()=>{
    const css=read('visitor.css');
    expect(css).toContain('.tour-app:has(.tour-plan-pill) .nv-tour-room-heading');
    expect(css).toContain('right:calc(max(10px,env(safe-area-inset-right)) + 148px)');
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
