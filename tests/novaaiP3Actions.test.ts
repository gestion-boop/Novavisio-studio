import {describe,it,expect} from 'vitest';
import {newProject,validateProject,defaultFrameCorners,type StudioProject,type Hotspot} from '../src/storage';
import {novaAIActionCatalogue,novaAIChangedPaths,prepareNovaAIProjectActions,modelActionPlan,novaAIModelRegistry,selectNovaAIModelCatalogue, type NovaAIAction} from '../src/novaAIActions';
// @ts-expect-error server module
import {makeDynamicEnvelope,validDynamicPlan} from '../api/_novaai-dynamic-catalogue.js';
const image='data:image/jpeg;base64,AAAA',video='data:video/mp4;base64,AAAA';
const point:Hotspot={id:'pt',type:'image',title:'Photo',text:'',target:'',yaw:0,pitch:0,imageDataUrl:image,mediaDisplay:'inline',frameCorners:defaultFrameCorners(),interactiveEffect:{kind:'halo',color:'#ffffff',intensity:20,duration:4}};
const fixture=():StudioProject=>({...newProject(),name:'LOCAL_FIXTURE',scenes:[{id:'p1',name:'Pièce',dataUrl:image,hotspots:[point,{id:'s',type:'navigation',title:'Suite',target:'p2',text:'',yaw:0,pitch:0,sphere:true}]},{id:'p2',name:'Film',kind:'video360',dataUrl:image,video360DataUrl:video,hotspots:[]},{id:'p3',name:'Jardin',dataUrl:image,hotspots:[]}],barStyle:{...newProject().barStyle,planHautDroite:true},floorPlans:[{id:'plan',name:'RDC',imageDataUrl:image,points:[]}],spaces:[{id:'sp',name:'A',sceneIds:['p1','p2']},{id:'other',name:'B',sceneIds:['p3']}]});
const ctx={sceneId:'p1',pointId:'pt'};
const prep=(p:StudioProject,action:NovaAIAction,context=ctx)=>prepareNovaAIProjectActions(p,{version:1,actions:[action]},context);
const examples:[NovaAIAction,string,unknown][]=[
 [{kind:'bar-width',px:780},'barStyle.width',780],
 [{kind:'bar-roundness',px:25},'barStyle.roundness',25],
 [{kind:'bar-presentation',feature:'pill',enabled:true},'barStyle.barrePilule',true],
 [{kind:'plan-color',state:'hover',field:'background',color:'#26765d'},'barStyle.planButtonColors.hover.background','#26765d'],
 [{kind:'point-effect-intensity',percent:75},'scenes.0.hotspots.0.interactiveEffect.intensity',75],
 [{kind:'point-effect-duration',seconds:6.5},'scenes.0.hotspots.0.interactiveEffect.duration',6.5],
 [{kind:'point-effect-color',color:'#305090'},'scenes.0.hotspots.0.interactiveEffect.color','#305090'],
 [{kind:'media-display',mode:'popup'},'scenes.0.hotspots.0.mediaDisplay','popup'],
 [{kind:'video360-playback',feature:'loop',enabled:false,cible:{portee:'panorama',ref:'Film'}},'scenes.1.video360Loop',false],
 [{kind:'video360-volume',percent:40,cible:{portee:'panorama',ref:'Film'}},'scenes.1.video360Volume',40],
 [{kind:'window-animation',style:'soft',ms:900},'windowAnimation','soft'],
 [{kind:'vr-enabled',enabled:true},'vrEnabled',true],
];
describe('P3 actions réelles sans effets hors périmètre',()=>{
 it.each(examples)('%o · prépare, valide et ne modifie que les chemins déclarés',(action,path,value)=>{
   const p=fixture(),before=JSON.stringify(p),r=prep(p,action);
   expect(JSON.stringify(p)).toBe(before);expect(r.lines).toHaveLength(1);expect(r.lines[0].before).not.toBe(r.lines[0].after);
   expect(()=>validateProject(r.next)).not.toThrow();
   expect(path.split('.').reduce((v:any,k)=>v[k],r.next)).toEqual(value);
   const desc=novaAIActionCatalogue.find(d=>d.kind===action.kind)!;
   expect(desc.model).toBe(false);expect(desc.dynamicModel).toBe(true);
   expect(novaAIModelRegistry.some(d=>d.kind===action.kind)).toBe(false);
   for(const changed of novaAIChangedPaths(p,r.next))expect(desc.writes.some(w=>w.split('.').every((k,i)=>k==='*'||k===changed[i]))).toBe(true);
   expect(r.next.scenes.map(s=>s.id)).toEqual(p.scenes.map(s=>s.id));expect(r.next.scenes.map(s=>s.dataUrl)).toEqual(p.scenes.map(s=>s.dataUrl));expect(r.next.spaces).toBe(p.spaces);
   expect(prep(r.next,action).next).toEqual(r.next);
 });
 it.each(examples.filter(([a])=>novaAIActionCatalogue.find(d=>d.kind===a.kind)?.defaultScope==='projet'))('projet complet exigé : %o',action=>expect(()=>prep(fixture(),action,{...ctx,spaceId:'sp'} as typeof ctx)).toThrow('Projet complet'));
 it('refuse la palette de barre et la couleur du Plan dans une même proposition',()=>{
   const p=fixture(),before=JSON.stringify(p);
   expect(()=>prepareNovaAIProjectActions(p,{version:1,actions:[{kind:'bar-palette',background:'#305090',ink:'#ffffff'},{kind:'plan-color',state:'normal',field:'ink',color:'#ffffff'}]},ctx)).toThrow('contraste réel');
   expect(JSON.stringify(p)).toBe(before);
 });
 it('garde la portée point et refuse un panorama partagé par plusieurs espaces',()=>{
  const p=fixture(),a:NovaAIAction={kind:'point-effect-color',color:'#123456'};
  const r=prep(p,a,{...ctx,spaceId:'sp'} as typeof ctx);expect(r.next.scenes[1]).toBe(p.scenes[1]);expect(r.next.scenes[2]).toBe(p.scenes[2]);expect(r.next.scenes[0].hotspots[1]).toBe(p.scenes[0].hotspots[1]);
  p.spaces![1].sceneIds.push('p1');expect(()=>prep(p,a,{...ctx,spaceId:'sp'} as typeof ctx)).toThrow('partagé');
 });
 it.each([{kind:'bar-width',px:200},{kind:'bar-roundness',px:61},{kind:'bar-presentation',feature:'arbitrary',enabled:true},{kind:'plan-color',state:'bad',field:'background',color:'#fff'},{kind:'point-effect-intensity',percent:101},{kind:'point-effect-duration',seconds:0},{kind:'point-effect-color',color:'pink'},{kind:'media-display',mode:'external'},{kind:'video360-playback',feature:'publish',enabled:true},{kind:'video360-volume',percent:-1},{kind:'window-animation',style:'drop',ms:800},{kind:'window-animation',style:'soft',ms:2001},{kind:'vr-enabled',enabled:'true'}])('refuse paramètres invalides %o',a=>expect(()=>prep(fixture(),a as NovaAIAction)).toThrow());
 it('refuse effets sans activation, sphères, médias sans géométrie, vidéo inexistante et Plan absent',()=>{
  const p=fixture(),a:NovaAIAction={kind:'point-effect-intensity',percent:20};p.scenes[0].hotspots[0]={...point,interactiveEffect:undefined};expect(()=>prep(p,a)).toThrow('explicitement activé');expect(()=>prep(p,a,{...ctx,pointId:'s'})).toThrow();
  p.scenes[0].hotspots[0]={...point,frameCorners:undefined,mediaDisplay:'popup'};expect(()=>prep(p,{kind:'media-display',mode:'inline'})).toThrow('quatre coins');
  p.scenes[0].hotspots[0]={...point,imageDataUrl:undefined,imageUrl:'https://example.test/p.jpg'};expect(()=>prep(p,{kind:'media-display',mode:'popup'})).toThrow('local existant');
  expect(()=>prep(p,{kind:'video360-playback',feature:'autoplay',enabled:true})).toThrow('vidéo immersive');
  p.scenes[1].video360Muted=true;expect(()=>prep(p,{kind:'video360-volume',percent:50,cible:{portee:'panorama',ref:'Film'}})).toThrow('muette');
  p.floorPlans=[];expect(()=>prep(p,{kind:'plan-color',state:'normal',field:'background',color:'#ffffff'})).toThrow('aucun plan');
 });
 it('le modèle v2 ne peut pas appeler ces actions; v3 sélectionne et vérifie les bornes',()=>{
   const q='Change la largeur de la barre visiteur à 780 pixels',a={kind:'bar-width',px:780,cible:null},d=makeDynamicEnvelope(q,'01234567-89ab-cdef-0123-456789abcdef');
   const plan=(a:unknown)=>JSON.stringify({version:1,actions:[a]});
   expect(selectNovaAIModelCatalogue(q,3).some(d=>d.kind==='bar-width')).toBe(true);
   expect(modelActionPlan(plan(a),['bar-width'],3).actions[0].kind).toBe('bar-width');
   expect(()=>modelActionPlan(plan(a),undefined,2)).toThrow();
   expect(validDynamicPlan(plan(a),d.chosen)).toBe(true);
   expect(validDynamicPlan(plan({...a,px:200}),d.chosen)).toBe(false);
 });
});
