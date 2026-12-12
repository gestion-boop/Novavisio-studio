import {describe,expect,it} from 'vitest';
import {haloMarkers} from '../src/sphericalFrame';
import type {Hotspot} from '../src/storage';

// Safari (iPhone) plante la visite si un nom d'attribut SVG commence par « -- » (setAttributeNS) : les variables CSS
// d'un effet ne doivent jamais passer par svgStyle.
describe('contour animé d’un cadre : compatible Safari',()=>{
  for(const kind of ['pulse','bounce','halo','shine','outline'] as const){
    it('effet '+kind+' : svgStyle ne contient que des propriétés SVG valides',()=>{
      const h={id:'h1',type:'image',title:'',text:'',target:'',yaw:0.4,pitch:-0.1,imageDataUrl:'data:image/png;base64,AAAA',
        interactiveEffect:{kind,duration:4,intensity:30,color:'#e6c17c'}} as Hotspot;
      const m=haloMarkers(h)[0] as unknown as {svgStyle:Record<string,string>;data:{cssVars:Record<string,string>}};
      expect(Object.keys(m.svgStyle).filter(k=>!/^[A-Za-z]/.test(k))).toEqual([]);
      expect(Object.keys(m.data.cssVars).every(k=>k.startsWith('--nv-fx-'))).toBe(true);
    });
  }
});
