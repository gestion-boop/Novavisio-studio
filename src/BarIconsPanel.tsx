import {useEffect,useRef,useState,type ReactNode} from 'react';
import {barUsesIconImage,type BarStyle,type BottomBarItem,type CustomIcon,type StudioProject} from './storage';
import {BarGlyph} from './EditorPanorama';
import {glyphs,GLYPH_LABELS} from './glyphSet';
import {paletteSwatchesFromLogo} from './svgIcons';
import './barIconsPanel.css';

/**
 * Panneau fusionné « Barre et icônes » (maquette validée par Sylvain le 2026-12-20).
 *
 * Un seul écran remplace, pour le flux barre/icônes, les cinq écrans séparés de
 * la barre (Boutons, Couleurs, Dimensions, Harmoniser, Skins) et le bloc sombre
 * du module Icônes : à gauche la liste des boutons et les réglages globaux de la
 * barre, au centre TOUT le bouton sélectionné (aperçu 3 états, éditeur existant,
 * choix du pictogramme, couleurs, dimensions), à droite l'aperçu en direct
 * existant (StudioPreview, rendu par main.tsx à côté de ce panneau).
 *
 * Ce composant ne contient AUCUNE logique métier nouvelle : l'éditeur du bouton
 * (nom, action, destination, carte intelligente, plus d'options), la liste des
 * boutons (tri, suppression, ajout), la bibliothèque générale, la bibliothèque
 * de packs et les dimensions sont les blocs JSX existants de main.tsx, reçus en
 * propriétés (slots) et donc câblés sur les mêmes états et handlers. Les seuls
 * champs rendus ici (couleurs de la barre, disposition, bascules globales)
 * appellent exactement les mêmes handlers que les anciens écrans
 * (changeBarStyle / setProject).
 *
 * Lot P1 : ce panneau est la SEULE surface d'édition de la barre du bas. Les
 * anciens écrans séparés (hub « bar » et page barV2 de main.tsx) ont été
 * supprimés ; leurs blocs « Couleurs et contours » complets et « Harmoniser
 * les boutons » sont reçus en slots (colorsFull / uniform) et s'ouvrent ICI,
 * sous les réglages du bouton — aucun réglage n'a été perdu.
 */

/** Aperçu des 3 états du bouton, côte à côte et en grand (Normal / Survol / Pressé). */
function BarButtonStates({style,item,icons}:{style:BarStyle;item:BottomBarItem;icons:CustomIcon[]}){
  const usesImage=barUsesIconImage(style,item);
  const src=(id?:string)=>icons.find(i=>i.id===id)?.dataUrl;
  const normal=usesImage?src(item.iconId):undefined;
  const hover=usesImage?(src(item.hoverIconId)??normal):undefined;
  const pressed=usesImage?(src(item.pressedIconId)??hover):undefined;
  const states=[['Normal',normal,'is-normal'],['Survol',hover,'is-hover'],['Pressé',pressed,'is-pressed']] as const;
  return <div className="nv-fused-states">
    {states.map(([label,url,stateClass])=><figure key={stateClass} className="nv-fused-state">
      {url?<img src={url} alt=""/>:<span className={'nv-fused-disc '+stateClass} style={{background:style.button,color:style.icon,borderColor:style.buttonOutline,borderWidth:style.glossyOutlineWidth}}><BarGlyph name={item.builtinIcon??'info'}/></span>}
      <figcaption>{label}</figcaption>
    </figure>)}
  </div>;
}

/** Champ couleur « pastille + code hex », même présentation que la maquette. */
function ColorField({label,value,onChange}:{label:string;value:string;onChange:(value:string)=>void}){
  return <label className="nv-fused-color">
    <span className="nv-fused-color-label">{label}</span>
    <span className="nv-fused-color-box">
      <input type="color" value={value} aria-label={label} onChange={e=>onChange(e.target.value)}/>
      <small>{value}</small>
    </span>
  </label>;
}

