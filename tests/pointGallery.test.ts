import {describe,expect,it} from 'vitest';
import {validateProject,newProject,uid,type Hotspot} from '../src/storage';
import {galleryEntries,hasPointGallery,pointGalleryItem} from '../src/gallery';

const point=(extra:Partial<Hotspot>={}):Hotspot=>({id:uid(),type:'information',title:'Parking',text:'',target:'',yaw:0,pitch:0,...extra}) as Hotspot;
const scenes=(hs:Hotspot[]) =>[
  {id:'s1',name:'Entrée',dataUrl:'data:image/jpeg;base64,AAAA',hotspots:hs},
  {id:'p1',name:'Parking nord',dataUrl:'data:image/jpeg;base64,AAAA',hotspots:[]},
  {id:'p2',name:'Parking sud',dataUrl:'data:image/jpeg;base64,AAAA',hotspots:[]},
];

describe('point « galerie de panoramas »',()=>{
  it('un point Information avec des panoramas ouvre une galerie ; sans panorama, non',()=>{
    expect(hasPointGallery(point({gallery:[{sceneId:'p1',label:''}]}))).toBe(true);
    expect(hasPointGallery(point({gallerySpaceIds:['e1']}))).toBe(true);
    expect(hasPointGallery(point())).toBe(false);
    expect(hasPointGallery(point({gallery:[]}))).toBe(false);
    expect(hasPointGallery(point({type:'lien',gallery:[{sceneId:'p1',label:''}]}))).toBe(false);
  });
  it('les panoramas choisis sont listés dans l’ordre, avec le nom personnalisé',()=>{
    const h=point({gallery:[{sceneId:'p2',label:'Parking visiteurs'},{sceneId:'p1',label:''},{sceneId:'absent',label:'x'}]});
    const entries=galleryEntries(pointGalleryItem(h),scenes([h]) as never);
    expect(entries.map(e=>e.sceneId)).toEqual(['p2','p1']);
    expect(entries.map(e=>e.label)).toEqual(['Parking visiteurs','Parking nord']);
  });
  it('le projet est accepté avec la galerie et la garde à la relecture',()=>{
    const h=point({gallery:[{sceneId:'p1',label:'Nord'}],galleryTitle:'Parkings',galleryCardTheme:{normal:'#d3a43e',hover:'#f2c14e',pressed:'#4a2c15'}});
    const out=validateProject({...newProject(),scenes:scenes([h]) as never});
    const back=out.scenes[0].hotspots[0];
    expect(back.gallery).toEqual([{sceneId:'p1',label:'Nord'}]);
    expect(back.galleryTitle).toBe('Parkings');
  });
  it('une galerie mal formée est refusée',()=>{
    const bad=point({gallery:[{sceneId:1 as never,label:''}]});
    expect(()=>validateProject({...newProject(),scenes:scenes([bad]) as never})).toThrow();
    const badTheme=point({gallery:[{sceneId:'p1',label:''}],galleryCardTheme:{normal:'rouge',hover:'#ffffff',pressed:'#000000'}});
    expect(()=>validateProject({...newProject(),scenes:scenes([badTheme]) as never})).toThrow();
  });
});
