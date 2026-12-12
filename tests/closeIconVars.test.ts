import {describe,expect,it} from 'vitest';
import {closeIconCssVars} from '../src/closeIconVars';

const icons=[{id:'n',name:'normal',dataUrl:'data:image/png;base64,NNN'},{id:'h',name:'survol',dataUrl:'data:image/png;base64,HHH'},{id:'p',name:'clic',dataUrl:'data:image/png;base64,PPP'}];
describe('icône de fermeture : survol et clic',()=>{
  it('sans image de survol, la croix garde son image (elle ne disparaît plus au survol)',()=>{
    const v=closeIconCssVars(icons,{normal:'n'});
    expect(v['--nv-close-icon-hover-image']).toBe(v['--nv-close-icon-image']);
    expect(v['--nv-close-icon-pressed-image']).toBe(v['--nv-close-icon-image']);
    expect(v['--nv-close-icon-hover-image']).not.toBe('none');
  });
  it('le clic reprend le survol quand il n’a pas sa propre image',()=>{
    const v=closeIconCssVars(icons,{normal:'n',hover:'h'});
    expect(v['--nv-close-icon-hover-image']).toContain('HHH');
    expect(v['--nv-close-icon-pressed-image']).toContain('HHH');
  });
  it('chaque état utilise sa propre image quand elle existe',()=>{
    const v=closeIconCssVars(icons,{normal:'n',hover:'h',pressed:'p'});
    expect(v['--nv-close-icon-image']).toContain('NNN');expect(v['--nv-close-icon-pressed-image']).toContain('PPP');
  });
  it('une image de survol supprimée du projet ne casse pas la croix',()=>{
    const v=closeIconCssVars(icons,{normal:'n',hover:'absent'});
    expect(v['--nv-close-icon-hover-image']).toContain('NNN');
  });
  it('sans croix personnalisée, tout reste à « none »',()=>{
    expect(closeIconCssVars(icons,{})).toEqual({'--nv-close-icon-image':'none','--nv-close-icon-hover-image':'none','--nv-close-icon-pressed-image':'none'});
  });
});
