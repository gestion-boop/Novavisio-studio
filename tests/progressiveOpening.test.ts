import {describe,expect,it} from 'vitest';
import {newProject,type Scene} from '../src/storage';
import {openingPlan,openingReporter,openingVariant} from '../src/progressiveOpening';
import {downloadSnapshotMedia} from '../src/cloud';
const scene=(id:string,excluded=false):Scene=>({id,name:'Scène '+id,dataUrl:'nvmedia:u/p/'+id+'.jpg',hotspots:[],excluded});
describe('Ouverture progressive en lecture seule',()=>{
 it('prioritizes the chosen space entry and visible panoramas ahead of video and excluded scenes',()=>{
  const a=scene('a'),b=scene('b'),c=scene('c',true),d=scene('d');const p={...newProject(),scenes:[a,b,c,d],spaces:[{id:'room',name:'Pièces',sceneIds:['d','b','c'],entrySceneId:'b'}]};const video='nvmedia:u/p/movie.mp4';const refs=[video,a.dataUrl,c.dataUrl,d.dataUrl,b.dataUrl];
  const plan=openingPlan(p,refs,'room');expect(plan.initial?.entry.id).toBe('b');expect(plan.selected.map(s=>s.id)).toEqual(['b','d']);expect(plan.prioritized).toEqual([b.dataUrl,d.dataUrl,a.dataUrl,c.dataUrl,video]);expect(new Set(plan.prioritized)).toEqual(new Set(refs));expect(p.scenes).toEqual([a,b,c,d]);
 });
 it('does not inject low quality image bytes into the project or show late changes after cancel',()=>{
  const a=scene('a'),p={...newProject(),scenes:[a]};const initial=openingPlan(p,[a.dataUrl]).initial!;const events:unknown[]=[];let cancel=false;const report=openingReporter(initial,e=>events.push(e),()=>cancel);report.emit();report.showEntry('data:image/jpeg;base64,AAAA');report.showEntry('data:image/jpeg;base64,BBBB');cancel=true;report.showTile('a','data:image/png;base64,CCCC');
  expect(events).toHaveLength(2);expect(p.scenes[0].dataUrl).toBe('nvmedia:u/p/a.jpg');expect(openingVariant(a.dataUrl,'thumb')).toBe('nvmedia:u/p/a.thumb640.jpg');expect(openingVariant('https://outside.test/a.jpg','thumb')).toBeUndefined();
 });
 it('emits the entry before a delayed unrelated video resolves',async()=>{
  const refs=['entry','other','video'];let release!:()=>void;const blocked=new Promise<void>(ok=>release=ok);const arrived:string[]=[];const work=downloadSnapshotMedia(refs,async ref=>{if(ref==='video')await blocked;return 'data:'+ref;},()=>{},ref=>arrived.push(ref));
  await Promise.resolve();await Promise.resolve();expect(arrived).toContain('entry');expect(arrived).not.toContain('video');release();expect((await work).missing).toEqual([]);expect(arrived).toHaveLength(3);
 });
});

import {cacheOpeningThumb,clearOpeningThumbs,getOpeningThumb} from '../src/openingThumbCache';
it('hands only the thumbnail for the identical master into the editor; cache is bounded',()=>{
 clearOpeningThumbs();for(let i=0;i<6;i++)cacheOpeningThumb('data:image/jpeg;base64,master'+i,'data:image/jpeg;base64,thumb'+i);
 expect(getOpeningThumb('data:image/jpeg;base64,master0')).toBeUndefined();expect(getOpeningThumb('data:image/jpeg;base64,master5')).toBe('data:image/jpeg;base64,thumb5');
 expect(getOpeningThumb('data:image/jpeg;base64,masteR5')).toBeUndefined();clearOpeningThumbs();expect(getOpeningThumb('data:image/jpeg;base64,master5')).toBeUndefined();
});
