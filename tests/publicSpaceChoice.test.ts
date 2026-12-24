import {beforeEach,describe,it,expect,vi} from 'vitest';
import {resolvePublicSpaceLink,listScopedPublicationChoices,chooseScopedPublication,verifyScopedPublicationChoice,AmbiguousPublicScopeError,localPublicSpaceLink} from '../src/publicSpaceLink';
const m=vi.hoisted(()=>({rpc:vi.fn(),bound:vi.fn(),read:vi.fn(),getPub:vi.fn()}));
vi.mock('../src/cloud',()=>({supabase:()=>({rpc:(name:string,args:unknown)=>name==='nvstudio_find_bound_public_scope'?m.bound(name,args):m.rpc(name,args)}),readLink:m.read,cloudLatestRevision:vi.fn()}));
vi.mock('../src/share',()=>({getPublication:m.getPub,publicationActive:(p:any)=>!!p&&!p.revoked_at}));
const storage=new Map<string,string>();
const parent='master',space='prestige',a='child-a',b='child-b';
const row=(id:string)=>({child_project_id:id,latest_revision:2,latest_master_id:parent,latest_space_id:space});
const pub=(c:string)=>({token:c.repeat(64),published_revision:1,published_at:'2026-01-01T10:00:00Z',revoked_at:null});
beforeEach(()=>{
 storage.clear();vi.resetAllMocks();m.bound.mockResolvedValue({data:[],error:null});vi.stubGlobal('localStorage',{getItem:(k:string)=>storage.get(k)??null,setItem:(k:string,v:string)=>storage.set(k,v),key:(i:number)=>[...storage.keys()][i]??null,get length(){return storage.size}});
 m.rpc.mockResolvedValue({data:[row(a),row(b)],error:null});m.read.mockReturnValue({projectId:parent,revision:9});m.getPub.mockImplementation(async(id:string)=>id===a?pub('a'):pub('b'));
});
describe('Choix d’un lien permanent ambigu',()=>{
 it('bloque toujours toute actualisation sans choix ; liste deux adresses sans écriture',async()=>{
   await expect(resolvePublicSpaceLink(parent,space)).rejects.toBeInstanceOf(AmbiguousPublicScopeError);
   const options=await listScopedPublicationChoices(parent,space);expect(options).toHaveLength(2);expect(options[0].publication.token).toBe('a'.repeat(64));expect(storage.size).toBe(0);
 });
 it('un clic explicite conserve le lien exact pour les prochaines mises à jour, jamais le second',async()=>{
   const options=await listScopedPublicationChoices(parent,space);await expect(chooseScopedPublication(parent,space,options[1])).resolves.toEqual({projectId:b,revision:2});
   expect(localPublicSpaceLink(parent,space)?.projectId).toBe(b);
   await expect(resolvePublicSpaceLink(parent,space)).resolves.toEqual({projectId:b,revision:2});
   expect(m.rpc.mock.calls.every(c=>c[0]==='nvstudio_find_public_scope')).toBe(true);
 });
 it('si token changé ou lien révoqué, refuse toute substitution',async()=>{
   const options=await listScopedPublicationChoices(parent,space);await chooseScopedPublication(parent,space,options[0]);
   m.getPub.mockImplementation(async(id:string)=>id===a?pub('c'):pub('b'));
   await expect(resolvePublicSpaceLink(parent,space)).rejects.toBeInstanceOf(AmbiguousPublicScopeError);
   expect(localPublicSpaceLink(parent,space)?.projectId).toBe(a);
 });
 it('si le projet ou compte a changé pendant le choix, ne conserve rien',async()=>{
   const options=await listScopedPublicationChoices(parent,space);
   await expect(chooseScopedPublication(parent,space,options[0],()=>false)).rejects.toThrow('changé');expect(storage.size).toBe(0);
 });
 it('peut produire un dossier sur un lien vérifié sans changer une association',async()=>{
   const options=await listScopedPublicationChoices(parent,space);
   await expect(verifyScopedPublicationChoice(parent,space,options[1])).resolves.toEqual(options[1]);
   expect(storage.size).toBe(0);
   m.getPub.mockImplementation(async(id:string)=>id===a?pub('a'):{...pub('b'),revoked_at:'2026-01-01'});
   await expect(verifyScopedPublicationChoice(parent,space,options[1])).rejects.toThrow('changé');
   expect(storage.size).toBe(0);
 });
 it('la liaison vérifiée du serveur remplace uniquement le cache de cet espace et conserve le token livré',async()=>{
   const options=await listScopedPublicationChoices(parent,space);await chooseScopedPublication(parent,space,options[0]);
   m.bound.mockResolvedValue({data:[{...row(b),verified_token:'b'.repeat(64)}],error:null});
   await expect(resolvePublicSpaceLink(parent,space)).resolves.toEqual({projectId:b,revision:2});
   expect(localPublicSpaceLink(parent,space)?.projectId).toBe(b);
   expect((await listScopedPublicationChoices(parent,space)).map(x=>x.link.projectId)).toEqual([b]);
 });
 it('ne retombe jamais sur un autre lien si la liaison vérifiée a été révoquée ou est inaccessible',async()=>{
   m.bound.mockResolvedValue({data:[{...row(b),verified_token:'b'.repeat(64)}],error:null});
   m.getPub.mockResolvedValue({...pub('b'),revoked_at:'2026-01-02'});
   await expect(resolvePublicSpaceLink(parent,space)).rejects.toThrow('a changé');expect(m.rpc).not.toHaveBeenCalled();expect(storage.size).toBe(0);
   m.bound.mockResolvedValue({data:null,error:{code:'22023'}});
   await expect(resolvePublicSpaceLink(parent,space)).rejects.toThrow('Impossible de vérifier');expect(m.rpc).not.toHaveBeenCalled();
 });
 it('compatible avant installation mais refuse une ligne de liaison d’un autre espace',async()=>{
   m.bound.mockResolvedValue({data:null,error:{code:'PGRST202'}});
   await expect(resolvePublicSpaceLink(parent,space)).rejects.toBeInstanceOf(AmbiguousPublicScopeError);
   m.bound.mockResolvedValue({data:[{...row(b),latest_space_id:'autre',verified_token:'b'.repeat(64)}],error:null});
   await expect(resolvePublicSpaceLink(parent,space)).rejects.toThrow('invalide');
 });
 it('refuse toute ligne du maître ou d’un autre espace',async()=>{
   m.rpc.mockResolvedValue({data:[row(a),{...row(b),latest_space_id:'autre'}],error:null});
   await expect(listScopedPublicationChoices(parent,space)).rejects.toThrow('autre projet');
   expect(m.getPub).not.toHaveBeenCalled();
 });
});
