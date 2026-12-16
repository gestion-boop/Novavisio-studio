import {describe,it,expect,vi,beforeEach} from 'vitest';
import {createPanoThumbService} from '../src/panoThumbs';

const MASTER='https://cdn.example.com/media/abc123.jpg';
const THUMB='https://cdn.example.com/media/abc123.thumb640.jpg';
const PREVIEW='https://cdn.example.com/media/abc123.preview2048.jpg';

let urlSeq=0;
beforeEach(()=>{
  urlSeq=0;
  (URL as unknown as {createObjectURL:(b:Blob)=>string}).createObjectURL=()=>'blob:fake/'+(++urlSeq);
  (URL as unknown as {revokeObjectURL:(u:string)=>void}).revokeObjectURL=()=>{};
});

const blobOf=(s:string)=>new Blob([s],{type:'image/jpeg'});
const tick=async(n=6)=>{for(let i=0;i<n;i++)await Promise.resolve();};

describe('service de vignettes panoramas',()=>{
  it('préfère la vignette stockée (640) et ne télécharge rien d’autre',async()=>{
    const fetched:string[]=[];
    const makeVariant=vi.fn(async(b:Blob)=>b);
    const svc=createPanoThumbService({
      fetchBlob:async u=>{fetched.push(u);return blobOf('x');},
      makeVariant,
    });
    svc.request('s1',MASTER);
    await tick();
    expect(fetched).toEqual([THUMB]);
    expect(makeVariant).not.toHaveBeenCalled();
    expect(svc.get('s1')).toMatch(/^blob:fake\//);
    expect(svc.getLightSource('s1')).toMatch(/^blob:fake\//);
    svc.dispose();
  });

  it('sans vignette stockée : télécharge l’aperçu 2048, le réduit en vignette, et l’aperçu sert de source légère',async()=>{
    const fetched:string[]=[];
    const makeVariant=vi.fn(async(_b:Blob)=>blobOf('thumb'));
    const svc=createPanoThumbService({
      fetchBlob:async u=>{fetched.push(u);return u===THUMB?null:blobOf('big');},
      makeVariant,
    });
    svc.request('s1',MASTER);
    await tick();
    expect(fetched).toEqual([THUMB,PREVIEW]);
    expect(makeVariant).toHaveBeenCalledTimes(1);
    expect(svc.get('s1')).toMatch(/^blob:fake\//);
    // La source légère est le blob de l'aperçu (pas la vignette réduite).
    expect(svc.getLightSource('s1')).toMatch(/^blob:fake\//);
    expect(svc.getLightSource('s1')).not.toBe(svc.get('s1'));
    svc.dispose();
  });

  it('source locale (blob:) : aucun réseau, réduction locale, source légère = la source',async()=>{
    const fetched:string[]=[];
    const svc=createPanoThumbService({
      fetchBlob:async u=>{fetched.push(u);return blobOf('x');},
      makeVariant:async()=>blobOf('thumb'),
    });
    svc.request('s1','blob:local-source');
    await tick();
    // Seule la source locale elle-même est lue ; aucun candidat distant n'est demandé.
    expect(fetched).toEqual(['blob:local-source']);
    expect(svc.get('s1')).toMatch(/^blob:fake\//);
    expect(svc.getLightSource('s1')).toBe('blob:local-source');
    svc.dispose();
  });

  it('priorité : les scènes demandées en priorité passent avant la file',async()=>{
    const fetched:string[]=[];
    const resolvers=new Map<string,()=>void>();
    const svc=createPanoThumbService({
      fetchBlob:u=>{fetched.push(u);return new Promise<Blob|null>(res=>{resolvers.set(u,()=>res(blobOf('x')));});},
      makeVariant:async b=>b,
      concurrency:1,
    });
    svc.request('a','https://x/a.jpg');
    svc.request('b','https://x/b.jpg');
    svc.request('c','https://x/c.jpg');
    await tick(2);
    // a en cours ; b et c en attente. On priorise c : il doit passer avant b.
    svc.setPriority(['c']);
    resolvers.get('https://x/a.thumb640.jpg')?.();
    await tick();
    expect(fetched[1]).toBe('https://x/c.thumb640.jpg');
    resolvers.get('https://x/c.thumb640.jpg')?.();
    await tick();
    expect(fetched[2]).toBe('https://x/b.thumb640.jpg');
    svc.dispose();
  });

  it('concurrence plafonnée et demandes dédupliquées',async()=>{
    let inFlight=0,maxInFlight=0;
    const svc=createPanoThumbService({
      fetchBlob:async()=>{inFlight++;maxInFlight=Math.max(maxInFlight,inFlight);await Promise.resolve();inFlight--;return blobOf('x');},
      makeVariant:async b=>b,
      concurrency:3,
    });
    for(let i=0;i<10;i++){svc.request('s'+i,'https://x/'+i+'.jpg');svc.request('s'+i,'https://x/'+i+'.jpg');}
    await tick(30);
    expect(maxInFlight).toBeLessThanOrEqual(3);
    for(let i=0;i<10;i++)expect(svc.get('s'+i)).toMatch(/^blob:fake\//);
    svc.dispose();
  });

  it('échec total : pas de vignette, pas de boucle de réessai',async()=>{
    let calls=0;
    const svc=createPanoThumbService({
      fetchBlob:async()=>{calls++;return null;},
      makeVariant:async b=>b,
    });
    svc.request('s1',MASTER);
    await tick();
    expect(svc.get('s1')).toBeUndefined();
    // thumb + preview + maître = 3 essais maximum.
    expect(calls).toBe(3);
    svc.request('s1',MASTER);
    await tick();
    expect(calls).toBe(3);
    svc.dispose();
  });

  it('les abonnés sont notifiés quand une vignette arrive',async()=>{
    const svc=createPanoThumbService({
      fetchBlob:async()=>blobOf('x'),
      makeVariant:async b=>b,
    });
    const seen:string[]=[];
    const off=svc.subscribe(()=>{const t=svc.get('s1');if(t)seen.push(t);});
    svc.request('s1',MASTER);
    await tick();
    expect(seen.length).toBeGreaterThan(0);
    off();
    svc.dispose();
  });
});
