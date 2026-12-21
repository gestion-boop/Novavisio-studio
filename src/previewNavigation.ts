import type {Hotspot, Scene} from './storage';

const isSphere=(p:Hotspot)=>p.type==='navigation'&&p.sphere===true;

/** Existing snapshots carry no cross-scene placement dates. Prefer the ordered
 * points in the source; otherwise use the other scenes in their stored order.
 * During a Studio session the latest sphere actually placed here takes priority. */
export function lastPreviewSphere(scenes:readonly Scene[],sourceId:string,lastId?:string):Hotspot|undefined{
  const placed=lastId?scenes.flatMap(sc=>sc.hotspots).find(p=>p.id===lastId&&isSphere(p)):undefined;
  if(placed)return placed;
  const source=scenes.find(s=>s.id===sourceId);
  const local=source?.hotspots.filter(isSphere).slice(-1)[0];
  if(local)return local;
  for(let i=scenes.length-1;i>=0;i--){
    const point=scenes[i].hotspots.filter(isSphere).slice(-1)[0];
    if(point)return point;
  }
}

export function previewSphereStyle(previous?:Hotspot){
  if(!previous)return {sphere:true as const};
  const {iconSize,sphereRimColor,sphereThemeColor,sphereFillColor,sphereAccentColor,sphereRimIntensity,sphereZoom,sphereBounce,sphereRipple,interactiveEffect}=previous;
  return {sphere:true as const,iconSize,sphereRimColor,sphereThemeColor,sphereFillColor,sphereAccentColor,sphereRimIntensity,
    sphereZoom,sphereBounce,sphereRipple,interactiveEffect};
}
