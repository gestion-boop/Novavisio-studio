import {isSafePdfData,type PointPdf} from './pdfMedia';
import type {MediaLinkItem,StudioProject} from './storage';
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
  const used=new Set<string>(),usedElsewhere=new Set<string>();
  for(const scene of project.scenes)for(const point of scene.hotspots){
    const refs=sceneIds.has(scene.id)?used:usedElsewhere;
    for(const src of [point.imageDataUrl,point.imageUrl,point.videoDataUrl,point.videoUrl,point.videoEmbed,point.pdf?.data])if(src)refs.add(src);
  }
  // Un point garde son média, même si sa référence est partagée avec une autre
  // bibliothèque. La fiche média d’un autre espace, elle, ne devient jamais
  // modifiable ici. Un ancien média sans propriétaire reste au niveau projet
  // s’il est aussi utilisé hors de l’espace sélectionné.
  return library.filter(item=>item.spaceId===space.id||(!item.spaceId&&used.has(item.data??item.url)&&!usedElsewhere.has(item.data??item.url)));
}

export function replaceVisitSpaceLibrary(project:MediaProject,space:StudioSpace|null,items:MediaLinkItem[]):MediaLinkItem[]{
  if(!space)return items;
  const visible=new Set(libraryForVisitSpace(project,space).map(item=>item.id));
  const current=project.mediaLibrary??[];
  const hidden=new Set(current.filter(item=>!visible.has(item.id)).map(item=>item.id));
  const hiddenCount=current.length-visible.size;
  const seen=new Set<string>();
  // Un import asynchrone ou un affichage périmé ne peut pas réintroduire
  // l’identifiant d’une fiche devenue hors périmètre, ni créer de doublon.
  const edited=items.filter(item=>{if(hidden.has(item.id)||seen.has(item.id))return false;seen.add(item.id);return true;}).slice(0,Math.max(0,300-hiddenCount))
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
