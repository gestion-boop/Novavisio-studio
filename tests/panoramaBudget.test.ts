import {describe,expect,it} from 'vitest';
import {allowPanoramaPrefetch,coldPanoramas,panoramaPrefetchBudget} from '../src/panoramaBudget';
describe('adaptive speculative panorama budget',()=>{
  it('adapts to device memory',()=>{
    expect(panoramaPrefetchBudget(2)).toBe(48*1024*1024);
    expect(panoramaPrefetchBudget(4)).toBe(128*1024*1024);
    expect(panoramaPrefetchBudget()).toBe(256*1024*1024);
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

describe('visited panorama eviction order',()=>{
  it('evicts speculative panoramas before visited ones, even if visited are older',()=>{
    const entries=new Map([['visited-old',20],['speculative',20],['current',10]]);
    expect(coldPanoramas(entries,new Set(['current']),30,new Set(['visited-old']))).toEqual(['speculative']);
  });
  it('keeps every visited panorama while speculation can still free the budget',()=>{
    const entries=new Map([['visited-1',15],['visited-2',15],['spec-1',15],['spec-2',15]]);
    expect(coldPanoramas(entries,new Set(),30,new Set(['visited-1','visited-2']))).toEqual(['spec-1','spec-2']);
  });
  it('evicts visited panoramas only when no speculative candidate remains',()=>{
    const entries=new Map([['visited-1',20],['visited-2',20],['spec-1',10]]);
    expect(coldPanoramas(entries,new Set(),25,new Set(['visited-1','visited-2']))).toEqual(['spec-1','visited-1']);
  });
  it('without a visited set, eviction stays oldest-first as before',()=>{
    const entries=new Map([['a',20],['b',20],['c',20]]);
    expect(coldPanoramas(entries,new Set(),25)).toEqual(['a','b']);
  });
});
