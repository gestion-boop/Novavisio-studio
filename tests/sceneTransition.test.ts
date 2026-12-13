import type {Viewer} from '@photo-sphere-viewer/core';
import {afterEach,describe,expect,it,vi} from 'vitest';
import {applyTransitionToAll,getSceneTransition,resolveSceneTransition,setTransitionMs} from '../src/transitionPrefs';
import {createSceneTransition} from '../src/sceneTransition';

const first={texture:'hall.jpg',position:{yaw:1,pitch:-.5},zoom:37};
const second={texture:'room.jpg',position:{yaw:0,pitch:.1},zoom:50};
function setup(search='?fondu=enchaine',reducedMotion=false){
  const veil={setAttribute:vi.fn(),style:{},isConnected:false,remove:vi.fn()};
  const host={appendChild:vi.fn()} as unknown as HTMLElement;
  vi.stubGlobal('document',{createElement:()=>veil});
  vi.stubGlobal('window',{location:{search},matchMedia:()=>({matches:reducedMotion})});
  const setPanorama=vi.fn().mockResolvedValue(true);
  const viewer={setPanorama,hideError:vi.fn(),needsUpdate:vi.fn()};
  const controller=createSceneTransition(viewer as unknown as Viewer,host);
  return {controller,host,viewer,setPanorama};
}

describe('scene transition preview',()=>{
  afterEach(()=>vi.unstubAllGlobals());
  it('blends directly with no dark overlay and preserves the arrival view',async()=>{
    const {controller,host,setPanorama}=setup();
    const commit=vi.fn();
    await controller.change(first,600,commit,vi.fn());
    expect(setPanorama).toHaveBeenCalledWith(first.texture,{
      showLoader:false,transition:{effect:'fade',rotation:false,speed:600},
      position:first.position,zoom:first.zoom,
    });
    expect(host.appendChild).not.toHaveBeenCalled();
    expect(commit).toHaveBeenCalledOnce();
    expect(controller.pending).toBe(false);
  });
  it('keeps instant transitions instant, including when reduced motion is enabled',async()=>{
    for(const [duration,reduced] of [[0,false],[600,true]] as const){
      const {controller,host,setPanorama}=setup('?fondu=enchaine',reduced);
      await controller.change(first,duration,vi.fn(),vi.fn());
      expect(setPanorama).toHaveBeenCalledWith(first.texture,expect.objectContaining({transition:false}));
      expect(host.appendChild).not.toHaveBeenCalled();
    }
  });
  it('preserves the dark veil when it has been explicitly selected',async()=>{
    const veil={setAttribute:vi.fn(),style:{} as Record<string,string>,isConnected:false,remove:vi.fn(),animate:vi.fn(()=>({cancel:vi.fn(),finished:Promise.resolve()}))};
    const host={appendChild:vi.fn(()=>{veil.isConnected=true;})};
    vi.stubGlobal('document',{createElement:()=>veil});
    vi.stubGlobal('getComputedStyle',()=>({opacity:veil.style.opacity}));
    vi.stubGlobal('window',{location:{search:''}});
    const setPanorama=vi.fn().mockResolvedValue(true);
    const viewer={setPanorama,hideError:vi.fn(),needsUpdate:vi.fn()};
    const controller=createSceneTransition(viewer as unknown as Viewer,host as unknown as HTMLElement);
    await controller.change(first,600,vi.fn(),vi.fn(),'dark');
    expect(host.appendChild).toHaveBeenCalledOnce();
    expect(veil.animate).toHaveBeenCalledTimes(2);
    expect(setPanorama).toHaveBeenCalledWith(first.texture,expect.objectContaining({transition:false}));
  });
  it('does not commit a superseded request',async()=>{
    const {controller,setPanorama}=setup();
    let resolveFirst!:(ok:boolean)=>void;
    setPanorama.mockReturnValueOnce(new Promise<boolean>(resolve=>{resolveFirst=resolve;}));
    const oldCommit=vi.fn(),newCommit=vi.fn();
    const old=controller.change(first,600,oldCommit,vi.fn());
    await controller.change(second,600,newCommit,vi.fn());
    resolveFirst(true);
    await old;
    expect(oldCommit).not.toHaveBeenCalled();
    expect(newCommit).toHaveBeenCalledOnce();
  });
  it('keeps the previous scene on a failed load',async()=>{
    const {controller,viewer,setPanorama}=setup();
    setPanorama.mockRejectedValueOnce(new Error('download failed'));
    const commit=vi.fn(),onError=vi.fn();
    await controller.change(first,600,commit,onError);
    expect(commit).not.toHaveBeenCalled();
    expect(viewer.hideError).toHaveBeenCalledOnce();
    expect(onError).toHaveBeenCalledOnce();
    expect(controller.pending).toBe(false);
  });
});

