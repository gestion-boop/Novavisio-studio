import type {StudioProject} from './storage';
import {DEFAULT_SETTINGS_BURGER} from './settingsButton';
import './settingsBurger.css';

export function SettingsBurger({background,ink,state}:{background:string;ink:string;state?:'normal'|'hover'|'pressed'}){
  return <svg viewBox="0 0 56 56" className={'nv-settings-burger-glyph'+(state?' is-'+state:'')} aria-hidden="true" focusable="false">
    <circle cx="28" cy="28" r="26" fill={background} stroke={ink} strokeWidth="1.5"/>
    <path d="M17 21h22 M17 28h22 M17 35h22" fill="none" stroke={ink} strokeWidth="2.75" strokeLinecap="round"/>
  </svg>;
}

export function SettingsBurgerControls({value,onChange,panelColor,onPanelChange}:{
  value:StudioProject['settingsBurger'];onChange:(value:NonNullable<StudioProject['settingsBurger']>)=>void;
  panelColor?:string;onPanelChange:(color?:string)=>void;
}){
  const burger=value??DEFAULT_SETTINGS_BURGER;
  return <fieldset className="nv-burger-control">
    <legend>Apparence du bouton Paramètres</legend>
    <label>Icône du bouton Paramètres
      <select value={burger.enabled?'burger':'existing'} onChange={event=>onChange({...burger,enabled:event.target.value==='burger'})}>
        <option value="existing">Icône actuelle (roue ou image)</option>
        <option value="burger">Menu burger rond personnalisable</option>
      </select>
    </label>
    {burger.enabled&&<>
      <div className="nv-burger-control-preview">
        {(['normal','hover','pressed'] as const).map((state,index)=><div key={state}>
          <SettingsBurger {...burger} state={state}/>
          <small>{['Normal','Survol','Pressé'][index]}</small>
        </div>)}
      </div>
      <div className="nv-vs-colors">
        <label>Fond du menu burger <input type="color" value={burger.background} onChange={event=>onChange({...burger,background:event.target.value})}/><small>{burger.background}</small></label>
        <label>Traits et contour du menu burger <input type="color" value={burger.ink} onChange={event=>onChange({...burger,ink:event.target.value})}/><small>{burger.ink}</small></label>
      </div>
      <button type="button" className="style-reset" onClick={()=>onChange({...DEFAULT_SETTINGS_BURGER,enabled:true})}>Remettre le bordeaux et le doré</button>
    </>}
    <div className="nv-vs-colors nv-settings-panel-color">
      <label>Fond du panneau <input type="color" value={panelColor??DEFAULT_SETTINGS_BURGER.background} onChange={event=>onPanelChange(event.target.value)}/>
        <small>{panelColor??DEFAULT_SETTINGS_BURGER.background}</small></label>
      {panelColor&&<button type="button" className="style-reset" onClick={()=>onPanelChange()}>Remettre le fond d’origine</button>}
    </div>
  </fieldset>;
}
