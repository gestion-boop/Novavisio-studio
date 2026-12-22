import {describe,it,expect} from 'vitest';
import {PREVIEW_SCENE_MIME,readPreviewSceneDrag,isPreviewPick} from '../src/devicePreview';
const drag=(request:string,targetId:unknown,types=[PREVIEW_SCENE_MIME])=>({types,getData:()=>JSON.stringify({request,targetId})}) as unknown as DataTransfer;
describe('Studio panorama drag',()=>{
  it('only accepts its own drag session and a valid target identifier',()=>{
    expect(readPreviewSceneDrag(drag('current','scene2'),'current')).toBe('scene2');
    expect(readPreviewSceneDrag(drag('other','scene2'),'current')).toBeUndefined();
    expect(readPreviewSceneDrag(drag('current','scene2',['text/plain']),'current')).toBeUndefined();
    expect(readPreviewSceneDrag(drag('current',7),'current')).toBeUndefined();
    expect(readPreviewSceneDrag(drag('current',''),'current')).toBeUndefined();
  });
  it('preserves pick validation for drop positions and reject invalid target metadata',()=>{
    const pick={request:'r',sceneId:'1',yaw:.1,pitch:.2,night:false,targetId:'2'};
    expect(isPreviewPick(pick)).toBe(true);
    expect(isPreviewPick({...pick,targetId:7})).toBe(false);
    expect(isPreviewPick({...pick,pitch:Math.PI})).toBe(false);
  });
});
