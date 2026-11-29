import {describe,expect,it} from 'vitest';
import {allowPanoramaPrefetch,coldPanoramas,panoramaPrefetchBudget} from '../src/panoramaBudget';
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

describe('cold panorama eviction',()=>{
  it('evicts oldest cold items but preserves active and shared items',()=>{
    expect(coldPanoramas(new Map([['old',20],['active',30],['shared',20],['recent',10]]),new Set(['active','shared']),60)).toEqual(['old']);
  });
  it('allows protected media to exceed the soft limit',()=>{
    expect(coldPanoramas(new Map([['active',100],['cold',10]]),new Set(['active']),20)).toEqual(['cold']);
  });
  it('never evicts under budget',()=>{expect(coldPanoramas(new Map([['a',5]]),new Set(),5)).toEqual([]);});
});
