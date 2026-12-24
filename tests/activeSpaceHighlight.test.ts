import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
const css=readFileSync(new URL('../src/style.css',import.meta.url),'utf8');
const main=readFileSync(new URL('../src/main.tsx',import.meta.url),'utf8');
const rgb=(hex:string)=>hex.match(/[0-9a-f]{2}/gi)!.map(x=>parseInt(x,16)/255);
const lum=(hex:string)=>rgb(hex).map(x=>x<=0.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0);
const ratio=(a:string,b:string)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
describe('Espace actif : contraste et repère non chromatique',()=>{
 it('fond clair turquoise contrasté avec les onglets inactifs foncés',()=>{
  expect(css).toContain('.nv-space-premium .nv-space-tab.is-active{border-color:#096779;background:#b9edf0;color:#11383e');
  expect(ratio('b9edf0','11383e')).toBeGreaterThan(7);
  expect(ratio('b9edf0','173642')).toBeGreaterThan(7);
  expect(ratio('096779','ffffff')).toBeGreaterThan(4.5);
 });
 it('le repère ✓ dépend de la sélection réelle, sans modifier la logique métier',()=>{
  expect(main).toContain('aria-selected={activeSpaceId===space.id}');
  expect(main).toContain('activeSpaceId===space.id?<Check size={15}');
  expect(main).toContain('!currentSpace?<Check size={15}');
  expect(main).toContain('onClick={()=>selectSpace(space.id)}');
 });
});
