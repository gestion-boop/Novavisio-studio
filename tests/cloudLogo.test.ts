import {describe,expect,it} from 'vitest';
import {safeCloudLogoUrl} from '../src/cloud';

describe('logo des cartes Mes projets Cloud',()=>{
  it('accepte le logo https détecté sur le site du client',()=>{
    expect(safeCloudLogoUrl('https://maison.saintcrescent.com/wp-content/uploads/logo.png'))
      .toBe('https://maison.saintcrescent.com/wp-content/uploads/logo.png');
  });
  it('accepte une URL transformée type Wix sans extension finale',()=>{
    const wix='https://static.wixstatic.com/media/abc123~mv2.png/v1/fill/w_200,h_200/logo.png';
    expect(safeCloudLogoUrl(wix)).toBe(wix);
  });
  it('accepte une petite image intégrée posée à la création',()=>{
    expect(safeCloudLogoUrl('data:image/png;base64,iVBORw0KGgo=')).toBe('data:image/png;base64,iVBORw0KGgo=');
  });
  it('écarte http, javascript:, SVG intégré et identifiants dans l’URL',()=>{
    expect(safeCloudLogoUrl('http://exemple.fr/logo.png')).toBeUndefined();
    expect(safeCloudLogoUrl('javascript:alert(1)')).toBeUndefined();
    expect(safeCloudLogoUrl('data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=')).toBeUndefined();
    expect(safeCloudLogoUrl('https://user:pass@exemple.fr/logo.png')).toBeUndefined();
  });
  it('écarte absent, vide, espaces et chaînes trop longues (repli initiales)',()=>{
    expect(safeCloudLogoUrl(undefined)).toBeUndefined();
    expect(safeCloudLogoUrl(null)).toBeUndefined();
    expect(safeCloudLogoUrl('')).toBeUndefined();
    expect(safeCloudLogoUrl('https://exemple.fr/lo go.png')).toBeUndefined();
    expect(safeCloudLogoUrl('https://exemple.fr/'+'a'.repeat(2100)+'.png')).toBeUndefined();
  });
});
