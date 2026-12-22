import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {makePlanCalibration,planMetersPerPixel,planRealWidthMeters,planScaleLabel,scenesPlacedNowhere,scenesUnplacedOnPlan} from '../src/planCalibration';
import {duplicateSceneNames} from '../src/sceneDisplayName';
import {generateAutoIntroPreset} from '../src/autoMenu';
import type {BrandColors} from '../src/brandKit';
import type {FloorPlan,Scene} from '../src/storage';

/**
 * Lot P2 (test-muse) — cohérence :
 * 1) doublons de réglages supprimés (Son « Fenêtre » à un seul endroit,
 *    activation d'introduction unique, Agents par un seul chemin) ;
 * 2) Cloud : actions Dupliquer et Renommer par projet ;
 * 3) plans : calibration (échelle + nord) et panoramas non placés expliqués ;
 * 4) planShortcuts, réglage sans écran, désormais exposé dans le panneau Plan ;
 * 5) texte d'intro par défaut propre ; état d'enregistrement unique (écran VR) ;
 * 6) noms de panoramas en double signalés dans la galerie de l'éditeur.
 */
const read=(name:string)=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8');

describe('lot P2 : calibration des plans (logique pure)',()=>{
  it('construit une calibration valide et calcule l’échelle',()=>{
    // Segment horizontal de 50 % sur une image 2000×1000 = 1000 px pour 5 m.
    const cal=makePlanCalibration({x:10,y:50},{x:60,y:50},5,2000,1000);
    expect(cal).not.toBeNull();
    expect(planMetersPerPixel(cal)).toBeCloseTo(0.005);
    expect(planRealWidthMeters(cal)).toBeCloseTo(10);
    expect(planScaleLabel(cal)).toContain('Segment de référence : 5 m');
    expect(planScaleLabel(cal)).toContain('largeur du plan ≈ 10 m');
  });
  it('refuse un segment trop court, une longueur invalide ou des points hors image',()=>{
    expect(makePlanCalibration({x:10,y:10},{x:10.2,y:10.1},5)).toBeNull();
    expect(makePlanCalibration({x:10,y:10},{x:60,y:10},0)).toBeNull();
    expect(makePlanCalibration({x:10,y:10},{x:60,y:10},-3)).toBeNull();
    expect(makePlanCalibration({x:-1,y:10},{x:60,y:10},5)).toBeNull();
    expect(makePlanCalibration({x:10,y:10},{x:160,y:10},5)).toBeNull();
  });
  it('sans dimensions d’image, pas de largeur réelle calculable',()=>{
    const cal=makePlanCalibration({x:0,y:0},{x:50,y:0},5);
    expect(cal).not.toBeNull();
    expect(planRealWidthMeters(cal)).toBeNull();
    expect(planScaleLabel(undefined)).toBe('Échelle non définie');
  });
  it('le modèle de plan persiste northDeg et calibration à la validation',()=>{
    const storage=read('storage.ts');
    expect(storage).toContain('northDeg?:number');
    expect(storage).toContain('calibration?:PlanCalibration');
    expect(storage).toContain('plan.northDeg!==undefined');
    expect(storage).toContain('plan.calibration!==undefined');
  });
});

describe('lot P2 : panoramas non placés sur les plans',()=>{
  const scene=(id:string,name=id,excluded=false):Scene=>({id,name,excluded:excluded||undefined} as unknown as Scene);
  const plan=(points:{sceneId:string;x:number;y:number}[]):FloorPlan=>({imageDataUrl:'data:image/png;base64,x',name:'Plan',points});
  it('liste les panoramas absents du plan et ceux placés sur aucun plan',()=>{
    const scenes=[scene('a'),scene('b'),scene('c'),scene('d','d',true)];
    const p1=plan([{sceneId:'a',x:10,y:10}]);
    const p2=plan([{sceneId:'b',x:20,y:20}]);
    expect(scenesUnplacedOnPlan(p1,scenes).map(s=>s.id)).toEqual(['b','c']);
    expect(scenesPlacedNowhere([p1,p2],scenes).map(s=>s.id)).toEqual(['c']);
  });
  it('l’éditeur de plan affiche la calibration et les non-placés (tiroir et plein écran partagent les mêmes blocs)',()=>{
    const floorPlan=read('FloorPlan.tsx');
    expect(floorPlan).toContain('nv-plan-calibration-block');
    expect(floorPlan).toContain('nv-plan-unplaced-block');
    // Les deux blocs sont rendus deux fois : dans l’espace de travail (aside) et dans le tiroir.
    expect(floorPlan.split('{calibrationBlock}').length-1).toBe(2);
    expect(floorPlan.split('{unplacedBlock}').length-1).toBe(2);
    expect(floorPlan).toContain('Orientation du nord');
  });
});

