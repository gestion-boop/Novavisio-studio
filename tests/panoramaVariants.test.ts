import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {
  choosePanoramaTarget,makePanoramaVariant,panoramaVariantOf,
  PANORAMA_STORED_PREVIEW_WIDTH,PANORAMA_WEB_WIDTH,
} from '../src/panoVariants';

const MASTER='nvmedia:uid-1/projet-1/abcdef0123456789.jpg';

describe('variantes panorama : chemins déduits du maître',()=>{
  it('insère le suffixe de la variante avant l’extension',()=>{
    expect(PANORAMA_WEB_WIDTH).toBe(4096);
    expect(PANORAMA_STORED_PREVIEW_WIDTH).toBe(2048);
    expect(panoramaVariantOf(MASTER,'web')).toBe('nvmedia:uid-1/projet-1/abcdef0123456789.web4096.jpg');
    expect(panoramaVariantOf(MASTER,'preview')).toBe('nvmedia:uid-1/projet-1/abcdef0123456789.preview2048.jpg');
    // Même déduction sur le chemin de stockage (sans le préfixe de référence).
    expect(panoramaVariantOf('uid-1/projet-1/abcdef0123456789.png','web')).toBe('uid-1/projet-1/abcdef0123456789.web4096.png');
  });
  it('renvoie undefined sans extension exploitable',()=>{
    expect(panoramaVariantOf('nvmedia:uid-1/projet-1/sansextension','web')).toBeUndefined();
  });
});

describe('choix de la référence à télécharger (web vs VR)',()=>{
  it('le viewer web charge la variante 4096 par défaut',()=>{
    expect(choosePanoramaTarget(MASTER,'web',false)).toBe('nvmedia:uid-1/projet-1/abcdef0123456789.web4096.jpg');
  });
  it('le mode VR charge toujours le maître pleine résolution',()=>{
    expect(choosePanoramaTarget(MASTER,'master',false)).toBe(MASTER);
  });
  it('variante web connue absente (projet ancien) : repli sur le maître, sans erreur',()=>{
    expect(choosePanoramaTarget(MASTER,'web',true)).toBe(MASTER);
  });
  it('chemin non déductible : repli sur le maître',()=>{
    expect(choosePanoramaTarget('nvmedia:uid-1/projet-1/sansextension','web',false)).toBe('nvmedia:uid-1/projet-1/sansextension');
  });
});

function stubBrowser(opts:{width?:number}={}){
  const width=opts.width??8192;
  vi.stubGlobal('createImageBitmap',vi.fn(async()=>({width,height:width/2,close:vi.fn()})));
  const canvas={
    width:0,height:0,
    getContext:()=>({drawImage:vi.fn()}),
    toBlob:(cb:(b:{size:number,type:string}|null)=>void)=>cb({size:1234,type:'image/jpeg'}),
  };
  vi.stubGlobal('document',{createElement:()=>canvas,hidden:false});
  return canvas;
}

describe('fabrication des variantes à l’envoi',()=>{
  beforeEach(()=>{vi.resetModules();});
  afterEach(()=>{vi.unstubAllGlobals();});
  it('réduit un maître 8192 à la largeur cible, en gardant les proportions',async()=>{
    const canvas=stubBrowser();
    const out=await makePanoramaVariant(new Blob(['x'],{type:'image/jpeg'}),4096,0.88);
    expect(out).toEqual({size:1234,type:'image/jpeg'});
    expect(canvas.width).toBe(4096);
    expect(canvas.height).toBe(2048);
  });
  it('ne fabrique rien si la source n’est pas plus large que la cible',async()=>{
    stubBrowser({width:3000});
    expect(await makePanoramaVariant(new Blob(['x'],{type:'image/jpeg'}),4096,0.88)).toBeNull();
  });
  it('ignore les fichiers non-image (vidéo prise pour un panorama)',async()=>{
    stubBrowser();
    expect(await makePanoramaVariant(new Blob(['x'],{type:'video/mp4'}),4096,0.88)).toBeNull();
  });
});

describe('branchement des variantes (upload et viewer public)',()=>{
  const read=(name:string)=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8');
  it('l’envoi Cloud génère les variantes pour les panoramas et les panoramas remplacés',()=>{
    const cloud=read('cloud.ts');
    expect(cloud).toContain('uploadPanoramaVariants');
    expect(cloud).toContain("if(slot.kind==='panorama')await uploadPanoramaVariants(db,path,blob);");
    expect(cloud).toContain('await uploadPanoramaVariants(db,path,file);');
  });
  it('le viewer public affiche l’aperçu stocké puis la variante web, avec repli maître',()=>{
    const share=read('share.tsx');
    expect(share).toContain("panoramaVariantOf(ref,'preview')");
    expect(share).toContain('choosePanoramaTarget(ref,qualityMode.current,webVariantFailed.current.has(ref))');
    expect(share).toContain("installPanorama(ref,preview,'preview')");
    // Le maître n’est téléchargé qu’en repli ou en mode VR : jamais d’erreur si la variante manque.
    expect(share).toContain('webVariantFailed.current.add(ref)');
  });
  it('le viewer public passe en qualité maître à l’entrée en VR et revient au web à la sortie',()=>{
    const share=read('share.tsx');
    expect(share).toContain("window.addEventListener('nv-vr-enter',enter)");
    expect(share).toContain("window.addEventListener('nv-vr-exit',exit)");
    const tour=read('tour.tsx');
    expect(tour).toContain("window.dispatchEvent(new CustomEvent('nv-vr-enter'))");
    expect(tour).toContain("window.dispatchEvent(new CustomEvent('nv-vr-exit'))");
  });
  it('les pièces visitées sont protégées de l’éviction dans le viewer public',()=>{
    const share=read('share.tsx');
    expect(share).toContain('visitedPanoRefs.current');
    expect(share).toContain('coldPanoramas(panoramaSizes.current,protectedRefs,Math.max(48*1024*1024,budget.current),visitedPanoRefs.current)');
  });
});
