import {useEffect,useState,type ReactNode} from 'react';
import {defaultPointGlyphs,pointContrast,pointGlyphs,pointStateColors,styledPointGlyph,type PointGlyph,type PointIconPalette} from './pointIconPalette';
import type {CustomIcon,Hotspot} from './storage';

export function PointGlyphIcon({glyph,size=20}:{glyph:PointGlyph;size?:number}){
  return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={pointGlyphs[glyph].path}/></svg>;
}
export function ProjectPointPalette({palette,onApply,disabled=false}:{palette:PointIconPalette;onApply:(next:PointIconPalette)=>void;disabled?:boolean}){
  const [draft,setDraft]=useState(palette);
  useEffect(()=>setDraft(palette),[palette.background,palette.ink]);
  const contrast=pointContrast(draft);
  return <div className="nv-simple-palette">
    <p>Cette palette ne change que les pictogrammes NovaStudio de ce projet. Les logos et PNG importés restent intacts.</p>
    <div>{(['background','ink'] as const).map(key=><label key={key}>{key==='background'?'Fond':'Pictogramme'}
      <input type="color" value={draft[key]} disabled={disabled} onChange={e=>setDraft(p=>({...p,[key]:e.target.value}))}/></label>)}</div>
    {contrast<3&&<p role="status">Choisis des couleurs plus contrastées.</p>}
    <button type="button" className="primary" disabled={disabled||contrast<3||(draft.background===palette.background&&draft.ink===palette.ink)} onClick={()=>onApply(draft)}>Appliquer à ce projet</button>
  </div>;
}
export function PointStyleControls({point,icons,palette,choose,disabled,children,onApplyPalette,barPalette}:{point:Hotspot;icons:CustomIcon[];palette:PointIconPalette;choose:(glyph:PointGlyph)=>void;disabled:boolean;children:ReactNode;onApplyPalette:(next:PointIconPalette,adopt?:boolean)=>void;barPalette:PointIconPalette|null}){
  const [query,setQuery]=useState('');
  const [paletteOpen,setPaletteOpen]=useState(false);
  const chosen=styledPointGlyph(point.iconId);
  const glyph=chosen??defaultPointGlyphs[point.type];
  const customized=!!point.iconId&&!chosen;
  const normal=icons.find(i=>i.id===point.iconId);
  const hover=icons.find(i=>i.id===point.hoverIconId)??normal;
  const pressed=icons.find(i=>i.id===point.pressedIconId)??hover;
  const catalog=Object.keys(pointGlyphs) as PointGlyph[];
  const result=catalog.filter(k=>pointGlyphs[k].label.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  return <section className="nv-simple-style" aria-label="Style du point">
    <h4>Icône</h4>
    <label className="nv-simple-icon-search"><span>Rechercher un pictogramme</span><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Lien, clé, photo…"/></label>
    <div className="nv-simple-icons" role="group" aria-label="Pictogrammes NovaStudio">
      {result.map(k=><button type="button" key={k} aria-label={pointGlyphs[k].label} title={pointGlyphs[k].label} aria-pressed={chosen===k} disabled={disabled} onClick={()=>choose(k)}><PointGlyphIcon glyph={k}/></button>)}
    </div>
    {!result.length&&<p>Aucun pictogramme correspondant.</p>}
    <h4>Couleurs</h4>
    <button className="nv-simple-palette-open nv-copy-bar-palette" type="button" disabled={disabled||!barPalette} onClick={()=>{if(barPalette)onApplyPalette(barPalette,true);}}>
      {barPalette&&[barPalette.background,barPalette.ink].map((c,i)=><i key={i} style={{background:c}} aria-hidden="true"/>)} Reprendre les couleurs de la barre
    </button>
    <small>Harmonise les pictogrammes NovaStudio du projet. Les photos incrustées, sphères et logos sont conservés.</small>
    <button className="nv-simple-palette-open" type="button" onClick={()=>setPaletteOpen(v=>!v)} aria-expanded={paletteOpen} disabled={disabled}>
      {[palette.background,palette.ink].map((c,i)=><i key={i} style={{background:c}} aria-hidden="true"/>)} Palette du projet
    </button>
    {paletteOpen&&<ProjectPointPalette palette={palette} onApply={onApplyPalette} disabled={disabled}/>}
    <p>{customized?'Ce point utilise une image importée. La palette ne la recolore pas.':'Une palette pour ce projet, sans incidence sur les autres visites.'}</p>
    <h4>Aperçu de l’icône</h4>
    <div className="nv-simple-states" aria-label="États de l’icône sélectionnée">
      {(['normal','hover','pressed'] as const).map((state,i)=>{
        const col=pointStateColors(palette,state),img=[normal,hover,pressed][i];
        return <span key={state}><i style={{backgroundColor:col.background,color:col.ink}}>{img?<img src={img.dataUrl} alt=""/>:<PointGlyphIcon glyph={glyph} size={19}/>}</i>{['Normal','Survol','Clic'][i]}</span>;
      })}
    </div>
    {children}
  </section>;
}
