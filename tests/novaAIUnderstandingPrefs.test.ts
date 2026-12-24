import {describe,it,expect} from 'vitest';
import {readAutomaticUnderstanding,writeAutomaticUnderstanding} from '../src/novaAIUnderstandingPrefs';
describe('Compréhension libre : consentement par compte, désactivé par défaut',()=>{
 it('mémorise un choix explicite, isolé et révocable',()=>{
  const keys=new Map<string,string>(),storage={getItem:(k:string)=>keys.get(k)??null,setItem:(k:string,v:string)=>{keys.set(k,v)},removeItem:(k:string)=>{keys.delete(k)}};
  expect(readAutomaticUnderstanding('a',storage)).toBe(false);writeAutomaticUnderstanding('a',true,storage);
  expect(readAutomaticUnderstanding('a',storage)).toBe(true);expect(readAutomaticUnderstanding('b',storage)).toBe(false);
  writeAutomaticUnderstanding('a',false,storage);expect(readAutomaticUnderstanding('a',storage)).toBe(false);
 });
});
