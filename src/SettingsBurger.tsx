import type {BarStyle,StudioProject} from './storage';
import {DEFAULT_SETTINGS_BURGER,settingsBurgerAppearance} from './settingsButton';
import './settingsBurger.css';

export function SettingsBurger({background,ink,outline,state}:{background:string;ink:string;outline?:string;state?:'normal'|'hover'|'pressed'}){
  return <svg viewBox="0 0 56 56" className={'nv-settings-burger-glyph'+(state?' is-'+state:'')} aria-hidden="true" focusable="false">
    <circle cx="28" cy="28" r="26" fill={background} stroke={outline??ink} strokeWidth="1.5"/>
    <path d="M17 21h22 M17 28h22 M17 35h22" fill="none" stroke={ink} strokeWidth="2.75" strokeLinecap="round"/>
  </svg>;
}

export function SettingsBurgerControls({value,onChange,panelColor,onPanelChange,palette,visible,onVisibilityChange,hasInfo}:{
  value:StudioProject['settingsBurger'];onChange:(value:NonNullable<StudioProject['settingsBurger']>)=>void;
  visible:boolean;onVisibilityChange:(visible:boolean)=>void;hasInfo:boolean;
  palette:BarStyle;panelColor?:string;onPanelChange:(color?:string)=>void;
}){
  const burger:NonNullable<StudioProject['settingsBurger']>=value??DEFAULT_SETTINGS_BURGER;
  const follows=burger.enabled&&burger.followBar;
  return <fieldset className="nv-burger-control">
    <legend>Apparence du bouton Paramètres</legend>
    <label className="toggle-row"><input type="checkbox" checked={visible} onChange={event=>onVisibilityChange(event.target.checked)}/> Afficher le bouton Paramètres dans la visite</label>
    <small>{hasInfo?'Le son et les langues se règlent dans Informations. Si tu affiches le bouton Paramètres, il ouvre aussi Informations.':visible?'Ajoute un point Informations dans la barre du bas pour y retrouver le son et les langues.':'Sans point Informations dans la barre du bas, le visiteur ne pourra pas régler le son ni changer de langue.'}</small>
    <label>Icône du bouton Paramètres
      <select value={burger.enabled?'burger':'existing'} onChange={event=>onChange({...burger,enabled:event.target.value==='burger'})}>
        <option value="existing">Icône actuelle (roue ou image)</option>
        <option value="burger">Menu burger rond personnalisable</option>
      </select>
    </label>
    {burger.enabled&&<>
      <label className="toggle-row"><input type="checkbox" checked={!!follows}
        onChange={event=>onChange({...burger,followBar:event.target.checked})}/> Reprendre les couleurs de la barre</label>
      {follows&&<small>Le bouton, le fond du panneau et les cases Son et Langue suivent la barre de la visite.</small>}
      <div className="nv-burger-control-preview">
        {(['normal','hover','pressed'] as const).map((state,index)=><div key={state}>
          <SettingsBurger {...settingsBurgerAppearance(burger,palette)} state={state}/>
          <small>{['Normal','Survol','Pressé'][index]}</small>
        </div>)}
      </div>
      {!follows&&<><div className="nv-vs-colors">
        <label>Fond du menu burger <input type="color" value={burger.background} onChange={event=>onChange({...burger,background:event.target.value})}/><small>{burger.background}</small></label>
        <label>Traits et contour du menu burger <input type="color" value={burger.ink} onChange={event=>onChange({...burger,ink:event.target.value})}/><small>{burger.ink}</small></label>
      </div>
      <button type="button" className="style-reset" onClick={()=>onChange({...burger,background:DEFAULT_SETTINGS_BURGER.background,ink:DEFAULT_SETTINGS_BURGER.ink})}>Remettre les couleurs par défaut</button></>}
    </>}
    {!follows&&<div className="nv-vs-colors nv-settings-panel-color">
      <label>Fond du panneau <input type="color" value={panelColor??DEFAULT_SETTINGS_BURGER.background} onChange={event=>onPanelChange(event.target.value)}/>
        <small>{panelColor??DEFAULT_SETTINGS_BURGER.background}</small></label>
      <label>Couleur des cases du menu <input type="color" value={burger.menuControl??'#305090'}
        onChange={event=>onChange({...burger,menuControl:event.target.value})}/><small>{burger.menuControl??'#305090'}</small></label>
      {(panelColor||burger.menuControl)&&<button type="button" className="style-reset" onClick={()=>{onPanelChange();onChange({...burger,menuControl:undefined});}}>Remettre le menu d’origine</button>}
    </div>}
  </fieldset>;
}
