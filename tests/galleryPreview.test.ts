import {describe,expect,it} from 'vitest';
import {newProject,type Scene,type StudioProject} from '../src/storage';
import {localizedGalleryEntries,pointGalleryItem} from '../src/gallery';
import {resolveGalleryPreview} from '../src/galleryPreview';
import type {StudioSpace} from '../src/spaces';

const scene=(id:string):Scene=>({id,name:id,dataUrl:'data:image/jpeg;base64,AAAA',hotspots:[]});
const makeProject=():StudioProject=>{
  const base=newProject();
  return {...base,name:'Camping Figurotta',scenes:[scene('tipi-1'),scene('tipi-2'),scene('kota-1'),scene('kota-2'),scene('autre-1'),scene('autre-2')],
    spaces:[
      {id:'tipi',name:'Tipi Indien',sceneIds:['tipi-1','tipi-2']},
      {id:'kota',name:'Kota',sceneIds:['kota-1','kota-2']},
      {id:'autre',name:'Autre',sceneIds:['autre-1','autre-2']},
    ],bottomBar:[{id:'galerie',title:'Panoramas',type:'gallery',target:'',text:'',url:'',gallery:[{sceneId:'autre-1',label:''}]}]};
};
const entriesFor=(project:StudioProject,space:StudioSpace|null,item:StudioProject['bottomBar'][number])=>{
  const {project:scoped,item:resolved}=resolveGalleryPreview(project,space,item);
  return localizedGalleryEntries(resolved,scoped.scenes.filter(scene=>!scene.excluded),scoped.spaces,'fr');
};

describe('aperçu de la galerie dans un espace',()=>{
  it('retrouve les panoramas cochés même si la galerie pointait ailleurs',()=>{
    const project=makeProject();
    const tipi=project.spaces?.[0] as StudioSpace;
    const kota=project.spaces?.[1] as StudioSpace;
    expect(entriesFor(project,tipi,project.bottomBar[0]).map(entry=>entry.sceneId)).toEqual(['tipi-1','tipi-2']);
    const otherGallery={...project.bottomBar[0],id:'galerie-kota',gallery:[{sceneId:'tipi-1',label:''}]};
    expect(entriesFor(project,kota,otherGallery).map(entry=>entry.sceneId)).toEqual(['kota-1','kota-2']);
  });

  it('conserve la sélection explicite du projet complet',()=>{
    const project=makeProject();
    expect(entriesFor(project,null,project.bottomBar[0]).map(entry=>entry.sceneId)).toEqual(['autre-1']);
  });

  it('applique le même repli aux galeries de points',()=>{
    const project=makeProject();
    const point=pointGalleryItem({id:'point-galerie',type:'information',title:'Panoramas',text:'',target:'',yaw:0,pitch:0,gallery:[{sceneId:'autre-1',label:''}]});
    const tipi=project.spaces?.[0] as StudioSpace;
    expect(entriesFor(project,tipi,point).map(entry=>entry.sceneId)).toEqual(['tipi-1','tipi-2']);
  });
});
