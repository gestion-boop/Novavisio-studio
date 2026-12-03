import {describe,expect,it} from 'vitest';
import {isReturnLink,keepReturnFlag} from '../src/returnLink';

describe('flèche retour',()=>{
  it('est reconnue par le drapeau, même nommée « Aller vers… »',()=>{
    expect(isReturnLink({type:'navigation',title:'Aller vers…',isReturn:true})).toBe(true);
    expect(isReturnLink({type:'navigation',title:'Aller vers Salon'})).toBe(false);
  });
  it('reste reconnue par son ancien nom « Retour vers … »',()=>{
    expect(isReturnLink({type:'navigation',title:'Retour vers Salon'})).toBe(true);
  });
  it('un ancien retour renommé garde son statut de retour',()=>{
    const r=keepReturnFlag({type:'navigation' as const,title:'Retour vers Salon'},'Cuisine');
    expect(r).toMatchObject({title:'Cuisine',isReturn:true});
    expect(isReturnLink(r)).toBe(true);
  });
  it('un point ordinaire renommé reste ordinaire',()=>{
    expect(keepReturnFlag({type:'navigation' as const,title:'Aller vers Salon'},'X')).toEqual({type:'navigation',title:'X'});
  });
});
