import type {CSSProperties} from 'react';
import type {BarStyle,StudioProject} from './storage';

export const DEFAULT_SETTINGS_BURGER={enabled:false,background:'#380608',ink:'#f4d69a'};

/** Réglages du bouton Paramètres (taille, zoom de l'icône, couleurs du bouton par défaut), partagés par le Studio et le lecteur public. */
export const SETTINGS_SIZE_DEFAULT=56;
export const settingsSize=(p:Pick<StudioProject,'settingsIconSize'>)=>Math.max(32,Math.min(120,p.settingsIconSize??SETTINGS_SIZE_DEFAULT));
export const settingsZoom=(p:Pick<StudioProject,'settingsIconZoom'>)=>Math.max(100,Math.min(300,p.settingsIconZoom??100));
export function settingsButtonStyle(p:Pick<StudioProject,'settingsIconSize'|'settingsIconZoom'|'settingsColor'|'settingsIconColor'>):CSSProperties{
  const s:Record<string,string>={'--nv-set-size':settingsSize(p)+'px','--nv-set-zoom':String(settingsZoom(p)/100)};
  if(p.settingsColor)s['--nv-set-bg']=p.settingsColor;
  if(p.settingsIconColor)s['--nv-set-fg']=p.settingsIconColor;
  return s as CSSProperties;
}

/** Bouton Paramètres aux couleurs de la barre du bas : fond = couleur des boutons de la barre, icône = couleur des icônes.
 *  Une couleur personnalisée du bouton (settingsColor / settingsIconColor) reste prioritaire. */
export function settingsButtonBarStyle(p:Pick<StudioProject,'settingsIconSize'|'settingsIconZoom'|'settingsColor'|'settingsIconColor'>,bar:{button:string;icon:string}):CSSProperties{
  const s=settingsButtonStyle(p) as Record<string,string>;
  if(!p.settingsColor&&bar.button)s['--nv-set-bg']=bar.button;
  if(!p.settingsIconColor&&bar.icon)s['--nv-set-fg']=bar.icon;
  return s as CSSProperties;
}

type Burger=NonNullable<StudioProject['settingsBurger']>;
type SettingsPalette=Pick<BarStyle,'background'|'outline'|'button'|'buttonOutline'|'icon'>;
export const settingsFollowBar=(p:Pick<StudioProject,'settingsBurger'>)=>p.settingsBurger?.enabled===true&&p.settingsBurger.followBar===true;
const hexColor=(value?:string):value is string=>typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value);
function luminosity(c:string){
  const [r,g,b]=[1,3,5].map(i=>{
    const v=parseInt(c.slice(i,i+2),16)/255;
    return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
  });
  return .2126*r+.7152*g+.0722*b;
}
function readableOn(background:string,preferred?:string){
  const surface=luminosity(background);
  if(hexColor(preferred)){
    const ink=luminosity(preferred);
    if((Math.max(surface,ink)+.05)/(Math.min(surface,ink)+.05)>=4.5)return preferred;
  }
  return surface>.179?'#000000':'#ffffff';
}
export function settingsBurgerAppearance(burger:Burger,palette:SettingsPalette){
  return burger.followBar?{
    background:palette.button,ink:palette.icon,outline:palette.buttonOutline,
  }:{background:burger.background,ink:burger.ink};
}
export function settingsPanelStyle(p:Pick<StudioProject,'settingsPanelColor'|'settingsBurger'>,palette?:SettingsPalette):CSSProperties|undefined{
  const linked=settingsFollowBar(p)?palette:undefined;
  const surface=linked?.background??p.settingsPanelColor;
  const control=linked?.button??p.settingsBurger?.menuControl;
  const style:Record<string,string>={};
  if(hexColor(surface)){
    style['--nv-settings-custom-surface']=surface;
    style['--nv-settings-custom-ink']=readableOn(surface);
  }
  if(hexColor(control)){
    style['--nv-settings-custom-control']=control;
    style['--nv-settings-custom-control-ink']=readableOn(control,linked?.icon);
  }
  if(linked)style['--nv-settings-custom-line']=linked.outline;
  return Object.keys(style).length?style as CSSProperties:undefined;
}

/** Le placement du projet s'applique à l'éditeur et à tous les lecteurs, y compris les anciens instantanés G.T Auto. */
export function settingsAtTopLeft(p:Pick<StudioProject,'settingsPosition'|'name'>){
  return p.settingsPosition==='top-left'||p.name.trim().toLowerCase()==='garage gt auto service narbonne';
}
export const topLeftSettingsStyle:CSSProperties={
  top:'max(14px, env(safe-area-inset-top))',left:'max(14px, env(safe-area-inset-left))',
  right:'auto',bottom:'auto',flexDirection:'column',alignItems:'flex-start',
};
