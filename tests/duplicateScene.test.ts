import {describe,expect,it} from 'vitest';
import {duplicateScene} from '../src/duplicateScene';
import {newProject,type Hotspot,type StudioProject} from '../src/storage';

let n=0;const newId=()=>'id'+(++n);
const nav=(id:string,target:string):Hotspot=>({id,type:'navigation',title:'Vers',text:'',target,yaw:1,pitch:0} as Hotspot);
const project=():StudioProject=>({...newProject(),
  scenes:[
    {id:'a',name:'Parking',dataUrl:'data:image/jpeg;base64,AAAA',hotspots:[nav('h1','b'),nav('h2','a'),{id:'h3',type:'information',title:'i',text:'Texte',target:'',yaw:0,pitch:0} as Hotspot]},
    {id:'b',name:'Entrée',dataUrl:'data:image/jpeg;base64,AAAA',hotspots:[nav('h4','a')]},
  ] as never,
  spaces:[{id:'sp1',name:'Parkings',sceneIds:['a','b']}] as never,
});

describe('duplication d’un panorama',()=>{
  it('la copie est rangée juste après l’original, avec un nouveau nom et un nouvel identifiant',()=>{
    const out=duplicateScene(project(),'a',newId)!;
    expect(out.project.scenes.map(s=>s.name)).toEqual(['Parking','Parking (copie)','Entrée']);
    expect(out.copy.id).not.toBe('a');
  });
  it('la copie n’est dans aucun espace et les espaces ne changent pas',()=>{
    const p=project();const out=duplicateScene(p,'a',newId)!;
    expect(out.project.spaces![0].sceneIds).toEqual(['a','b']);
    expect(out.project.spaces!.some(sp=>sp.sceneIds.includes(out.copy.id))).toBe(false);
  });
  it('les points ont de nouveaux identifiants ; une flèche vers soi-même mène à la copie ; les autres destinations sont gardées',()=>{
    const out=duplicateScene(project(),'a',newId)!;
    const ids=out.copy.hotspots.map(h=>h.id);
    expect(ids.some(id=>['h1','h2','h3'].includes(id))).toBe(false);
    expect(out.copy.hotspots[0].target).toBe('b');
    expect(out.copy.hotspots[1].target).toBe(out.copy.id);
  });
  it('les flèches des autres panoramas qui menaient à l’original ne sont pas modifiées',()=>{
    const out=duplicateScene(project(),'a',newId)!;
    expect(out.project.scenes.find(s=>s.id==='b')!.hotspots[0].target).toBe('a');
  });
  it('aucun objet partagé : modifier la copie ne touche pas l’original',()=>{
    const p=project();const out=duplicateScene(p,'a',newId)!;
    out.copy.hotspots[2].text='Autre';out.copy.hotspots.push(nav('x','b'));
    expect(p.scenes[0].hotspots[2].text).toBe('Texte');
    expect(p.scenes[0].hotspots).toHaveLength(3);
  });
  it('un panorama inconnu ne fait rien',()=>{expect(duplicateScene(project(),'zzz',newId)).toBeNull();});
});
