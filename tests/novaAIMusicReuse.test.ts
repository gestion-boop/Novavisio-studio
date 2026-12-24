import {describe,it,expect} from 'vitest';
import {newProject,validateProject,type StudioProject,type MusicTrack} from '../src/storage';
import {parseNovaAIActionRequest,prepareNovaAIProjectActions,modelActionPlan,selectNovaAIModelCatalogue,NovaAIUnknownRequest,novaAIChangedPaths} from '../src/novaAIActions';
// Synthetic placeholder: reference structure only. No audio generated, decoded, retrieved or played.
const track:MusicTrack={id:'music-a',name:'Piste importée',dataUrl:'nvmedia:audio/fixture.mp3',volume:37,loop:true};
const make=():StudioProject=>({...newProject(),name:'Fixture',audioTracks:[track],scenes:[{id:'p1',name:'Jardin',dataUrl:'data:image/jpeg;base64,AAAA',hotspots:[],musicTrackId:track.id},{id:'p2',name:'Entrée',dataUrl:'data:image/jpeg;base64,AAAA',hotspots:[]},{id:'p3',name:'Chambre',dataUrl:'data:image/jpeg;base64,AAAA',hotspots:[]},{id:'p4',name:'Exclu',dataUrl:'data:image/jpeg;base64,AAAA',hotspots:[],excluded:true}],spaces:[{id:'camp',name:'Camping',sceneIds:['p1']},{id:'x',name:'Prestige',sceneIds:['p2','p3','p4']}]});
const ctx={spaceId:'x',sceneId:'p2'};
const request='applique la musique du camping ici aussi';
describe('NovaAI : réutilisation locale de la piste importée',()=>{
 it('exécute la demande exacte, toutes les scènes actives de l’espace et rien d’autre',()=>{
 const original=make(),plan=parseNovaAIActionRequest(request),result=prepareNovaAIProjectActions(original,plan,ctx);
 expect(result.next.scenes.map(s=>s.musicTrackId)).toEqual([track.id,track.id,track.id,undefined]);
 expect(result.next.audioTracks).toBe(original.audioTracks);expect(result.next.scenes[0]).toBe(original.scenes[0]);
 expect(novaAIChangedPaths(original,result.next).every(p=>p[0]==='scenes'&&['musicTrackId','audioEnabled'].includes(p.at(-1)!))).toBe(true);
 expect(result.lines[0].label).toContain('Prestige');expect(result.lines[0].after).toContain('37 %');expect(()=>validateProject(result.next)).not.toThrow();
 expect(prepareNovaAIProjectActions(result.next,plan,ctx).next).toBe(result.next);
 });
 it('comprend une formulation alternative via le modèle typé V3, sans donner la liste des fichiers',()=>{
 const plan=modelActionPlan(JSON.stringify({version:1,actions:[{kind:'music-reuse',source:'Camping',cible:null}]}),selectNovaAIModelCatalogue('J’aimerais entendre ici la même ambiance sonore que dans le camping',3).map(d=>d.kind),3);
 expect(prepareNovaAIProjectActions(make(),plan,ctx).next.scenes[2].musicTrackId).toBe(track.id);
 expect(selectNovaAIModelCatalogue('Notre ambiance sonore',3).some(d=>d.kind==='music-reuse')).toBe(true);
 });
 it('projet complet sans cible explicite : uniquement le panorama ouvert',()=>{
 const next=prepareNovaAIProjectActions(make(),parseNovaAIActionRequest(request),{sceneId:'p2'}).next;
 expect(next.scenes[1].musicTrackId).toBe(track.id);expect(next.scenes[2].musicTrackId).toBeUndefined();
 });
 it('demande explicite autre espace : ne change rien en silence',()=>{
 expect(()=>parseNovaAIActionRequest('applique la musique du camping dans Prestige')).toThrow(NovaAIUnknownRequest);
 expect(()=>parseNovaAIActionRequest('mets la même musique que dans Ciel')).toThrow(NovaAIUnknownRequest);
 expect(()=>prepareNovaAIProjectActions(make(),{version:1,actions:[{kind:'music-reuse',source:'Camping',cible:{portee:'espace',ref:'Camping'}}]},ctx)).toThrow('Ouvre d’abord');
 });
 it('refuse la piste externe ou absente, pas de téléchargement de musique',()=>{
 const p=make();p.audioTracks=[{...track,dataUrl:undefined,url:'https://example.invalid/music.mp3'}];
 expect(()=>prepareNovaAIProjectActions(p,parseNovaAIActionRequest(request),ctx)).toThrow('piste importée');
 expect(()=>parseNovaAIActionRequest('Télécharge la musique du camping ici aussi')).toThrow();
 expect(()=>parseNovaAIActionRequest('Ne mets pas la musique du camping ici aussi')).toThrow();
 });
 it('demande une précision en cas de deux pistes existantes, ne sélectionne pas au hasard',()=>{
 const p=make();p.audioTracks.push({...track,id:'music-b',name:'Autre piste'});p.scenes[3].musicTrackId='music-b';p.spaces?.[0].sceneIds.push('p4');
 expect(()=>prepareNovaAIProjectActions(p,parseNovaAIActionRequest(request),ctx)).toThrow('Plusieurs musiques');
 });
 it('refuse une scène partagée et maintient les autres espaces et liens intacts',()=>{
 const p=make();p.spaces?.[0].sceneIds.push('p2');
 expect(()=>prepareNovaAIProjectActions(p,parseNovaAIActionRequest(request),ctx)).toThrow('plusieurs espaces');
 });
});
