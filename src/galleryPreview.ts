import type {BottomBarItem,StudioProject} from './storage';
import {projectForSpaceExport,type StudioSpace} from './spaces';
import {resolveVrGalleryItem} from './vrMenu';

export function resolveGalleryPreview(project:StudioProject,space:StudioSpace|null,item:BottomBarItem){
  const scoped=projectForSpaceExport(project,space);
  const raw=scoped.bottomBar.find(candidate=>candidate.id===item.id&&candidate.type==='gallery')??item;
  const resolved=resolveVrGalleryItem({...scoped,bottomBar:[raw,...scoped.bottomBar.filter(candidate=>candidate.id!==raw.id)]});
  return {project:scoped,item:resolved};
}
