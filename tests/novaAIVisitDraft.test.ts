import {describe,expect,it} from 'vitest';
import {buildNovaAIVisitDraft,sequentialRoutePlan,validateVisitRoutePlan,type DraftPanorama} from '../src/novaAIVisitDraft';
const panos:DraftPanorama[]=[1,2,3].map(i=>({key:`P${i}`,name:['Entrée','Salon','Cuisine'][i-1],sourceKey:'fixture'+i,bytes:5,dataUrl:'data:image/jpeg;base64,'+['AAAA','BBBB','CCCC'][i-1]}));
const route=sequentialRoutePlan(panos,'novatour');
describe('Création réelle NovaAI : plan local validé',()=>{
  it('produit 3 vraies scènes, 4 sphères réciproques, galerie et retour au départ ; nouvelle identité à chaque création',()=>{
    const params={name:'Nouvelle visite',panoramas:panos,plan:route,languages:['fr'] as const};const p=buildNovaAIVisitDraft({...params,languages:['fr']}),q=buildNovaAIVisitDraft({...params,languages:['fr']});
    expect(p.name).toBe('Nouvelle visite');expect(p.scenes.map(s=>s.name)).toEqual(panos.map(p=>p.name));expect(p.scenes.map(s=>s.dataUrl)).toEqual(panos.map(p=>p.dataUrl));expect(p.scenes.map(s=>s.hotspots.length)).toEqual([1,2,1]);
    expect(p.scenes[1].hotspots.map(h=>h.target)).toEqual([p.scenes[0].id,p.scenes[2].id]);expect(p.scenes.flatMap(sc=>sc.hotspots).every(h=>h.sphere)).toBe(true);expect(p.scenes[1].hotspots[0].yaw).not.toBe(p.scenes[1].hotspots[1].yaw);expect(p.bottomBar[0].gallery).toHaveLength(3);expect(p.bottomBar[1].target).toBe(p.scenes[0].id);expect(p.scenes.some(s=>q.scenes.some(qs=>qs.id===s.id))).toBe(false);expect(p.preparationComplete).toBe(true);
  });
  it.each([{...route,order:['P1','P1','P3']},{...route,links:[{from:'P1',to:'P2'}]},{...route,links:[{from:'P1',to:'P2'},{from:'P2',to:'P1'}]},{...route,links:[{from:'P1',to:'P4'},{from:'P2',to:'P3'}]},{...route,links:[{from:'P1',to:'P1'},{from:'P2',to:'P3'}]},{...route,projectId:'external'},{...route,skin:'unknown'}])('refuse des plans incomplets, dupliqués, ou hors catalogue',bad=>expect(()=>validateVisitRoutePlan(bad,panos.map(p=>p.key))).toThrow());
  it('respecte un ordre alternatif, un graphe connecté validé et les médias réels associés',()=>{
    const p=buildNovaAIVisitDraft({name:'Création',panoramas:panos,plan:{version:1,order:['P3','P1','P2'],links:[{from:'P3',to:'P2'},{from:'P2',to:'P1'}],skin:'immosphera'},languages:['fr','en']});expect(p.scenes[0].name).toBe('Cuisine');expect(p.scenes[0].dataUrl).toBe(panos[2].dataUrl);expect(p.scenes[0].hotspots[0].target).toBe(p.scenes[2].id);expect(p.barStyle.button).toBe('#171717');expect(p.languages).toEqual(['fr','en']);
  });
});
