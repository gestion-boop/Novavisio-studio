import {describe,expect,it} from 'vitest';
import {logoPixelPalette} from '../src/svgIcons';
import {logoBrandColors,contrastRatio,readableOn,hexToHsl} from '../src/brandKit';
import {stateColors} from '../src/brandIcons';

describe('palette exacte des boutons du logo',()=>{
  const pixels=(colors:number[][])=>Uint8ClampedArray.from(colors.flatMap((rgba,i)=>Array.from({length:10-i},()=>rgba).flat()));
  it('garde les vraies couleurs plutôt que les centres des groupes et ignore le blanc et le transparent',()=>{
    expect(logoPixelPalette(pixels([[255,255,255,255],[246,4,0,0],[56,6,8,255],[244,214,154,255]]))).toEqual({primary:'#380608',accent:'#f4d69a'});
  });
  it('utilise aussi les pixels d’un logo monochrome',()=>{
    expect(logoPixelPalette(pixels([[255,255,255,255],[15,15,15,255]]))).toEqual({primary:'#0f0f0f',accent:'#0f0f0f'});
  });
  it('donne des états distincts et lisibles, sans changer l’identité du logo',()=>{
    const palette=logoBrandColors({primary:'#380608',accent:'#f4d69a'},['#0044ee'])!;
    expect(palette.btnRest).toBe('#380608');
    expect(palette.accent).toBe('#f4d69a');
    const fills=['normal','hover','pressed'].map(state=>stateColors(palette,state as 'normal'|'hover'|'pressed').fill);
    expect(new Set(fills).size).toBe(3);
    for(const fill of fills){
      expect(contrastRatio(readableOn(fill),fill)).toBeGreaterThanOrEqual(4.5);
      const hueDelta=Math.abs(hexToHsl(fill)[0]-hexToHsl(fills[0])[0]);
      expect(Math.min(hueDelta,360-hueDelta)).toBeLessThan(9);
    }
  });
});
