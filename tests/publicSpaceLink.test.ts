import {beforeEach,describe,expect,it,vi} from 'vitest';
import {newProject} from '../src/storage';
import {scopeCacheKey,scopeSnapshot,localPublicSpaceLink,rememberPublicSpaceLink,resolvePublicSpaceLink} from '../src/publicSpaceLink';
import {projectForSpaceExport} from '../src/spaces';

const mocks=vi.hoisted(()=>({from:vi.fn(),latest:vi.fn(),read:vi.fn()}));
vi.mock('../src/cloud',()=>({supabase:()=>({from:mocks.from}),cloudLatestRevision:mocks.latest,readLink:mocks.read}));
vi.mock('../src/share',()=>({getPublication:vi.fn(),publicationActive:vi.fn()}));
const memory=new Map<string,string>();
beforeEach(()=>{
  memory.clear();vi.resetAllMocks();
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
    const order=vi.fn().mockReturnValue({limit:vi.fn().mockResolvedValue({data:[{project_id:'childA',revision:8},{project_id:'childA',revision:7}],error:null})});
    const contains=vi.fn().mockReturnValue({order});
    const maybeSingle=vi.fn().mockResolvedValue({data:{scope:{masterId:'parentA',spaceId:'dupe'}},error:null});
    mocks.from.mockReturnValueOnce({select:()=>({contains})}).mockReturnValueOnce({select:()=>({eq:()=>({eq:()=>({maybeSingle})})})});
    mocks.latest.mockResolvedValue(8);
    await expect(resolvePublicSpaceLink('parentA','dupe')).resolves.toEqual({projectId:'childA',revision:8});
    expect(contains).toHaveBeenCalledWith('snapshot',{publicScope:{masterId:'parentA',spaceId:'dupe'}});
  });
  it('rejects ambiguous duplicate child associations instead of picking one',async()=>{
    mocks.from.mockReturnValueOnce({select:()=>({contains:()=>({order:()=>({limit:async()=>({data:[{project_id:'a',revision:3},{project_id:'b',revision:4}],error:null})})})})});
    await expect(resolvePublicSpaceLink('parent','space')).rejects.toThrow('Plusieurs liens');
    expect(mocks.latest).not.toHaveBeenCalled();
  });
  it('strips scope metadata from copied exports; scoped publishing explicitly stamps the new master',()=>{
    const source=scopeSnapshot(newProject(),'parent1','space');
    expect(projectForSpaceExport(source,null,true).publicScope).toBeUndefined();
    expect(scopeSnapshot(projectForSpaceExport(source,null,true),'parent2','space').publicScope).toEqual({masterId:'parent2',spaceId:'space'});
  });
});
