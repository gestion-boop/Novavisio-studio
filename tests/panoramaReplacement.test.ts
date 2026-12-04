import {describe,expect,it} from 'vitest';
import {matchPanoramaReplacements,keepSceneSettings} from '../src/panoramaReplacement';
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
