import {getFloorPlans,withFloorPlans,type StudioProject,type Scene,type BottomBarItem,type FloorPlan,type Hotspot} from './storage';
import type {CloudLink} from './cloud';
import {resolveVrPhotosItem} from './vrMenu';
import {settingsAtTopLeft} from './settingsButton';

export type StudioSpace={id:string;name:string;sceneIds:string[];/** Panorama d'entrée choisi par l'utilisateur ; absent (ou devenu invalide) = premier panorama de l'espace. */entrySceneId?:string;homeSceneId?:string;coverDataUrl?:string;showRoomName?:boolean;showRoomNameVr?:boolean;barUrls?:Record<string,string>};
/** Plans visibles dans le contexte ouvert : les anciens plans non rattachés
 * restent dans le projet principal, sans se mélanger aux plans des espaces. */
export function plansInSpace(project:StudioProject,space:StudioSpace|null):FloorPlan[]{
  return getFloorPlans(project).filter(plan=>space?plan.spaceId===space.id:!plan.spaceId);
}
/** Ne remplace que les plans de l'espace actif, sans toucher aux autres. */
export function updatePlansInSpace(project:StudioProject,space:StudioSpace|null,edited:FloorPlan[]):StudioProject{
  const current=getFloorPlans(project);
  const belongs=(plan:FloorPlan)=>space?plan.spaceId===space.id:!plan.spaceId;
  const changed=edited.map(plan=>({...plan,spaceId:space?.id}));
  return withFloorPlans(project,[...current.filter(plan=>!belongs(plan)),...changed]);
}


/**
 * Master project is immutable to space selection: a space contains REFERENCES
 * to panoramas, never duplicates or deletes their data.
 */
export function scenesInSpace(project:StudioProject,space:StudioSpace|null):Scene[]{
  if(!space)return project.scenes;
  const allowed=new Set(space.sceneIds);
  return project.scenes.filter(scene=>allowed.has(scene.id));
}

/** Accueil de la visite autonome : une sélection explicite, sans changer l'ordre
 * de la bibliothèque, ni le panorama d'entrée des flèches vers un espace.
 * Sans sélection (ou si elle n'est plus disponible), conserve le départ historique. */
export function visitHomeSceneId(project:StudioProject,space:StudioSpace|null):string{
  const scenes=scenesInSpace(project,space);
  const chosen=space?space.homeSceneId:project.homeSceneId;
  return (scenes.find(sc=>sc.id===chosen&&!sc.excluded)??scenes.find(sc=>!sc.excluded))?.id??'';
}
export function setVisitHomeScene(project:StudioProject,spaceId:string|null,sceneId:string):StudioProject{
  const space=spaceId?(project.spaces??[]).find(sp=>sp.id===spaceId):null;
  if(spaceId&&!space)return project;
  if(!scenesInSpace(project,space??null).some(sc=>sc.id===sceneId&&!sc.excluded))return project;
  if(visitHomeSceneId(project,space??null)===sceneId)return project;
  if(!space)return {...project,homeSceneId:sceneId};
  return {...project,spaces:project.spaces?.map(sp=>sp.id===space.id?{...sp,homeSceneId:sceneId}:sp)};
}
/** Les choix d'accueil explicites nécessitent une publication explicite POUR
 * CE périmètre, y compris après sauvegarde/rechargement du brouillon.
 * Le réglage global de publication automatique et les autres espaces restent intacts. */
export function scopeRequiresExplicitPublication(project:StudioProject,spaceId:string|null):boolean{
  return Boolean(spaceId?(project.spaces??[]).find(sp=>sp.id===spaceId)?.homeSceneId:project.homeSceneId);
}
/** Réordonne uniquement une copie destinée à une nouvelle visite/à un export.
 * Le lecteur historique, le préchargement Cloud et la VR utilisent tous la
 * première scène comme accueil. Aucune scène du projet source n'est modifiée. */
function scenesWithVisitHome(project:StudioProject,space:StudioSpace|null):Scene[]{
  const scenes=scenesInSpace(project,space);
  const chosen=space?space.homeSceneId:project.homeSceneId;
  if(!chosen)return scenes;
  const i=scenes.findIndex(sc=>sc.id===chosen&&!sc.excluded);
  return i>0?[scenes[i],...scenes.slice(0,i),...scenes.slice(i+1)]:scenes;
}

/** Panorama d'entrée d'un espace : celui choisi par l'utilisateur (entrySceneId, s'il fait
 * toujours partie de l'espace), sinon le premier panorama de l'espace dans l'ordre de sa liste.
 * Les panoramas décochés (excluded) ne comptent pas. */
