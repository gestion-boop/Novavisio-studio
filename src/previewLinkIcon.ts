import {buildIconSets} from './IconLibrary';
import {addPointGlyph,type PointGlyph} from './pointIconPalette';
import type {Hotspot,StudioProject} from './storage';

export type PreviewLinkIcon={glyph:PointGlyph}|{asset:string};
export function linkIconCatalog(icons:StudioProject['icons']){
  return buildIconSets(icons.filter(i=>!i.id.startsWith('nv-point-mono-v1-'))).flatMap(pack=>{
    const primary=pack.normal??pack.hover??pack.pressed;
    return primary?[{name:pack.name,primary,hover:pack.hover,pressed:pack.pressed}]:[];
  });
}
export function resolvePreviewLinkIcon(project:StudioProject,point:Hotspot,choice:PreviewLinkIcon){
  if('glyph' in choice)return addPointGlyph(project,point,choice.glyph);
  const item=linkIconCatalog(project.icons).find(entry=>entry.primary.id===choice.asset);
  if(!item)throw Error('Cette icône n’est plus disponible dans ce projet.');
  return {point:{...point,iconId:item.primary.id,hoverIconId:item.hover?.id,pressedIconId:item.pressed?.id},icons:project.icons};
}
