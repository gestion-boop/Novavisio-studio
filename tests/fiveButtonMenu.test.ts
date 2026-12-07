import {describe,expect,it} from 'vitest';
import {fiveButtonMenu,generateAutoMenuProposals,replaceMenuButton} from '../src/autoMenu';

describe('les cinq positions NovaStudio AI',()=>{
  it('propose cinq boutons sans données et laisse les coordonnées non renseignées',()=>{
    const suggestions=generateAutoMenuProposals({category:'autre',clientName:'Maison Tiphaine',hasPhotos:false});
    const {options,defaultKeys}=fiveButtonMenu(null,suggestions,{});
    expect(defaultKeys).toEqual(['services','galerie','panoramas','telephone','source-informations']);
    const byKey=new Map(options.map(x=>[x.key,x]));
    expect(byKey.get('telephone')?.url).toBe('');
    expect(byKey.get('reservation')?.url).toBe('');
    expect(byKey.get('galerie')?.iconKey).toBe('galerie-photos');
  });
  it('garde le bon premier bouton pour les deux secteurs et n’invente pas de réservation',()=>{
    const data={menuUrl:'https://example.com/carte',website:'https://example.com',phone:'04 68 00 00 00'};
    const recommendations=generateAutoMenuProposals({category:'restaurant',clientName:'Restaurant',...data});
    const restaurant=fiveButtonMenu('restaurant',recommendations,data);
    const lodging=fiveButtonMenu('hebergement',recommendations,data);
    expect(restaurant.defaultKeys).toEqual(['carte','galerie','panoramas','telephone','source-informations']);
    expect(lodging.defaultKeys[0]).toBe('reservation');
    expect(lodging.options.find(x=>x.key==='reservation')?.url).toBe('');
    expect(restaurant.options.find(x=>x.key==='carte')?.url).toBe('https://example.com/carte');
  });
  it('permet remplacement et échange sans doublons ni diminution du nombre de boutons',()=>{
    const defaults=['services','galerie','panoramas','telephone','source-informations'];
    const swap=replaceMenuButton(defaults,0,'panoramas');
    expect(swap).toEqual(['panoramas','galerie','services','telephone','source-informations']);
    expect(replaceMenuButton(swap,2,'carte')).toEqual(['panoramas','galerie','carte','telephone','source-informations']);
    expect(defaults[0]).toBe('services');
  });
});
