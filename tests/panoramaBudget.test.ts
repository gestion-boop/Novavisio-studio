import {describe,expect,it} from 'vitest';
import {allowPanoramaPrefetch,panoramaPrefetchBudget} from '../src/panoramaBudget';
describe('adaptive speculative panorama budget',()=>{
  it('adapts to device memory',()=>{
    expect(panoramaPrefetchBudget(2)).toBe(24*1024*1024);
    expect(panoramaPrefetchBudget(4)).toBe(64*1024*1024);
    expect(panoramaPrefetchBudget()).toBe(128*1024*1024);
  });
  it('honours data saver',()=>{expect(panoramaPrefetchBudget(8,true)).toBe(0);});
  it('stops speculation at the budget while preserving explicit previews',()=>{
    expect(allowPanoramaPrefetch(10,10,false)).toBe(false);
    expect(allowPanoramaPrefetch(9,10,false)).toBe(true);
    expect(allowPanoramaPrefetch(20,10,true)).toBe(true);
  });
});
