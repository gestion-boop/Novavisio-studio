import alley from './assets/figurotta-tipi/tipi-1.webp';
import inside from './assets/figurotta-tipi/tipi-2.webp';
import outside from './assets/figurotta-tipi/tipi-3.webp';
import path from './assets/figurotta-tipi/tipi-4.webp';

const THUMBS:Readonly<Record<string,string>>=Object.freeze({
  'f756b4cd-51fc-4106-8299-d28dca59d1d9':alley,
  '71cc6a39-a298-4207-8db7-f5b4e09fb341':inside,
  '1a54db92-b7f9-4e69-b109-e0cd3d89b999':outside,
  '6d961b9e-e999-46ca-beb3-567253807e8a':path,
});

/** Apply only to the 4-view Tipi tour, never the main camping tour. */
export function tipiPanoramaThumbs(scenes:readonly {id:string}[]|undefined):Readonly<Record<string,string>>|undefined{
  if(!scenes||scenes.length!==4||new Set(scenes.map(({id})=>id)).size!==4)return undefined;
  return scenes.every(({id})=>Object.prototype.hasOwnProperty.call(THUMBS,id))?THUMBS:undefined;
}
