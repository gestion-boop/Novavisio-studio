import {describe,expect,it} from 'vitest';
import {FIGUROTTA_CARD_THEME,figurottaGalleryTheme,galleryThemeVars} from '../src/gallery';

describe('charte Figurotta des galeries de panoramas',()=>{
  it('applique le vert du site au survol',()=>{
    expect(FIGUROTTA_CARD_THEME.hover).toBe('#98C05B');
    expect(figurottaGalleryTheme('Camping Figurotta')).toEqual(FIGUROTTA_CARD_THEME);
    expect(figurottaGalleryTheme('Camping Figurotta - Tipi Indien')).toEqual(FIGUROTTA_CARD_THEME);
    expect(figurottaGalleryTheme('Tipi Indien')).toEqual(FIGUROTTA_CARD_THEME);
  });

  it('laisse les autres projets sans charte imposée',()=>{
    expect(figurottaGalleryTheme('Au Bureau Narbonne')).toBeUndefined();
    expect(figurottaGalleryTheme('Visite municipale')).toBeUndefined();
  });

  it('calcule un texte foncé lisible sur le vert',()=>{
    const vars=galleryThemeVars(FIGUROTTA_CARD_THEME);
    expect(vars['--nv-gc-hover']).toBe('#98C05B');
    expect(vars['--nv-gc-hover-ink']).toBe('#1b1208');
  });
});
