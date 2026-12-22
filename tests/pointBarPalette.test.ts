import {describe,expect,it} from 'vitest';
import {pointContrast,pointPaletteFromBar,pointStateColors} from '../src/pointIconPalette';

describe('Palette des points tirée de la barre visible',()=>{
  it('conserve le bleu et le rose lisibles, et les inverse au survol',()=>{
    const p=pointPaletteFromBar({button:'#2877a6',icon:'#ffc1d9'})!;
    expect(p).toEqual({background:'#2877a6',ink:'#ffc1d9'});
    expect(pointStateColors(p,'hover')).toEqual({background:'#ffc1d9',ink:'#2877a6'});
  });
  it('ajuste uniquement l’encre si la palette de la barre manque de contraste',()=>{
    const p=pointPaletteFromBar({button:'#cccccc',icon:'#c6b6ce'})!;
    expect(p.background).toBe('#cccccc');
    expect(pointContrast(p)).toBeGreaterThanOrEqual(3);
  });
  it('refuse des couleurs non valides',()=>{
    expect(pointPaletteFromBar({button:'#xyz',icon:'#ffffff'})).toBeNull();
  });
});
