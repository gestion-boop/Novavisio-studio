import {describe,it,expect,vi,beforeEach} from 'vitest';
import {readFileSync} from 'node:fs';
import {newProject} from '../src/storage';
import {autoPublishOn,publishPermanent} from '../src/share';
import {alwaysOverwrite,setAlwaysOverwrite} from '../src/cloudSync';
import {saveToCloud,supabase} from '../src/cloud';

vi.mock('../src/cloud',()=>({saveToCloud:vi.fn(),supabase:vi.fn(),writeLink:vi.fn(),cloudLatestRevision:vi.fn()}));
describe('Sécurité audit : sauvegarde et publication distinctes',()=>{
  beforeEach(()=>vi.clearAllMocks());
  it('ancienne préférence de publication automatique toujours neutralisée',()=>{
    expect(autoPublishOn()).toBe(false);
  });
  it('aucun rebase ni RPC de publication après un conflit de révision',async()=>{
    vi.mocked(saveToCloud).mockRejectedValueOnce(new Error('Le cloud a une révision 9 alors que cette copie est ancienne.'));
    await expect(publishPermanent(newProject(),{projectId:'test',revision:4},()=>{})).rejects.toThrow('révision 9');
    expect(saveToCloud).toHaveBeenCalledTimes(1);expect(supabase).not.toHaveBeenCalled();
  });
  it('par défaut, un conflit de sauvegarde ne permet pas un écrasement',()=>{
    const values=new Map<string,string>([['nvstudio-always-overwrite','1']]);
    vi.stubGlobal('localStorage',{getItem:(k:string)=>values.get(k)??null,setItem:(k:string,v:string)=>values.set(k,v)});
    try{expect(alwaysOverwrite()).toBe(false);setAlwaysOverwrite(true);expect(alwaysOverwrite()).toBe(true);setAlwaysOverwrite(false);expect(alwaysOverwrite()).toBe(false);}
    finally{vi.unstubAllGlobals();}
  });
  it('aucune liste de cibles ni actualisation implicite dans manualSave ; sélection contrôlée',()=>{
    const main=readFileSync(new URL('../src/main.tsx',import.meta.url),'utf8');
    const save=main.slice(main.indexOf('async function manualSave('),main.indexOf('const cloudLabel='));
    expect(save).toContain('if(publishing){');expect(save).not.toContain('autoRefresh');expect(save).not.toContain('allTargets');
    expect(save).toContain('activeSpaceId&&!selectedSpace');expect(save).toContain("const target={name:selectedSpace?");
  });
});
