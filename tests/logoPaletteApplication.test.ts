import {describe,expect,it} from 'vitest';
import {applyLogoBarPalette,matchesLogoBarPalette,proposalsFrom} from '../src/skinPalette';
import {barUsesIconImage,newProject,validateProject} from '../src/storage';

const style=()=>proposalsFrom('#128fd1','#999149')[2].style;
describe('palette choisie dans le panneau de la barre',()=>{
  it('applique les cinq couleurs et rend les icônes de pack recolorables sans supprimer les images',()=>{
    const project=newProject();
    const item={...project.bottomBar[0],iconId:'original',hoverIconId:'survol',useCustomIcon:true};
    const palette=style(), applied=applyLogoBarPalette(project.barStyle,palette);
    expect(applied).toMatchObject({...palette,logoPalette:true,useBarGlyphs:true});
    expect(barUsesIconImage(project.barStyle,item)).toBe(true);
    expect(barUsesIconImage(applied,item)).toBe(false);
    expect(barUsesIconImage({...applied,useBarGlyphs:false},item)).toBe(true);
    expect(item).toMatchObject({iconId:'original',hoverIconId:'survol',useCustomIcon:true});
    expect(barUsesIconImage(applied,{...item,builtinIcon:undefined})).toBe(true);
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
