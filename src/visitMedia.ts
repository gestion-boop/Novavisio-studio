import {isSafePdfData,type PointPdf} from './pdfMedia';
import {isCloudMediaRef,isSafeVideoData,uid,type MediaLinkItem,type StudioProject} from './storage';
import type {StudioSpace} from './spaces';

export type MediaKind='image'|'video';
export type VisitMediaItem={
  key:string;libId?:string;name:string;dataUrl?:string;url?:string;pdf?:PointPdf;
  origin:'projet'|'bibliotheque';
};

type MediaProject=Pick<StudioProject,'mediaLibrary'|'scenes'>;

export function libraryForVisitSpace(project:MediaProject,space:StudioSpace|null):MediaLinkItem[]{
  const library=project.mediaLibrary??[];
  if(!space)return library;
  const sceneIds=new Set(space.sceneIds);
  const used=new Set<string>();
  for(const scene of project.scenes)if(sceneIds.has(scene.id))for(const point of scene.hotspots){
    for(const src of [point.imageDataUrl,point.imageUrl,point.videoDataUrl,point.videoUrl,point.videoEmbed,point.pdf?.data])if(src)used.add(src);
  }
  return library.filter(item=>item.spaceId===space.id||used.has(item.data??item.url));
}

export function replaceVisitSpaceLibrary(project:MediaProject,space:StudioSpace|null,items:MediaLinkItem[]):MediaLinkItem[]{
  if(!space)return items;
  const visible=new Set(libraryForVisitSpace(project,space).map(item=>item.id));
  const current=project.mediaLibrary??[];
  const hiddenCount=current.length-visible.size;
  const edited=items.slice(0,Math.max(0,300-hiddenCount))
    .map(item=>visible.has(item.id)?item:{...item,spaceId:space.id});
  // Ne modifie pas l'ordre des éléments non affichés, y compris côté visiteur.
  let index=0;
  const next=current.flatMap(item=>!visible.has(item.id)?[item]:index<edited.length?[edited[index++]]:[]);
  return [...next,...edited.slice(index)];
}

/** Le sélecteur n'accède qu'aux médias rattachés au projet ouvert.
 * Les anciens imports globaux ne sont ni lus, ni attribués, ni effacés. */
export function visitMedia(project:MediaProject,kind:MediaKind,space:StudioSpace|null=null):VisitMediaItem[]{
  const items:VisitMediaItem[]=[];
  const data=new Set<string>(),urls=new Set<string>(),pdfs=new Set<string>();
  for(const item of libraryForVisitSpace(project,space)){
    const entry={key:'library:'+item.id,libId:item.id,name:item.name,origin:'bibliotheque' as const};
    if(kind==='image'&&item.kind==='pdf'&&item.provider==='local'&&isSafePdfData(item.data)&&!pdfs.has(item.data)){
      pdfs.add(item.data);items.push({...entry,pdf:{name:item.name.slice(0,120),data:item.data}});
      continue;
    }
    if(item.kind!==(kind==='image'?'photo':'video'))continue;
    if(item.data){
      if(!data.has(item.data)){data.add(item.data);items.push({...entry,dataUrl:item.data});}
    }else if(kind==='video'&&item.url&&!urls.has(item.url)){
      urls.add(item.url);items.push({...entry,url:item.url});
    }
  }
  const sceneIds=space?new Set(space.sceneIds):null;
  for(const scene of project.scenes)if(!sceneIds||sceneIds.has(scene.id))for(const h of scene.hotspots){
    const key='point:'+scene.id+':'+h.id;
    if(kind==='image'&&h.type==='image'&&h.pdf&&isSafePdfData(h.pdf.data)&&!pdfs.has(h.pdf.data)){
      pdfs.add(h.pdf.data);items.push({key:key+':pdf',name:h.pdf.name,pdf:h.pdf,origin:'projet'});
    }
    const source=kind==='image'?h.imageDataUrl:h.videoDataUrl;
    if(source){
      if(!data.has(source)){data.add(source);items.push({key,name:h.title||scene.name,dataUrl:source,origin:'projet'});}
    }else if(kind==='video'&&h.videoUrl&&!urls.has(h.videoUrl)){
      urls.add(h.videoUrl);items.push({key,name:h.title||'Vidéo en ligne',url:h.videoUrl,origin:'projet'});
    }
  }
  return items;
}

/** Read-only projection of videos still placed in this visit, distinct from the
 * editable library. Removing an entry never recreates it automatically. */
export type PlacedVideo={key:string;name:string;source:string;uses:number;scenes:string[];unavailable:boolean};
export function placedVideosOutsideLibrary(project:MediaProject,space:StudioSpace|null):PlacedVideo[]{
  const known=new Set(libraryForVisitSpace(project,space).filter(m=>m.kind==='video'&&m.data).map(m=>m.data!));
  const ids=space?new Set(space.sceneIds):null;
  const found=new Map<string,PlacedVideo>();
  for(const scene of project.scenes)if(!ids||ids.has(scene.id))for(const h of scene.hotspots){
    const source=h.type==='video'?h.videoDataUrl:undefined;
    if(!source||known.has(source))continue;
    const previous=found.get(source);
    if(previous){previous.uses++;if(!previous.scenes.includes(scene.name))previous.scenes.push(scene.name);continue;}
    found.set(source,{key:'placed:'+scene.id+':'+h.id,name:(h.title||scene.name||'Vidéo du panorama').slice(0,200),source,uses:1,scenes:[scene.name],unavailable:isCloudMediaRef(source)});
  }
  return [...found.values()];
}
/** Reference the same data, never import it again. Scope and existence are
 * checked on the current project, not on stale panel state. */
export function referencePlacedVideo(project:StudioProject,space:StudioSpace|null,source:string):StudioProject{
  const found=placedVideosOutsideLibrary(project,space).find(item=>item.source===source);
  if(!found||found.unavailable||!isSafeVideoData(source)||(project.mediaLibrary?.length??0)>=300)return project;
  const item:MediaLinkItem={id:uid(),kind:'video',name:found.name,provider:'local',url:'',data:source,pointArchive:true,...(space?{spaceId:space.id}:{})};
  return {...project,mediaLibrary:[item,...(project.mediaLibrary??[])]};
}
/** Only substitute the exact unresolved data reference; no changes to frame,
 * point, scene or media IDs, and no new library entry. */
export function restoreVideoReference(project:StudioProject,ref:string,data:string):StudioProject{
  if(!isCloudMediaRef(ref)||isCloudMediaRef(data)||!isSafeVideoData(data))return project;
  let changed=false;
  const changeMedia=(m:MediaLinkItem)=>{if(m.kind!=='video'||m.data!==ref)return m;changed=true;return {...m,data};};
  const scenes=project.scenes.map(s=>{
    const hotspots=s.hotspots.map(h=>{if(h.videoDataUrl!==ref)return h;changed=true;return {...h,videoDataUrl:data};});
    if(s.video360DataUrl===ref){changed=true;return {...s,video360DataUrl:data,hotspots};}
    return hotspots.some((h,i)=>h!==s.hotspots[i])?{...s,hotspots}:s;
  });
  const mediaLibrary=project.mediaLibrary?.map(changeMedia);
  const bottomBar=project.bottomBar.map(b=>{const photos=b.photos?.map(changeMedia);return photos?.some((m,i)=>m!==b.photos![i])?{...b,photos}:b;});
  return changed?{...project,scenes,mediaLibrary,bottomBar}:project;
}
