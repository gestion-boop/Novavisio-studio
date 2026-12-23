import {describe,expect,it} from 'vitest';
import {newProject,type StudioProject} from '../src/storage';
import {buildNovaAIModelActionRequest,modelActionPlan,parseNovaAIActionRequest,prepareNovaAIProjectActions,validateNovaAIActionPlan} from '../src/novaAIActions';
const image='data:image/jpeg;base64,AAAA';
const fixture=():StudioProject=>({...newProject(),name:'Copie locale',preparationComplete:true,scenes:[{id:'p1',name:'Entrée',dataUrl:image,hotspots:[{id:'s',type:'navigation',title:'Salon',text:'',target:'p2',yaw:0,pitch:0,sphere:true}]},{id:'p2',name:'Salon',dataUrl:image,hotspots:[]}],floorPlans:[{id:'plan',name:'RDC',imageDataUrl:image,points:[]}],closeButtonColor:'#a0522d'});

describe('Catalogue NovaAI fermé',()=>{
  it('interprète uniquement des actions explicites, composables sans effets cachés',()=>{
    const p=parseNovaAIActionRequest('Mets les croix en bleu ; Mets le plan au centre en haut puis Affiche les noms sous les sphères');
    expect(p.actions).toEqual([{kind:'close-color',color:'#305090'},{kind:'center-plan',enabled:true},{kind:'sphere-labels',enabled:true}]);
    expect(parseNovaAIActionRequest('Harmonise les points aux couleurs de la barre').actions).toEqual([{kind:'point-palette',source:'bar'}]);
    expect(parseNovaAIActionRequest('Mets la barre du bas avec fond bleu et pictos roses').actions).toEqual([{kind:'bar-palette',background:'#305090',ink:'#ffc1d9'}]);
  });
  it.each(['Mets la croix au milieu en haut','Supprime tous les panoramas','Publie sur main','Mets les croix en bleu puis envoie le lien public','console.log(42)','{"version":1,"actions":[{"kind":"javascript","code":"alert(1)"}]}','{"version":1,"actions":[{"kind":"sphere-labels","enabled":true,"publish":true}]}'])('refuse la demande non reconnue ou dangereuse : %s',request=>expect(()=>parseNovaAIActionRequest(request)).toThrow());
  it('refuse deux écritures concurrentes d’un même réglage et les palettes illisibles',()=>{
    expect(()=>validateNovaAIActionPlan({version:1,actions:[{kind:'center-plan',enabled:true},{kind:'center-plan',enabled:false}]})).toThrow();
    expect(()=>validateNovaAIActionPlan({version:1,actions:[{kind:'bar-palette',background:'#ffffff',ink:'#ffffff'}]})).toThrow();
  });
  it('calcule de vrais réglages sans mutation de l’ancien projet, scènes et points inchangés',()=>{
    const p=fixture(),before=JSON.stringify(p);const plan=parseNovaAIActionRequest('Mets les croix en bleu ; Mets le plan au centre en haut ; Affiche les noms sous les sphères');
    const preview=prepareNovaAIProjectActions(p,plan);expect(preview.lines).toHaveLength(3);expect(preview.next.closeButtonColor).toBe('#305090');expect(preview.next.barStyle.planHautDroite).toBe(true);expect(preview.next.sphereLabels).toBe(true);expect(preview.next.scenes).toBe(p.scenes);expect(JSON.stringify(p)).toBe(before);
  });
  it('refuse le plan absent, les sphères absentes et les pictos de points non générés',()=>{
    const p=newProject();for(const q of ['Mets le plan au centre en haut','Affiche les noms sous les sphères','Harmonise les points aux couleurs de la barre'])expect(()=>prepareNovaAIProjectActions(p,parseNovaAIActionRequest(q))).toThrow();
  });
  it('rend explicite la désactivation d’une ancienne croix personnalisée et préserve ses images',()=>{
    const p={...fixture(),closeIconId:'old',icons:[{id:'old',name:'Croix',dataUrl:image}]};const result=prepareNovaAIProjectActions(p,parseNovaAIActionRequest('Mets les croix en blanc'));
    expect(result.lines[0].warning).toContain('désactivé');expect(result.next.closeIconId).toBeUndefined();expect(result.next.icons).toBe(p.icons);expect(p.closeIconId).toBe('old');
  });
});


it('le modèle reçoit uniquement demande explicite + catalogue, et seul le JSON entier valide peut former une proposition',()=>{
 const sent=buildNovaAIModelActionRequest('Mets les croix en bleu');expect(sent).toContain('Mets les croix en bleu');expect(sent).not.toContain('Copie locale');
 expect(modelActionPlan('{"version":1,"actions":[{"kind":"close-color","color":"#305090"}]}')).toEqual({version:1,actions:[{kind:'close-color',color:'#305090'}]});
 for(const invalid of ['```json {"version":1,"actions":[]} ```','{"version":1,"actions":[]}', '{"version":1,"actions":[{"kind":"delete"}]}'])expect(()=>modelActionPlan(invalid)).toThrow('Aucune action');
});
