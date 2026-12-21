import {describe,expect,it} from 'vitest';
import {newProject,type Hotspot,type StudioProject} from '../src/storage';
import {duplicateSpaceAsVisit} from '../src/duplicateSpace';

const pic='data:image/jpeg;base64,abc=';
const alternate='data:image/jpeg;base64,def=';
const spot=(changes:Partial<Hotspot>):Hotspot=>({id:'h',type:'navigation',title:'Vers la suite',text:'',target:'b',yaw:0,pitch:0,...changes});
const source=():StudioProject=>({
  ...newProject(),name:'Figurotta',scenes:[
    {id:'a',name:'Entrée',dataUrl:pic,nightSourceSceneId:'b',comparison:{showAfter:'Après',showBefore:'Avant'},hotspots:[
      spot({id:'int'}),spot({id:'out',target:'c'}),spot({id:'space',target:'a',targetSpaceId:'tipi'}),
      spot({id:'information',type:'information',text:'Le tipi de jour',target:'',gallery:[{sceneId:'b',label:'Chambre'},{sceneId:'c',label:'Sans rapport'}],
        gallerySpaceIds:['cabane'],galleryBackground:'scene:b'}),
    ]},
    {id:'b',name:'Chambre',dataUrl:alternate,nightSourceSceneId:'c',hotspots:[]},
    {id:'c',name:'Hors espace',dataUrl:pic,hotspots:[]},
  ],
  spaces:[{id:'tipi',name:'Tipi Indien',sceneIds:['a','b'],entrySceneId:'b',barUrls:{website:'https://example.com/livret'}},
    {id:'cabane',name:'Cabane',sceneIds:['c']}],
  floorPlans:[{id:'p',spaceId:'tipi',name:'Plan Tipi',imageDataUrl:pic,points:[{sceneId:'a',x:.4,y:.5},{sceneId:'b',x:.1,y:.3}]},
    {id:'q',spaceId:'cabane',name:'Plan Cabane',imageDataUrl:alternate,points:[{sceneId:'c',x:.4,y:.5}]}],
  bottomBar:[{id:'website',title:'Infos',type:'information',target:'',text:'Infos du tipi',url:'https://example.com/source'},
    {id:'espaces',title:'Galerie',type:'gallery',target:'',text:'',url:'',gallery:[{sceneId:'a',label:'Entrée'}],gallerySpaceIds:['tipi','cabane'],galleryBackground:'scene:a'}],
  vrMenu:{left:['bar:website','plan'],right:['gallery']},
  comments:[{id:'comment',sceneId:'a',yaw:0,pitch:0,text:'Note privée',author:'Équipe',at:10}],
  mediaLibrary:[{id:'m-a',kind:'photo',name:'Photo tipi',provider:'web',url:'https://example.com/photo',spaceId:'tipi'},
    {id:'m-c',kind:'photo',name:'Photo cabane',provider:'web',url:'https://example.com/photo-2',spaceId:'cabane'}],
});
describe('dupliquer un espace en visite indépendante',()=>{
  it('copie les médias en gardant leurs contenus et isole l’entrée, les points, le plan et la barre',()=>{
    const p=source(),original=structuredClone(p);
    let id=0;const copy=duplicateSpaceAsVisit(p,p.spaces![0],'Tipi · Livret',()=>String(++id));
    const [b,a]=copy.scenes;
    expect(copy.name).toBe('Tipi · Livret');
    expect(copy.scenes.map(s=>s.name)).toEqual(['Chambre','Entrée']);
    expect([a.id,b.id]).not.toContain('a');
    expect(a.dataUrl).toBe(pic);expect(b.dataUrl).toBe(alternate);
    expect(a.nightSourceSceneId).toBe(b.id);expect(a.nightDataUrl).toBeUndefined();
    expect(b.nightSourceSceneId).toBeUndefined();expect(b.nightDataUrl).toBe(pic);
    expect(a.comparison).toEqual({showAfter:'Après',showBefore:'Avant'});
    expect(a.hotspots.map(h=>h.id)).toHaveLength(3);
    expect(a.hotspots.slice(0,2).map(h=>h.target)).toEqual([b.id,b.id]);
    expect(a.hotspots.every(h=>!h.targetSpaceId)).toBe(true);
    expect(a.hotspots[2]).toMatchObject({gallery:[{sceneId:b.id,label:'Chambre'}],galleryBackground:'scene:'+b.id});
    expect(copy.floorPlans).toHaveLength(1);
    expect(copy.floorPlans![0]).toMatchObject({name:'Plan Tipi',points:[{sceneId:a.id},{sceneId:b.id}]});
    expect(copy.floorPlans![0].id).not.toBe('p');
    expect(copy.floorPlans![0].spaceId).toBeUndefined();
    expect(copy.bottomBar[0]).toMatchObject({url:'https://example.com/livret',text:'Infos du tipi'});
    expect(copy.vrMenu?.left).toEqual(['bar:'+copy.bottomBar[0].id,'plan']);
    expect(copy.bottomBar[1].gallery?.map(g=>g.sceneId)).toEqual([a.id,b.id]);
    expect(copy.comments).toBeUndefined();
    expect(copy.spaces).toEqual([]);
    expect(copy.mediaLibrary).toHaveLength(1);
    expect(copy.mediaLibrary![0].spaceId).toBeUndefined();
    a.hotspots[2].text='Texte de la copie';copy.bottomBar[0].text='Autre description';copy.floorPlans![0].points[0].x=.9;
    expect(p).toEqual(original);
  });
  it('ne reprend pas les plans d’un espace voisin et refuse une copie vide',()=>{
    const p=source();p.floorPlans=p.floorPlans?.filter(p=>p.spaceId==='cabane');
    expect(duplicateSpaceAsVisit(p,p.spaces![0],'Copie').floorPlans).toEqual([]);
    expect(()=>duplicateSpaceAsVisit(p,{id:'vide',name:'Vide',sceneIds:[]},'Copie')).toThrow('aucun panorama');
  });
});