export function spaceEntryScene(project:StudioProject,space:StudioSpace):Scene|undefined{
  const usable=(id?:string)=>id?project.scenes.find(sc=>sc.id===id&&!sc.excluded):undefined;
  if(space.entrySceneId&&space.sceneIds.includes(space.entrySceneId)){
    const chosen=usable(space.entrySceneId);
    if(chosen)return chosen;
  }
  for(const id of space.sceneIds){
    const scene=usable(id);
    if(scene)return scene;
  }
  return undefined;
}
export function spaceEntrySceneId(project:StudioProject,space:StudioSpace):string|undefined{
  return spaceEntryScene(project,space)?.id;
}

/** Destination réelle d'un point de navigation : pour une destination « espace », le panorama
 * d'entrée de cet espace. Espace supprimé ou sans panorama utilisable : repli sur le panorama
 * enregistré (target) s'il existe encore, sinon undefined (point à ignorer proprement). */
export function resolveNavigationTarget(project:StudioProject,h:Pick<Hotspot,'type'|'target'|'targetSpaceId'>):string|undefined{
  if(h.type!=='navigation')return undefined;
  if(h.targetSpaceId){
    const space=(project.spaces??[]).find(sp=>sp.id===h.targetSpaceId);
    if(space){
      const entry=spaceEntrySceneId(project,space);
      if(entry)return entry;
    }
  }
  return h.target&&project.scenes.some(sc=>sc.id===h.target)?h.target:undefined;
}

/** Affichage non destructif dans l'éditeur et son aperçu : ne traverse pas l'espace actif. */
export function sceneForSpaceDisplay(project:StudioProject,scene:Scene,space:StudioSpace|null,preview:boolean):Scene{
  if(!space&&!preview)return scene;
  const ids=new Set(scenesInSpace(project,space).filter(s=>!preview||!s.excluded).map(s=>s.id));
  const hotspots=scene.hotspots.filter(h=>{
    if(h.type!=='navigation'||(!h.target&&!h.targetSpaceId))return true;
    if(space&&h.targetSpaceId&&h.targetSpaceId!==space.id)return false;
    const dest=resolveNavigationTarget(project,h);
    return !!dest&&ids.has(dest);
  });
  return hotspots.length===scene.hotspots.length?scene:{...scene,hotspots};
}

/** Matérialise dans `target` le panorama d'entrée courant de chaque destination « espace »,
 * pour que tout ce qui lit target (sphères, vignettes, exports) montre la bonne destination.
 * Renvoie le projet inchangé (même référence) si rien n'a bougé. */
export function withResolvedSpaceTargets(project:StudioProject):StudioProject{
  if(!(project.spaces??[]).length)return project;
  let changed=false;
  const scenes=project.scenes.map(scene=>{
    let sceneChanged=false;
    const hotspots=scene.hotspots.map(h=>{
      if(h.type!=='navigation'||!h.targetSpaceId)return h;
      const resolved=resolveNavigationTarget(project,h);
      if(!resolved||resolved===h.target)return h;
      sceneChanged=true;
      return {...h,target:resolved};
    });
    if(!sceneChanged)return scene;
    changed=true;
    return {...scene,hotspots};
  });
  return changed?{...project,scenes}:project;
}

/** Only assets referenced by visible points, bottom bar, sound controls or close
 * control belong in a published visit. Keep the full editor library untouched. */
function relevantIcons(project:StudioProject,scenes:Scene[]){
  const ids=new Set<string>();
  const take=(id?:string)=>{if(id)ids.add(id);};
  for(const scene of scenes)for(const point of scene.hotspots){
    take(point.iconId);take(point.hoverIconId);take(point.pressedIconId);
  }
  for(const item of project.bottomBar){
    take(item.iconId);take(item.hoverIconId);take(item.pressedIconId);
  }
  for(const key of ['closeIconId','soundOnIconId','soundOnHoverIconId','soundOnPressedIconId',
      'soundOffIconId','soundOffHoverIconId','soundOffPressedIconId','settingsIconId','settingsHoverIconId','settingsPressedIconId'] as const)take(project[key]);
  return project.icons.filter(icon=>ids.has(icon.id));
}

/** Prepare an independent visit without changing the parent project or its cloud IDs.
 * slim=true for published links/static exports: omit unused icon and audio libraries. */
