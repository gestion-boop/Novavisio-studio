import {getFloorPlans,uid,withFloorPlans,type StudioProject,type GalleryItem} from './storage';
import {projectForSpaceExport,plansInSpace,spaceEntrySceneId,type StudioSpace} from './spaces';

/**
 * Create a separate editable visit. A normal Studio space is a view of the
 * master project, so making another space here would keep edits to its points
 * or bottom bar linked to the original and could add scenes to the public tour.
 */
export function duplicateSpaceAsVisit(project:StudioProject,space:StudioSpace,name:string,makeId=uid):StudioProject{
  const title=name.trim().slice(0,150);
  if(!title)throw new Error('Donne un nom à la copie.');
  const scoped=projectForSpaceExport(project,space);
  if(!scoped.scenes.length)throw new Error('Cet espace ne contient aucun panorama à dupliquer.');
  const sourceIds=new Set(scoped.scenes.map(s=>s.id));
  const map=new Map(scoped.scenes.map(scene=>[scene.id,makeId()]));
  const barIds=new Map(scoped.bottomBar.map(item=>[item.id,makeId()]));
  const entry=spaceEntrySceneId(project,space);
  const localBackground=(bg?:string)=>{
    if(bg?.startsWith('scene:')){const found=map.get(bg.slice(6));return found?'scene:'+found:undefined;}
    if(bg==='space:'+space.id&&entry&&map.has(entry))return 'scene:'+map.get(entry);
    return undefined;
  };
  const mapGallery=(entries?:GalleryItem[],gallerySpaceIds?:string[]):GalleryItem[]|undefined=>{
    if(!entries?.length&&!gallerySpaceIds?.includes(space.id))return undefined;
    const valid=(entries??[]).flatMap(g=>map.has(g.sceneId)?[{...g,sceneId:map.get(g.sceneId)!}]:[]);
    if(gallerySpaceIds?.includes(space.id)&&entry&&map.has(entry)&&!valid.some(g=>g.sceneId===map.get(entry)))valid.push({sceneId:map.get(entry)!,label:space.name});
    return valid.length?valid:undefined;
  };
  const scenes=scoped.scenes.map(scene=>{
    const fromProject=project.scenes.find(s=>s.id===scene.id)!;
    const nightSource=fromProject.nightSourceSceneId;
    const localNight=nightSource&&sourceIds.has(nightSource)?map.get(nightSource):undefined;
    return {
      ...scene,id:map.get(scene.id)!,
      // Preserve direct texture and angular settings; retain an editable
      // scene reference if the paired panorama is part of the new visit.
      nightDataUrl:localNight?fromProject.nightDataUrl:scene.nightDataUrl,
      nightSourceSceneId:localNight,
      hotspots:scene.hotspots.map(h=>({
        ...h,id:makeId(),target:h.type==='navigation'?(map.get(h.target)??''):h.target,
        targetSpaceId:undefined,gallerySpaceIds:undefined,gallery:mapGallery(h.gallery,h.gallerySpaceIds),
        galleryBackground:localBackground(h.galleryBackground),
        galleryBackgroundImage:h.galleryBackgroundImage??(h.galleryBackground==='space:'+space.id?space.coverDataUrl:undefined),
      })),
    };
  });
  const sceneOrder=new Map([...space.sceneIds].map((id,i)=>[map.get(id),i]));
  const explicitHome=space.homeSceneId&&project.scenes.some(s=>s.id===space.homeSceneId&&!s.excluded&&sourceIds.has(s.id))?space.homeSceneId:undefined;
  const entryId=explicitHome?map.get(explicitHome):entry?map.get(entry):undefined;
  scenes.sort((a,b)=>a===b?0:a.id===entryId?-1:b.id===entryId?1:(sceneOrder.get(a.id)??0)-(sceneOrder.get(b.id)??0));
  const assignedPlans=plansInSpace(project,space);
  const sourcePlans=assignedPlans.length?assignedPlans:getFloorPlans(project).filter(plan=>!plan.spaceId&&plan.points.some(pt=>map.has(pt.sceneId)));
  const plans=sourcePlans.map(plan=>({...plan,spaceId:undefined,id:makeId(),points:plan.points.flatMap(point=>map.has(point.sceneId)?[{...point,sceneId:map.get(point.sceneId)!}]:[])}));
  const bottomBar=scoped.bottomBar.map(item=>{
    const original=project.bottomBar.find(i=>i.id===item.id)??item;
    return {...item,id:barIds.get(item.id)!,
      target:item.type==='navigation'?(map.get(item.target)??''):item.target,photos:item.photos?.filter(photo=>photo.spaceId===undefined||photo.spaceId===space.id).map(photo=>({...photo,spaceId:undefined})),gallery:mapGallery(original.gallery,original.gallerySpaceIds),
      galleryBackground:localBackground(original.galleryBackground),
      galleryBackgroundImage:item.galleryBackgroundImage??(original.galleryBackground==='space:'+space.id?space.coverDataUrl:undefined),
    };
  });
  const mediaLibrary=project.mediaLibrary?.filter(media=>media.spaceId===space.id).map(media=>({...media,id:makeId(),spaceId:undefined}));
  const mapVr=(items:string[])=>items.map(id=>id.startsWith('bar:')?(barIds.has(id.slice(4))?'bar:'+barIds.get(id.slice(4)):''):id);
  const copied=withFloorPlans({
    ...scoped,name:title,scenes,bottomBar,mediaLibrary,updatedAt:new Date().toISOString(),
    preparationComplete:true,ignoredChecks:undefined,comments:undefined,clientProfile:undefined,
    interestCategory:undefined,interestInfo:undefined,interestPoints:undefined,
    buttonSets:project.buttonSets,defaultNavigationIcon:project.defaultNavigationIcon,
    defaultPhotoIcon:project.defaultPhotoIcon,defaultVideoIcon:project.defaultVideoIcon,
    defaultMusicTrackId:scoped.audioTracks.some(t=>t.id===project.defaultMusicTrackId)?project.defaultMusicTrackId:undefined,
    vrMenu:scoped.vrMenu?{...scoped.vrMenu,left:mapVr(scoped.vrMenu.left),right:mapVr(scoped.vrMenu.right)}:undefined,
  },plans);
  return structuredClone(copied);
}
