import {describe,expect,it} from 'vitest';
import {newProject,validateProject,type Scene,type StudioProject} from '../src/storage';
import {projectForSpaceExport,setVisitHomeScene,visitHomeSceneId,scopeRequiresExplicitPublication,spaceEntrySceneId,resolveNavigationTarget} from '../src/spaces';
import {duplicateSpaceAsVisit} from '../src/duplicateSpace';

const pic='data:image/jpeg;base64,abc=';
const scene=(id:string,extra:Partial<Scene>={}):Scene=>({id,name:id,dataUrl:pic,hotspots:[],...extra});
const make=():StudioProject=>({...newProject(),name:'Figurotta',scenes:[
  scene('56'),scene('50',{arrivalYaw:1.2,arrivalPitch:-.1,arrivalZoom:37,arrivalZoomModel:'wide'}),
  scene('60'),scene('61'),scene('62',{excluded:true}),
],spaces:[
  {id:'ciel',name:'Ciel',sceneIds:['56','50','62'],entrySceneId:'56'},
  {id:'tipi',name:'Tipi',sceneIds:['60','61','50'],entrySceneId:'61'},
]});

describe('accueil de visite par périmètre',()=>{
  it('ne change pas le départ historique, même lorsqu’une entrée de flèche est choisie',()=>{
    const p=make(),sp=p.spaces![1];
    expect(visitHomeSceneId(p,sp)).toBe('50');
    expect(projectForSpaceExport(p,sp,true).scenes[0].id).toBe('50');
    expect(spaceEntrySceneId(p,sp)).toBe('61');
  });
  it('choix de Ciel : ni ordre source, ni autre espace, ni destination de flèche modifiés',()=>{
    const p=make(),old=structuredClone(p);
    const changed=setVisitHomeScene(p,'ciel','50');
    expect(changed.scenes).toBe(p.scenes);
    expect(changed.spaces![1]).toBe(p.spaces![1]);
    expect(changed.spaces![0]).toEqual({...p.spaces![0],homeSceneId:'50'});
    expect(p).toEqual(old);
    expect(spaceEntrySceneId(changed,changed.spaces![0])).toBe('56');
    expect(resolveNavigationTarget(changed,{type:'navigation',target:'56',targetSpaceId:'ciel'})).toBe('56');
    expect(visitHomeSceneId(changed,changed.spaces![0])).toBe('50');
    const exported=projectForSpaceExport(changed,changed.spaces![0],true);
    expect(exported.scenes.map(s=>s.id)).toEqual(['50','56']);
    expect(exported.scenes[0]).toMatchObject({arrivalYaw:1.2,arrivalPitch:-.1,arrivalZoom:37});
    expect(exported.spaces).toEqual([]);
    // Le lien complet et celui de l’autre espace ne reprennent PAS le choix de Ciel.
    expect(JSON.stringify(projectForSpaceExport(changed,null,true))).toBe(JSON.stringify(projectForSpaceExport(p,null,true)));
    expect(JSON.stringify(projectForSpaceExport(changed,changed.spaces![1],true))).toBe(JSON.stringify(projectForSpaceExport(p,p.spaces![1],true)));
  });
  it('le maître peut avoir un accueil sans modifier ses espaces',()=>{
    const p=make(),changed=setVisitHomeScene(p,null,'61');
    expect(changed.scenes).toBe(p.scenes);
    expect(changed.spaces).toBe(p.spaces);
    expect(projectForSpaceExport(changed,null,true).scenes[0].id).toBe('61');
    expect(projectForSpaceExport(changed,changed.spaces![0],true).scenes[0].id).toBe('56');
  });
  it('rejette un ID extérieur, inconnu ou décoché ; une ancienne référence invalide a un repli',()=>{
    const p=make();
    for(const id of ['60','62','wrong']) expect(setVisitHomeScene(p,'ciel',id)).toBe(p);
    expect(setVisitHomeScene(p,'wrong','56')).toBe(p);
    expect(setVisitHomeScene(p,'ciel','56')).toBe(p);
    const changed=setVisitHomeScene(p,'ciel','50');
    const absent={...changed,scenes:changed.scenes.map(s=>s.id==='50'?{...s,excluded:true}:s)};
    expect(visitHomeSceneId(absent,absent.spaces![0])).toBe('56');
    expect(projectForSpaceExport(absent,absent.spaces![0],true).scenes.map(s=>s.id)).toEqual(['56']);
  });
  it('la protection contre actualisation automatique persiste après sérialisation, seulement pour l’espace choisi',()=>{
    const updated=validateProject(JSON.parse(JSON.stringify(setVisitHomeScene(make(),'ciel','50'))));
    expect(scopeRequiresExplicitPublication(updated,'ciel')).toBe(true);
    expect(scopeRequiresExplicitPublication(updated,'tipi')).toBe(false);
    expect(scopeRequiresExplicitPublication(updated,null)).toBe(false);
    expect(scopeRequiresExplicitPublication(setVisitHomeScene(make(),null,'61'),null)).toBe(true);
    expect(()=>validateProject({...make(),homeSceneId:123})).toThrow();
    expect(()=>validateProject({...make(),spaces:[{...make().spaces![0],homeSceneId:123}]})).toThrow();
  });
  it('la création d’une nouvelle copie indépendante conserve l’accueil explicite et le cadrage',()=>{
    const changed=setVisitHomeScene(make(),'ciel','50');let i=0;
    const copy=duplicateSpaceAsVisit(changed,changed.spaces![0],'Nouveau',()=>String(++i));
    expect(copy.scenes[0]).toMatchObject({name:'50',arrivalYaw:1.2,arrivalPitch:-.1,arrivalZoom:37});
    expect(copy.scenes[0].id).not.toBe('50');
    expect(copy.homeSceneId).toBeUndefined();
  });
});
