import {PhotoGalleryPicker} from './PhotoGalleryPicker';
import {useEffect,useRef} from 'react';
import type {BottomBarItem,MediaLinkItem,PhotoCategory} from './storage';
import {resolveLink} from './mediaLinks';

export {barKind} from './barKind';
export type {BarKind} from './barKind';
import {barKind,type BarKind} from './barKind';
export const recommendedType=(kind:BarKind):BottomBarItem['type']|null=>kind==='photos'?'photos':kind==='gallery'?'gallery':kind==='phone'||kind==='web'?'lien':kind==='info'||kind==='map'||kind==='menu'?'information':null;
const KIND_LABEL:Record<BarKind,string>={photos:'Galerie de photos',gallery:'Panoramas / espaces',phone:'Appel téléphonique',web:'Site internet',info:'Informations',map:'Carte / localisation',menu:'Carte, menu ou PDF',other:'Bouton'};

function toTel(raw:string):string{
  const digits=raw.replace(/[^\d+]/g,'');
  if(!digits)return '';
  const intl=digits.startsWith('+')?digits:digits.startsWith('00')?'+'+digits.slice(2):digits.startsWith('0')?'+33'+digits.slice(1):'+'+digits;
  return 'tel:'+intl;
}

/** Carte de réglage rapide : selon le bouton, on demande directement ce qu'il faut (numéro, lien, adresse, PDF…). */
export function BarSmartCard({item,onPatch,onChooseGallery,library=[],onOpenLibrary,categories=[]}:{item:BottomBarItem;onPatch:(patch:Partial<BottomBarItem>)=>void;onChooseGallery:()=>void;library?:MediaLinkItem[];onOpenLibrary?:()=>void;categories?:PhotoCategory[]}){
  const kind=barKind(item);
  const ref=useRef<HTMLInputElement>(null);
  useEffect(()=>{const t=window.setTimeout(()=>ref.current?.focus(),350);return ()=>window.clearTimeout(t);},[item.id]);
  if(kind==='other')return null;
  const tel=item.url.startsWith('tel:')?item.url.slice(4):'';
  return <div className="nv-smart-card" role="group" aria-label={'Réglage rapide : '+KIND_LABEL[kind]}>
    <div className="nv-smart-head"><span>✨</span><div><strong>{KIND_LABEL[kind]}</strong><small>Détecté d’après le titre « {item.title} »</small></div></div>
    {kind==='photos'&&(()=>{
      const chosen=new Set((item.photos??[]).map(m=>m.id));
      const all=library.length>0&&library.every(m=>chosen.has(m.id));
      const set=(ids:Set<string>)=>onPatch({type:'photos',photos:library.filter(m=>ids.has(m.id))});
      return <>
        <PhotoGalleryPicker library={library} selected={item.photos??[]} categories={categories} onChange={photos=>onPatch({type:'photos',photos})}/>
        {item.url.trim()&&<p className="hint-inline">Ce bouton utilise actuellement une galerie externe. Pour afficher les médias sélectionnés ici, efface le lien dans le champ ci-dessus.</p>}
        <p>Ce bouton ouvre une <b>galerie</b> : choisis les photos, vidéos et PDF à afficher. Seuls les PDF cochés seront visibles dans la visite.</p>
        {library.length===0
          ?<><small>Ta bibliothèque est vide : importe d’abord tes photos, vidéos ou PDF.</small>
            {onOpenLibrary&&<button type="button" className="nv-smart-go" onClick={onOpenLibrary}>📚 Ouvrir la bibliothèque multimédia</button>}</>
          :<>
            <div className="nv-smart-photos-head">
              <button type="button" className="nv-smart-go" onClick={()=>set(all?new Set():new Set(library.map(m=>m.id)))}>{all?'Tout désélectionner':'☑ Tout sélectionner ('+library.length+')'}</button>
              <small>{chosen.size} média{chosen.size>1?'s':''}</small>
            </div>
            <ul className="nv-smart-photos">{library.map(m=>{const r=resolveLink(m);const on=chosen.has(m.id);const catName=m.categoryId?categories.find(c=>c.id===m.categoryId)?.name:undefined;
              return <li key={m.id}><label className={on?'is-on':''}>
                <input type="checkbox" checked={on} onChange={()=>{const next=new Set(chosen);if(on)next.delete(m.id);else next.add(m.id);set(next);}}/>
                {m.kind==='photo'&&r.thumb?<img src={r.thumb} alt="" loading="lazy" referrerPolicy="no-referrer"/>:<span>{m.kind==='pdf'?'PDF':'▶'}</span>}
                <em>{catName?m.name+' · '+catName:m.name}</em></label></li>;})}</ul>
            {onOpenLibrary&&<button type="button" className="tool" onClick={onOpenLibrary}>＋ Ajouter des photos, vidéos ou PDF</button>}
          </>}
        {item.type!=='photos'&&chosen.size>0&&<button type="button" className="nv-smart-go" onClick={()=>onPatch({type:'photos'})}>▣ Activer la galerie de photos</button>}
      </>;})()}
    {kind==='gallery'&&<>
      <p>Ce bouton ouvre la galerie : choisis ci-dessous les panoramas à y afficher.</p>
      {item.type!=='gallery'&&<button type="button" className="nv-smart-go" onClick={onChooseGallery}>▧ Activer la galerie de panoramas</button>}
    </>}
    {kind==='phone'&&<label>Numéro de téléphone
      <input ref={ref} type="tel" inputMode="tel" value={tel} placeholder="06 12 34 56 78" onChange={e=>onPatch({type:'lien',url:toTel(e.target.value),linkMode:'tab'})}/>
      <small>Un clic dans la visite lance l’appel (format international ajouté automatiquement).</small></label>}
    {kind==='web'&&<label>Adresse du site
      <input ref={ref} type="url" value={item.url} placeholder="https://…" onChange={e=>onPatch({type:'lien',url:e.target.value})}/></label>}
    {kind==='info'&&<label>Texte d’information
      <textarea rows={4} value={item.text} placeholder="Horaires, description, informations utiles…" onChange={e=>onPatch({type:'information',text:e.target.value})}/></label>}
    {kind==='map'&&<>
      <label>Adresse à afficher sur la carte
        <input ref={ref} type="text" placeholder="12 rue de la République, 11100 Narbonne" onChange={e=>{const v=e.target.value.trim();if(v)onPatch({type:'information',url:'https://www.google.com/maps?q='+encodeURIComponent(v)+'&output=embed'});}}/></label>
      <label>… ou lien de la carte / du plan (Google Maps, PDF)
        <input type="url" value={item.url.startsWith('https://www.google.com/maps?q=')?'':item.url} placeholder="https://…" onChange={e=>onPatch({type:'information',url:e.target.value})}/></label>
      <small>La carte s’ouvre en grand dans la visite.</small></>}
    {kind==='menu'&&<>
      <label>Lien du PDF (carte, menu, plan)
        <input ref={ref} type="url" value={item.url} placeholder="https://…/carte.pdf" onChange={e=>onPatch({type:'information',url:e.target.value})}/></label>
      <small>Le PDF s’affiche en grand, page par page. S’il y a plusieurs fichiers, colle le lien d’une page qui les regroupe.</small></>}
  </div>;
}
