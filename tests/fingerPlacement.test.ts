import {describe,expect,it} from 'vitest';
import {haloMarkers,frameWorldCorners} from '../src/sphericalFrame';
import type {Hotspot} from '../src/storage';

const base=():Hotspot=>({id:'h1',type:'image',title:'Tablette',text:'',target:'',yaw:0.4,pitch:-0.1,imageDataUrl:'data:image/png;base64,AAAA',
  interactiveEffect:{kind:'dot',duration:4,intensity:20,color:'#e6c17c'}} as Hotspot);
const pos=(h:Hotspot)=>{const m=haloMarkers(h)[0] as unknown as {position:{yaw:number;pitch:number}};return m.position;};

describe('doigt animé : position choisie',()=>{
  it('au centre de la photo, le doigt est au centre du cadre',()=>{
    const h={...base(),fingerAt:{x:50,y:50}};
    const c=frameWorldCorners(h);
    const cy=c.reduce((a,p)=>a+p.yaw,0)/4,cp=c.reduce((a,p)=>a+p.pitch,0)/4;
    const p=pos(h);
    expect(p.yaw).toBeCloseTo(cy,2);expect(p.pitch).toBeCloseTo(cp,2);
  });
  it('en haut à gauche, il se pose sur le coin haut gauche',()=>{
    const h={...base(),fingerAt:{x:0,y:0}};
    const c=frameWorldCorners(h);const p=pos(h);
    expect(p.yaw).toBeCloseTo(c[0].yaw,2);expect(p.pitch).toBeCloseTo(c[0].pitch,2);
  });
  it('sans position choisie, il reste sous la photo comme avant',()=>{
    const h=base();const c=frameWorldCorners(h);
    expect(pos(h).pitch).toBeLessThanOrEqual(Math.min(...c.map(p=>p.pitch))+0.02);
  });
  it('une vidéo incrustée a aussi son doigt animé, placé comme celui d’une photo',()=>{
    const v={...base(),type:'video',imageDataUrl:undefined,videoUrl:'https://exemple.fr/v.mp4',fingerAt:{x:0,y:0}} as Hotspot;
    const markers=haloMarkers(v);
    expect(markers).toHaveLength(1);
    expect((markers[0] as unknown as {className:string}).className).toContain('nv-poster-finger-marker');
    const c=frameWorldCorners(v);const p=(markers[0] as unknown as {position:{yaw:number;pitch:number}}).position;
    expect(p.yaw).toBeCloseTo(c[0].yaw,2);
  });
  it('une vidéo qui ne s’agrandit pas au clic n’affiche pas de doigt',()=>{
    const v={...base(),type:'video',imageDataUrl:undefined,videoUrl:'https://exemple.fr/v.mp4',videoOpenFullscreen:false} as Hotspot;
    expect(haloMarkers(v)).toHaveLength(0);
  });
});
