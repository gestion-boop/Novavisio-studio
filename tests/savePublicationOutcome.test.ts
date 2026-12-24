import {describe,it,expect,vi} from 'vitest';
import {resolvePostSaveTarget,savedPublicationWarning} from '../src/savePublicationOutcome';
const master={projectId:'master',revision:4};
const space={name:'Prestige',space:{id:'p'},link:null};
describe('Sauvegarde du brouillon et publication séparées',()=>{
 it('la recherche ambiguë ne touche aucun lien et donne un statut de sauvegarde réussie',async()=>{
   const publish=vi.fn();const resolve=vi.fn(async()=>{throw Error('Plusieurs liens sont associés à cet espace. Aucun ne sera modifié automatiquement.');});
   const result=await resolvePostSaveTarget(space,master,resolve).then(publish).catch(savedPublicationWarning);
   expect(result).toContain('Enregistré dans Supabase');expect(result).toContain('Plusieurs liens');expect(publish).not.toHaveBeenCalled();expect(resolve).toHaveBeenCalledWith('master','p');
 });
 it('ne retombe jamais sur le lien du maître ou un alias arbitraire',async()=>{
   expect(await resolvePostSaveTarget(space,master,async()=>null)).toEqual(space);
   await expect(resolvePostSaveTarget(space,master,async()=>master)).rejects.toThrow('projet principal');
   await expect(resolvePostSaveTarget(space,null,async()=>null)).rejects.toThrow('non lié');
 });
 it('un seul lien vérifié est conservé sans créer un autre projet ; le maître reste distinct',async()=>{
   const child={projectId:'child',revision:8};const resolver=vi.fn(async()=>child);
   expect(await resolvePostSaveTarget({...space,link:null as typeof master|null},master,resolver)).toEqual({...space,link:child});
   const complete={name:'Projet complet',space:null,link:master};expect(await resolvePostSaveTarget(complete,master,resolver)).toEqual(complete);
   expect(resolver).toHaveBeenCalledTimes(1);
 });
});
