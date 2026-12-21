import {useEffect,useRef,useState,type CSSProperties,type ReactNode} from 'react';
import {ui,visitLabel} from './i18n';
import {overlayClose} from './overlayClose';
import {X} from 'lucide-react';
import {renderViewThumb,type ViewSource} from './viewThumbs';
import type {BottomBarItem,Hotspot,Scene,StudioProject} from './storage';
import {visitorSceneName} from './sceneDisplayName';

/** Entrées d'une galerie de panoramas : seulement les panoramas qui existent encore, dans l'ordre choisi. */
const inkOn=(hex:string)=>{const[r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));return (0.299*r+0.587*g+0.114*b)/255>0.55?'#1b1208':'#ffffff';};
/** Variables CSS des cartes d'un panneau d'espaces (normal / survol / pressé), lues par windowAnim.css. */
export function galleryThemeVars(t?:BottomBarItem['galleryCardTheme']):Record<string,string>{
  if(!t)return {};
  return {'--nv-gc-bg':t.normal,'--nv-gc-border':t.pressed,'--nv-gc-ink':t.ink||inkOn(t.normal),'--nv-gc-hover':t.hover,'--nv-gc-hover-ink':t.ink||inkOn(t.hover),'--nv-gc-pressed':t.pressed,'--nv-gc-pressed-ink':inkOn(t.pressed)};
}
export function galleryEntries(item:BottomBarItem,scenes:Scene[],spaces:StudioProject['spaces']=[]):{sceneId:string;label:string;custom:string;sceneName:string;spaceId?:string;coverDataUrl?:string}[]{
  const out:{sceneId:string;label:string;custom:string;sceneName:string;spaceId?:string;coverDataUrl?:string}[]=[];
  const seen=new Set<string>();
  for(const g of item.gallery??[]){
    const scene=scenes.find(s=>s.id===g.sceneId);
    if(!scene||seen.has(scene.id))continue;
    seen.add(scene.id);
    out.push({sceneId:scene.id,label:g.label.trim()||visitorSceneName(scene.name,'Panorama '+(out.length+1)),custom:g.label,sceneName:scene.name});
  }
  for(const space of spaces??[]){if(!item.gallerySpaceIds?.includes(space.id))continue;const scene=scenes.find(s=>space.sceneIds.includes(s.id));if(scene)out.push({sceneId:scene.id,label:space.name,custom:'',sceneName:scene.name,spaceId:space.id,coverDataUrl:space.coverDataUrl} as typeof out[number]);}
  return out;
}

/** Même rendu localisé dans l’aperçu et la visite publique. */
/** Maquette validée pour le panneau Espaces d’Au Bureau, sans changer les thèmes des autres visites. */
export function hasAuBureauGallerySkin(projectName:string,item:BottomBarItem):boolean{
  return projectName.trim().toLocaleLowerCase('fr')==='au bureau narbonne' &&
    (item.galleryTitle||item.title).trim().toLocaleLowerCase('fr')==='espaces';
}
/** Editorial frame for the Narbo Via “Appeler” gallery only. */
export function hasNarboInfoGallerySkin(projectName:string,item:BottomBarItem):boolean{
  if(item.galleryFrameSkin)return item.galleryFrameSkin==='narbo-info';
  const project=projectName.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
  const title=(item.galleryTitle||item.title).trim().toLowerCase();
  return /(?:^|[^a-z])narbo[\s._-]*via(?:$|[^a-z])/.test(project)&&title==='appeler';
}
export function preserveNarboGallerySkin(projectName:string,item:BottomBarItem,update:Partial<BottomBarItem>):Partial<BottomBarItem>{
  if('galleryFrameSkin' in update||!('title' in update||'galleryTitle' in update)||item.type!=='gallery'||!hasNarboInfoGallerySkin(projectName,item))return update;
  return {...update,galleryFrameSkin:'narbo-info'};
}
export function localizedGalleryTitle(item:BottomBarItem,lang:string):string{
  const override=item.galleryTitle?.trim();
  return override||visitLabel(item.title,item.titleTranslations,lang)||ui('panoramas',lang);
}
export function localizedGalleryEntries(item:BottomBarItem,scenes:Scene[],spaces:StudioProject['spaces'],lang:string){
  const sceneById=new Map(scenes.map(scene=>[scene.id,scene]));
  return galleryEntries(item,scenes,spaces).map(e=>({...e,label:visitLabel(e.label,
    !e.spaceId&&e.label===e.sceneName?sceneById.get(e.sceneId)?.nameTranslations:undefined,lang)}));
}

