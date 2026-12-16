import {useState} from 'react';
import type {BarStyle,BottomBarItem,StudioProject} from './storage';
import {BAR_ICON_DEFAULT,barIconSize,withBarSize} from './storage';
import {applyLogoBarPalette,PRESET_PROPOSALS} from './skinPalette';
import {ClientColorProposals} from './ClientSetupSteps';
import {standardizeProjectIcons,type StandardTheme} from './standardizeIcons';
import {confirmAsk} from './confirmDialog';
import {recolorBarIcons,restoreBarImages,type BarIconColors} from './barRecolor';

const ICON_COLOR_FIELDS:Array<{key:'button'|'buttonOutline'|'icon';label:string}>=[
  {key:'button',label:'Fond'},
  {key:'buttonOutline',label:'Contour'},
  {key:'icon',label:'Pictogramme'},
];

type Props={
  project:StudioProject;
  selectedBar:BottomBarItem|null;
  setProject:(update:(p:StudioProject)=>StudioProject)=>void;
  onStyle:(style:Partial<BarStyle>)=>void;
  onMessage:(message:string)=>void;
  /** Couleurs réelles de la barre telle que la voit le visiteur. */
  theme:StandardTheme;
};

/** Raccourcis visibles pour toute la barre du bas : mêmes tailles d'icônes, mêmes marges, mêmes couleurs. Chaque bouton agit sur TOUS les boutons à la fois. */
export function BarUniformPanel({project,selectedBar,setProject,onStyle,onMessage,theme}:Props){
  const [busy,setBusy]=useState(false);
  const size=selectedBar?barIconSize(selectedBar):BAR_ICON_DEFAULT;
  const count=project.bottomBar.length;
  if(!count)return null;
  const uniformSize=()=>{
    setProject(p=>withBarSize(p,size));
    onMessage('Toutes les icônes de la barre ont maintenant la même taille : '+size+' px.');
  };
  const uniformFit=async()=>{
    setBusy(true);
    try{
      // Le rognage (barIconTrim) remplit déjà chaque bouton : zoom remis à 100 % pour que toutes les icônes aient exactement la même taille.
      const zooms=new Map<string,number>();
      for(const item of project.bottomBar)if(project.icons.some(i=>i.id===item.iconId))zooms.set(item.id,100);
      setProject(p=>({...withBarSize(p,size),barIconTrim:true,
        bottomBar:p.bottomBar.map(b=>({...b,iconSize:size,...(zooms.has(b.id)?{iconZoom:100}:{})}))}));
      onMessage(zooms.size
        ?'Barre uniformisée : même taille ('+size+' px) et marges transparentes des '+zooms.size+' icône(s) ajustées.'
        :'Barre uniformisée : même taille ('+size+' px). Aucune icône importée à ajuster.');
    }finally{setBusy(false);}
  };
  /** Copie le réglage du bouton choisi (taille, zoom de l'icône, animation d'ouverture, police) vers tous les autres boutons. */
  const copyStyle=()=>{
    if(!selectedBar)return;
    const src=selectedBar;
    setProject(p=>({...withBarSize(p,barIconSize(src)),
      bottomBar:p.bottomBar.map(b=>({...b,iconSize:barIconSize(src),
        ...(src.iconZoom!==undefined&&b.iconId?{iconZoom:src.iconZoom}:{}),
        openAnimation:src.openAnimation,fontFamily:src.fontFamily}))}));
    onMessage('Le style du bouton « '+src.title+' » (taille, zoom, animation, police) est copié sur tous les boutons.');
  };
  const standardize=async()=>{
    if(!await confirmAsk('Standardiser toute la visite sur la bibliothèque d’icônes ?\n\n• Barre du bas : pictogrammes de la bibliothèque aux couleurs de la barre.\n• Flèches, photos, vidéos, infos, liens : icône de la bibliothèque, même couleur partout.\n• Croix, son, Paramètres : couleurs de la barre.\n\nLes sphères ne changent pas. Tu peux annuler avec Ctrl+Z.'))return;
    setBusy(true);
    try{
      const base=project;
      const result=await standardizeProjectIcons(base,theme);
      setProject(()=>result.project);
      onMessage('Visite standardisée sur la bibliothèque : barre et '+result.points+' point'+(result.points>1?'s':'')+' aux couleurs de la barre. Enregistre avec la disquette.');
    }catch(error){onMessage(error instanceof Error?error.message:String(error));}
    finally{setBusy(false);}
  };
  const recolor=(colors:BarIconColors)=>setProject(p=>recolorBarIcons(p,colors));
  const restoreImages=()=>{
    setProject(p=>restoreBarImages(p));
    onMessage('Images du pack rétablies sur toute la barre.');
  };
  const usingImages=!project.barStyle.useBarGlyphs||project.bottomBar.some(b=>b.useCustomIcon===true);
  return <section className="nv-bar-uniform" aria-label="Appliquer à toute la barre">
    <div className="nv-bar-recolor">
      <h4>Couleur des icônes <small>(tous les boutons)</small></h4>
      <div className="nv-bar-recolor-fields">
        {ICON_COLOR_FIELDS.map(f=><label key={f.key} className="nv-bar-recolor-field">
          <span>{f.label}</span>
          <input type="color" aria-label={'Couleur des icônes : '+f.label.toLowerCase()} value={project.barStyle[f.key]} onChange={e=>recolor({[f.key]:e.target.value})}/>
        </label>)}
      </div>
      {usingImages&&<small className="nv-bar-recolor-note">Choisir une couleur remplace les images du pack par les pictogrammes intégrés, sur toute la barre.</small>}
      {project.bottomBar.some(b=>b.iconId)&&<button type="button" className="style-reset" onClick={restoreImages} disabled={!project.barStyle.useBarGlyphs}>↺ Revenir aux images du pack</button>}
    </div>
    <h4>Appliquer à toute la barre <small>({count} boutons)</small></h4>
    <div className="nv-bar-uniform-actions">
      <button type="button" disabled={busy} onClick={uniformSize}>Mêmes tailles<small>{size} px pour tous</small></button>
      <button type="button" disabled={busy} onClick={()=>void uniformFit()}>Icônes uniformes<small>taille + marges ajustées</small></button>
      <button type="button" disabled={busy||!selectedBar} title={selectedBar?undefined:'Choisis d’abord un bouton dans la liste ou dans la barre'} onClick={copyStyle}>Copier ce bouton à tous<small>{selectedBar?'« '+selectedBar.title+' » : taille, zoom, animation':'choisis d’abord un bouton'}</small></button>
    </div>
    <div className="nv-bar-uniform-actions">
      <button type="button" disabled={busy} onClick={()=>void standardize()} title="Barre, points, croix, son et Paramètres : tout vient de la bibliothèque, aux couleurs de la barre">Tout standardiser (bibliothèque)<small>barre + points + croix : mêmes couleurs, sans pack importé</small></button>
    </div>
    <p className="nv-bar-uniform-label">Couleurs et style pour tous les boutons :</p>
    <div className="nv-skin-choices">{PRESET_PROPOSALS.map(p=><button type="button" key={p.name} onClick={()=>{onStyle(p.style);onMessage('Style « '+p.name+' » appliqué à toute la barre.');}}>
      <span className="nv-skin-preview" style={{background:p.style.background,borderColor:p.style.outline}}>{[0,1,2].map(k=><i key={k} style={{background:p.style.button,borderColor:p.style.buttonOutline}}><b style={{background:p.style.icon}}/></i>)}</span>
      <span>{p.name}</span></button>)}</div>
    <ClientColorProposals project={project} onPick={style=>{setProject(p=>({...p,barStyle:applyLogoBarPalette(p.barStyle,style)}));onMessage('Palette du logo appliquée à la barre.');}}/>
  </section>;
}
