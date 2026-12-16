import {describe,expect,it} from 'vitest';
import {applyLogoBarPalette,applyLogoBarPaletteToProject,matchesLogoBarPalette,proposalsFrom} from '../src/skinPalette';
import {barUsesIconImage,newProject,validateProject} from '../src/storage';

const style=()=>proposalsFrom('#128fd1','#999149')[2].style;
describe('palette choisie dans le panneau de la barre',()=>{
  it('applique les cinq couleurs et rend les icônes de pack recolorables sans supprimer les images',()=>{
    const project=newProject();
    const item={...project.bottomBar[0],iconId:'original',hoverIconId:'survol',useCustomIcon:true};
    const palette=style(), applied=applyLogoBarPalette(project.barStyle,palette);
    expect(applied).toMatchObject({...palette,logoPalette:true,useBarGlyphs:true});
    expect(barUsesIconImage(project.barStyle,item)).toBe(true);
    // Depuis le correctif du 2026-12-16 au soir (cas « Carte », 22:19), le
    // retour aux pictogrammes se joue à l'APPLICATION de la palette, sur le
    // projet entier — plus comme un veto permanent de la règle de rendu,
    // qui rendait sans effet tout pack appliqué explicitement à un bouton
    // après la palette. L'application retire useCustomIcon des boutons à
    // pictogramme intégré, sans toucher aux images affectées.
    const appliedProject=applyLogoBarPaletteToProject({...project,bottomBar:[item]},palette);
    const reset=appliedProject.bottomBar[0];
    expect(reset).toMatchObject({iconId:'original',hoverIconId:'survol',useCustomIcon:false});
    expect(barUsesIconImage(appliedProject.barStyle,reset)).toBe(false);
    expect(barUsesIconImage({...appliedProject.barStyle,useBarGlyphs:false},reset)).toBe(true);
    expect(item).toMatchObject({iconId:'original',hoverIconId:'survol',useCustomIcon:true});
    // Un bouton sans pictogramme intégré garde son image après la palette…
    const customOnly={...item,builtinIcon:undefined};
    expect(applyLogoBarPaletteToProject({...project,bottomBar:[customOnly]},palette).bottomBar[0].useCustomIcon).toBe(true);
    expect(barUsesIconImage(applied,customOnly)).toBe(true);
    // …et un pack appliqué explicitement APRÈS la palette s'affiche aussitôt.
    expect(barUsesIconImage(appliedProject.barStyle,{...reset,useCustomIcon:true})).toBe(true);
  });
  it('conserve le choix au rechargement et désélectionne après une modification manuelle',()=>{
    const project=newProject(), palette=style();
    const applied=applyLogoBarPalette({...project.barStyle,barrePilule:true},palette);
    const saved=validateProject(JSON.parse(JSON.stringify({...project,barStyle:applied})));
    expect(saved.barStyle.barrePilule).toBe(true);
    expect(matchesLogoBarPalette(saved.barStyle,palette)).toBe(true);
    expect(matchesLogoBarPalette({...saved.barStyle,background:'#124488'},palette)).toBe(false);
    expect(matchesLogoBarPalette({...palette,...project.barStyle},palette)).toBe(false);
  });
});
