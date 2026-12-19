import {describe,expect,it} from 'vitest';
import {hasSignaturePanoramaLayout} from '../src/gallery';

describe('galerie du cottage Signature',()=>{
  it('reconnaît une visite dont tous les panoramas sont nommés Signature',()=>{
    expect(hasSignaturePanoramaLayout([{name:'Signature Salle à manger'},{name:'Signature chambre 1'}])).toBe(true);
  });
  it('ne s\'applique pas à la visite du camping complet ni à une visite vide',()=>{
    expect(hasSignaturePanoramaLayout([{name:'Signature cuisine'},{name:'Piscine'}])).toBe(false);
    expect(hasSignaturePanoramaLayout([])).toBe(false);
    expect(hasSignaturePanoramaLayout(undefined)).toBe(false);
    expect(hasSignaturePanoramaLayout([{name:'Signatures du parc'}])).toBe(false);
  });
});
