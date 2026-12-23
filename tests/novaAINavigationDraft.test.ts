import {describe,it,expect} from 'vitest';
import {newProject,validateProject,type Scene,type StudioProject,type Hotspot} from '../src/storage';
import {pendingNovaAINavigation,checkProject} from '../src/projectCheck';
import {proposeMissingNavigation} from '../src/novaAINavigationDraft';
const image='data:image/jpeg;base64,AAAA';
const scene=(id:string,hotspots:Hotspot[]=[],extra:Partial<Scene>={}):Scene=>({id,name:'Pièce '+id,dataUrl:image,hotspots,...extra});
const nav=(from:string,to:string,extra:Partial<Hotspot>={}):Hotspot=>({id:from+to,type:'navigation',title:to,target:to,text:'',yaw:.1,pitch:-.2,...extra});
const project=(scenes:Scene[],more:Partial<StudioProject>={}):StudioProject=>({...newProject(),name:'TEST navigation',scenes,...more});
const pairs=(p:ReturnType<typeof proposeMissingNavigation>)=>p.candidates.map(c=>c.sourceId+'>'+c.targetId);
describe('moteur pur de sphères provisoires',()=>{
 it('enchaîne uniquement les composantes isolées selon ordre et garde toute donnée',()=>{
  const existing=nav('A','B',{sphere:true,iconSize:73,sphereRimColor:'#305090',arrivalCustom:true,arrivalYaw:2,arrivalPitch:-.1,arrivalZoom:24});
  const back=nav('B','A');const info={...nav('A','X'),type:'information' as const,text:'Information'};
  const p=project([scene('A',[existing,info]),scene('B',[back]),scene('C'),scene('D')]);const copy=JSON.stringify(p);
  const r=proposeMissingNavigation(p,{lastSphereId:existing.id});
  expect(pairs(r)).toEqual(['B>C','C>B','C>D','D>C']);expect(JSON.stringify(p)).toBe(copy);
  expect(r.next.scenes[0]).toBe(p.scenes[0]);expect(r.next.scenes[1].hotspots[0]).toBe(back);
  expect(r.candidates.every(c=>c.hotspot.sphere&&c.hotspot.novaAIProvisional&&c.hotspot.iconSize===73&&c.hotspot.sphereRimColor==='#305090'&&c.hotspot.arrivalCustom===undefined)).toBe(true);
  expect(pendingNovaAINavigation(r.next)).toBe(4);expect(checkProject(r.next).filter(i=>i.kind==='novaai-provisional')).toHaveLength(4);
  expect(()=>validateProject(r.next)).not.toThrow();expect(proposeMissingNavigation(r.next).next).toBe(r.next);
  expect(proposeMissingNavigation(p).candidates).toEqual(proposeMissingNavigation(p).candidates);
 });
 it('retour seulement si aucun chemin de retour; jamais remplacer flèche manuelle',()=>{
  const p=project([scene('A',[nav('A','B')]),scene('B',[nav('B','C')]),scene('C',[nav('C','A')])]);expect(proposeMissingNavigation(p).candidates).toEqual([]);
  const q=project([scene('A',[nav('A','B')]),scene('B')]);const r=proposeMissingNavigation(q);expect(pairs(r)).toEqual(['B>A']);expect(r.candidates[0].reason).toBe('retour-manquant');expect(r.next.scenes[0]).toBe(q.scenes[0]);
 });
 it('sépare espaces, ne touche jamais scène partagée, masque et vidéo sont barrières',()=>{
  const p=project([scene('A'),scene('H',[],{excluded:true}),scene('B'),scene('S'),scene('C'),scene('V',[],{kind:'video360'}),scene('D'),scene('E')],{spaces:[{id:'one',name:'Un',sceneIds:['A','H','B','S','C','V','D']},{id:'two',name:'Deux',sceneIds:['S','E']}]});
  const r=proposeMissingNavigation(p,{spaceId:'one'});expect(r.candidates).toHaveLength(0);expect(r.next).toBe(p);expect(r.skippedShared).toBe(1);expect(r.skippedVideo).toBe(1);expect(r.unconnectedGroups).toBeGreaterThan(0);
  expect(proposeMissingNavigation(p).next).toBe(p);expect(()=>proposeMissingNavigation(p,{spaceId:'wrong'})).toThrow('introuvable');
 });
 it('ne crée pas de lien si trajet existe via panorama commun en lecture seule',()=>{
  const p=project([scene('A',[nav('A','S')]),scene('B',[nav('B','S')]),scene('S',[nav('S','A'),nav('S','B')]),scene('C')],{spaces:[{id:'one',name:'Un',sceneIds:['A','B','S']},{id:'two',name:'Deux',sceneIds:['S','C']}]});
  expect(proposeMissingNavigation(p,{spaceId:'one'}).next).toBe(p);
 });
 it('ne relie pas deux plans distincts ni plan ambigu',()=>{
  const p=project([scene('A'),scene('B'),scene('C')],{floorPlans:[{id:'1',name:'RDC',imageDataUrl:image,points:[{sceneId:'A',x:.1,y:.1}]},{id:'2',name:'Étage',imageDataUrl:image,points:[{sceneId:'B',x:.1,y:.1},{sceneId:'C',x:.2,y:.2}]}]});
  const r=proposeMissingNavigation(p);expect(pairs(r)).toEqual(['B>C','C>B']);expect(r.candidates.every(c=>c.planEvidence==='même-plan')).toBe(true);expect(r.unconnectedGroups).toBe(1);
 });
 it('scope espace modifie seulement scènes exclusives, pas ID, barres, médias, plans',()=>{
  const p=project([scene('A'),scene('B'),scene('C'),scene('D')],{spaces:[{id:'one',name:'Un',sceneIds:['A','B']},{id:'two',name:'Deux',sceneIds:['C','D']}]});
  const r=proposeMissingNavigation(p,{spaceId:'one'});expect(pairs(r)).toEqual(['A>B','B>A']);expect(r.next.scenes[2]).toBe(p.scenes[2]);expect(r.next.scenes[3]).toBe(p.scenes[3]);expect(r.next.spaces).toBe(p.spaces);expect(r.next.bottomBar).toBe(p.bottomBar);
  expect(r.candidates[0].hotspot.sphereThemeColor).toBe('buttonOutline');expect(pairs(proposeMissingNavigation(p))).toEqual(['A>B','B>A','C>D','D>C']);
 });
 it('évite doublon cible espace, conserve ID existant et recherche emplacement libre',()=>{
  const p=project([scene('A',[nav('A','B',{id:'novaai-nav-1',yaw:0,pitch:-.18})]),scene('B',[nav('B','C',{targetSpaceId:'one'})]),scene('C')],{spaces:[{id:'one',name:'Un',sceneIds:['A','B','C'],entrySceneId:'A'}]});
  const r=proposeMissingNavigation(p);expect(r.candidates.every(c=>c.hotspot.id!=='novaai-nav-1')).toBe(true);expect(pairs(r)).not.toContain('B>C');expect(r.next.scenes[0].hotspots[0]).toBe(p.scenes[0].hotspots[0]);
 });
 it('au-delà de 60 refuse avant écriture ; pas de publication',()=>{
  const p=project(Array.from({length:61},(_,i)=>scene('P'+i)));expect(()=>proposeMissingNavigation(p)).toThrow('60');expect(p.scenes.every(s=>s.hotspots.length===0)).toBe(true);
 });
});
