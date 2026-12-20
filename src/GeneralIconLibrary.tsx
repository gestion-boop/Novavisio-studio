import {useEffect,useState} from 'react';
import {GENERAL_ICONS,GENERAL_ICON_GROUPS} from './generalIconCatalog';
import {DEFAULT_GENERAL_ICON,readGeneralIconDesign,renderGeneralIcon,type GeneralIconDesign} from './generalIconDesign';
import type {IconSetImages} from './IconSetCreator';
import {themeFromBarIcon} from './barIconTheme';
import './generalIconLibrary.css';

const V2_KEY='nvstudio-icon-ui-v2';
function readV2():boolean{try{return localStorage.getItem(V2_KEY)==='1';}catch{return false;}}


type IconState='normal'|'hover'|'pressed';
const PACK_SUFFIX={normal:'normal',hover:'survol',pressed:'presse'} as const;
const READY_PACKS=[
  {id:'burger-bordeaux',label:'Burger bordeaux et or',category:'Commandes et accessibilité',keywords:'menu paramètres'},
  {id:'inaya-video',label:'Vidéo INAYA.B',category:'Photos, vidéo et son',keywords:'vidéo inaya b terracotta lecture'},
] as const;
type ReadyPack=typeof READY_PACKS[number];
const packPath=(pack:ReadyPack,state:IconState)=>'/icons/packs/'+pack.id+'/'+PACK_SUFFIX[state]+'.png';

async function readPackImage(pack:ReadyPack,state:IconState):Promise<string>{
  const response=await fetch(packPath(pack,state));
  if(!response.ok)throw Error('Impossible de charger le pack « '+pack.label+' ».');
  const png=await response.blob();
  if(png.type!=='image/png')throw Error('Le fichier du pack n’est pas un PNG.');
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(String(reader.result));
    reader.onerror=()=>reject(Error('Impossible de lire l’image du pack.'));
    reader.readAsDataURL(png);
  });
}

async function readPack(pack:ReadyPack):Promise<IconSetImages>{
  const [normal,hover,pressed]=await Promise.all((['normal','hover','pressed'] as const).map(state=>readPackImage(pack,state)));
  return {normal,hover,pressed};
}

const STORAGE_KEY='nvstudio-general-icon-models';
type Model={name:string;design:GeneralIconDesign};

function readModels():Model[]{
  try{
    const list:unknown=JSON.parse(localStorage.getItem(STORAGE_KEY)??'[]');
    if(!Array.isArray(list))return [];
    return list.filter(model=>typeof model?.name==='string'&&readGeneralIconDesign(model.design)).slice(0,100);
  }catch{return [];}
}

function validHex(c:string|undefined,fallback:string):string{
  return typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c)?c:fallback;
}

