import {beforeEach,describe,expect,it} from 'vitest';
import {localDraftAllowed,setLocalDraftAllowed} from '../src/localDraftPref';

describe('« Cloud seulement » : copie de secours locale',()=>{
  const store:Record<string,string>={};
  beforeEach(()=>{
    for(const k of Object.keys(store))delete store[k];
    (globalThis as unknown as {localStorage:Storage}).localStorage={
      getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=String(v);},removeItem:k=>{delete store[k];},clear:()=>{},key:()=>null,length:0};
  });
  it('par défaut la copie locale est autorisée',()=>{expect(localDraftAllowed()).toBe(true);});
  it('se désactive puis se réactive',()=>{
    setLocalDraftAllowed(false);expect(localDraftAllowed()).toBe(false);
    setLocalDraftAllowed(true);expect(localDraftAllowed()).toBe(true);
  });
  it('sans stockage disponible, on garde la copie locale par prudence',()=>{
    (globalThis as unknown as {localStorage:unknown}).localStorage={getItem(){throw new Error('bloqué');}};
    expect(localDraftAllowed()).toBe(true);
  });
});