type LogoColorTarget='background'|'button'|'buttonOutline'|'icon';
const LOGO_TARGETS:Array<[LogoColorTarget,string]>=[
  ['background','Fond de barre'],
  ['button','Fond des boutons'],
  ['buttonOutline','Contour'],
  ['icon','Pictogramme'],
];

/**
 * Logo du client à côté des couleurs : pastilles extraites du logo et pipette
 * directement dans le logo, appliquées au champ choisi — la charte graphique
 * se reprend à l'œil, sans jongler entre deux fenêtres (demande de Sylvain,
 * 2026-12-21). Le logo est celui de l'introduction du projet.
 */
function LogoPalette({logo,onChangeBarStyle}:{logo?:string;onChangeBarStyle:(patch:Partial<BarStyle>)=>void}){
  const [target,setTarget]=useState<LogoColorTarget>('background');
  const [swatches,setSwatches]=useState<string[]>([]);
  const [note,setNote]=useState('');
  const sampleRef=useRef<HTMLCanvasElement|null>(null);
  useEffect(()=>{
    setSwatches([]);
    if(!logo)return;
    let live=true;
    paletteSwatchesFromLogo(logo).then(colors=>{if(live)setSwatches(colors);}).catch(()=>{if(live)setSwatches([]);});
    const image=new Image();
    image.crossOrigin='anonymous';
    image.onload=()=>{
      const k=Math.min(1,512/Math.max(image.naturalWidth||1,image.naturalHeight||1));
      const canvas=document.createElement('canvas');
      canvas.width=Math.max(1,Math.round((image.naturalWidth||1)*k));
      canvas.height=Math.max(1,Math.round((image.naturalHeight||1)*k));
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      if(ctx){ctx.drawImage(image,0,0,canvas.width,canvas.height);sampleRef.current=canvas;}
    };
    image.src=logo;
    return ()=>{live=false;};
  },[logo]);
  if(!logo)return <p className="nv-fused-note">Charte graphique : ajoute le logo du client dans l’écran d’introduction, il apparaîtra ici à côté des couleurs, avec ses couleurs prêtes à appliquer.</p>;
  const targetLabel=LOGO_TARGETS.find(([key])=>key===target)?.[1]??'';
  const apply=(hex:string,origin:string)=>{
    onChangeBarStyle({[target]:hex} as Partial<BarStyle>);
    setNote(origin+' '+hex+' → '+targetLabel);
  };
  const pickFromLogo=(e:React.MouseEvent<HTMLImageElement>)=>{
    const canvas=sampleRef.current,img=e.currentTarget;
    if(!canvas)return;
    const rect=img.getBoundingClientRect();
    const scale=Math.min(rect.width/img.naturalWidth,rect.height/img.naturalHeight);
    const dw=img.naturalWidth*scale,dh=img.naturalHeight*scale;
    const nx=(e.clientX-rect.left-(rect.width-dw)/2)/scale,ny=(e.clientY-rect.top-(rect.height-dh)/2)/scale;
    if(nx<0||ny<0||nx>=img.naturalWidth||ny>=img.naturalHeight)return;
    const ctx=canvas.getContext('2d');
    if(!ctx)return;
    const kx=canvas.width/img.naturalWidth,ky=canvas.height/img.naturalHeight;
    const px=ctx.getImageData(Math.min(canvas.width-1,Math.floor(nx*kx)),Math.min(canvas.height-1,Math.floor(ny*ky)),1,1).data;
    if(px[3]<128){setNote('Zone transparente du logo : choisis une partie pleine.');return;}
    const hex='#'+[px[0],px[1],px[2]].map(v=>v.toString(16).padStart(2,'0')).join('');
    apply(hex,'Couleur prélevée');
  };
  return <div className="nv-fused-logo">
    <span className="nv-fused-color-label">Charte du client (logo)</span>
    <img className="nv-fused-logo-img" src={logo} alt="Logo du client — clique pour prélever une couleur" title="Clique dans le logo pour prélever cette couleur" onClick={pickFromLogo}/>
    <div className="nv-fused-toggle" role="group" aria-label="Appliquer les couleurs du logo à">
      {LOGO_TARGETS.map(([key,label])=><button type="button" key={key} aria-pressed={target===key} onClick={()=>setTarget(key)}>{label}</button>)}
    </div>
    {swatches.length>0&&<div className="nv-fused-logo-swatches">
      {swatches.map(hex=><button type="button" key={hex} className="nv-fused-logo-swatch" style={{background:hex}} title={hex+' → '+targetLabel} aria-label={'Appliquer '+hex+' à '+targetLabel} onClick={()=>apply(hex,'Pastille')}/>)}
    </div>}
    <small className="nv-fused-note">{note||'Clique une pastille, ou directement dans le logo, pour appliquer la couleur au champ choisi.'}</small>
  </div>;
}

