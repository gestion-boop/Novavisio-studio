import {describe,expect,it} from 'vitest';
import {tipiPanoramaThumbs} from '../src/tipiPanoramaThumbs';
const scenes=[
  'f756b4cd-51fc-4106-8299-d28dca59d1d9','71cc6a39-a298-4207-8db7-f5b4e09fb341',
  '1a54db92-b7f9-4e69-b109-e0cd3d89b999','6d961b9e-e999-46ca-beb3-567253807e8a',
].map(id=>({id}));
describe('vignettes publiques du Tipi',()=>{
  it('reconnaît exactement les quatre vues, indépendamment de leur ordre',()=>{
    const thumbs=tipiPanoramaThumbs([...scenes].reverse());
    expect(Object.keys(thumbs??{})).toHaveLength(4);
    for(const {id} of scenes)expect(thumbs?.[id]).toMatch(/\.webp$/);
  });
  it('ne modifie ni le camping complet ni un autre groupe de scènes',()=>{
    expect(tipiPanoramaThumbs([...scenes,{id:'autre'}])).toBeUndefined();
    expect(tipiPanoramaThumbs([...scenes.slice(0,3),{id:'autre'}])).toBeUndefined();
    expect(tipiPanoramaThumbs([scenes[0],scenes[0],scenes[1],scenes[2]])).toBeUndefined();
  });
});