/** Retire de la visite les panoramas décochés, les flèches qui y mènent et leurs entrées dans les galeries / espaces. */
export function stripExcluded(project:StudioProject):StudioProject{
  const out=new Set(project.scenes.filter(sc=>sc.excluded).map(sc=>sc.id));
  if(!out.size)return project;
  const stripped:StudioProject={...project,
    floorPlan:project.floorPlan?{...project.floorPlan,points:project.floorPlan.points.filter(point=>!out.has(point.sceneId))}:undefined,
    floorPlans:project.floorPlans?.map(plan=>({...plan,points:plan.points.filter(point=>!out.has(point.sceneId))})),
    // Le panorama de nuit d'une scène peut être une autre scène décochée : on copie sa photo avant de la retirer, sinon le mode nuit disparaît.
    scenes:project.scenes.filter(sc=>!out.has(sc.id)).map(sc=>{
      const night=!sc.nightDataUrl&&sc.nightSourceSceneId&&out.has(sc.nightSourceSceneId)?project.scenes.find(o=>o.id===sc.nightSourceSceneId)?.dataUrl:undefined;
      return night?{...sc,nightDataUrl:night,nightSourceSceneId:undefined}:sc;
    }).map(sc=>({...sc,hotspots:sc.hotspots.filter(h=>!(h.type==='navigation'&&!h.targetSpaceId&&h.target&&out.has(h.target)))})),
    bottomBar:project.bottomBar.map(item=>({...item,
      ...(item.gallery?{gallery:item.gallery.filter(g=>!out.has(g.sceneId))}:{}),
      target:item.target&&out.has(item.target)?'':item.target})),
    spaces:(project.spaces??[]).map(space=>({...space,sceneIds:space.sceneIds.filter(id=>!out.has(id))}))};
  // Destinations « espace » : retirer celles dont l'espace n'a plus aucun panorama restant,
  // et repointer les autres sur le panorama d'entrée restant (l'entrée a pu être décochée).
  let changed=false;
  const scenes=stripped.scenes.map(sc=>{
    let sceneChanged=false;
    const hotspots=sc.hotspots.filter(h=>{
      if(h.type!=='navigation'||!h.targetSpaceId)return true;
      if(resolveNavigationTarget(stripped,h))return true;
      sceneChanged=true;
      return false;
    }).map(h=>{
      if(h.type==='navigation'&&h.targetSpaceId){
        const resolved=resolveNavigationTarget(stripped,h);
        if(resolved&&resolved!==h.target){sceneChanged=true;return {...h,target:resolved};}
      }
      return h;
    });
    if(!sceneChanged)return sc;
    changed=true;
    return {...sc,hotspots};
  });
  return changed?{...stripped,scenes}:stripped;
}
/**
 * La bibliothèque « Photos & Vidéos » n'est pas publiée, mais le bouton Photos y puise ses images tant qu'il n'a pas les siennes
 * (voir resolveVrPhotosItem). Avant de la retirer, on recopie ces photos dans le bouton : sinon la galerie est vide sur le lien public.
 */
