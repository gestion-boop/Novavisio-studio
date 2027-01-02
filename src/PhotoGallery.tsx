import {useEffect,useMemo,useRef,useState} from 'react';
import {ChevronLeft,ChevronRight,FileText} from 'lucide-react';
import type {MediaLinkItem,PhotoCategory} from './storage';
import {filterPhotoGalleryItems,photoGalleryTabs} from './photoCategories';
import {resolveLink} from './mediaLinks';
import {PdfAttachment} from './PdfAttachment';
import {XMark} from './XMark';

/** Nom affichable : les noms techniques (codes appareil, extensions) ne sont jamais montrés au visiteur. */
export function displayName(name:string):string{
  const n=name.replace(/\.(jpe?g|png|webp|heic|gif|mp4|mov|webm|pdf)$/i,'').trim();
  if(!n)return '';
  if(/^(CAM\d|IMG[_-]?\d|DSC|DJI|PXL|GOPR|P\d{6,}|\d{6,})/i.test(n))return '';
  if(/\d{4,}/.test(n)&&!/\s/.test(n))return '';
  return n;
}
const pad=(n:number)=>String(n).padStart(2,'0');

/** Galerie de photos / vidéos ouverte par un bouton de la barre : mosaïque éditoriale aux couleurs du skin,
 *  puis visionneuse plein écran (flèches, clavier, balayage, bandeau de vignettes). */
