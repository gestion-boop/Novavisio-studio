import {describe,expect,it} from 'vitest';
import {DEFAULT_SETTINGS_BURGER,settingsAtTopLeft,settingsBurgerAppearance,settingsPanelStyle} from '../src/settingsButton';
import {newProject,validateProject} from '../src/storage';
import {applySkin,captureSkin} from '../src/skins';
import {projectForSpaceExport} from '../src/spaces';

describe('Réglages du menu burger',()=>{
  it('conserve les choix du projet à la validation, à l’export et dans un skin',()=>{
    const project=newProject();
    expect(settingsPanelStyle(project)).toBeUndefined();
    const settingsBurger={...DEFAULT_SETTINGS_BURGER,enabled:true,background:'#124642',ink:'#ffddbb'};
    const updated=validateProject({...project,settingsBurger,settingsPanelColor:'#eeeeff'});
    expect(project.settingsBurger).toBeUndefined();
    expect(projectForSpaceExport(updated,null,true)).toMatchObject({settingsBurger,settingsPanelColor:'#eeeeff'});
    expect(applySkin(project,captureSkin(updated,'Radio','test-skin'))).toMatchObject({settingsBurger,settingsPanelColor:'#eeeeff'});
  });

  it('garde le texte lisible sans changer la surface des boutons dorés',()=>{
    expect(settingsPanelStyle({settingsPanelColor:'#efefff'})).toEqual({
      '--nv-settings-custom-surface':'#efefff','--nv-settings-custom-ink':'#000000',
    });
    expect(settingsPanelStyle({settingsPanelColor:'#380608'})).toEqual({
      '--nv-settings-custom-surface':'#380608','--nv-settings-custom-ink':'#ffffff',
    });
    expect(()=>validateProject({...newProject(),settingsPanelColor:'transparent'})).toThrow();
    expect(()=>validateProject({...newProject(),settingsBurger:{...DEFAULT_SETTINGS_BURGER,ink:'none'}})).toThrow();
  });
  it('suit les changements de barre sans écraser les couleurs manuelles',()=>{
    const project=newProject();
    const settingsBurger={...DEFAULT_SETTINGS_BURGER,enabled:true,followBar:true,menuControl:'#444400'};
    const updated=validateProject({...project,settingsBurger,settingsPanelColor:'#eeeeff'});
    const palette={...project.barStyle,background:'#eeeeee',button:'#222222',icon:'#eeeeee',buttonOutline:'#ff0000'};
    expect(settingsBurgerAppearance(settingsBurger,palette)).toEqual({background:'#222222',ink:'#eeeeee',outline:'#ff0000'});
    expect(settingsPanelStyle(updated,palette)).toMatchObject({
      '--nv-settings-custom-surface':'#eeeeee','--nv-settings-custom-control':'#222222','--nv-settings-custom-control-ink':'#eeeeee',
    });
    expect(settingsPanelStyle(updated,{...palette,button:'#333333'})).toMatchObject({'--nv-settings-custom-control':'#333333'});
    expect(settingsPanelStyle({...updated,settingsBurger:{...settingsBurger,followBar:false}},palette)).toMatchObject({
      '--nv-settings-custom-surface':'#eeeeff','--nv-settings-custom-control':'#444400',
    });
    expect(projectForSpaceExport(updated,null,true)).toMatchObject({settingsBurger});
    expect(()=>validateProject({...updated,settingsBurger:{...settingsBurger,followBar:'true'}})).toThrow();
  });

  it('garde le placement G.T Auto dans les exports complets et par espace',()=>{
    const project={...newProject(),name:'  Garage GT Auto Service Narbonne  '};
    const space={id:'espace',name:'Atelier',sceneIds:[]};
    expect(settingsAtTopLeft(project)).toBe(true);
    expect(projectForSpaceExport(project,null,true).settingsPosition).toBe('top-left');
    const exported=projectForSpaceExport(project,space,true);
    expect(exported.name).toContain('Atelier');
    expect(settingsAtTopLeft(exported)).toBe(true);
    expect(settingsAtTopLeft(newProject())).toBe(false);
  });

});
