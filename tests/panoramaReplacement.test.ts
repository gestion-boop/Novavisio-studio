import {afterEach,describe,expect,it,vi} from 'vitest';
import {assertReplacementPhoto,validateReplacementBatch,matchPanoramaReplacements,keepSceneSettings} from '../src/panoramaReplacement';
const scenes=[{id:'one',name:'PAN003',dataUrl:'old',hotspots:[{yaw:.7,pitch:-.5,target:'two'}],musicTrackId:'music'},{id:'two',name:'PAN004',dataUrl:'keep',hotspots:[]}];
describe('panorama photo replacement',()=>{
  it('only changes the selected daytime media reference',()=>{
    const [item]=matchPanoramaReplacements(scenes,['PAN003.JPG']);
    const next=keepSceneSettings(scenes,new Map([[item.id,'new']]));
    expect(next[0]).toEqual({...scenes[0],dataUrl:'new'});
    expect(next[0].hotspots).toBe(scenes[0].hotspots);
    expect(next[1]).toBe(scenes[1]);
    expect(scenes[0].dataUrl).toBe('old');
  });
  it('refuses missing, ambiguous or multiply supplied names',()=>{
    expect(()=>matchPanoramaReplacements(scenes,['pan003.jpg'])).toThrow('exactement');
    expect(()=>matchPanoramaReplacements([...scenes,{...scenes[0],id:'other'}],['PAN003.jpg'])).toThrow('plusieurs');
    expect(()=>matchPanoramaReplacements(scenes,['PAN003.jpg','PAN003.png'])).toThrow('déjà');
  });
});

describe('panorama photo size',()=>{
  const MiB=1024*1024;
  const jpeg=(size:number):File=>({name:'PAN003.jpg',type:'image/jpeg',size} as File);
  afterEach(()=>vi.unstubAllGlobals());
  it('accepts 360° JPEGs larger than 8 Mo and up to exactly 25 Mo',async()=>{
    const close=vi.fn();
    vi.stubGlobal('createImageBitmap',vi.fn().mockResolvedValue({width:8192,height:4096,close}));
    await expect(assertReplacementPhoto(jpeg(12*MiB))).resolves.toBeUndefined();
    await expect(assertReplacementPhoto(jpeg(25*MiB))).resolves.toBeUndefined();
    expect(close).toHaveBeenCalledTimes(2);
  });
  it('rejects files larger than 25 Mo before decoding',async()=>{
    const decode=vi.fn();
    vi.stubGlobal('createImageBitmap',decode);
    await expect(assertReplacementPhoto(jpeg(25*MiB+1))).rejects.toThrow('25 Mo maximum');
    expect(decode).not.toHaveBeenCalled();
  });
  it('still rejects a high-resolution image that is not 2:1',async()=>{
    const close=vi.fn();
    vi.stubGlobal('createImageBitmap',vi.fn().mockResolvedValue({width:6000,height:4000,close}));
    await expect(assertReplacementPhoto(jpeg(12*MiB))).rejects.toThrow('2:1');
    expect(close).toHaveBeenCalledOnce();
  });
});

describe('panorama batch memory',()=>{
  const jpeg=(name:string,size:number):File=>({name,type:'image/jpeg',size} as File);
  afterEach(()=>vi.unstubAllGlobals());
  it('only starts each decode after the previous bitmap closes',async()=>{
    const order:string[]=[];
    const report=vi.fn();
    vi.stubGlobal('createImageBitmap',vi.fn(async (file:File)=>{
      order.push('decode '+file.name);
      return {width:8192,height:4096,close:()=>{order.push('close '+file.name);}};
    }));
    await validateReplacementBatch([jpeg('PAN001.jpg',24e6),jpeg('PAN002.jpg',21.4e6)],report);
    expect(order).toEqual(['decode PAN001.jpg','close PAN001.jpg','decode PAN002.jpg','close PAN002.jpg']);
    expect(report.mock.calls).toEqual([[1,2],[2,2]]);
  });
  it('rejects a batch with an oversized file before decoding anything',async()=>{
    const decode=vi.fn();
    vi.stubGlobal('createImageBitmap',decode);
    await expect(validateReplacementBatch([jpeg('PAN001.jpg',12e6),jpeg('PAN002.jpg',26*1024*1024)])).rejects.toThrow('PAN002.jpg');
    expect(decode).not.toHaveBeenCalled();
  });
});
