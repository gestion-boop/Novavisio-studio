import type {PlacedVideo} from './visitMedia';
import {isVideoImport,readImportedVideo,VIDEO_FILE_ACCEPT} from './videoImport';
import {confirmAsk} from './confirmDialog';
import {useRef,useState} from 'react';
import {ExternalLink,FileText,Trash2,Copy,Images,Image,Video,Upload,Link2,Search,Tags,Plus,Check} from 'lucide-react';
import {uid,readImage,isCloudMediaRef,type Hotspot,type MediaLinkItem,type PhotoCategory} from './storage';
import {addPhotoCategory,assignPhotoCategory,detachPhotoCategory,removePhotoCategory,renamePhotoCategory} from './photoCategories';
import {detectProvider,providerLabel,resolveLink} from './mediaLinks';
import {assertPdfFile} from './pdfMedia';
import {PdfAttachment} from './PdfAttachment';
import {PlanModal} from './FloorPlan';
import {reorderItems,useGripSort} from './gripSort';

const kindLabels = {photo:'Photo',video:'Vidéo',pdf:'PDF'} as const;
/** Réduit une photo (max 2400 px, JPEG) pour garder le projet léger. */
async function shrinkPhoto(file:File):Promise<string>{
  const bmp=await createImageBitmap(file);
  const k=Math.min(1,2400/Math.max(bmp.width,bmp.height));
  const c=document.createElement('canvas');c.width=Math.max(1,Math.round(bmp.width*k));c.height=Math.max(1,Math.round(bmp.height*k));
  const x=c.getContext('2d')!;x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(bmp,0,0,c.width,c.height);bmp.close();
  return c.toDataURL('image/jpeg',0.88);
}
export function MediaLibraryPanel({items,onChange,selected,onApply,categories,onCategoriesChange,capacity=300,placedVideos=[],onReferenceVideo,onRetryVideo,retryingVideo}:{
  placedVideos?:PlacedVideo[];onReferenceVideo?:(source:string)=>void;onRetryVideo?:(ref:string)=>void;retryingVideo?:string|null;
  items:MediaLinkItem[];capacity?:number;onChange:(items:MediaLinkItem[])=>void;
  selected:Hotspot|null;onApply:(item:MediaLinkItem)=>void;
  categories?:PhotoCategory[];onCategoriesChange?:(categories:PhotoCategory[])=>void;
}){
  const [kind,setKind]=useState<MediaLinkItem['kind']>('photo');
  const [name,setName]=useState('');
  const [url,setUrl]=useState('');
  const [error,setError]=useState('');
  const [query,setQuery]=useState('');
  const [filter,setFilter]=useState<'all'|MediaLinkItem['kind']>('all');
  const [dragHover,setDragHover]=useState(false);
  const fileInput=useRef<HTMLInputElement>(null);
  const [previewId,setPreviewId]=useState<string|null>(null);
  const preview=items.find(item=>item.id===previewId&&item.kind==='pdf');
  const [busy,setBusy]=useState('');
  const canCategorize=!!onCategoriesChange;
  const cats=categories??[];
  const [newCatName,setNewCatName]=useState('');
  const [catError,setCatError]=useState('');
  const [renaming,setRenaming]=useState<Record<string,string>>({});
  const [checked,setChecked]=useState<ReadonlySet<string>>(new Set());
  const [bulkCat,setBulkCat]=useState('');
  const addCategory=()=>{
    const made=addPhotoCategory(cats,newCatName);
    if(!made){setCatError(newCatName.trim()?'Nom déjà utilisé ou limite de 50 catégories atteinte.':'Donne un nom à la catégorie.');return;}
    onCategoriesChange?.([...made.categories]);setNewCatName('');setCatError('');
  };
  const deleteCategory=async(cat:PhotoCategory)=>{
    if(!await confirmAsk('Supprimer la catégorie « '+cat.name+' » ? Les médias qui la portent restent dans la bibliothèque, sans catégorie.'))return;
    onCategoriesChange?.(removePhotoCategory(cats,cat.id));
    onChange(detachPhotoCategory(items,cat.id));
  };
  const commitRename=(cat:PhotoCategory)=>{
    const draft=renaming[cat.id];
    if(draft===undefined)return;
    onCategoriesChange?.(renamePhotoCategory(cats,cat.id,draft));
    setRenaming(r=>{const next={...r};delete next[cat.id];return next;});
  };
  const toggleChecked=(id:string,on:boolean)=>setChecked(prev=>{const next=new Set(prev);if(on)next.add(id);else next.delete(id);return next;});
  const applyBulk=()=>{onChange(assignPhotoCategory(items,checked,bulkCat||undefined));setChecked(new Set());};
  const mediaSort=useGripSort('nv-medialib',items.map(i=>i.id),(from,to)=>onChange(reorderItems(items,from,to,i=>i.id)));
  const targetKind=selected&&(selected.type==='image'||selected.type==='video')?(selected.type==='image'?'photo':'video'):null;
  const add=()=>{
    const link=url.trim();
    const provider=detectProvider(link);
    const draft:MediaLinkItem={id:uid(),kind,name:(name.trim()||'Sans titre').slice(0,200),url:link,provider};
    const r=resolveLink(draft);
    if(r.problem){setError(r.problem);return;}
    if(items.length>=capacity){setError('300 éléments maximum dans une bibliothèque.');return;}
    onChange([draft,...items]);setName('');setUrl('');setError('');
  };
  const importFiles=async(files:FileList|null)=>{
    if(!files||!files.length)return;
    const next:MediaLinkItem[]=[];const problems:string[]=[];
    let n=0;
    for(const file of Array.from(files)){
      n++;setBusy('Import '+n+'/'+files.length+'…');
      const base=file.name.replace(/\.[^.]+$/,'').slice(0,200)||'Sans titre';
      try{
        if(file.type==='application/pdf'||/\.pdf$/i.test(file.name)){
          await assertPdfFile(file);
          next.push({id:uid(),kind:'pdf',name:base,url:'',provider:'local',data:await readImage(new File([file],file.name,{type:'application/pdf'}))});
        }else if(/^image\/(jpeg|png|webp|heic|heif|gif)$/.test(file.type)||/\.(jpe?g|png|webp)$/i.test(file.name)){
          next.push({id:uid(),kind:'photo',name:base,url:'',provider:'local',data:await shrinkPhoto(file)});
        }else if(isVideoImport(file)){
          const data=await readImportedVideo(file,p=>setBusy('Conversion MOV '+n+'/'+files.length+'… '+p+' %'));
          next.push({id:uid(),kind:'video',name:base,url:'',provider:'local',data});
        }else problems.push(file.name+' : format non pris en charge (photos JPG, PNG, WebP ; vidéos MOV, MP4, WebM ; PDF).');
      }catch(error){problems.push(file.name+' : '+(error instanceof Error?error.message:'lecture impossible.'));}
    }
    setBusy('');
    if(next.length){
      const room=Math.max(0,capacity-items.length);
      if(next.length>room)problems.push('Bibliothèque limitée à 300 médias. Imports non ajoutés : '+next.slice(room).map(item=>item.name).join(', ')+'.');
      if(room)onChange([...next.slice(0,room),...items]);
    }
    setError(problems.join(' '));
    if(fileInput.current)fileInput.current.value='';
  };
  const shown=items.filter(i=>(filter==='all'||i.kind===filter)&&i.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  const sortable=filter==='all'&&!query.trim();
  return <div className="nv-medialib nv-media-premium">
    <div className="nv-module-heading"><span className="nv-module-heading-icon"><Images size={25}/></span><div><strong>Bibliothèque multimédia</strong><small>Médias de cette visite</small></div></div>
    <p className="hint">Chaque visite a sa propre bibliothèque. Importe ou fais glisser des photos, vidéos ou PDF depuis ton ordinateur. Coche les PDF à partager dans les réglages du bouton Photos.</p>
    <button type="button" className={'import nv-pano-import-dropzone'+(dragHover?' drag-hover':'')} disabled={!!busy} onClick={()=>fileInput.current?.click()}
      onDragOver={e=>{if(e.dataTransfer?.types.includes('Files')){e.preventDefault();setDragHover(true);}}}
      onDragLeave={()=>setDragHover(false)}
      onDrop={e=>{if(e.dataTransfer?.files?.length){e.preventDefault();setDragHover(false);void importFiles(e.dataTransfer.files);}}}>
      <Upload size={23}/><strong>{busy||'Importer des photos, vidéos ou PDF'}</strong><small>Glisse tes fichiers ici ou clique pour les choisir</small>
    </button>
    <input ref={fileInput} type="file" multiple hidden accept={`image/jpeg,image/png,image/webp,application/pdf,.pdf,.jpg,.jpeg,.png,.webp,${VIDEO_FILE_ACCEPT}`} onChange={e=>void importFiles(e.target.files)}/>
    <small className="hint-inline">Photos : JPG, PNG, WebP (réduites à 2400 px). Vidéos : MOV, MP4 ou WebM, 250 Mo maximum. PDF : 5 Mo maximum par fichier.</small>
    <details className="nv-medialib-link"><summary><Link2 size={17}/> Ajouter un média par lien</summary><div className="nv-medialib-add">
      <div className="nv-vs-row">
        <button type="button" className={kind==='photo'?'is-on':''} onClick={()=>setKind('photo')}>▣ Photo</button>
        <button type="button" className={kind==='video'?'is-on':''} onClick={()=>setKind('video')}>▶ Vidéo</button>
        <button type="button" className={kind==='pdf'?'is-on':''} onClick={()=>setKind('pdf')}>▤ PDF</button>
      </div>
      <input placeholder="Nom (ex. Salon, Visite cuisine)" value={name} onChange={e=>setName(e.target.value)}/>
      <input placeholder="…ou lien Google Drive (https://…)" value={url} onChange={e=>{setUrl(e.target.value);setError('');}} onKeyDown={e=>{if(e.key==='Enter')add();}}/>
      
      <button type="button" className="import" disabled={!url.trim()} onClick={add}>＋ Ajouter à la bibliothèque</button>
    </div></details>
    {error&&<p role="alert" className="warning-inline">{error}</p>}
    {canCategorize&&<details className="nv-medialib-link nv-medialib-cats"><summary><Tags size={17}/> Catégories de la galerie ({cats.length})</summary>
      <p className="hint">Range les photos et vidéos de cette visite par catégorie (ex. Sacs, Bijoux, Vêtements) : la galerie publiée affichera un onglet par catégorie utilisée, en plus de « Toutes ».</p>
      <div className="nv-medialib-cat-add">
        <input placeholder="Nouvelle catégorie (ex. Sacs)" value={newCatName} maxLength={60} onChange={e=>{setNewCatName(e.target.value);setCatError('');}} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();addCategory();}}}/>
        <button type="button" className="import" onClick={addCategory}><Plus size={15}/> Ajouter</button>
      </div>
      {catError&&<p role="alert" className="warning-inline">{catError}</p>}
      {cats.length>0&&<ul className="nv-medialib-cat-list">{cats.map(cat=>{const count=items.filter(i=>i.categoryId===cat.id).length;return <li key={cat.id}>
        <input value={renaming[cat.id]??cat.name} maxLength={60} aria-label={'Nom de la catégorie '+cat.name}
          onChange={e=>setRenaming(r=>({...r,[cat.id]:e.target.value}))}
          onBlur={()=>commitRename(cat)}
          onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();commitRename(cat);}if(e.key==='Escape')setRenaming(r=>{const next={...r};delete next[cat.id];return next;});}}/>
        <small>{count} média{count>1?'s':''}</small>
        <button type="button" aria-label={'Supprimer la catégorie '+cat.name} title="Supprimer la catégorie" onClick={()=>void deleteCategory(cat)}><Trash2 size={15}/></button>
      </li>;})}</ul>}
    </details>}
    <label className="nv-media-search"><Search size={17}/><input type="search" placeholder="Rechercher un média…" value={query} onChange={e=>setQuery(e.target.value)}/></label>
    <div className="nv-vs-row nv-medialib-filter" role="group" aria-label="Filtrer">
      {(['all','photo','video','pdf'] as const).map(f=><button key={f} type="button" aria-pressed={filter===f} className={filter===f?'is-on':''} onClick={()=>setFilter(f)}>{f==='all'?'Tout ('+items.length+')':(f==='photo'?'Photos':f==='video'?'Vidéos':'PDF')+' ('+items.filter(i=>i.kind===f).length+')'}</button>)}
    </div>
    {canCategorize&&checked.size>0&&<div className="nv-medialib-bulk" role="group" aria-label="Affecter une catégorie à la sélection">
      <span>{checked.size} média{checked.size>1?'s':''} sélectionné{checked.size>1?'s':''}</span>
      <select aria-label="Catégorie à affecter" value={bulkCat} onChange={e=>setBulkCat(e.target.value)}>
        <option value="">Sans catégorie</option>
        {cats.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
      <button type="button" className="is-primary" onClick={applyBulk}><Check size={15}/> Affecter</button>
      <button type="button" onClick={()=>setChecked(new Set())}>Tout décocher</button>
    </div>}
    {(filter==='all'||filter==='video')&&placedVideos.some(v=>v.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))&&<section aria-label="Vidéos déjà utilisées hors bibliothèque" className="nv-medialib-link">
      <strong>Vidéos déjà utilisées dans les panoramas (hors bibliothèque)</strong><p className="hint">Ces vidéos sont déjà posées dans cette visite. Elles ne seront pas ajoutées automatiquement à la bibliothèque.</p>
      <ul className="nv-medialib-list">{placedVideos.filter(v=>v.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())).map(v=><li key={v.key}><Video size={22}/><div className="nv-medialib-info"><strong>{v.name}</strong><small>{v.uses} point(s) · {v.scenes.slice(0,3).join(', ')}{v.scenes.length>3?'…':''} · {v.unavailable?'Média Cloud non chargé':'Déjà dans la visite'}</small></div><div className="nv-medialib-actions">{v.unavailable?<button type="button" disabled={!!retryingVideo} onClick={()=>onRetryVideo?.(v.source)}>{retryingVideo===v.source?'Récupération…':'Récupérer la vidéo'}</button>:<button type="button" disabled={items.length>=capacity} onClick={()=>onReferenceVideo?.(v.source)}>Référencer dans la bibliothèque</button>}</div></li>)}</ul>
    </section>}
    {shown.length===0&&<p className="hint-inline">{items.length?'Aucun média correspondant.':'Aucun élément pour le moment.'}</p>}
    <ul className="nv-medialib-list" data-sort-scope="nv-medialib">
      {shown.map(item=>{
        const r=resolveLink(item);
        const canApply=(targetKind===item.kind||(targetKind==='photo'&&item.kind==='pdf'&&item.provider==='local'))&&!r.problem;
        return <li key={item.id} {...(sortable?mediaSort.itemProps(item.id):{})}>
          {canCategorize&&<input type="checkbox" className="nv-medialib-check" aria-label={'Sélectionner '+item.name} checked={checked.has(item.id)} onChange={e=>toggleChecked(item.id,e.target.checked)}/>}
          {sortable&&mediaSort.grip(item.id,item.name)}
          <div className="nv-medialib-thumb" draggable={item.kind!=='pdf'&&!r.problem}
            title={item.kind==='pdf'?'Document à sélectionner dans la galerie Photos':'Glisser sur le panorama 360° pour placer ce média directement'}
            onDragStart={e=>{e.dataTransfer.setData('application/x-nv-icon','media:'+item.id);e.dataTransfer.effectAllowed='copy';}}>
            {item.kind==='photo'&&r.thumb?<img src={r.thumb} alt="" loading="lazy" draggable={false} referrerPolicy="no-referrer"/>:<span>{item.kind==='photo'?<Image size={22}/>:item.kind==='pdf'?<FileText size={22}/>:<Video size={22}/>}</span>}
          </div>
          <div className="nv-medialib-info">
            <input value={item.name} aria-label="Nom" onChange={e=>onChange(items.map(i=>i.id===item.id?{...i,name:e.target.value.slice(0,200)}:i))}/>
            {canCategorize&&<select className="nv-medialib-cat" aria-label={'Catégorie de '+item.name} value={item.categoryId??''} onChange={e=>onChange(assignPhotoCategory(items,[item.id],e.target.value||undefined))}>
              <option value="">Sans catégorie</option>
              {cats.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
              {item.categoryId&&!cats.some(c=>c.id===item.categoryId)&&<option value={item.categoryId}>Catégorie supprimée</option>}
            </select>}
            <small>{providerLabel[item.provider]} · {kindLabels[item.kind]}{r.embed?' · lecteur intégré':''}</small>
            {r.problem&&<small className="warning-inline">{r.problem}</small>}
          </div>
          <div className="nv-medialib-actions">
            {item.kind==='video'&&isCloudMediaRef(item.data)&&<button type="button" disabled={!!retryingVideo} onClick={()=>onRetryVideo?.(item.data!)}>{retryingVideo===item.data?'Récupération…':'Récupérer la vidéo'}</button>}
            {item.kind==='pdf'&&<button type="button" aria-label={'Voir '+item.name} title="Voir le PDF" onClick={()=>setPreviewId(item.id)}><ExternalLink size={15}/></button>}
            {canApply&&<button type="button" className="is-primary" onClick={()=>onApply(item)} title="Utiliser dans le point sélectionné">Utiliser</button>}
            {item.provider!=='local'&&item.kind!=='pdf'&&<><a href={item.url} target="_blank" rel="noopener noreferrer" aria-label="Ouvrir le lien" title="Ouvrir le lien"><ExternalLink size={15}/></a>
            <button type="button" aria-label="Copier le lien" title="Copier le lien" onClick={()=>void navigator.clipboard?.writeText(item.url)}><Copy size={15}/></button></>}
            <button type="button" aria-label="Retirer de la bibliothèque" title="Retirer de la bibliothèque" onClick={async ()=>{if(await confirmAsk('Retirer « '+item.name+' » de la bibliothèque ? Les points qui l’utilisent déjà ne changent pas.'))onChange(items.filter(i=>i.id!==item.id));}}><Trash2 size={15}/></button>
          </div>
        </li>;})}
    </ul>
    {targetKind?<small className="hint-inline">Point sélectionné : <b>{selected!.title||'(sans titre)'}</b> — touche « Utiliser » pour lui donner cette {targetKind==='photo'?'photo':'vidéo'}.</small>
      :<small className="hint-inline">Astuce : fais glisser la vignette d’une photo ou vidéo directement dans le panorama 360° pour créer son point !</small>}
    {preview&&<PlanModal icon={<FileText size={22}/>} title="Vérifier le document PDF" onClose={()=>setPreviewId(null)}>
      <PdfAttachment key={preview.id} source={resolveLink(preview).pdf} name={preview.name} local={preview.provider==='local'}/>
    </PlanModal>}
  </div>;
}
