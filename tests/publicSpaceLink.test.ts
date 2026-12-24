import {beforeEach,describe,expect,it,vi} from 'vitest';
import {newProject} from '../src/storage';
import {scopeCacheKey,scopeSnapshot,localPublicSpaceLink,rememberPublicSpaceLink,resolvePublicSpaceLink} from '../src/publicSpaceLink';
import {projectForSpaceExport} from '../src/spaces';

const mocks=vi.hoisted(()=>({rpc:vi.fn(),bound:vi.fn(),from:vi.fn(),latest:vi.fn(),read:vi.fn()}));
vi.mock('../src/cloud',()=>({supabase:()=>({from:mocks.from,rpc:(name:string,args:unknown)=>name==='nvstudio_find_bound_public_scope'?mocks.bound(name,args):mocks.rpc(name,args)}),cloudLatestRevision:mocks.latest,readLink:mocks.read}));
vi.mock('../src/share',()=>({getPublication:vi.fn(),publicationActive:vi.fn()}));
const memory=new Map<string,string>();
beforeEach(()=>{
  memory.clear();vi.resetAllMocks();mocks.bound.mockResolvedValue({data:[],error:null});
  vi.stubGlobal('localStorage',{getItem:(k:string)=>memory.get(k)??null,setItem:(k:string,v:string)=>memory.set(k,v),key:(i:number)=>[...memory.keys()][i]??null,get length(){return memory.size;}});
});
describe('permanent links are scoped to both master and space',()=>{
  it('distinguishes two copied projects with the same space id and ignores v1 global mappings',()=>{
    memory.set('nvstudio-space-cloud-v1:public:dupe',JSON.stringify({projectId:'old',revision:4}));
    expect(localPublicSpaceLink('parentA','dupe')).toBeNull();
    rememberPublicSpaceLink('parentA','dupe',{projectId:'childA',revision:3});
    rememberPublicSpaceLink('parentB','dupe',{projectId:'childB',revision:5});
    expect(scopeCacheKey('parentA','dupe')).not.toBe(scopeCacheKey('parentB','dupe'));
    expect(localPublicSpaceLink('parentA','dupe')?.projectId).toBe('childA');
    expect(localPublicSpaceLink('parentB','dupe')?.projectId).toBe('childB');
    expect(()=>rememberPublicSpaceLink('parentB','dupe',{projectId:'childA',revision:3})).toThrow('autre espace');
    expect(()=>rememberPublicSpaceLink('parentA','dupe',{projectId:'parentA',revision:3})).toThrow('projet complet');
  });
  it('finds the scoped child using the server, without a prior local cache',async()=>{
    mocks.rpc.mockResolvedValue({data:[{child_project_id:'childA',latest_revision:8,latest_master_id:'parentA',latest_space_id:'dupe'}],error:null});
    await expect(resolvePublicSpaceLink('parentA','dupe')).resolves.toEqual({projectId:'childA',revision:8});
    expect(mocks.rpc).toHaveBeenCalledWith('nvstudio_find_public_scope',{p_master:'parentA',p_space:'dupe'});expect(mocks.from).not.toHaveBeenCalled();expect(mocks.latest).not.toHaveBeenCalled();
  });
  const row={child_project_id:'childA',latest_revision:9,latest_master_id:'parentA',latest_space_id:'dupe'};
  it.each([
    ['ambiguous',[row,{...row,child_project_id:'other'}],'Plusieurs liens'],
    ['master is child',[{...row,child_project_id:'parentA'}],'autre projet'],
    ['latest scope differs',[{...row,latest_space_id:'other'}],'autre projet'],
    ['latest revision invalid',[{...row,latest_revision:0}],'autre projet'],
    ['malformed',null,'Impossible de vérifier'],
  ])('fails closed: %s',async(_name,data,message)=>{mocks.rpc.mockResolvedValue({data,error:null});await expect(resolvePublicSpaceLink('parentA','dupe')).rejects.toThrow(String(message));expect(mocks.from).not.toHaveBeenCalled();expect(mocks.latest).not.toHaveBeenCalled();});
  it('RPC unavailable never falls back to a scan or local cache',async()=>{rememberPublicSpaceLink('parentA','dupe',{projectId:'childA',revision:3});mocks.rpc.mockResolvedValue({data:null,error:{message:'unavailable'}});await expect(resolvePublicSpaceLink('parentA','dupe')).rejects.toThrow('Impossible de vérifier');expect(mocks.from).not.toHaveBeenCalled();});
  it('cached-only association requires explicit recovery',async()=>{rememberPublicSpaceLink('parentA','dupe',{projectId:'childA',revision:3});mocks.rpc.mockResolvedValue({data:[],error:null});await expect(resolvePublicSpaceLink('parentA','dupe')).rejects.toThrow('Réassocie explicitement');expect(mocks.from).not.toHaveBeenCalled();});
  it('cache conflict is rejected without replacing the cache',async()=>{rememberPublicSpaceLink('parentA','dupe',{projectId:'other',revision:3});mocks.rpc.mockResolvedValue({data:[row],error:null});await expect(resolvePublicSpaceLink('parentA','dupe')).rejects.toThrow('Deux associations');expect(localPublicSpaceLink('parentA','dupe')?.projectId).toBe('other');});
  it('empty successful result with no cache returns null',async()=>{mocks.rpc.mockResolvedValue({data:[],error:null});await expect(resolvePublicSpaceLink('parentA','dupe')).resolves.toBeNull();});
  it('strips scope metadata from copied exports; scoped publishing explicitly stamps the new master',()=>{
    const source=scopeSnapshot(newProject(),'parent1','space');
    expect(projectForSpaceExport(source,null,true).publicScope).toBeUndefined();
    expect(scopeSnapshot(projectForSpaceExport(source,null,true),'parent2','space').publicScope).toEqual({masterId:'parent2',spaceId:'space'});
  });
});
