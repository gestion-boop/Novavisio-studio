import {describe,it,expect} from 'vitest';
import {ARTISAN_STYLES,STAGING_STYLES,hydrateStagingViews,readyStagingTexture,stagingStyles,stagingTextureFor,type StagingViews} from './staging';

describe('public staging materialization',()=>{
  const refs=Object.fromEntries([...STAGING_STYLES,...ARTISAN_STYLES].map(id=>[id,'nvmedia:'+id])) as StagingViews;
  it('hydrates both style sets and keeps unloaded known slots selectable',()=>{
    const loaded=new Map([['nvmedia:scandinavian','blob:legacy'],['nvmedia:cosy','blob:cosy'],['nvmedia:artisan-industrial','blob:industrial']]);
    const views=hydrateStagingViews(refs,v=>v?loaded.get(v):undefined);
    expect(stagingStyles(views)).toEqual(STAGING_STYLES);
    expect(stagingStyles(views,true)).toEqual(ARTISAN_STYLES);
    expect(views).toMatchObject({scandinavian:'blob:legacy',cosy:'blob:cosy','artisan-industrial':'blob:industrial',vintage:'',contemporary:''});
    expect(readyStagingTexture(refs.vintage)).toBeUndefined();
  });
  it('changes four styles only in Après and leaves legacy behavior as before',()=>{
    const scene={dataUrl:'blob:before',stagingMode:'after' as const};
    const styles=hydrateStagingViews(refs,v=>v?.replace('nvmedia:','blob:'));
    for(const id of ARTISAN_STYLES){
      expect(stagingTextureFor(scene,true,'blob:after',styles[id])).toBe(styles[id]);
      expect(stagingTextureFor(scene,false,'blob:after',styles[id])).toBe('blob:before');
    }
    expect(stagingTextureFor(scene,true,'blob:after',refs.vintage)).toBe('blob:after');
    expect(stagingTextureFor({dataUrl:'day'},false,'night','blob:legacy')).toBe('blob:legacy');
    expect(stagingTextureFor({dataUrl:'day'},true,'night','blob:legacy')).toBe('night');
  });
});
