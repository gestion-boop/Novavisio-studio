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