export function GeneralIconLibrary({onAdd,applyLabel,barTheme:barThemeProp,barIcon,onPreview,currentBook}:{
  /** Image du bouton de la barre : ses couleurs réelles priment sur celles du réglage quand la barre est dessinée par des images. */
  barIcon?:string;
  /** Couleurs de la barre du bas : bouton, contour du bouton, icône. */
  barTheme?:{button:string;buttonOutline:string;icon:string;glossyOutlineWidth?:number};
  onAdd:(label:string,images:IconSetImages,apply:boolean)=>Promise<void>;
  applyLabel?:string;
  onPreview?:(design:GeneralIconDesign)=>void;
  currentBook?:Partial<IconSetImages>;
}){
  const [imageTheme,setImageTheme]=useState<{button:string;buttonOutline:string;icon:string}|null>(null);
  useEffect(()=>{
    let alive=true;
    setImageTheme(null);
    if(barIcon)void themeFromBarIcon(barIcon).then(t=>{if(alive)setImageTheme(t);});
    return ()=>{alive=false;};
  },[barIcon]);
  const barTheme=imageTheme?{...imageTheme,glossyOutlineWidth:barThemeProp?.glossyOutlineWidth}:barThemeProp;
  const [v2,setV2Raw]=useState(readV2);
  const setV2=(on:boolean)=>{setV2Raw(on);try{localStorage.setItem(V2_KEY,on?'1':'0');}catch{/* préférence non enregistrée */}};
  const [useBarColors,setUseBarColors]=useState(!!barThemeProp);
  const [design,setDesign]=useState<GeneralIconDesign>(()=>barTheme?{
    ...DEFAULT_GENERAL_ICON,
    background:validHex(barTheme.button,DEFAULT_GENERAL_ICON.background),
    outline:validHex(barTheme.buttonOutline,DEFAULT_GENERAL_ICON.outline),
    outlineWidth:barTheme.glossyOutlineWidth,
      foreground:validHex(barTheme.icon,DEFAULT_GENERAL_ICON.foreground),
  }:DEFAULT_GENERAL_ICON);
  const [category,setCategory]=useState('');
  const [query,setQuery]=useState('');
  const [name,setName]=useState('');
  const [models,setModels]=useState(readModels);
  const [busy,setBusy]=useState(false);
  const [status,setStatus]=useState('');
  const [state,setState]=useState<IconState>('normal');
  const [packId,setPackId]=useState<ReadyPack['id']>();
  const selectedPack=READY_PACKS.find(pack=>pack.id===packId);

  useEffect(()=>{
    if(!barTheme||!useBarColors)return;
    setDesign(d=>({
      ...d,
      background:validHex(barTheme.button,d.background),
      outline:validHex(barTheme.buttonOutline,d.outline),
      outlineWidth:barTheme.glossyOutlineWidth,
      foreground:validHex(barTheme.icon,d.foreground),
      finish:d.finish==='clear'?'glossy':d.finish,
    }));
  },[barTheme?.button,barTheme?.buttonOutline,barTheme?.icon,barTheme?.glossyOutlineWidth,useBarColors]);

  useEffect(()=>{onPreview?.(design);},[design,onPreview]);
  const label=name.trim()||design.motif;
  const patch=(value:Partial<GeneralIconDesign>)=>setDesign(d=>({...d,...value}));
  const barPalette=(theme:NonNullable<typeof barTheme>):Partial<GeneralIconDesign>=>({
    background:validHex(theme.button,design.background),
    outline:validHex(theme.buttonOutline,design.outline),
    outlineWidth:theme.glossyOutlineWidth,
    foreground:validHex(theme.icon,design.foreground),
    finish:design.finish==='clear'?'glossy':design.finish,
  });
  const applyBarThemeNow=()=>{
    if(!barTheme)return;
    setUseBarColors(true);
    patch(barPalette(barTheme));
    setStatus('Couleurs de la barre reprises dans l’aperçu.');
  };
  const applyBarToBook=async()=>{
    if(!currentBook){applyBarThemeNow();return;}
    if(!barTheme||busy)return;
    setBusy(true);setStatus('');
    try{
      const sampled=barIcon?await themeFromBarIcon(barIcon):null;
      const theme=sampled?{...sampled,glossyOutlineWidth:barThemeProp?.glossyOutlineWidth}:barTheme;
      const themed={...design,...barPalette(theme),motif:'Livre',shape:'round',finish:'glossy'} as const;
      const images=await renderGeneralIcon(themed);
      const same=(['normal','hover','pressed'] as const).every(state=>currentBook[state]===images[state]);
      if(!same)await onAdd('Livre',images,true);
      setUseBarColors(true);setDesign(themed);
      setStatus(same?'Le Livre a déjà les couleurs de la barre.':'Livre recoloré et appliqué à ce popup. Le pack d’origine est conservé.');
    }catch(error){setStatus(error instanceof Error?error.message:String(error));}
    finally{setBusy(false);}
  };
  const searchable=(s:string)=>s.toLocaleLowerCase('fr').normalize('NFD').replace(/\p{Diacritic}/gu,'');
  const searchWords=searchable(query.trim()).split(/\s+/);
  const visiblePacks=READY_PACKS.filter(pack=>(!category||pack.category===category)&&
    searchWords.every(word=>searchable(pack.label+' '+pack.keywords).includes(word)));
  const filtered=GENERAL_ICONS.filter(icon=>(!category||icon.category===category)&&
    searchable(icon.label).includes(searchable(query.trim())));
  const displayedCount=filtered.length+visiblePacks.length;
  const Selected=(GENERAL_ICONS.find(icon=>icon.label===design.motif)??GENERAL_ICONS[0]).Glyph;

  function writeModels(next:Model[]){
    try{
      localStorage.setItem(STORAGE_KEY,JSON.stringify(next));
      setModels(next);
      setStatus('Modèles enregistrés sur cet appareil.');
    }catch{setStatus('Impossible d’enregistrer les modèles sur cet appareil.');}
  }

  async function add(apply:boolean,motifOverride?:string){
    setBusy(true);setStatus('');
    try{
      const effectiveDesign=motifOverride?{...design,motif:motifOverride}:design;
      const effectiveLabel=(name.trim()||effectiveDesign.motif);
      await onAdd(effectiveLabel,await renderGeneralIcon(effectiveDesign),apply);
      setStatus(apply&&applyLabel
        ?'Icône « '+effectiveLabel+' » créée et appliquée '+applyLabel+'.'
        :'Les trois états de « '+effectiveLabel+' » ont été ajoutés à la visite.');
    }catch(error){setStatus(error instanceof Error?error.message:String(error));}
    finally{setBusy(false);}
  }

  async function addReadyPack(pack:ReadyPack,apply:boolean){
    setBusy(true);setStatus('');
    try{
      await onAdd(pack.label,await readPack(pack),apply);
      setStatus('Pack « '+pack.label+' » '+(apply&&applyLabel?'appliqué '+applyLabel+'.':'ajouté : Normal, Survol et Pressé.'));
    }catch(error){setStatus(error instanceof Error?error.message:String(error));}
    finally{setBusy(false);}
  }

  async function downloadPack(){
    setBusy(true);setStatus('Création du pack PNG…');
    try{
      const {default:JSZip}=await import('jszip');
      const zip=new JSZip();
      for(const icon of filtered){
        const images=await renderGeneralIcon({...design,motif:icon.label});
        const slug=searchable(icon.label).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
        for(const [state,suffix] of [['normal','normal'],['hover','survol'],['pressed','presse']] as const){
          zip.file(slug+'_'+suffix+'.png',images[state].split(',')[1],{base64:true});
        }
      }
      for(const pack of visiblePacks){
        const images=await readPack(pack);
        for(const state of ['normal','hover','pressed'] as const){
          zip.file(pack.id+'_'+PACK_SUFFIX[state]+'.png',images[state].split(',')[1],{base64:true});
        }
      }
      const url=URL.createObjectURL(await zip.generateAsync({type:'blob'}));
      const link=document.createElement('a');
      link.href=url;link.download='NovaStudio-'+design.finish+'-'+design.shape+'.zip';
      document.body.append(link);link.click();link.remove();
      window.setTimeout(()=>URL.revokeObjectURL(url),60000);
      setStatus('Pack téléchargé : '+displayedCount+' pictogrammes en trois états.');
    }catch(error){setStatus(error instanceof Error?error.message:String(error));}
    finally{setBusy(false);}
  }

  if(v2){
    const swatchStyle={backgroundColor:design.finish==='clear'?'transparent':design.background,
      borderWidth:design.outlineWidth===undefined?undefined:design.outlineWidth,borderColor:design.finish==='clear'?'transparent':design.outline,color:design.foreground};
    const seg=<T extends string>(value:T,options:readonly (readonly [T,string])[],onPick:(v:T)=>void,disabled=false)=>
      <div className="nv-gil2-seg" role="group">{options.map(([v,l])=><button type="button" key={v} disabled={disabled} aria-pressed={value===v} onClick={()=>onPick(v)}>{l}</button>)}</div>;
    const swatch=(label:string,key:'background'|'outline'|'foreground',off=false)=><label className="nv-gil2-color"><input type="color" value={design[key]} disabled={off}
      onChange={e=>{setUseBarColors(false);patch({[key]:e.target.value});}}/><span>{label}</span><code>{design[key].toUpperCase()}</code></label>;
    return <div className="nv-general-icons nv-gil2">
      <div className="nv-gil2-top">
        <input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Rechercher un pictogramme : piscine, massage, accueil…" aria-label="Rechercher un pictogramme"/>
        {barTheme&&<label className="nv-gil2-toggle"><input type="checkbox" checked={useBarColors} onChange={e=>{setUseBarColors(e.target.checked);if(e.target.checked)applyBarThemeNow();}}/><span>Appliquer les couleurs de la barre</span></label>}
        <button type="button" className="nv-gil2-back" onClick={()=>setV2(false)}>Ancienne interface</button>
      </div>
      <div className="nv-gil2-chips" role="group" aria-label="Catégories">
        <button type="button" aria-pressed={!category} onClick={()=>setCategory('')}>Toutes <small>{GENERAL_ICONS.length+READY_PACKS.length}</small></button>
        {GENERAL_ICON_GROUPS.map(group=><button type="button" key={group.name} aria-pressed={category===group.name} onClick={()=>setCategory(group.name)}>{group.name}</button>)}
      </div>
      <div className="nv-gil2-body">
        <div className="nv-gil2-grid" aria-label="Pictogrammes">
          {visiblePacks.map(pack=><button type="button" key={pack.id} aria-pressed={selectedPack===pack} title={pack.label}
            onClick={()=>{setPackId(pack.id);setState('normal');setStatus('');}} onDoubleClick={()=>void addReadyPack(pack,!!applyLabel)}>
            <img src={packPath(pack,'normal')} alt="" width={46} height={46}/><span>{pack.label}</span></button>)}
          {filtered.map(({label:itemLabel,Glyph})=><button type="button" key={itemLabel} aria-pressed={!selectedPack&&design.motif===itemLabel} title={itemLabel}
            onClick={()=>{setPackId(undefined);patch({motif:itemLabel});}}
            onDoubleClick={()=>{setPackId(undefined);patch({motif:itemLabel});void add(!!applyLabel,itemLabel);}}>
            <span className={'nv-general-catalog-badge nv-gil2-badge '+design.shape+' '+design.finish} style={swatchStyle}><Glyph size={26} aria-hidden="true"/></span>
            <span>{itemLabel}</span></button>)}
          {!displayedCount&&<p className="hint">Aucun pictogramme trouvé.</p>}
        </div>
        <aside className="nv-gil2-side">
          <h4>Personnaliser · {selectedPack?selectedPack.label:design.motif}</h4>
          <div className="nv-gil2-states">
            {(['normal','hover','pressed'] as const).map(st=><button type="button" key={st} className={state===st?'is-on':''} onClick={()=>setState(st)}>
              {selectedPack?<img className="nv-general-pack-preview" src={packPath(selectedPack,st)} alt="" width={56} height={56}/>
                :<span className={'nv-general-icon-swatch '+design.shape+' '+design.finish+' '+st} style={swatchStyle}><Selected size={26} strokeWidth={2} aria-hidden="true"/></span>}
              <small>{st==='normal'?'Normal':st==='hover'?'Survol':'Pressé'}</small></button>)}
          </div>
          {selectedPack?<p className="hint">Les trois PNG d’origine sont conservés sans changement de couleurs.</p>:<>
            <div className="nv-gil2-field"><span>Style</span>{seg(design.finish,[['glossy','Glossy'],['matte','Plat'],['clear','Sans fond']] as const,v=>patch({finish:v}))}</div>
            <div className="nv-gil2-field"><span>Forme</span>{seg(design.shape,[['round','Rond'],['rounded','Carré arrondi'],['square','Carré']] as const,v=>patch({shape:v}),design.finish==='clear')}</div>
            <div className="nv-gil2-colors">{swatch('Fond','background',design.finish==='clear')}{swatch('Contour','outline',design.finish==='clear')}{swatch('Pictogramme','foreground')}</div>
            <label className="nv-gil2-field"><span>Nom du modèle</span><input value={name} maxLength={100} onChange={e=>setName(e.target.value)} placeholder={design.motif}/></label>
          </>}
          <div className="nv-gil2-actions">
            <button type="button" className="primary" disabled={busy} onClick={()=>void(selectedPack?addReadyPack(selectedPack,!!applyLabel):add(!!applyLabel))}>
              {applyLabel?'Appliquer '+applyLabel:'Ajouter à la visite'}</button>
            {applyLabel&&<button type="button" className="import" disabled={busy} onClick={()=>void(selectedPack?addReadyPack(selectedPack,false):add(false))}>Ajouter sans appliquer</button>}
            {!selectedPack&&<button type="button" className="import" onClick={()=>writeModels([{name:label,design},...models.filter(m=>m.name!==label)].slice(0,100))}>Enregistrer le modèle</button>}
          </div>
          {models.length>0&&<label className="nv-gil2-field"><span>Mes modèles</span><select value="" onChange={e=>{
            const model=models.find(m=>m.name===e.target.value);if(model){setPackId(undefined);setUseBarColors(false);setDesign(model.design);setName(model.name);}
          }}><option value="">Charger un modèle</option>{models.map(model=><option key={model.name}>{model.name}</option>)}</select></label>}
          {status&&<p className="hint" role="status">{status}</p>}
        </aside>
      </div>
    </div>;
  }

  return <div className="nv-general-icons">
    <button type="button" className="nv-gil2-try" onClick={()=>setV2(true)}>✨ Essayer la nouvelle interface (test)</button>
    {barTheme&&!selectedPack&&<div className="nv-general-bar-theme-banner">
      <label className="toggle-row">
        <input type="checkbox" checked={useBarColors} onChange={e=>{
          const on=e.target.checked;
          setUseBarColors(on);
          if(on)applyBarThemeNow();
        }}/>
        <span>🎨 Appliquer le thème de la barre aux icônes choisies</span>
      </label>
      <button type="button" className="tool" disabled={busy} onClick={()=>void applyBarToBook()} title={currentBook?'Appliquer les couleurs de la barre au Livre de ce popup':'Synchroniser le fond, le contour et le pictogramme avec la barre du bas'}>
        🎨 Couleurs de la barre
      </button>
    </div>}
    <div className="nv-general-icon-filters">
      <label>Rechercher un pictogramme<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Ex. piscine, massage, accueil…"/></label>
      <label>Catégorie<select value={category} onChange={e=>setCategory(e.target.value)}>
        <option value="">Toutes les catégories ({GENERAL_ICONS.length+READY_PACKS.length})</option>
        {GENERAL_ICON_GROUPS.map(group=><option key={group.name}>{group.name}</option>)}
      </select></label>
    </div>
    <div className="nv-general-icon-catalog" aria-label="Pictogrammes">
      {visiblePacks.map(pack=><button type="button" key={pack.id} aria-pressed={selectedPack===pack}
        onClick={()=>{setPackId(pack.id);setState('normal');setStatus('');}}
        onDoubleClick={()=>void addReadyPack(pack,!!applyLabel)}
        title={'Choisir le pack « '+pack.label+' »'}>
        <img className="nv-general-catalog-pack" src={packPath(pack,'normal')} alt="" width={34} height={34}/>
        <span>{pack.label}</span>
      </button>)}
      {filtered.map(({label:itemLabel,Glyph})=><button type="button" key={itemLabel} aria-pressed={!selectedPack&&design.motif===itemLabel}
        onClick={()=>{setPackId(undefined);patch({motif:itemLabel});}}
        onDoubleClick={()=>{setPackId(undefined);patch({motif:itemLabel});void add(!!applyLabel,itemLabel);}}
        title={applyLabel?`Cliquer pour prévisualiser « ${itemLabel} » · Double-cliquer pour l'appliquer ${applyLabel}`:`Choisir « ${itemLabel} »`}>
        <span className={'nv-general-catalog-badge '+design.shape+' '+design.finish}
          style={{
            backgroundColor:design.finish==='clear'?'transparent':design.background,
            borderWidth:design.outlineWidth===undefined?undefined:design.outlineWidth, borderColor:design.finish==='clear'?'transparent':design.outline,
            color:design.foreground
          }}>
          <Glyph size={20} aria-hidden="true"/>
        </span>
        <span>{itemLabel}</span>
      </button>)}
      {!displayedCount&&<p className="hint">Aucun pictogramme trouvé.</p>}
    </div>
    {selectedPack?<div className="nv-general-icon-editor">
      <div className="nv-general-icon-sample">
        <img className="nv-general-pack-preview" src={packPath(selectedPack,state)} alt="" width={85} height={85}/>
        <label>État de l’aperçu<select value={state} onChange={e=>setState(e.target.value as IconState)}>
          <option value="normal">Normal</option><option value="hover">Survol</option><option value="pressed">Pressé</option>
        </select></label>
      </div>
      <div>
        <strong>{selectedPack.label}</strong>
        <p className="hint">Les trois PNG d’origine sont conservés sans changement de couleurs.</p>
        <div className="nv-general-icon-actions">
          <button type="button" className="primary" disabled={busy} onClick={()=>void addReadyPack(selectedPack,!!applyLabel)}>
            {applyLabel?'Appliquer '+applyLabel:'Ajouter « '+selectedPack.label+' » à la visite'}
          </button>
          {applyLabel&&<button type="button" className="import" disabled={busy} onClick={()=>void addReadyPack(selectedPack,false)}>Ajouter sans appliquer</button>}
        </div>
      </div>
    </div>:<>
    <div className="nv-general-icon-editor">
      <div className="nv-general-icon-sample">
        <div className={'nv-general-icon-swatch '+design.shape+' '+design.finish+' '+state}
          style={{backgroundColor:design.finish==='clear'?'transparent':design.background,
            borderWidth:design.outlineWidth===undefined?undefined:design.outlineWidth, borderColor:design.finish==='clear'?'transparent':design.outline,color:design.foreground}}>
          <Selected size={44} strokeWidth={2} aria-hidden="true"/>
        </div>
        <label>État de l’aperçu<select value={state} onChange={e=>setState(e.target.value as typeof state)}>
          <option value="normal">Normal</option><option value="hover">Survol</option><option value="pressed">Pressé</option>
        </select></label>
      </div>
      <div className="nv-general-icon-options">
        <label>Finition<select value={design.finish} onChange={e=>patch({finish:e.target.value as GeneralIconDesign['finish']})}>
          <option value="glossy">Glossy</option><option value="matte">Plat</option><option value="clear">Sans fond</option>
        </select></label>
        <label>Forme<select value={design.shape} disabled={design.finish==='clear'} onChange={e=>patch({shape:e.target.value as GeneralIconDesign['shape']})}>
          <option value="round">Rond</option><option value="square">Carré</option><option value="rounded">Carré arrondi</option>
        </select></label>
        <label>Fond<input type="color" value={design.background} disabled={design.finish==='clear'} onChange={e=>{setUseBarColors(false);patch({background:e.target.value});}}/></label>
        <label>Contour<input type="color" value={design.outline} disabled={design.finish==='clear'} onChange={e=>{setUseBarColors(false);patch({outline:e.target.value});}}/></label>
        <label>Pictogramme<input type="color" value={design.foreground} onChange={e=>{setUseBarColors(false);patch({foreground:e.target.value});}}/></label>
        {barTheme&&<button type="button" className="quiet" onClick={applyBarThemeNow}>Couleurs de la barre</button>}
      </div>
    </div>
    <label>Nom du modèle<input value={name} maxLength={100} onChange={e=>setName(e.target.value)} placeholder={design.motif}/></label>
    <div className="nv-general-icon-actions">
      <button type="button" className="primary" disabled={busy} onClick={()=>void add(!!applyLabel)}>
        {applyLabel?'Créer et appliquer '+applyLabel:'Ajouter « '+label+' » à la visite'}
      </button>
      {applyLabel&&<button type="button" className="import" disabled={busy} onClick={()=>void add(false)}>Ajouter sans appliquer</button>}
      <button type="button" className="import" onClick={()=>writeModels([{name:label,design},...models.filter(m=>m.name!==label)].slice(0,100))}>Enregistrer le modèle</button>
    </div>
    </>}
    <button type="button" className="import" disabled={busy||!displayedCount} onClick={()=>void downloadPack()}>
      Télécharger les {displayedCount} pictogrammes affichés en ZIP
    </button>
    {models.length>0&&<label>Mes modèles sur cet appareil<select value="" onChange={e=>{
      const model=models.find(m=>m.name===e.target.value);if(model){setPackId(undefined);setUseBarColors(false);setDesign(model.design);setName(model.name);}
    }}>
      <option value="">Charger un modèle</option>{models.map(model=><option key={model.name}>{model.name}</option>)}
    </select></label>}
    {status&&<p className="hint" role="status">{status}</p>}
  </div>;
}