describe('lot P2 : noms de panoramas en double',()=>{
  it('détecte les noms portés par au moins deux scènes, sans renommer',()=>{
    const dups=duplicateSceneNames([{name:'Chambre 19,9 m²'},{name:'Salon'},{name:'Chambre 19,9 m²'},{name:'  Salon  '},{name:''},{name:'Cuisine'}]);
    expect([...dups].sort()).toEqual(['Chambre 19,9 m²','Salon']);
  });
  it('détecte les doublons sur le nom AFFICHÉ : suffixes techniques différents, même nom affiché (cas réel Mandat 229)',()=>{
    const dups=duplicateSceneNames([{name:'Salle de bains 8,6 m² (PAN020)'},{name:'Salle de bains 8,6 m² (PAN023)'},{name:'Chambre 19,9 m² (PAN024)'},{name:'Salon (PAN001)'}]);
    expect([...dups]).toEqual(['Salle de bains 8,6 m²']);
  });
  it('la galerie de l’éditeur affiche le badge « Nom en double »',()=>{
    const main=read('main.tsx');
    expect(main).toContain('duplicateSceneNamesSet');
    expect(main).toContain('duplicateSceneNamesSet.has(displaySceneName(s.name))');
    expect(main).toContain('nv-duplicate-badge');
    expect(main).toContain('Nom en double');
  });
});

describe('lot P2 : doublons de réglages supprimés',()=>{
  it('la fenêtre de choix du son ne se règle que dans l’onglet Intro',()=>{
    const main=read('main.tsx');
    // Un seul éditeur SoundChoiceAppearance rendu dans main.tsx (celui de l’Intro) ;
    // le panneau Musique renvoie vers l’Intro.
    expect(main.split('<SoundChoiceAppearance').length-1).toBe(1);
    expect(main).toContain('Régler la fenêtre de choix du son (onglet Intro)');
  });
  it('un seul interrupteur « Activer l’introduction » dans le panneau Intro',()=>{
    const main=read('main.tsx');
    expect(main).toContain('setIntroActivation');
    // L’ancien second interrupteur, lié directement à introEnabled, a disparu.
    expect(main).not.toContain('checked={project.introEnabled}');
  });
  it('les Agents se gèrent par un seul chemin : la fenêtre de gestion',()=>{
    const main=read('main.tsx');
    // L’onglet « Agence immobilière » ouvre la fenêtre de gestion au lieu du panneau annuaire séparé.
    expect(main).not.toContain('AgencyDirectoryPanel');
    expect(main).not.toContain("setPanel('agencies')");
    const agents=read('AgentsDialog.tsx');
    expect(agents).not.toContain('AgencyDirectoryPanel');
  });
  it('l’écran Partage aligne un nom et un endroit par sujet',()=>{
    const share=read('ShareScreen.tsx');
    expect(share).toContain('Un seul endroit par sujet');
    expect(share).not.toContain('proposé à 4 endroits');
    expect(share).toContain('Télécharger index.html avec intro intégrée');
  });
});

describe('lot P2 : Cloud — Dupliquer et Renommer',()=>{
  it('le menu de chaque projet propose Dupliquer et Renommer',()=>{
    const panel=read('CloudPanel.tsx');
    expect(panel).toContain('>Dupliquer</button>');
    expect(panel).toContain('>Renommer…</button>');
    expect(panel).toContain('Copie de ');
    expect(panel).toContain('saveWorking');
    expect(panel).toContain('onRenameOpenProject');
  });
  it('main.tsx route le renommage du projet ouvert vers l’éditeur',()=>{
    expect(read('main.tsx')).toContain('onRenameOpenProject={name=>');
  });
});

describe('lot P2 : réglages orphelins et textes par défaut',()=>{
  it('planShortcuts est exposé dans le panneau Plan',()=>{
    const main=read('main.tsx');
    expect(main).toContain('planShortcuts:e.target.checked');
    expect(main).toContain('Raccourcis de la barre dans la fenêtre du plan');
  });
  it('le texte d’intro par défaut générique est propre (plus de « Visitez Visite 360° »)',()=>{
    const colors:BrandColors={primary:'#305090',secondary:'#305090',accent:'#305090',text:'#ffffff',background:'#0b1826',border:'#305090',glow:'#305090',btnRest:'#224a95',btnHover:'#305090',btnPressed:'#224a95'};
    const preset=generateAutoIntroPreset({category:'autre',clientName:'Visite 360°',colors});
    expect(preset.subtitle).toBe('Bienvenue · Découvrez la visite en immersion 360°');
    expect(preset.subtitle).not.toContain('Visitez');
    const source=read('autoMenu.ts');
    expect(source).not.toContain('Visitez ${clientName}');
  });
  it('l’écran VR dit le même état d’enregistrement que la barre',()=>{
    const vr=read('VrMenuEditor.tsx');
    expect(vr).toContain("saved?'Tout est enregistré.':'Enregistre la visite avec la disquette pour conserver ces réglages.'");
    expect(read('main.tsx')).toContain('saved={!hasUnsavedWork}');
  });
  it('l’état d’enregistrement est aussi affiché en vue simulation (l’écran s’ouvre en sim)',()=>{
    const vr=read('VrMenuEditor.tsx');
    // Deux occurrences de la ligne d’état : pied de la colonne en mode édition ET pied de la vue simulation.
    expect((vr.match(/Tout est enregistré\./g)??[]).length).toBeGreaterThanOrEqual(2);
    expect(vr).toContain("mode === 'sim' && <p className=\"nv-vrx-align\">{saved?'Tout est enregistré.'");
  });
  it('la couleur par défaut du bouton d’intro est le bleu de la charte',()=>{
    expect(read('introDesign.ts')).toContain("button:'#224a95'");
  });
});
