import type {ReactNode} from 'react';
import {barUsesIconImage,type BarStyle,type BottomBarItem,type CustomIcon,type StudioProject} from './storage';
import {BarGlyph} from './EditorPanorama';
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
 * (changeBarStyle / setProject). Les anciens écrans restent atteignables via
 * « Écrans séparés » (voir main.tsx).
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

export function BarIconsPanel({project,selectedBar,buttonList,buttonEditor,generalLibrary,packsLibrary,dimensions,onChangeBarStyle,onPatchProject,onOpenSkins,onOpenClassic,onSaveProject}:{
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
  onChangeBarStyle:(patch:Partial<BarStyle>)=>void;
  onPatchProject:(patch:Partial<StudioProject>)=>void;
  onOpenSkins:()=>void;
  onOpenClassic:(section?:string)=>void;
  onSaveProject:()=>void;
}){
  const style=project.barStyle;
  return <div className="nv-fused">
    <div className="section-title">BARRE ET ICÔNES <span className="counter">{project.bottomBar.length}</span></div>
    <p className="hint">Un seul panneau pour toute la barre du bas : clique un bouton dans la liste, tout se règle ici. L’aperçu en direct reste visible à droite.</p>
    <div className="nv-fused-grid">
      <div className="nv-fused-left">
        <section className="nv-fused-card">
          <h4>Boutons de la barre</h4>
          {buttonList}
        </section>
        <section className="nv-fused-card">
          <h4>La barre <small>(tous les boutons)</small></h4>
          <ColorField label="Fond de barre" value={style.background} onChange={value=>onChangeBarStyle({background:value})}/>
          <label className="nv-fused-field">
            <span>Disposition</span>
            <select value={style.barrePilule?'pilule':'classique'} onChange={e=>onChangeBarStyle({barrePilule:e.target.value==='pilule'})}>
              <option value="classique">Classique</option>
              <option value="pilule">Pilule</option>
            </select>
          </label>
          <label className="toggle-row"><input type="checkbox" checked={style.boutonsRelief3D===true} onChange={e=>onChangeBarStyle({boutonsRelief3D:e.target.checked})}/> Boutons en relief 3D</label>
          <label className="toggle-row"><input type="checkbox" checked={style.planHautDroite===true} onChange={e=>onChangeBarStyle({planHautDroite:e.target.checked})}/> Bouton Plan en haut à droite</label>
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
                <button type="button" className="nv-fused-more" onClick={()=>onOpenClassic('colors')}>Toutes les couleurs et contours →</button>
              </div>
              <div className="nv-fused-dims">
                {dimensions}
                <button type="button" className="nv-fused-more" onClick={()=>onOpenClassic('uniform')}>Harmoniser les boutons →</button>
              </div>
            </div>
            <button type="button" className="nv-fused-save" onClick={onSaveProject}>Enregistrer le bouton</button>
          </section>
        </>:<p className="hint">Sélectionne un bouton dans la liste pour le modifier.</p>}
      </div>
    </div>
  </div>;
}