describe('progressive appearance from a cached reduced preview',()=>{
  afterEach(()=>vi.unstubAllGlobals());
  it('shows the reduced preview first, then swaps in the full resolution in place',async()=>{
    const {cachePanoramaPreview,clearPanoramaPreviews}=await import('../src/panoPreview');
    clearPanoramaPreviews();
    cachePanoramaPreview(second.texture,'blob:preview-room');
    const {controller,setPanorama}=setup();
    const commit=vi.fn();
    await controller.change(second,600,commit,vi.fn());
    expect(setPanorama).toHaveBeenCalledTimes(2);
    expect(setPanorama).toHaveBeenNthCalledWith(1,'blob:preview-room',{
      showLoader:false,transition:{effect:'fade',rotation:false,speed:600},
      position:second.position,zoom:second.zoom,
    });
    expect(setPanorama).toHaveBeenNthCalledWith(2,second.texture,{
      showLoader:false,transition:false,
      position:second.position,zoom:second.zoom,
    });
    expect(commit).toHaveBeenCalledOnce();
    clearPanoramaPreviews();
  });
  it('keeps the preview on screen if the full resolution fails afterwards',async()=>{
    const {cachePanoramaPreview,clearPanoramaPreviews}=await import('../src/panoPreview');
    clearPanoramaPreviews();
    cachePanoramaPreview(second.texture,'blob:preview-room');
    const {controller,setPanorama}=setup();
    setPanorama.mockResolvedValueOnce(true).mockRejectedValueOnce(new Error('full failed'));
    const commit=vi.fn(),onError=vi.fn();
    await controller.change(second,600,commit,onError);
    expect(commit).toHaveBeenCalledOnce();
    expect(onError).not.toHaveBeenCalled();
    clearPanoramaPreviews();
  });
});

describe('project and per-panorama transition settings',()=>{
  afterEach(()=>setTransitionMs());
  it('defaults to image blending and preserves explicitly saved settings, including instant mode',async()=>{
    setTransitionMs(600,'crossfade');
    expect(getSceneTransition({})).toEqual({transitionMs:600,transitionStyle:'crossfade'});
    expect(getSceneTransition({transitionMs:0,transitionStyle:'dark'})).toEqual({transitionMs:0,transitionStyle:'dark'});
    expect(resolveSceneTransition({},{})).toEqual({transitionMs:450,transitionStyle:'crossfade'});
    expect(resolveSceneTransition({}, {transitionMs:240,transitionStyle:'dark'})).toEqual({transitionMs:240,transitionStyle:'dark'});
    const {controller,setPanorama}=setup('');
    const style=getSceneTransition({}).transitionStyle;
    await controller.change(first,600,vi.fn(),vi.fn(),style);
    expect(setPanorama).toHaveBeenLastCalledWith(first.texture,expect.objectContaining({transition:{effect:'fade',rotation:false,speed:600}}));
  });
  it('applies both settings to every scene while preserving points and removing old overrides',()=>{
    const points=[{id:'p',yaw:.1}];
    const project={name:'Hotel',transitionMs:300,scenes:[{id:'one',transitionMs:150,transitionStyle:'dark' as const,points},{id:'two',points:[]}]};
    const updated=applyTransitionToAll(project,{transitionMs:600,transitionStyle:'crossfade'});
    expect(updated).toMatchObject({name:'Hotel',transitionMs:600,transitionStyle:'crossfade'});
    expect(updated.scenes[0].points).toBe(points);
    expect(updated.scenes[1]).toBe(project.scenes[1]);
    expect(resolveSceneTransition(updated.scenes[0],updated)).toEqual({transitionMs:600,transitionStyle:'crossfade'});
    expect(project.scenes[0].transitionMs).toBe(150);
  });
});
