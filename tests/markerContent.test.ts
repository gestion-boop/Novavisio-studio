import {describe,expect,it} from 'vitest';
import {hasMarkerContent} from '../src/markerSync';
import type {MarkerConfig} from '@photo-sphere-viewer/markers-plugin';
const m=(o:Record<string,unknown>)=>({id:'a',...o}) as unknown as MarkerConfig;
describe('contenu des points',()=>{
  it('refuse un point sans contenu (icône vide) pour ne pas bloquer la visite',()=>{
    expect(hasMarkerContent(m({html:''}))).toBe(false);
    expect(hasMarkerContent(m({position:{yaw:0,pitch:0}}))).toBe(false);
  });
  it('accepte html, calque image ou vidéo, polygone',()=>{
    expect(hasMarkerContent(m({html:'<span>i</span>'}))).toBe(true);
    expect(hasMarkerContent(m({imageLayer:'data:x'}))).toBe(true);
    expect(hasMarkerContent(m({videoLayer:'v.mp4'}))).toBe(true);
    expect(hasMarkerContent(m({polygon:[[0,0],[1,1],[2,0]]}))).toBe(true);
  });
});
