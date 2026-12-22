/** Ephemeral, content-keyed hand-over from the read-only Cloud opening screen
 * to the editor rail. These are never written into the project or the Cloud. */
const thumbs=new Map<string,string>();
const MAX=5;
export function cacheOpeningThumb(source:string,thumb:string){
  if(!source.startsWith('data:image/')||!thumb.startsWith('data:image/')||thumb.length>400_000)return;
  thumbs.delete(source);thumbs.set(source,thumb);
  while(thumbs.size>MAX)thumbs.delete(thumbs.keys().next().value!);
}
export function getOpeningThumb(source:string){return thumbs.get(source);}
export function clearOpeningThumbs(){thumbs.clear();}