/** Image de fond d'un panneau : panorama (« scene:id ») ou couverture d'un espace (« space:id »). */
export function galleryBackgroundSrc(item:BottomBarItem,scenes:Scene[],spaces:StudioProject['spaces']=[],thumbs?:Record<string,string>):string|undefined{
  if(item.galleryBackgroundImage)return item.galleryBackgroundImage;
  const value=item.galleryBackground;
  if(!value)return undefined;
  const [kind,id]=[value.slice(0,value.indexOf(':')),value.slice(value.indexOf(':')+1)];
  if(kind==='scene'){const scene=scenes.find(s=>s.id===id);return scene?(thumbs?.[id]||scene.dataUrl||undefined):undefined;}
  if(kind==='space'){
    const space=(spaces??[]).find(sp=>sp.id===id);
    if(!space)return undefined;
    const first=scenes.find(s=>space.sceneIds.includes(s.id));
    return space.coverDataUrl||(first?(thumbs?.[first.id]||first.dataUrl||undefined):undefined);
  }
  return undefined;
}
const CABANE_PANORAMAS=new Set([
  'f756b4cd-51fc-4106-8299-d28dca59d1d9',
  'c25637cd-86b6-4c11-8333-dc376855a4bb',
  '88b25f27-1ee5-4199-8d9d-41cdb1e40c28',
]);
const KOTA_PANORAMAS=new Set([
  'a2407bb5-ac3c-48af-9efe-237b17432566',
  'ce970c98-355d-403e-b2ca-fa0ce99ea531',
  '669511d2-1ace-4af4-a912-17cbe392e0a2',
  '1188b391-43c2-447e-81e2-77aa6451595f',
  'f1ba07ae-919d-4049-a6a0-afd7cd693a85',
  'aa824c75-b0f3-4158-925d-e3911cbbfd7a',
  '4b49a9d3-c4dc-473b-a143-ed5e6c55c8ea',
  'c74f83fe-ad7c-46e6-813a-9750bbfb7e13',
]);
function matchesPanoramaSet(scenes:readonly Pick<Scene,'id'>[],ids:ReadonlySet<string>):boolean{
  return scenes.length===ids.size&&new Set(scenes.map(s=>s.id)).size===ids.size&&scenes.every(s=>ids.has(s.id));
}
/** Uniquement les visites/espaces correspondants, pas la visite du camping complet. */
export function hasCabanePanoramaLayout(scenes:readonly Pick<Scene,'id'>[]):boolean{
  return matchesPanoramaSet(scenes,CABANE_PANORAMAS);
}
export function hasKotaPanoramaLayout(scenes:readonly Pick<Scene,'id'>[]):boolean{
  return matchesPanoramaSet(scenes,KOTA_PANORAMAS);
}
/** Cottage Signature : visite dont tous les panoramas sont nommés « Signature … » (pas la visite du camping complet). */
export function hasSignaturePanoramaLayout(scenes:readonly Pick<Scene,'name'>[]|undefined):boolean{
  return !!scenes&&scenes.length>0&&scenes.every(sc=>/^\s*signature\b/i.test(sc.name||''));
}
export type GalleryCard={sceneId:string;label:string;thumb?:string;spaceId?:string};
/** Galerie de raccourcis vers les panoramas : un clic sur une vignette emmène directement au panorama. */
export function PanoramaGallery({title,lang='fr',warmSkin=false,narboInfoSkin=false,figurottaTipi=false,figurottaCabane=false,figurottaKota=false,figurottaSignature=false,entries,currentId,background,cardTheme,onPick,onClose,renderPreview,viewSource,onVisibleScenes}:{cardTheme?:BottomBarItem['galleryCardTheme'];title:string;lang?:string;warmSkin?:boolean;narboInfoSkin?:boolean;figurottaTipi?:boolean;figurottaCabane?:boolean;figurottaKota?:boolean;figurottaSignature?:boolean;entries:GalleryCard[];currentId?:string;background?:string;onPick:(sceneId:string,spaceId?:string)=>void;onClose:()=>void;renderPreview?:(sceneId:string)=>ReactNode;viewSource?:(sceneId:string)=>ViewSource|undefined;onVisibleScenes?:(ids:string[])=>void}){
  const [views,setViews]=useState<Record<string,string>>({});
  const completed=useRef(new Map<string,string>());
  const viewRef=useRef(viewSource),entriesRef=useRef(entries);viewRef.current=viewSource;entriesRef.current=entries;
  const entriesKey=entries.map(e=>e.sceneId).join(',');
  const grid=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(!onVisibleScenes||!grid.current)return;
    if(typeof IntersectionObserver==='undefined'){
      onVisibleScenes(entriesRef.current.slice(0,6).map(entry=>entry.sceneId));
      return;
    }
    const visible=new Set<Element>();
    const observer=new IntersectionObserver(changes=>{
      for(const change of changes){
        const id=(change.target as HTMLElement).dataset.previewScene;
        if(!id)continue;
        if(change.isIntersecting)visible.add(change.target);else visible.delete(change.target);
      }
      onVisibleScenes([...new Set([...visible].map(el=>(el as HTMLElement).dataset.previewScene).filter((id):id is string=>!!id))]);
    });
    grid.current.querySelectorAll('[data-preview-scene]').forEach(card=>observer.observe(card));
    return ()=>{observer.disconnect();onVisibleScenes([]);};
  },[entriesKey,onVisibleScenes]);
  const sourceKey=entries.map(e=>{const src=viewSource?.(e.sceneId);return src?.dataUrl?e.sceneId+':'+src.dataUrl.length+':'+src.dataUrl.slice(-48)+':'+src.yaw+':'+src.pitch:'';}).join('|');
  useEffect(()=>{
    if(!viewRef.current)return;
    let dead=false;
    void (async()=>{
      for(const e of entriesRef.current){
        if(dead)return;
        if(e.spaceId)continue;
        const src=viewRef.current?.(e.sceneId);if(!src||!src.dataUrl)continue;
        const key=src.dataUrl.length+':'+src.dataUrl.slice(-48)+':'+src.yaw+':'+src.pitch;
        if(completed.current.get(e.sceneId)===key)continue;
        try{const url=await renderViewThumb(src);if(dead)return;completed.current.set(e.sceneId,key);setViews(v=>({...v,[e.sceneId]:url}));}catch{/* on garde la vignette d'origine */}
        await new Promise(r=>setTimeout(r,20));
      }
    })();
    return ()=>{dead=true;};
  },[entriesKey,sourceKey]);
  const [look,setLook]=useState<GalleryCard|null>(null);
  useEffect(()=>{
    const onKey=(e:KeyboardEvent)=>{if(e.key==='Escape'){if(look)setLook(null);else onClose();}};
    document.addEventListener('keydown',onKey);
    return ()=>document.removeEventListener('keydown',onKey);
  },[onClose,look]);
  return <div className="nv-gallery-overlay" {...overlayClose(onClose)} role="presentation">
    <section className={'nv-gallery'+(figurottaTipi?' nv-gallery-tipi-charte':'')+(figurottaCabane?' nv-gallery-cabane':'')+(figurottaKota?' nv-gallery-kota':'')+(figurottaSignature?' nv-gallery-signature':'')+(background?' has-bg':'')+(warmSkin&&!background?' nv-gallery-warm':'')+(narboInfoSkin&&!background?' nv-gallery-narbo-info':'')+(!figurottaTipi&&!figurottaCabane&&!figurottaKota&&!figurottaSignature&&(!(warmSkin||narboInfoSkin)||background)?' nv-gallery-standard':'')} role="dialog" aria-label={title} onClick={e=>e.stopPropagation()}
      style={{...galleryThemeVars(cardTheme),...(background?{backgroundImage:'linear-gradient(rgba(4,14,20,.58),rgba(4,14,20,.84)),url("'+background.replace(/"/g,'%22')+'")',backgroundSize:'cover',backgroundPosition:'center'}:{})} as CSSProperties}>
      <header><h2>{title}</h2>{warmSkin&&!background&&<p className="nv-gallery-subtitle">{ui('gallerySubtitle',lang)}</p>}<button type="button" className="nv-gallery-close" onPointerDown={e=>e.stopPropagation()} onPointerUp={e=>e.stopPropagation()} onClick={e=>{e.preventDefault();e.stopPropagation();onClose();}} aria-label={ui('close',lang)}><X size={20}/></button></header>
      {entries.length?<div className="nv-gallery-grid" ref={grid}>{entries.map(e=><div className="nv-gallery-cell" data-preview-scene={onVisibleScenes?e.sceneId:undefined} key={e.spaceId??e.sceneId}>
        <button type="button" className={'nv-gallery-card'+(e.sceneId===currentId?' is-current':'')} onClick={()=>onPick(e.sceneId,e.spaceId)}>
          <span className="nv-gallery-thumb">{(views[e.sceneId]||e.thumb)?<img src={views[e.sceneId]||e.thumb} alt="" loading="lazy" decoding="async" draggable={false}/>:<span className="nv-gallery-ph"/>}</span>
          <strong>{e.label}</strong>
        </button>
        {renderPreview&&!e.spaceId&&<button type="button" className="nv-gallery-360" title={ui('view360',lang,{name:e.label})} aria-label={ui('view360',lang,{name:e.label})} onClick={ev=>{ev.stopPropagation();setLook(e);}}>360°</button>}
      </div>)}</div>
      :<p className="nv-gallery-empty">{ui('galleryEmpty',lang)}</p>}
      {look&&renderPreview&&<div className="nv-gallery-look" role="dialog" aria-label={ui('galleryLook',lang,{name:look.label})}>
        <header><strong>{look.label}</strong><button type="button" onClick={()=>setLook(null)} aria-label={ui('close',lang)}><X size={18}/></button></header>
        <div className="nv-gallery-look-view">{renderPreview(look.sceneId)}</div>
        <footer><span>{ui('galleryDrag',lang)}</span><button type="button" onClick={()=>{const l=look;setLook(null);onPick(l.sceneId,l.spaceId);}}>{ui('galleryGo',lang)}</button></footer>
      </div>}
    </section>
  </div>;
}

/** Un point Information qui porte une galerie de panoramas (ou d'espaces) ouvre cette galerie au clic. */
export const hasPointGallery=(h:Pick<Hotspot,'type'|'gallery'|'gallerySpaceIds'>):boolean=>
  h.type==='information'&&((h.gallery?.length??0)>0||(h.gallerySpaceIds?.length??0)>0);
/** Le point vu comme un « bouton Panoramas » : permet de réutiliser tel quel l'éditeur et l'affichage de la galerie de la barre du bas. */
export function pointGalleryItem(h:Hotspot):BottomBarItem{
  return {id:h.id,title:h.title,titleTranslations:h.titleTranslations as BottomBarItem['titleTranslations'],type:'gallery',target:'',text:'',url:'',
    gallery:h.gallery,gallerySpaceIds:h.gallerySpaceIds,galleryTitle:h.galleryTitle,galleryBackground:h.galleryBackground,
    galleryBackgroundImage:h.galleryBackgroundImage,galleryCardTheme:h.galleryCardTheme,galleryFrameSkin:h.galleryFrameSkin};
}
