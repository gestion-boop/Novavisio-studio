import type {ReactNode} from 'react';
import {StudioDockWave} from './StudioDockWave';
import {Image as ImageIcon, Info, Link2, Navigation, Sparkles, Video, Settings, LayoutGrid, type LucideIcon} from 'lucide-react';

const definitions={navigation:{label:'Navigation',Icon:Navigation},information:{label:'Information',Icon:Info},lien:{label:'Lien',Icon:Link2},image:{label:'Photo',Icon:ImageIcon},video:{label:'Vidéo',Icon:Video}} satisfies Record<string,{label:string;Icon:LucideIcon}>;
export type CreationTool=keyof typeof definitions|'bar';
export type DockModule='icons'|'plan'|'music'|'settings'|'medialib';
export function CreationToolbar({selected,auto,onTool,onAuto,onToolSettings,onTools,toolsOpen,deviceControls}:{selected:CreationTool|null;auto:boolean;onTool:(tool:CreationTool)=>void;onAuto:()=>void;onPanoramaSettings?:()=>void;settingsOpen?:boolean;onModule?:(module:DockModule)=>void;activeModule?:DockModule;onToolSettings?:(tool:Exclude<CreationTool,'bar'>)=>void;onTools?:()=>void;toolsOpen?:boolean;deviceControls?:ReactNode}){
  const render=(key:Exclude<CreationTool,'bar'>)=>{
    const {label,Icon}=definitions[key];
    return <div key={key} className="nv-dock-slot"><button type="button" title={label+' · placer dans le panorama'} className={'nv-dock-btn nv-dock-'+key+(selected===key?' is-active':'')} aria-pressed={selected===key} onClick={()=>onTool(key)}><span className="nv-dock-icon"><Icon size={22} strokeWidth={2.2}/></span><span className="nv-dock-label">{label}</span></button>{onToolSettings&&<button type="button" className="nv-dock-gear" title={'Réglages · '+label} aria-label={'Réglages '+label} onClick={()=>onToolSettings(key)}><Settings size={13}/></button>}</div>;
  };
  return <div className="toolbar nv-dock nv-dock-creation-only" role="toolbar" aria-label="Actions de création dans le panorama"><StudioDockWave/><div className="nv-dock-row">
    {render('navigation')}{render('information')}{render('lien')}
    <button type="button" className={'nv-dock-btn nv-dock-auto'+(auto?' is-active':'')} aria-pressed={auto} title="Création automatique panorama par panorama" onClick={onAuto}><span className="nv-dock-icon"><Sparkles size={22} strokeWidth={2.2}/></span><span className="nv-dock-label">{auto?'Terminer':'Auto'}</span></button>
    {render('image')}{render('video')}
    {onTools&&<button type="button" className={'nv-dock-btn nv-dock-tools'+(toolsOpen?' is-active':'')} aria-expanded={!!toolsOpen} aria-controls="nv-header-tools-options" title="Tous les outils de configuration" onClick={onTools}><span className="nv-dock-icon"><LayoutGrid size={22} strokeWidth={2.2}/></span><span className="nv-dock-label">Outils</span></button>}
    {deviceControls}
  </div></div>;
}
