import {describe,it,expect} from 'vitest';
import {closePalette,closeContrast} from '../src/closeColor';
describe('couleurs des croix : contraste et fidélité au projet',()=>{
  it('ne force plus un noir brun pour les fonds clairs',()=>{
    const p=closePalette('#e2e2e2');expect(p['--nv-close-ink']).toBe('#111111');
    expect(closePalette('#ffffff')['--nv-close-ink']).toBe('#111111');
  });
  it('garde le fond demandé et un pictogramme personnalisé lisible',()=>{
    const p=closePalette('#e2e2e2','#14323c');expect(p['--nv-close-bg']).toBe('#e2e2e2');expect(p['--nv-close-ink']).toBe('#14323c');
  });
  it('contraste à 4.5:1 pour les 3 états sur des thèmes variés',()=>{
    for(const bg of ['#fffFFF','#000000','#e2e2e2','#087580','#c09150','#a83a52','#777777','#daba7f','#152f63']){
      const p=closePalette(bg,'#dddddd');
      for(const [a,b] of [['--nv-close-bg','--nv-close-ink'],['--nv-close-hover','--nv-close-hover-ink'],['--nv-close-pressed','--nv-close-pressed-ink']])expect(closeContrast(p[a],p[b])).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('sans couleur choisie, les variables ne sont pas forcées',()=>expect(closePalette()).toEqual({}));
});