export function bottomBarWithPhotos(project:Pick<StudioProject,'bottomBar'|'mediaLibrary'|'scenes'|'clientProfile'>):BottomBarItem[]{
  const resolved=resolveVrPhotosItem(project);
  if(!resolved?.photos?.length)return project.bottomBar;
  return project.bottomBar.map(item=>item.id===resolved.id&&item.type==='photos'&&!item.photos?.length?{...item,photos:resolved.photos}:item);
}
export function projectForSpaceExport(project:StudioProject,space:StudioSpace|null,slim=false):StudioProject{
  if(slim)project=stripExcluded(project);
  if(project.publicScope)project={...project,publicScope:undefined};
  if(settingsAtTopLeft(project)&&!project.settingsPosition)project={...project,settingsPosition:'top-left'};
  if(!space){
    if(project.homeSceneId)project={...project,scenes:scenesWithVisitHome(project,null),homeSceneId:undefined};
    if(!slim)return project;
    return {...project,
      buttonSets:undefined,defaultPhotoIcon:undefined,defaultVideoIcon:undefined,defaultNavigationIcon:undefined,defaultMusicTrackId:undefined,
    clientProfile:undefined, // never publish private customer records
      comments:undefined, // commentaires d'équipe : jamais publiés
      mediaLibrary:undefined, // la bibliothèque est un outil d'édition : les médias utilisés sont déjà dans les points (sauf ceux du bouton Photos, recopiés ci-dessous)
      spaces:project.spaces?.map(({homeSceneId:_home,...space})=>space), // Le lien complet ne publie pas les choix d'accueil indépendants des liens d'espaces.
      bottomBar:bottomBarWithPhotos(project),
      icons:relevantIcons(project,project.scenes),
      audioTracks:project.audioTracks.filter(track=>project.scenes.some(scene=>scene.musicTrackId===track.id))
    };
  }
  const scenes=scenesWithVisitHome(project,space);
  const ids=new Set(scenes.map(scene=>scene.id));
  const trimBar=(item:BottomBarItem):BottomBarItem=>{
    const gallery=item.gallery?.filter(entry=>ids.has(entry.sceneId));
    return {
      ...item,
      gallerySpaceIds:[],
      galleryBackgroundImage:item.galleryBackgroundImage,
      galleryCardTheme:item.galleryCardTheme,
      galleryBackground:item.galleryBackground?.startsWith('scene:')&&ids.has(item.galleryBackground.slice(6))?item.galleryBackground:undefined,
      target:item.target&&ids.has(item.target)?item.target:'',
      ...(gallery?{gallery}:{})
    };
  };
  return {
    ...project,
    buttonSets:undefined,defaultPhotoIcon:undefined,defaultVideoIcon:undefined,defaultNavigationIcon:undefined,defaultMusicTrackId:undefined,
    clientProfile:undefined, // only Studio editors receive customer details
    comments:undefined,
    mediaLibrary:undefined,
    name:project.name+' - '+space.name,
    homeSceneId:undefined, // Le périmètre exporté commence déjà sur son accueil ; aucun héritage du maître.
    floorPlan:(plansInSpace(project,space).length?plansInSpace(project,space):getFloorPlans(project))[0]?{...(plansInSpace(project,space).length?plansInSpace(project,space):getFloorPlans(project))[0],spaceId:undefined,
      points:(plansInSpace(project,space).length?plansInSpace(project,space):getFloorPlans(project))[0].points.filter(point=>ids.has(point.sceneId))}:undefined,
    floorPlans:(plansInSpace(project,space).length?plansInSpace(project,space):getFloorPlans(project)).map(plan=>({...plan,spaceId:undefined,
      points:plan.points.filter(point=>ids.has(point.sceneId))})),
    scenes:scenes.map(scene=>({
      ...scene,
      // Conserve la texture de nuit même si sa source est dans un autre espace.
      nightDataUrl:scene.nightDataUrl??project.scenes.find(other=>other.id===scene.nightSourceSceneId)?.dataUrl,
      nightSourceSceneId:undefined,
      // Le réglage « nom de la pièce » de l'espace est reporté sur ses panoramas : la visite publiée n'a plus la liste des espaces.
      showRoomName:scene.showRoomName??space.showRoomName,
      showRoomNameVr:scene.showRoomNameVr??space.showRoomNameVr,
      // Destination « espace » : résolue ici sur le panorama d'entrée, car la visite autonome n'a plus la liste des espaces.
      hotspots:scene.hotspots.flatMap(h=>{
        if(h.type!=='navigation')return [h];
        if(!h.target&&!h.targetSpaceId)return [h];
        const dest=resolveNavigationTarget(project,h);
        if(!dest||!ids.has(dest))return [];
        return dest===h.target&&!h.targetSpaceId?[h]:[{...h,target:dest,targetSpaceId:undefined}];
      })
    })),
    bottomBar:bottomBarWithPhotos({...project,scenes}).map(trimBar).map(item=>space.barUrls?.[item.id]!==undefined?{...item,url:space.barUrls[item.id]}:item),
    spaces:[], // A public standalone visit never exposes unrelated areas.
    icons:slim?relevantIcons(project,scenes):project.icons,
    audioTracks:project.audioTracks.filter(track=>scenes.some(scene=>scene.musicTrackId===track.id))
  };
}

export function safeSpaceName(name:string):string{
  return name.slice(0,100);
}

/** Liens cloud distincts par espace et par usage. Ne jamais remplacer readLink()/writeLink()
 * du projet maître : une publication isolée ne doit pas changer son association cloud. */
const spaceLinkKey=(spaceId:string,kind:'public'|'private')=>'nvstudio-space-cloud-v1:'+kind+':'+spaceId;
export function readSpaceCloudLink(spaceId:string,kind:'public'|'private'):CloudLink|null{
  try{
    const raw=JSON.parse(localStorage.getItem(spaceLinkKey(spaceId,kind))||'null') as CloudLink|null;
    return raw&&typeof raw.projectId==='string'&&Number.isInteger(raw.revision)?raw:null;
  }catch{return null;}
}
export function writeSpaceCloudLink(spaceId:string,kind:'public'|'private',link:CloudLink){
  try{localStorage.setItem(spaceLinkKey(spaceId,kind),JSON.stringify(link));}catch{/* unavailable */ }
}
