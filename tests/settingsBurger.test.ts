import {describe,expect,it} from 'vitest';
import {DEFAULT_SETTINGS_BURGER,settingsPanelStyle} from '../src/settingsButton';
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
});
