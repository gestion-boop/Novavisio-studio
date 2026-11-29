import {describe,expect,it} from 'vitest';
import {recolorBarIcons,restoreBarImages} from '../src/barRecolor';
import {defaultBar,defaultBarStyle,type StudioProject} from '../src/storage';

const project=():StudioProject=>({
  version:1,name:'t',scenes:[],icons:[],audioTracks:[],introUrl:'',introEnabled:false,introDuration:0,updatedAt:'',
  barStyle:{...defaultBarStyle(),useBarGlyphs:false},
  bottomBar:defaultBar().map((b,i)=>({...b,iconId:'icon'+i,useCustomIcon:true})),
} as StudioProject);

describe('recolorBarIcons',()=>{
  it('applique les couleurs et repasse toute la barre sur les pictogrammes intégrés',()=>{
    const out=recolorBarIcons(project(),{button:'#123456',icon:'#ffffff'});
    expect(out.barStyle.button).toBe('#123456');
    expect(out.barStyle.icon).toBe('#ffffff');
    expect(out.barStyle.useBarGlyphs).toBe(true);
    expect(out.bottomBar.every(b=>b.useCustomIcon===false)).toBe(true);
  });
  it('ignore une couleur invalide',()=>{
    const before=project();
    const out=recolorBarIcons(before,{button:'rouge'});
    expect(out.barStyle.button).toBe(before.barStyle.button);
  });
  it('restoreBarImages rétablit les images du pack',()=>{
    const out=restoreBarImages(recolorBarIcons(project(),{button:'#123456'}));
    expect(out.barStyle.useBarGlyphs).toBe(false);
    expect(out.bottomBar.every(b=>b.iconId)).toBe(true);
  });
});
