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

describe('Bandeau du nom du panorama en haut (indépendant des sphères)',()=>{
  it.each([
    'supprime en haut les noms des panoramas',
    'Supprime les noms des panoramas en haut',
    'Enlève tout en haut les titres des panoramas',
    'Masque le nom du panorama en haut',
    'Cache les noms des pièces en haut de la visite',
    'Masque le rectangle avec le nom de la pièce',
  ])('reconnaît %s',request=>expect(parseNovaAIActionRequest(request).actions).toEqual([{kind:'room-names',enabled:false}]));
  it.each(['Affiche les noms des panoramas en haut','Montre en haut les libellés des panoramas'])
  ('reconnaît %s',request=>expect(parseNovaAIActionRequest(request).actions).toEqual([{kind:'room-names',enabled:true}]));
  it('ne confond jamais le bandeau et les sphères, ni suppression et masquage',()=>{
    expect(parseNovaAIActionRequest('Supprime les noms des panoramas sous les sphères').actions).toEqual([{kind:'sphere-labels',enabled:false}]);
    expect(()=>parseNovaAIActionRequest('Supprime les panoramas')).toThrow();
    expect(()=>parseNovaAIActionRequest('Supprime les noms des panoramas')).toThrow();
    expect(()=>parseNovaAIActionRequest('Supprime les sphères en haut')).toThrow();
    expect(()=>parseNovaAIActionRequest('Supprime en haut les noms des panoramas et publie')).toThrow();
    expect(()=>validateNovaAIActionPlan({version:1,actions:[{kind:'room-names',enabled:false,scope:'project'}]})).toThrow();
    expect(()=>validateNovaAIActionPlan({version:1,actions:[{kind:'room-names',enabled:'false'}]})).toThrow();
    expect(()=>validateNovaAIActionPlan({version:1,actions:[{kind:'room-names',enabled:true},{kind:'room-names',enabled:false}]})).toThrow();
    expect(modelActionPlan('{"version":1,"actions":[{"kind":"room-names","enabled":false}]}').actions).toEqual([{kind:'room-names',enabled:false}]);
  });
  it('masque dans la visite complète sans toucher le nom enregistré, les sphères, la VR ou les espaces',()=>{
    const p={...fixture(),sphereLabels:true,hideRoomNamesVr:true,spaces:[{id:'one',name:'Pièce',sceneIds:['p1'],showRoomName:true}]};
    const before=JSON.stringify(p);
    const result=prepareNovaAIProjectActions(p,parseNovaAIActionRequest('supprime en haut les noms des panoramas'));
    expect(result.next.hideRoomNames).toBe(true);
    expect(result.next.hideRoomNamesVr).toBe(true);
    expect(result.next.sphereLabels).toBe(true);
    expect(result.next.scenes).toBe(p.scenes);
    expect(result.next.spaces).toBe(p.spaces);
    expect(JSON.stringify(p)).toBe(before);
    expect(result.lines[0]).toMatchObject({label:'Nom du panorama en haut · projet complet',before:'Affiché sur tous les panoramas',after:'Masqué sur tous les panoramas'});
    const restored=prepareNovaAIProjectActions(result.next,parseNovaAIActionRequest('Affiche les noms des panoramas en haut'));
    expect(restored.next.hideRoomNames).toBeUndefined();
    expect(restored.lines[0].after).toBe('Affiché sur tous les panoramas');
  });
  it('sur un espace, masque son réglage uniquement, même si les panoramas sont partagés',()=>{
    const p={...fixture(),sphereLabels:true,spaces:[{id:'ciel',name:'Ciel',sceneIds:['p1','p2']},{id:'tipi',name:'Tipi',sceneIds:['p1'],showRoomName:true}]};
    const result=prepareNovaAIProjectActions(p,parseNovaAIActionRequest('supprime en haut les noms des panoramas'),{spaceId:'ciel'});
    expect(result.next.hideRoomNames).toBeUndefined();
    expect(result.next.sphereLabels).toBe(true);
    expect(result.next.scenes).toBe(p.scenes);
    expect(result.next.spaces![0]).toEqual({...p.spaces[0],showRoomName:false});
    expect(result.next.spaces![1]).toBe(p.spaces[1]);
    expect(result.lines[0]).toMatchObject({label:'Nom du panorama en haut · Ciel',before:'Affiché sur tous les panoramas',after:'Masqué sur tous les panoramas'});
    const restored=prepareNovaAIProjectActions(result.next,parseNovaAIActionRequest('Affiche les noms des panoramas en haut'),{spaceId:'ciel'});
    expect(restored.next.spaces![0].showRoomName).toBe(true);
    expect(restored.next.spaces![1]).toBe(p.spaces[1]);
  });
  it('refuse les réglages prioritaires contradictoires ou les espaces invalides sans élargir le périmètre',()=>{
    const p={...fixture(),scenes:fixture().scenes.map(sc=>({...sc,showRoomName:true})),spaces:[{id:'a',name:'A',sceneIds:['p1']}]};
    const hide=parseNovaAIActionRequest('supprime en haut les noms des panoramas');
    expect(()=>prepareNovaAIProjectActions(p,hide,{spaceId:'a'})).toThrow('réglage individuel contraire');
    expect(()=>prepareNovaAIProjectActions(p,hide,{spaceId:'wrong'})).toThrow('n’existe plus');
    expect(()=>prepareNovaAIProjectActions({...p,hideRoomNames:true},parseNovaAIActionRequest('Affiche les noms des panoramas en haut'),{spaceId:'a'})).toThrow('masqués dans toute');
  });
});
