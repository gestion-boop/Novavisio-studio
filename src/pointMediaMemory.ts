import {uid,type MediaLinkItem,type StudioProject} from './storage';
import {isSafePdfData,type PointPdf} from './pdfMedia';

export const pointPdfEntry=(pdf:PointPdf):MediaLinkItem=>({id:uid(),kind:'pdf',name:pdf.name,url:'',provider:'local',data:pdf.data});
export const POINT_LIBRARY_LIMIT=300;
export const canRememberPointMedia=(project:StudioProject,kind:MediaLinkItem['kind'],data:string)=>
  (project.mediaLibrary?.length??0)<POINT_LIBRARY_LIMIT||(project.mediaLibrary??[]).some(item=>item.kind===kind&&item.data===data);

/** Point imports are editor assets; adding them must not change a published gallery's fallback. */
export function rememberPointMedia(project:StudioProject,kind:MediaLinkItem['kind'],name:string,data:string):StudioProject{
  const library=project.mediaLibrary??[];
  if(library.length>=POINT_LIBRARY_LIMIT||library.some(item=>item.kind===kind&&item.data===data))return project;
  return {...project,mediaLibrary:[{id:uid(),kind,name:name.trim().slice(0,200)||'Sans titre',provider:'local',url:'',data,...(kind==='pdf'?{}:{pointArchive:true as const})},...library]};
}

/** Legacy PDFs were saved only on hotspots. Index them on opening the project.
 * The marker prevents a deliberately removed library entry coming back after saving. */
export function indexLegacyPointPdfs(project:StudioProject):StudioProject{
  if(project.pointPdfLibraryIndexed)return project;
  const items=[...(project.mediaLibrary??[])];
  const known=new Set(items.filter(m=>m.kind==='pdf').map(m=>m.data));
  for(const scene of project.scenes)for(const h of scene.hotspots){
    if(h.type!=='image'||!h.pdf||!isSafePdfData(h.pdf.data)||known.has(h.pdf.data))continue;
    if(items.length>=POINT_LIBRARY_LIMIT)return {...project,mediaLibrary:items};
    known.add(h.pdf.data);items.push(pointPdfEntry(h.pdf));
  }
  return {...project,pointPdfLibraryIndexed:true,...(items.length?{mediaLibrary:items}:{})};
}
