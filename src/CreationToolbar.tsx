import {Image as ImageIcon, Info, Link2, Navigation, PanelBottom, Globe, Sparkles, Video, Palette, Map, Music, Settings, Images, type LucideIcon} from 'lucide-react';

/** Outils de création : même identifiants qu'avant (le reste de l'éditeur ne change pas). */
const definitions:Record<'navigation'|'information'|'lien'|'image'|'video'|'bar',{label:string;Icon:LucideIcon}>={
  navigation:{label:'Naviguer',Icon:Navigation},
  information:{label:'Info',Icon:Info},
  lien:{label:'Lien',Icon:Link2},
  image:{label:'Photo',Icon:ImageIcon},
  video:{label:'Vidéo',Icon:Video},
  bar:{label:'Barre',Icon:PanelBottom},
};
export type CreationTool=keyof typeof definitions;
export type DockModule='icons'|'plan'|'music'|'settings'|'medialib';
const modules:{key:DockModule;label:string;Icon:LucideIcon}[]=[{key:'icons',label:'Icônes',Icon:Palette},{key:'medialib',label:'Médias',Icon:Images},{key:'plan',label:'Plans',Icon:Map},{key:'music',label:'Musique',Icon:Music},{key:'settings',label:'Visite',Icon:Settings}];
const defaults:CreationTool[]=['navigation','information','lien','image','video','bar'];

/**
 * Barre du bas de l'éditeur : pastilles à icône colorée (Naviguer, Info, Lien, Auto, Photo, Vidéo, Barre) et un seul
 * bouton « Réglages » à droite, qui ouvre les réglages de l'outil choisi.
 */
export function CreationToolbar({selected,auto,onTool,onAuto,onPanoramaSettings,settingsOpen,onModule,activeModule,onToolSettings}:{selected:CreationTool|null;auto:boolean;onTool:(tool:CreationTool)=>void;onAuto:()=>void;onPanoramaSettings:()=>void;settingsOpen:boolean;onModule?:(module:DockModule)=>void;activeModule?:DockModule;onToolSettings?:(tool:Exclude<CreationTool,'bar'>)=>void}){
  const render=(key:CreationTool)=>{
    const {label,Icon}=definitions[key];
    const on=selected===key;
    const action=<button type="button" title={key==='bar'?label:label+' · placer dans le panorama'} className={'nv-dock-btn nv-dock-'+key+(on?' is-active':'')} aria-pressed={on} onClick={()=>onTool(key)}>
      <span className="nv-dock-icon"><Icon size={22} strokeWidth={2.2}/></span><span className="nv-dock-label">{label}</span>
    </button>;
    if(key==='bar')return <div key={key} className="nv-dock-slot nv-dock-divider">{action}</div>;
    return <div key={key} className="nv-dock-slot">{action}{onToolSettings&&<button type="button" className="nv-dock-gear" title={'Réglages · '+label} aria-label={'Réglages '+label} onClick={()=>onToolSettings(key)}><Settings size={13}/></button>}</div>;
  };
  const [first,second,third,...rest]=defaults;
  return <div className="toolbar nv-dock" role="toolbar" aria-label="Outils de création">
    <div className="nv-dock-row">
      {render(first)}{render(second)}{render(third)}
      <button type="button" className={'nv-dock-btn nv-dock-auto'+(auto?' is-active':'')} aria-pressed={auto} title="Création automatique panorama par panorama" onClick={onAuto}>
        <span className="nv-dock-icon"><Sparkles size={22} strokeWidth={2.2}/></span><span className="nv-dock-label">{auto?'Terminer':'Auto'}</span>
      </button>
      {rest.map(render)}
      <button type="button" className={'nv-dock-btn nv-dock-settings'+(settingsOpen?' is-active':'')} aria-expanded={settingsOpen} aria-controls="nv-panorama-inspector" onClick={onPanoramaSettings} title="Réglages du panorama : vue d’arrivée, nom, jour/nuit et musique">
        <span className="nv-dock-icon"><Globe size={22} strokeWidth={2.2}/></span><span className="nv-dock-label">Panoramas</span>
      </button>
      {onModule&&modules.map(({key,label,Icon})=><button key={key} type="button" title={label} className={'nv-dock-btn nv-dock-module nv-dock-module-'+key+(activeModule===key?' is-active':'')} aria-pressed={activeModule===key} onClick={()=>onModule(key)}><span className="nv-dock-icon"><Icon size={22}/></span><span className="nv-dock-label">{label}</span></button>)}
    </div>
  </div>;
}
