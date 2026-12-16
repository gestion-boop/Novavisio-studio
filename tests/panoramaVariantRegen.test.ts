import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {MEDIA_PREFIX,regeneratePanoramaVariantsForRefs,type PanoramaVariantRegenOps} from '../src/cloud';
import type {ProgressCounts} from '../src/progress';

/**
 * Régénération des versions légères pour les visites déjà au Cloud (avant le
 * correctif de vitesse, seul le maître 8192 existe) : les variantes sont
 * fabriquées à partir des maîtres stockés, aux chemins déduits que le viewer
 * attend. L'orchestration est testée avec des opérations injectées (aucun
 * réseau) : dérivation des chemins, idempotence, échec partiel, maître
 * jamais envoyé.
 */
const DIR='uid-1/projet-1';
const MASTER_A=MEDIA_PREFIX+DIR+'/aaaa1111.jpg';
const MASTER_B=MEDIA_PREFIX+DIR+'/bbbb2222.jpg';
const WEB_A=DIR+'/aaaa1111.web4096.jpg';
const PREVIEW_A=DIR+'/aaaa1111.preview2048.jpg';
const THUMB_A=DIR+'/aaaa1111.thumb640.jpg';
const WEB_B=DIR+'/bbbb2222.web4096.jpg';
const PREVIEW_B=DIR+'/bbbb2222.preview2048.jpg';
const THUMB_B=DIR+'/bbbb2222.thumb640.jpg';

function stubBrowser(width=8192){
  vi.stubGlobal('createImageBitmap',vi.fn(async()=>({width,height:width/2,close:vi.fn()})));
  const canvas={
    width:0,height:0,
    getContext:()=>({drawImage:vi.fn()}),
    toBlob:(cb:(b:Blob|null)=>void)=>cb(new Blob(['v'],{type:'image/jpeg'})),
  };
  vi.stubGlobal('document',{createElement:()=>canvas,hidden:false});
  return canvas;
}

function fakeOps(opts:{
  existing?:string[];
  failDownloadFor?:string;
  failUploadFor?:string;
  blobType?:string;
}={}){
  const downloads:string[]=[];
  const uploads:string[]=[];
  const ops:PanoramaVariantRegenOps={
    listExisting:async dir=>{
      expect(dir).toBe(DIR);
      return new Set((opts.existing??[]).filter(p=>p.startsWith(dir+'/')));
    },
    downloadMaster:async path=>{
      downloads.push(path);
      if(path===opts.failDownloadFor)throw new Error('réseau coupé');
      return new Blob(['master'],{type:opts.blobType??'image/jpeg'});
    },
    uploadVariant:async path=>{
      if(path===opts.failUploadFor)throw new Error('envoi refusé');
      uploads.push(path);
    },
  };
  return {ops,downloads,uploads};
}
const noopProgress=()=>{};

