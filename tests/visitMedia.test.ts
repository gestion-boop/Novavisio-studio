import {describe,expect,it} from 'vitest';
import {libraryForVisitSpace,replaceVisitSpaceLibrary,visitMedia} from '../src/visitMedia';
import type {Hotspot,MediaLinkItem,Scene} from '../src/storage';
import type {StudioSpace} from '../src/spaces';

const photo=(id:string,data='data:image/png;base64,'+id):MediaLinkItem=>({id,kind:'photo',name:id,provider:'local',url:'',data});
const video=(id:string):MediaLinkItem=>({id,kind:'video',name:id,provider:'local',url:'',data:'data:video/webm;base64,'+id});
const point=(type:'image'|'video',m:MediaLinkItem):Hotspot=>({id:m.id,title:m.name,type,text:'',target:'',yaw:0,pitch:0,...(type==='image'?{imageDataUrl:m.data}:{videoDataUrl:m.data})});
const scene=(id:string,...hotspots:Hotspot[]):Scene=>({id,name:id,dataUrl:'',hotspots});
const names=(items:{name:string}[])=>items.map(x=>x.name);

describe('imports cloisonnés',()=>{
  it('ne propose jamais un média d’une visite après un changement, même quand la nouvelle est vide',()=>{
    const poster=photo('souvenir'),clip=video('clipA');
    const a={mediaLibrary:[poster],scenes:[scene('1',point('video',clip))]};
    const b={mediaLibrary:[],scenes:[scene('1')]};
    expect(names(visitMedia(a,'image'))).toEqual(['souvenir']);
    expect(names(visitMedia(a,'video'))).toEqual(['clipA']);
    expect(visitMedia(b,'image')).toEqual([]);
    expect(visitMedia(b,'video')).toEqual([]);
    expect(names(visitMedia(a,'image'))).toEqual(['souvenir']);
  });
  it('scope photos and videos to the selected space, including legacy files used in that space',()=>{
    const foyer:StudioSpace={id:'foyer',name:'Foyer',sceneIds:['1']};
    const studio:StudioSpace={id:'studio',name:'Studio',sceneIds:['2']};
    const p1=photo('foyer-unassigned-but-used'),p2={...photo('studio-only'),spaceId:'studio'},v=video('clip-foyer'),stale=photo('unassigned-old');
    const p={mediaLibrary:[p1,p2,stale],scenes:[scene('1',point('image',p1),point('video',v)),scene('2')]};
    expect(names(visitMedia(p,'image',foyer))).toEqual([p1.name]);
    expect(names(visitMedia(p,'image',studio))).toEqual([p2.name]);
    expect(names(visitMedia(p,'video',studio))).toEqual([]);
    expect(names(visitMedia(p,'video',foyer))).toEqual([v.name]);
    expect(names(visitMedia(p,'image'))).toEqual([p1.name,p2.name,stale.name]);
    const edit=replaceVisitSpaceLibrary(p,foyer,[photo('new-foyer')]);
    expect(edit.find(m=>m.id==='new-foyer')?.spaceId).toBe('foyer');
    expect(names(libraryForVisitSpace({...p,mediaLibrary:edit},studio))).toEqual([p2.name]);
    expect(names(edit)).toContain(stale.name);
  });
  it('preserves a foreign owned or shared legacy library entry even when its content is inserted in the current space',()=>{
    const foyer:StudioSpace={id:'foyer',name:'Foyer',sceneIds:['1']};
    const studio:StudioSpace={id:'studio',name:'Studio',sceneIds:['2']};
    const foreign={...photo('photo-studio'),spaceId:'studio'},shared=photo('legacy-shared');
    const p={mediaLibrary:[foreign,shared],scenes:[scene('1',point('image',foreign),point('image',shared)),scene('2',point('image',shared))]};
    expect(libraryForVisitSpace(p,foyer)).toEqual([]);
    expect(names(visitMedia(p,'image',foyer))).toEqual([foreign.name,shared.name]);
    const edit=replaceVisitSpaceLibrary(p,foyer,[photo('new-foyer')]);
    expect(edit).toEqual([foreign,shared,{...photo('new-foyer'),spaceId:'foyer'}]);
    expect(libraryForVisitSpace({...p,mediaLibrary:edit},studio)).toEqual([foreign]);
    const stale=replaceVisitSpaceLibrary(p,foyer,[{...foreign,name:'écrasement interdit'},photo('new-foyer'),photo('new-foyer')]);
    expect(stale).toEqual(edit);
  });
  it('retains a photo already inserted even if the user takes it out of the library',()=>{
    const p=photo('affiche');
    expect(visitMedia({mediaLibrary:[],scenes:[scene('s',point('image',p))]},'image')[0]).toMatchObject({name:'affiche',origin:'projet'});
  });
  it('does not confuse two files of equal size ending in the same bytes',()=>{
    const tail='A'.repeat(48);
    const a=photo('a','data:image/png;base64,B'+tail),b=photo('b','data:image/png;base64,C'+tail);
    expect(names(visitMedia({mediaLibrary:[a,b],scenes:[]},'image'))).toEqual(['a','b']);
  });
});
