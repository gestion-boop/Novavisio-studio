import {describe,it,expect} from 'vitest';
import {planChoices,planGroup,isRasterAux,importDraftAuxFiles,type GiraffeAuxFile} from '../src/novaAIDraftMedia';
const plan=(key:string,name:string,floor?:string,building?:string,packed=false):GiraffeAuxFile=>({key,kind:'plan',name,file:new File([new Uint8Array([0,1,2])],name,{type:'application/octet-stream'}),floor,building,packed});
describe('Plan Giraffe: un format par bâtiment/étage, jamais d’inférence',()=>{
 it('préfère PNG, garde les étages/bâtiments distincts et ne choisit pas deux PNG ambigus',()=>{
   const jpg=plan('plan-1','rdc.jpg','0','A'),png=plan('plan-2','rdc.png','0','A'),other=plan('plan-3','etage.jpg','1','A'),building=plan('plan-4','rdc.jpg','0','B');
   const groups=planChoices([jpg,png,other,building]);expect(groups).toHaveLength(3);expect(groups[0].preferred).toBe('plan-2');
   expect(planChoices([png,{...png,key:'plan-5'}])[0].preferred).toBeNull();expect(planChoices([jpg,{...png,floor:'00'}])).toHaveLength(1);
 });
 it('plans sans étage explicite : choix humain, paquet et non raster non importables',()=>{
   const unknown=plan('plan-1','floor0.png'),unknown2=plan('plan-2','floor1.jpg'),pdf=plan('plan-3','plan.pdf','0'),packed=plan('plan-4','plan.png','0','A',true);
   expect(planGroup(unknown)).toBe('Étage non précisé');expect(planChoices([unknown,unknown2])[0].preferred).toBeNull();expect(isRasterAux(pdf)).toBe(false);expect(isRasterAux(packed)).toBe(false);
 });
 it('refuse deux formats du même étage ou un faux fichier raster avant décodage',async()=>{
   await expect(importDraftAuxFiles([plan('plan-1','1.jpg','0'),plan('plan-2','2.png','0')],[],0)).rejects.toThrow('Un seul plan');
   const old=[{key:'photo-1',kind:'photo' as const,name:'Ancien média',bytes:5,storedBytes:3,dataUrl:'data:image/jpeg;base64,AAAA'}];const before=JSON.stringify(old);await expect(importDraftAuxFiles([plan('plan-1','faux.png','0')],old,0)).rejects.toThrow('Format image illisible');expect(JSON.stringify(old)).toBe(before);
 });
});