/** Initiales du monogramme de secours (2 lettres max). */
export function galleryInitials(name:string):string{
  const sigle=name.trim().match(/^([A-Z0-9]{2,3})(?=[\s'’-]|$)/);
  if(sigle)return sigle[1];
  const words=name.replace(/[^\p{L}\p{N}\s'’-]/gu,' ').split(/[\s'’-]+/).filter(w=>w.length>1||/\d/.test(w)).filter(w=>!/^(et|de|du|des|la|le|les|d|l|and|the)$/i.test(w));
  return (words.slice(0,2).map(w=>w[0]).join('')||name.trim().slice(0,2)||'•').toUpperCase();
}
export function PhotoGallery({title,items,categories,onClose,light,logoUrl,brandName}:{title:string;items:MediaLinkItem[];categories?:PhotoCategory[];onClose:()=>void;
  /** Design clair : fond crème, logo (ou monogramme) en haut à gauche. */light?:boolean;logoUrl?:string;brandName?:string}){
  const [index,setIndex]=useState<number|null>(null);
  const [tab,setTab]=useState<string|null>(null);
  const touch=useRef<number|null>(null);
  const strip=useRef<HTMLDivElement>(null);
  // Onglets de catégories : aucun tant qu'aucun média n'a de catégorie (galerie inchangée).
  const tabs=useMemo(()=>photoGalleryTabs(categories,items),[categories,items]);
  const activeTab=tabs.some(t=>t.id===tab)?tab:null;
  const visible=useMemo(()=>filterPhotoGalleryItems(items,activeTab),[items,activeTab]);
  const resolved=useMemo(()=>visible.map(item=>({item,r:resolveLink(item),label:displayName(item.name)})),[visible]);
  const count=resolved.length;
  const photosOnly=resolved.every(({item})=>item.kind==='photo');
  const mediaLabel=(item:MediaLinkItem)=>item.kind==='pdf'?'Document PDF':item.kind==='video'?'Vidéo':'Photo';
  const go=(d:number)=>setIndex(i=>i===null||!count?i:(i+d+count)%count);
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(index!==null)setIndex(null);else onClose();}
      else if(index!==null&&e.key==='ArrowRight')go(1);
      else if(index!==null&&e.key==='ArrowLeft')go(-1);
    };
    window.addEventListener('keydown',key,true);return ()=>window.removeEventListener('keydown',key,true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[index,count]);
  useEffect(()=>{
    if(index===null)return;
    strip.current?.querySelector<HTMLElement>('[aria-current="true"]')?.scrollIntoView({block:'nearest',inline:'center',behavior:'smooth'});
  },[index]);
  const current=index!==null?resolved[index]:null;
  // On ne sort de la galerie et de la visionneuse que par la croix du haut (jamais en touchant le fond ou l'extérieur).
  return <div className={"nv-photo-gallery nv-pg-lux"+(light?" nv-pg-light":"")} role="dialog" aria-modal="true" aria-label={title}>
    <header>
      {light&&<span className="nv-pg-brand" title={brandName||undefined}>{logoUrl?<img src={logoUrl} alt={brandName||''} referrerPolicy="no-referrer"/>:<b aria-hidden="true">{galleryInitials(brandName||title)}</b>}</span>}
      <div className="nv-pg-heading">
        <small>Galerie</small>
        <strong>{title}</strong>
      </div>
      <span className="nv-pg-count">{pad(count)} {photosOnly?(count>1?'photos':'photo'):(count>1?'médias':'média')}</span>
      {!current&&<button type="button" className="nv-pg-exit" onClick={onClose} aria-label="Fermer la galerie"><XMark/></button>}
    </header>
    {tabs.length>0&&<nav className="nv-pg-tabs" aria-label="Catégories de la galerie">{tabs.map(t=><button key={t.id??'toutes'} type="button" className={'nv-pg-tab'+(activeTab===t.id?' is-on':'')} aria-pressed={activeTab===t.id} onClick={()=>{setTab(t.id);setIndex(null);}}>{t.name}</button>)}</nav>}
    {count===0?<p className="nv-pg-empty">Aucune photo dans cette galerie.</p>:
      <div className="nv-pg-grid">{resolved.map(({item,r,label},i)=>{
        const src=r.thumb??r.image;
        return <button type="button" key={item.id} className="nv-pg-tile" style={{animationDelay:Math.min(i,14)*45+'ms'}} onClick={()=>setIndex(i)} aria-label={label||(mediaLabel(item)+' '+(i+1))}>
          {item.kind==='photo'?(src?<img src={src} alt={label} loading="lazy" referrerPolicy="no-referrer"/>:<span className="nv-pg-wait">…</span>):<span className="nv-pg-video">{item.kind==='pdf'?<><FileText size={30}/> PDF</>:'▶'}</span>}
          <span className="nv-pg-index">{pad(i+1)}</span>
          {label&&<em>{label}</em>}
        </button>;})}</div>}
    {current&&<div className="nv-pg-viewer"
      onTouchStart={e=>{touch.current=e.touches[0].clientX;}}
      onTouchEnd={e=>{if(touch.current===null)return;const dx=e.changedTouches[0].clientX-touch.current;touch.current=null;if(Math.abs(dx)>50)go(dx<0?1:-1);}}>
      <div className="nv-pg-viewer-top" onClick={e=>e.stopPropagation()}>
        <span className="nv-pg-counter"><b>{pad((index??0)+1)}</b> / {pad(count)}</span>
        {current.label&&<span className="nv-pg-caption">{current.label}</span>}
      </div>
      <button type="button" className="nv-pg-close" onClick={e=>{e.stopPropagation();setIndex(null);}} aria-label="Retour à la galerie"><XMark/></button>
      <div className="nv-pg-stage">
        {count>1&&<button type="button" className="nv-pg-nav is-prev" onClick={e=>{e.stopPropagation();go(-1);}} aria-label="Précédent"><ChevronLeft size={30} strokeWidth={1.5}/></button>}
        <figure key={current.item.id} onClick={e=>e.stopPropagation()}>
          {current.item.kind==='pdf'?<PdfAttachment source={current.r.pdf} name={current.item.name} local={current.item.provider==='local'}/>:current.item.kind==='photo'
            ?(current.r.image?<img src={current.r.image} alt={current.label} referrerPolicy="no-referrer"/>:<span className="nv-pg-wait">Chargement…</span>)
            :current.r.video?<video src={current.r.video} controls autoPlay playsInline/>
            :current.r.embed?<iframe src={current.r.embed} title={current.label||'Vidéo'} allow="autoplay; fullscreen" allowFullScreen/>:<span className="nv-pg-wait">Vidéo indisponible</span>}
        </figure>
        {count>1&&<button type="button" className="nv-pg-nav is-next" onClick={e=>{e.stopPropagation();go(1);}} aria-label="Suivant"><ChevronRight size={30} strokeWidth={1.5}/></button>}
      </div>
      {count>1&&<div className="nv-pg-strip" ref={strip} onClick={e=>e.stopPropagation()}>
        {resolved.map(({item,r,label},i)=>{const src=r.thumb??r.image;return <button type="button" key={item.id} aria-current={i===index?'true':undefined} aria-label={label||(mediaLabel(item)+' '+(i+1))} onClick={()=>setIndex(i)}>
          {item.kind==='photo'&&src?<img src={src} alt="" loading="lazy" referrerPolicy="no-referrer"/>:<span>{item.kind==='pdf'?'PDF':'▶'}</span>}
        </button>;})}
      </div>}
    </div>}
  </div>;
}
