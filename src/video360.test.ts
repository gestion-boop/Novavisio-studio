import {describe,it,expect} from 'vitest';
import {isEquirectangularVideo} from './video360';
import {VIDEO360_MAX_BYTES,VIDEO_MAX_BYTES,validateProject,newProject,uid} from './storage';
describe('scènes vidéo 360°',()=>{
  it('conserve la capacité vidéo existante de 250 Mio',()=>{expect(VIDEO360_MAX_BYTES).toBe(250*1024*1024);expect(VIDEO360_MAX_BYTES).toBe(VIDEO_MAX_BYTES)});
  it('accepte les vidéos équirectangulaires, refuse les cadrages classiques',()=>{expect(isEquirectangularVideo(3840,1920)).toBe(true);expect(isEquirectangularVideo(7680,3840)).toBe(true);expect(isEquirectangularVideo(1920,1080)).toBe(false);expect(isEquirectangularVideo(0,0)).toBe(false)});
  it('valide la nouvelle scène et refuse un média absent',()=>{
    const p=newProject();
    const scene={id:uid(),name:'Vidéo 360',dataUrl:'data:image/jpeg;base64,AAAA',hotspots:[],kind:'video360' as const,video360DataUrl:'data:video/mp4;base64,AAAA',video360Autoplay:true,video360Loop:true};
    expect(validateProject({...p,scenes:[scene]}).scenes[0].kind).toBe('video360');
    expect(()=>validateProject({...p,scenes:[{...scene,video360DataUrl:undefined}]})).toThrow();
  });
});