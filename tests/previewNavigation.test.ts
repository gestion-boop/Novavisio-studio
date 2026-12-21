import {describe,expect,it} from 'vitest';
import {lastPreviewSphere,previewSphereStyle} from '../src/previewNavigation';
import type {Hotspot,Scene} from '../src/storage';

const sphere=(id:string,color:string):Hotspot=>({id,type:'navigation',sphere:true,title:'Ancienne liaison',text:'',target:'ailleurs',
  yaw:2,pitch:.6,arrivalYaw:1,arrivalCustom:true,isReturn:true,sphereRimColor:color,sphereZoom:55,sphereBounce:20,iconSize:49});
const scene=(id:string,hotspots:Hotspot[]):Scene=>({id,name:id,hotspots,dataUrl:''});
describe('style de la sphère posée en aperçu',()=>{
  it('suit la dernière pose connue, puis le dernier point de la scène, puis de l’espace',()=>{
    const earlier=sphere('p1','#124526'), lastLocal=sphere('p2','#a23245'), elsewhere=sphere('p3','#289393');
    const scenes=[scene('a',[earlier,lastLocal]),scene('b',[elsewhere]),scene('c',[])];
    expect(lastPreviewSphere(scenes,'a')).toBe(lastLocal);
    expect(lastPreviewSphere(scenes,'c')).toBe(elsewhere);
    expect(lastPreviewSphere(scenes,'a','p3')).toBe(elsewhere);
    expect(lastPreviewSphere(scenes,'a','removed')).toBe(lastLocal);
  });
  it('reprend le style sans reprendre les coordonnées, le retour ou la destination',()=>{
    expect(previewSphereStyle(sphere('p1','#124526'))).toEqual({sphere:true,sphereRimColor:'#124526',sphereZoom:55,sphereBounce:20,iconSize:49});
    expect(previewSphereStyle()).toEqual({sphere:true});
  });
});
