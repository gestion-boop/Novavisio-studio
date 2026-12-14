import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';

const BIG = 'data:image/jpeg;base64,' + 'A'.repeat(5000);

function stubBrowser(opts:{width?:number;blobSize?:number}={}){
  const width = opts.width ?? 8192;
  const blobSize = opts.blobSize ?? 25_000_000;
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok:true, blob: async () => ({ size: blobSize }) })));
  vi.stubGlobal('createImageBitmap', vi.fn(async () => ({ width, height: width/2, close: vi.fn() })));
  const canvas = {
    width:0, height:0,
    getContext: () => ({ drawImage: vi.fn() }),
    toBlob: (cb:(b:{size:number}|null)=>void) => cb({ size: 400_000 }),
  };
  vi.stubGlobal('document', { createElement: () => canvas, hidden:false });
  let n = 0;
  const RealURL = URL;
  const revoke = vi.fn();
  const FakeURL = Object.assign(
    function (url:string|URL, base?:string) { return new RealURL(url as string, base); },
    { createObjectURL: () => 'blob:preview-' + (++n), revokeObjectURL: revoke },
  );
  vi.stubGlobal('URL', FakeURL);
  return { revoke };
}

beforeEach(()=>{ vi.resetModules(); });
afterEach(()=>{ vi.unstubAllGlobals(); });

describe('panorama preview (apparition rapide)', ()=>{
  it('génère un aperçu réduit pour un gros panorama et le sert depuis le cache', async ()=>{
    stubBrowser();
    const {ensurePanoramaPreview,getCachedPanoramaPreview,PANORAMA_PREVIEW_WIDTH} = await import('../src/panoPreview');
    expect(PANORAMA_PREVIEW_WIDTH).toBe(2048);
    expect(getCachedPanoramaPreview(BIG)).toBeUndefined();
    const url = await ensurePanoramaPreview(BIG);
    expect(url).toBe('blob:preview-1');
    expect(getCachedPanoramaPreview(BIG)).toBe('blob:preview-1');
    // Deuxième demande : aucun nouveau décodage.
    await ensurePanoramaPreview(BIG);
    expect(vi.mocked(fetch).mock.calls.length).toBe(1);
  });

  it('conserve les 2048 pixels déjà redimensionnés au décodage par Chromium',async()=>{
    stubBrowser({width:2048});
    const {ensurePanoramaPreview}=await import('../src/panoPreview');
    expect(await ensurePanoramaPreview(BIG)).toBe('blob:preview-1');
  });

  it('ne génère rien pour un panorama déjà léger ou déjà pas trop grand', async ()=>{
    stubBrowser({ blobSize: 500_000 });
    const light = await import('../src/panoPreview');
    expect(await light.ensurePanoramaPreview(BIG)).toBeUndefined();

    vi.resetModules(); stubBrowser({ width: 1600 });
    const small = await import('../src/panoPreview');
    expect(await small.ensurePanoramaPreview(BIG)).toBeUndefined();
    expect(small.getCachedPanoramaPreview(BIG)).toBeUndefined();
  });

  it('borne le cache (LRU) et révoque les aperçus évincés', async ()=>{
    const {revoke} = stubBrowser();
    const {ensurePanoramaPreview,getCachedPanoramaPreview} = await import('../src/panoPreview');
    const urls: string[] = [];
    for (let i = 0; i < 7; i++) {
      const src = 'data:image/jpeg;base64,' + String(i) + 'B'.repeat(5000);
      urls.push((await ensurePanoramaPreview(src))!);
    }
    // 5 aperçus maximum gardés : les deux premiers ont été évincés et révoqués.
    expect(revoke.mock.calls.length).toBeGreaterThanOrEqual(2);
    expect(getCachedPanoramaPreview('data:image/jpeg;base64,0' + 'B'.repeat(5000))).toBeUndefined();
    expect(getCachedPanoramaPreview('data:image/jpeg;base64,6' + 'B'.repeat(5000))).toBe(urls[6]);
  });

  it('ignore les sources non prises en charge sans appeler fetch', async ()=>{
    stubBrowser();
    const {ensurePanoramaPreview} = await import('../src/panoPreview');
    expect(await ensurePanoramaPreview('hall.jpg')).toBeUndefined();
    expect(vi.mocked(fetch).mock.calls.length).toBe(0);
  });
});
