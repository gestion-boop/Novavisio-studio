/** Budget for speculative compressed panorama blobs, not decoded GPU memory. */
export function panoramaPrefetchBudget(deviceMemory?:number,saveData=false):number{
  if(saveData)return 0;
  if(typeof deviceMemory==='number'&&deviceMemory>0&&deviceMemory<=2)return 24*1024*1024;
  if(typeof deviceMemory==='number'&&deviceMemory>0&&deviceMemory<=4)return 64*1024*1024;
  return 128*1024*1024;
}
export function allowPanoramaPrefetch(bytes:number,budget:number,explicitPreview:boolean):boolean{
  return explicitPreview||bytes<budget;
}

/** Oldest first, excluding active and shared references. Budget is compressed bytes. */
export function coldPanoramas(entries:ReadonlyMap<string,number>,protectedRefs:ReadonlySet<string>,budget:number):string[]{
  let total=0;for(const size of entries.values())total+=size;
  const evicted:string[]=[];
  for(const [ref,size] of entries){
    if(total<=budget)break;
    if(protectedRefs.has(ref))continue;
    evicted.push(ref);total-=size;
  }
  return evicted;
}
