import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';

class FakeImage {
  static created:FakeImage[]=[];
  decoding='';
  src='';
  onload:(()=>void)|null=null;
  onerror:(()=>void)|null=null;
  constructor(){FakeImage.created.push(this);}
  removeAttribute(name:string){if(name==='src')this.src='';}
}
const url=(id:number)=>'https://example.invalid/pano-'+id+'.jpg';
beforeEach(()=>{
  vi.resetModules();vi.useFakeTimers();FakeImage.created=[];
  vi.stubGlobal('Image',FakeImage);
  vi.stubGlobal('document',{hidden:false});
  vi.stubGlobal('window',{setTimeout:globalThis.setTimeout});
});
afterEach(()=>{vi.clearAllTimers();vi.useRealTimers();vi.unstubAllGlobals();});
describe('bounded panorama warmup',()=>{
  it('limits concurrent downloads and deduplicates queued and active requests',async()=>{
    const {warmPanoramas}=await import('../src/transitionPrefs');
    warmPanoramas([url(1),url(2),url(3),url(1)]);
    warmPanoramas([url(1),url(3)]);
    expect(FakeImage.created.map(i=>i.src)).toEqual([url(1),url(2)]);
    FakeImage.created[0].onload?.();
    expect(FakeImage.created.map(i=>i.src)).toEqual([url(1),url(2),url(3)]);
    FakeImage.created[1].onload?.();FakeImage.created[2].onload?.();
    warmPanoramas([url(1),url(2),url(3)]);
    expect(FakeImage.created).toHaveLength(3);
  });
  it('releases timed out requests and continues the queue',async()=>{
    const {warmPanoramas}=await import('../src/transitionPrefs');
    warmPanoramas([url(1),url(2),url(3)]);
    vi.advanceTimersByTime(20000);
    expect(FakeImage.created).toHaveLength(3);
    expect(FakeImage.created[0].src).toBe('');
    expect(FakeImage.created[1].src).toBe('');
    expect(FakeImage.created[2].src).toBe(url(3));
  });
  it('never decodes local panoramas at full resolution via Image and does not preload in hidden tabs',async()=>{
    const {warmPanoramas}=await import('../src/transitionPrefs');
    warmPanoramas(['blob:local','data:image/jpeg;base64,AA',undefined]);
    vi.stubGlobal('document',{hidden:true});warmPanoramas([url(1)]);
    expect(FakeImage.created).toHaveLength(0);
  });
  it('bounds the queue to eight requests per initial batch',async()=>{
    const {warmPanoramas}=await import('../src/transitionPrefs');
    warmPanoramas(Array.from({length:20},(_,i)=>url(i)));
    for(let i=0;i<FakeImage.created.length;i++)FakeImage.created[i].onload?.();
    expect(FakeImage.created).toHaveLength(8);
  });
});
