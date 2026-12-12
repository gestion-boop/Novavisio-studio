import {describe,expect,it} from 'vitest';
import {sphereMotion,spherePreviewMotion} from '../src/sphereMotion';
describe('sphere guidance',()=>{
  it('keeps disabled effects off',()=>{expect(sphereMotion(200,'a',0,0)).toMatchObject({grow:1,pull:0,rippleAlpha:0});});
  it('keeps a visible fixed halo and no bounce in reduced motion',()=>{
    const reduced=sphereMotion(200,'a',45,38,true);
    expect(reduced).toEqual(sphereMotion(1200,'a',45,38,true));
    expect(reduced).toMatchObject({grow:1,pull:0,rippleSize:1.13});
    expect(reduced.rippleAlpha).toBeGreaterThan(.4);
  });
  it('plays a subtle but measurable rebounding cycle and leaves the halo visible',()=>{
    const frames=Array.from({length:80},(_,i)=>sphereMotion(i*50,'a',45,38));
    expect(Math.max(...frames.map(x=>x.grow))).toBeGreaterThan(1.04);
    expect(Math.min(...frames.map(x=>x.grow))).toBeLessThan(.96);
    expect(Math.min(...frames.map(x=>x.rippleAlpha))).toBeGreaterThan(.4);
  });
  it('replays on demand and retains the halo at rest',()=>{
    expect(spherePreviewMotion(290,50,50).grow).toBeGreaterThan(1.05);
    expect(spherePreviewMotion(1800,50,50)).toMatchObject({grow:1,pull:0,rippleSize:1.13});
    expect(spherePreviewMotion(1800,50,50).rippleAlpha).toBeGreaterThan(.4);
  });
});