export function BarIconsPanel({project,selectedBar,buttonList,buttonEditor,generalLibrary,packsLibrary,dimensions,colorsFull,uniform,onChangeBarStyle,onPatchProject,onOpenSkins,onSaveProject,onPickGlyph}:{
  project:StudioProject;
  selectedBar:BottomBarItem|null;
  /** Liste existante des boutons (tri par poignées, sélection, suppression, ajout, modèle) — bloc JSX de main.tsx. */
  buttonList:ReactNode;
  /** Éditeur existant du bouton sélectionné (nom, action, destination, carte intelligente, plus d'options) — bloc JSX de main.tsx. */
  buttonEditor:ReactNode;
  /** Bibliothèque générale de pictogrammes ciblée sur le bouton sélectionné — bloc JSX de main.tsx. */
  generalLibrary:ReactNode;
  /** Bibliothèque de packs (Normal / Survol / Pressé) ciblée sur le bouton sélectionné — bloc JSX de main.tsx. */
  packsLibrary:ReactNode;
  /** Dimensions existantes de la barre (taille commune + largeur) — bloc JSX de main.tsx (BarDimensions). */
  dimensions:ReactNode;
  /** Bloc « Couleurs et contours » complet des anciens écrans séparés — bloc JSX de main.tsx, intégré ici (lot P1). */
  colorsFull:ReactNode;
  /** Bloc « Harmoniser les boutons » (BarUniformPanel) des anciens écrans séparés — bloc JSX de main.tsx, intégré ici (lot P1). */
  uniform:ReactNode;
  /** Choix d'un pictogramme en traits (liste unique de glyphSet.ts) pour le bouton sélectionné. */
  onPickGlyph:(name:string)=>void;
  onChangeBarStyle:(patch:Partial<BarStyle>)=>void;
  onPatchProject:(patch:Partial<StudioProject>)=>void;
  onOpenSkins:()=>void;
  onSaveProject:()=>void;
}){
  const style=project.barStyle;
  const [extra,setExtra]=useState<'colors'|'uniform'|null>(null);
  return <div className="nv-fused">
    <div className="section-title">BARRE ET ICÔNES <span className="counter">{project.bottomBar.length}</span></div>
    <p className="hint">Un seul panneau pour toute la barre du bas : ajouter, modifier, ordonner, supprimer — clique un bouton dans la liste, tout se règle ici. L’aperçu en direct reste visible à droite.</p>
    <div className="nv-fused-grid">
      <div className="nv-fused-left">
        <section className="nv-fused-card">
          <h4>Boutons de la barre</h4>
          {buttonList}
        </section>
        <section className="nv-fused-card">
          <h4>La barre <small>(tous les boutons)</small></h4>
          <ColorField label="Fond de barre" value={style.background} onChange={value=>onChangeBarStyle({background:value})}/>
          <LogoPalette logo={project.introDesign?.logoDataUrl} onChangeBarStyle={onChangeBarStyle}/>
          <label className="nv-fused-field">
            <span>Disposition</span>
            <select value={style.barrePilule?'pilule':'classique'} onChange={e=>onChangeBarStyle({barrePilule:e.target.value==='pilule'})}>
              <option value="classique">Pilule — boutons ronds en relief, icônes seules</option>
              <option value="pilule">Classique — à plat, libellés sous les icônes</option>
            </select>
          </label>
          <label className="toggle-row"><input type="checkbox" checked={style.boutonsRelief3D===true} onChange={e=>onChangeBarStyle({boutonsRelief3D:e.target.checked})}/> Boutons en relief 3D</label>
          <label className="toggle-row"><input type="checkbox" checked={style.planHautDroite===true} onChange={e=>onChangeBarStyle({planHautDroite:e.target.checked})}/> Bouton Plan centré en haut</label>
          <label className="toggle-row"><input type="checkbox" checked={project.barIconTrim===true} onChange={e=>onPatchProject({barIconTrim:e.target.checked})}/> Remplir les boutons (rogner les marges)</label>
          <button type="button" className="nv-fused-skin" onClick={onOpenSkins}>Enregistrer comme skin</button>
          <p className="nv-fused-note">Un seul endroit pour ces réglages, plus de doublons avec les skins.</p>
        </section>
      </div>
      <div className="nv-fused-center">
        {selectedBar?<>
          <div className="nv-fused-buttontitle">
            <strong>{selectedBar.title||'Bouton'}</strong>
            <span>Tout se règle ici : icône, états, couleurs, taille, destination.</span>
          </div>
          <section className="nv-fused-card">
            <h4>Aperçu du bouton</h4>
            <BarButtonStates style={style} item={selectedBar} icons={project.icons}/>
          </section>
          <section className="nv-fused-card nv-fused-editorcard">
            {buttonEditor}
          </section>
          <section className="nv-fused-card">
            <h4>Choisir un pictogramme</h4>
            <div className="nv-glyph-block">
              <strong>Pictogrammes en traits</strong>
              <small>Ils prennent seuls les couleurs de la barre, en Pilule comme en Classique.</small>
              <div className="nv-glyph-grid" role="group" aria-label="Pictogrammes en traits">
                {(Object.keys(glyphs) as (keyof typeof glyphs)[]).map(key=>{
                  const on=(selectedBar.builtinIcon??'info')===key&&!(selectedBar.iconId&&barUsesIconImage(style,selectedBar));
                  return <button type="button" key={key} className={on?'is-on':''} aria-pressed={on} title={GLYPH_LABELS[key]} onClick={()=>onPickGlyph(key)}>
                    <BarGlyph name={key}/><span>{GLYPH_LABELS[key]}</span>
                  </button>;
                })}
              </div>
            </div>
            {generalLibrary}
            {packsLibrary}
          </section>
          <section className="nv-fused-card">
            <h4>Réglages</h4>
            <div className="nv-fused-settings">
              <div className="nv-fused-colors">
                <ColorField label="Fond" value={style.button} onChange={value=>onChangeBarStyle({button:value})}/>
                <ColorField label="Contour" value={style.buttonOutline} onChange={value=>onChangeBarStyle({buttonOutline:value})}/>
                <ColorField label="Pictogramme" value={style.icon} onChange={value=>onChangeBarStyle({icon:value})}/>
                <small className="nv-fused-note">Couleurs de la barre, communes à tous les boutons.</small>
                <button type="button" className="nv-fused-more" aria-expanded={extra==='colors'} onClick={()=>setExtra(e=>e==='colors'?null:'colors')}>Toutes les couleurs et contours {extra==='colors'?'▴':'▾'}</button>
              </div>
              <div className="nv-fused-dims">
                {dimensions}
                <button type="button" className="nv-fused-more" aria-expanded={extra==='uniform'} onClick={()=>setExtra(e=>e==='uniform'?null:'uniform')}>Harmoniser les boutons {extra==='uniform'?'▴':'▾'}</button>
              </div>
            </div>
            {extra==='colors'&&<div className="nv-fused-extra">{colorsFull}</div>}
            {extra==='uniform'&&<div className="nv-fused-extra">{uniform}</div>}
            <button type="button" className="nv-fused-save" onClick={onSaveProject}>Enregistrer le bouton</button>
          </section>
        </>:<p className="hint">Sélectionne un bouton dans la liste pour le modifier.</p>}
      </div>
    </div>
  </div>;
}
