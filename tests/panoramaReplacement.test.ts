import {afterEach,describe,expect,it,vi} from 'vitest';
import {assertReplacementPhoto,matchPanoramaReplacements,keepSceneSettings} from '../src/panoramaReplacement';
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
  it('accepts 360° JPEGs larger than 8 Mo and up to exactly 40 Mo',async()=>{
    const close=vi.fn();
    vi.stubGlobal('createImageBitmap',vi.fn().mockResolvedValue({width:8192,height:4096,close}));
    await expect(assertReplacementPhoto(jpeg(12*MiB))).resolves.toBeUndefined();
    await expect(assertReplacementPhoto(jpeg(40*MiB))).resolves.toBeUndefined();
    expect(close).toHaveBeenCalledTimes(2);
  });
  it('rejects files larger than 40 Mo before decoding',async()=>{
    const decode=vi.fn();
    vi.stubGlobal('createImageBitmap',decode);
    await expect(assertReplacementPhoto(jpeg(40*MiB+1))).rejects.toThrow('40 Mo maximum');
    expect(decode).not.toHaveBeenCalled();
  });
  it('still rejects a high-resolution image that is not 2:1',async()=>{
    const close=vi.fn();
    vi.stubGlobal('createImageBitmap',vi.fn().mockResolvedValue({width:6000,height:4000,close}));
    await expect(assertReplacementPhoto(jpeg(12*MiB))).rejects.toThrow('2:1');
    expect(close).toHaveBeenCalledOnce();
  });
});
