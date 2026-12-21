import {describe,expect,it} from 'vitest';
import {comparisonLabels,comparisonScene,validPanoramaComparison,variantView} from '../src/panoramaComparison';
import {newProject,validateProject,type Scene} from '../src/storage';
const scene:Scene={id:'a',name:'a',dataUrl:'data:image/png;base64,AAAA',nightYaw:1,nightPitch:.2,hotspots:[
  {id:'go',type:'navigation',title:'Suite',text:'',target:'b',yaw:0,pitch:0,phase:'both',sphere:true},
  {id:'dark',type:'navigation',title:'Nuit',text:'',target:'b',yaw:0,pitch:0,phase:'night'},
]};
describe('Avant / Après sur une scène',()=>{
  it('ne change pas le mode Jour / Nuit déjà réglé',()=>expect(comparisonScene(scene,true)).toBe(scene));
  it('masque tous les points en Après sans les effacer ni reprendre le cadrage de nuit',()=>{
    const source={...scene,comparison:{}};
    expect(comparisonScene(source,true).hotspots).toEqual([]);
    expect(comparisonScene(source,true).nightYaw).toBeUndefined();
    expect(comparisonScene(source,false).hotspots.map(p=>p.phase)).toEqual(['both','day']);
    expect(source.hotspots[1].phase).toBe('night');
    expect(source.hotspots).toHaveLength(2);
  });
  it('ouvre Après sur sa vue enregistrée sans écraser le cadrage Nuit',()=>{
    const afterView={yaw:3.1,pitch:-.3,zoom:47};
    const stored=validateProject({...newProject(),scenes:[{...scene,comparison:{afterView}}]}).scenes[0];
    expect(variantView(comparisonScene(stored,true))).toEqual(afterView);
    expect(variantView({...stored,comparison:undefined})).toMatchObject({yaw:1,pitch:.2});
    expect(validPanoramaComparison({afterView:{...afterView,zoom:101}})).toBe(false);
  });
  it('préserve les libellés, localise les valeurs par défaut et refuse les données non valides',()=>{
    expect(comparisonLabels({showAfter:' Projet rénové ',showBefore:' '},'en')).toMatchObject({after:'Projet rénové',before:'Before'});
    expect(validPanoramaComparison({showAfter:'X'.repeat(43)})).toBe(false);
    expect(validPanoramaComparison({buttonStyle:{background:'#112233',outlineWidth:3}})).toBe(true);
    expect(validPanoramaComparison({buttonStyle:{outline:'red',outlineWidth:9}})).toBe(false);
    expect(validateProject({...newProject(),scenes:[{...scene,comparison:{showAfter:'Voir après'}}]}).scenes[0].comparison).toEqual({showAfter:'Voir après'});
  });
});