describe('régénération des versions légères (orchestration)',()=>{
  beforeEach(()=>{stubBrowser();});
  afterEach(()=>{vi.unstubAllGlobals();});

  it('dérive les trois variantes du maître, aux chemins attendus par le viewer',async()=>{
    const {ops,downloads,uploads}=fakeOps();
    const result=await regeneratePanoramaVariantsForRefs([MASTER_A],ops,noopProgress);
    expect(downloads).toEqual([DIR+'/aaaa1111.jpg']);
    expect(uploads).toEqual([WEB_A,PREVIEW_A,THUMB_A]);
    expect(result).toMatchObject({total:1,created:3,alreadyComplete:0,skipped:0,failures:[]});
  });

  it('le maître n’est jamais envoyé : seuls les chemins de variantes sont écrits',async()=>{
    const {ops,uploads}=fakeOps();
    await regeneratePanoramaVariantsForRefs([MASTER_A,MASTER_B],ops,noopProgress);
    expect(uploads).toEqual([WEB_A,PREVIEW_A,THUMB_A,WEB_B,PREVIEW_B,THUMB_B]);
    expect(uploads).not.toContain(DIR+'/aaaa1111.jpg');
    expect(uploads).not.toContain(DIR+'/bbbb2222.jpg');
  });

  it('idempotence : variantes déjà présentes → ni téléchargement, ni envoi',async()=>{
    const {ops,downloads,uploads}=fakeOps({existing:[WEB_A,PREVIEW_A,THUMB_A]});
    const first=await regeneratePanoramaVariantsForRefs([MASTER_A],ops,noopProgress);
    expect(first).toMatchObject({total:1,created:0,alreadyComplete:1});
    expect(downloads).toEqual([]);
    expect(uploads).toEqual([]);
    // Second passage avec le même inventaire : toujours rien à faire.
    const second=await regeneratePanoramaVariantsForRefs([MASTER_A],ops,noopProgress);
    expect(second).toMatchObject({total:1,created:0,alreadyComplete:1});
    expect(downloads).toEqual([]);
    expect(uploads).toEqual([]);
  });

  it('une seule variante manquante : seule celle-là est fabriquée',async()=>{
    const {ops,downloads,uploads}=fakeOps({existing:[WEB_A,PREVIEW_A]});
    const result=await regeneratePanoramaVariantsForRefs([MASTER_A],ops,noopProgress);
    expect(downloads).toEqual([DIR+'/aaaa1111.jpg']);
    expect(uploads).toEqual([THUMB_A]);
    expect(result).toMatchObject({created:1,alreadyComplete:0});
  });

  it('un panorama en double dans le projet n’est traité qu’une fois',async()=>{
    const {ops,downloads,uploads}=fakeOps();
    const result=await regeneratePanoramaVariantsForRefs([MASTER_A,MASTER_A],ops,noopProgress);
    expect(result.total).toBe(1);
    expect(downloads).toHaveLength(1);
    expect(uploads).toHaveLength(3);
  });

  it('échec partiel : le panorama suivant est traité, l’erreur est rapportée par nom de fichier',async()=>{
    const {ops,uploads}=fakeOps({failDownloadFor:DIR+'/aaaa1111.jpg'});
    const result=await regeneratePanoramaVariantsForRefs([MASTER_A,MASTER_B],ops,noopProgress);
    expect(result.failures).toEqual([{fileName:'aaaa1111.jpg',message:'réseau coupé'}]);
    expect(uploads).toEqual([WEB_B,PREVIEW_B,THUMB_B]);
    expect(result.created).toBe(3);
  });

  it('échec d’envoi d’une variante : rapporté, sans bloquer la suite',async()=>{
    const {ops}=fakeOps({failUploadFor:WEB_A});
    const result=await regeneratePanoramaVariantsForRefs([MASTER_A,MASTER_B],ops,noopProgress);
    expect(result.failures).toHaveLength(1);
    expect(result.failures[0].fileName).toBe('aaaa1111.jpg');
    expect(result.created).toBe(3); // les trois variantes de B
  });

  it('maître non-image (vidéo) : ignoré sans erreur ni envoi',async()=>{
    const {ops,uploads}=fakeOps({blobType:'video/mp4'});
    const result=await regeneratePanoramaVariantsForRefs([MASTER_A],ops,noopProgress);
    expect(result).toMatchObject({skipped:1,created:0,failures:[]});
    expect(uploads).toEqual([]);
  });

  it('les références non-Cloud (data:) sont ignorées',async()=>{
    const {ops,downloads}=fakeOps();
    const result=await regeneratePanoramaVariantsForRefs(['data:image/jpeg;base64,AAAA'],ops,noopProgress);
    expect(result.total).toBe(0);
    expect(downloads).toEqual([]);
  });

  it('progression comptée X/Y émise à chaque panorama, jusqu’au total',async()=>{
    const {ops}=fakeOps();
    const seen:{message:string;counts?:ProgressCounts}[]=[];
    await regeneratePanoramaVariantsForRefs([MASTER_A,MASTER_B],ops,(message,counts)=>seen.push({message,counts}));
    const counted=seen.filter(s=>s.counts);
    expect(counted[0].counts).toEqual({done:0,total:2});
    expect(counted[counted.length-1].counts).toEqual({done:2,total:2});
    expect(counted[counted.length-1].message).toContain('2/2');
  });
});
