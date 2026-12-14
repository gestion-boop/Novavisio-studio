/** Budget for speculative compressed panorama blobs, not decoded GPU memory. */
export function panoramaPrefetchBudget(deviceMemory?:number,saveData=false):number{
  if(saveData)return 0;
  if(typeof deviceMemory==='number'&&deviceMemory>0&&deviceMemory<=2)return 48*1024*1024;
  if(typeof deviceMemory==='number'&&deviceMemory>0&&deviceMemory<=4)return 128*1024*1024;
  return 256*1024*1024;
}
export function allowPanoramaPrefetch(bytes:number,budget:number,explicitPreview:boolean):boolean{
  return explicitPreview||bytes<budget;
}

/**
 * Oldest first, excluding active and shared references. Budget is compressed bytes.
 * Speculative panoramas (never displayed) are evicted before visited ones, so
 * going back to a room already seen never re-downloads it while speculation
 * still occupies the budget; visited rooms are only evicted once nothing
 * speculative remains.
 */
export function coldPanoramas(entries:ReadonlyMap<string,number>,protectedRefs:ReadonlySet<string>,budget:number,visitedRefs?:ReadonlySet<string>):string[]{
  let total=0;for(const size of entries.values())total+=size;
  if(total<=budget)return [];
  const candidates=[...entries.keys()].filter(ref=>!protectedRefs.has(ref));
  const speculative=candidates.filter(ref=>!visitedRefs?.has(ref));
  const visited=candidates.filter(ref=>visitedRefs?.has(ref));
  const evicted:string[]=[];
  for(const ref of [...speculative,...visited]){
    if(total<=budget)break;
    evicted.push(ref);total-=entries.get(ref)??0;
  }
  return evicted;
}
