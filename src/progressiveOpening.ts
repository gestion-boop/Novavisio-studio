import {isCloudMediaRef,type Scene,type StudioProject} from './storage';
import {panoramaVariantOf} from './panoVariants';

/** An opening preview never becomes an editable project or a public snapshot. */
export type OpeningTile={id:string;name:string;source?:string};
export type OpeningPreview={name:string;entry:OpeningTile&{yaw:number;pitch:number;zoom?:number;zoomModel?:'wide'};tiles:OpeningTile[];visibleCount:number};
export type OpeningOptions={spaceId?:string;onPreview?:(preview:OpeningPreview)=>void;cancelled?:()=>boolean};
const localImage=(value:unknown):value is string=>typeof value==='string'&&/^data:image\/(?:jpeg|png|webp|gif);base64,/i.test(value);
const finite=(value:unknown,fallback=0)=>typeof value==='number'&&Number.isFinite(value)?value:fallback;

/** Prefer the actual chosen space entry, never a scene excluded from that space. */
export function openingScenes(project:StudioProject,spaceId?:string):Scene[]{
  const scenes=(Array.isArray(project.scenes)?project.scenes:[]).filter(s=>s&&!s.excluded);
  if(!spaceId)return scenes;
  const space=project.spaces?.find(s=>s.id===spaceId);
  if(!space)return [];
  const byId=new Map(scenes.map(s=>[s.id,s]));
  const ordered=[...new Set(space.sceneIds)].flatMap(id=>byId.has(id)?[byId.get(id)!]:[]);
  const entry=space.entrySceneId?ordered.find(s=>s.id===space.entrySceneId):undefined;
  return entry?[entry,...ordered.filter(s=>s!==entry)]:ordered;
}
export function openingPlan(project:StudioProject,refs:readonly string[],spaceId?:string){
  const visible=openingScenes(project,spaceId);
  const selected=visible.slice(0,5),entry=selected[0];
  const allowed=new Set(refs);
  // Master textures of the selected scope first, then all remaining daytime
  // textures, then other media. Do not lose or rewrite any reference.
  const order=[...new Set([...visible,...(project.scenes??[])]
    .map(scene=>scene.dataUrl).filter(ref=>allowed.has(ref)))];
  const seen=new Set(order);
  const prioritized=[...order,...refs.filter(ref=>!seen.has(ref))];
  const initial:OpeningPreview|null=entry?{name:String(project.name??''),visibleCount:visible.length,
    entry:{id:entry.id,name:String(entry.name??''),source:localImage(entry.dataUrl)?entry.dataUrl:undefined,
      yaw:finite(entry.arrivalYaw),pitch:finite(entry.arrivalPitch),zoom:typeof entry.arrivalZoom==='number'?entry.arrivalZoom:undefined,zoomModel:entry.arrivalZoomModel},
    tiles:selected.map(s=>({id:s.id,name:String(s.name??'')}))}:null;
  return {prioritized,selected,entry,initial};
}
export const openingVariant=(ref:string,kind:'preview'|'thumb')=>isCloudMediaRef(ref)?panoramaVariantOf(ref,kind):undefined;
/** Emit only the current read-only preview; never inject variant bytes into the master's slots. */
export function openingReporter(initial:OpeningPreview,onPreview:(preview:OpeningPreview)=>void,cancelled:()=>boolean){
  let view=initial;
  const emit=()=>{if(!cancelled())try{onPreview(view);}catch{/* visual feedback cannot affect complete restoration */}};
  return {emit,current:()=>view,
    showEntry(source:string){if(cancelled()||!localImage(source)||view.entry.source)return;view={...view,entry:{...view.entry,source}};emit();},
    showTile(id:string,source:string){if(cancelled()||!localImage(source)||!view.tiles.some(t=>t.id===id&&!t.source))return;view={...view,tiles:view.tiles.map(t=>t.id===id?{...t,source}:t)};emit();}
  };
}
