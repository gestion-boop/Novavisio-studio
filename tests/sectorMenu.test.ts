import {describe,expect,it} from 'vitest';
import {menuSectorForCategory,sectorMenu} from '../src/autoMenu';

describe('menus de cinq boutons par secteur',()=>{
  it('garde la carte puis les quatre actions communes',()=>{
    const result=sectorMenu('restaurant',{menuUrl:'https://example.com/menu',phone:'+33 (0)4 68 00 00 00'});
    expect(result.map(item=>item.title)).toEqual(['Carte','Photos','Panoramas','Appel','Info']);
    expect(result[0].url).toBe('https://example.com/menu');
    expect(result[1].type).toBe('photos');
    expect(result[2].type).toBe('gallery');
  });

  it('n’invente aucun lien si les données manquent',()=>{
    const result=sectorMenu('hebergement',{bookingUrl:'invalid',phone:'06 00'});
    expect(result.map(item=>item.title)).toEqual(['Réservation','Photos','Panoramas','Appel','Info']);
    expect(result[0].url).toBe('');
    expect(result[3].url).toBe('');
    expect(sectorMenu('hebergement',{phone:'04 68 00 00 00'})[3].url).toBe('tel:0468000000');
    expect(menuSectorForCategory('camping')).toBe('hebergement');
    expect(menuSectorForCategory('autre')).toBe(null);
  });
});
