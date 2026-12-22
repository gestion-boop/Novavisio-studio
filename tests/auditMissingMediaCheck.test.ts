import {describe,expect,it} from 'vitest';
import {newProject,type StudioProject} from '../src/storage';
import {checkProject} from '../src/projectCheck';
const scene=(id:string,dataUrl:string)=>({id,name:'Salon '+id,dataUrl,hotspots:[{id:'video',type:'video' as const,title:'Accueil',text:'',target:'',yaw:0,pitch:0,videoDataUrl:'nvmedia:user/project/video.mp4'}]});
describe('audit pre-publication: missing hydrated references',()=>{
 it('reports the exact affected scene and video even when nonempty',()=>{
  const p={...newProject(),bottomBar:[],scenes:[scene('a','nvmedia:user/project/panorama.jpg')]};
  expect(checkProject(p).filter(x=>x.level==='error')).toEqual(expect.arrayContaining([expect.objectContaining({sceneId:'a',text:expect.stringContaining('média Cloud')}),expect.objectContaining({sceneId:'a',hotspotId:'video',kind:'video',text:expect.stringContaining('média Cloud introuvable')})]));
 });
 it('does not report missing media for an excluded scene or actual data',()=>{
  const a=scene('a','data:image/png;base64,AAAA');a.hotspots[0].videoDataUrl='data:video/mp4;base64,AAAA';const b={...scene('b','nvmedia:user/project/panorama.jpg'),excluded:true};
  const p:StudioProject={...newProject(),bottomBar:[],scenes:[a,b]};expect(checkProject(p).filter(x=>x.level==='error')).toEqual([]);
 });
});
