import {Globe,Volume2,VolumeX} from 'lucide-react';
import {STUDIO_LANGUAGES,type BottomBarItem,type StudioLanguage} from './storage';
import {ui} from './i18n';
import {setLang,setSound,type SoundChoice} from './visitorPrefs';
import './inayaInfoSettings.css';

export function isInayaInfoUrl(raw?:string):boolean{
  if(!raw)return false;
  try{
    const url=new URL(raw);
    return url.origin==='https://novavisio-studio.vercel.app'
      && /^\/inaya-b-infos-prestige(?:\/index\.html|\/)?$/.test(url.pathname);
  }catch{return false;}
}
export function inayaInfoBarItem(b:BottomBarItem):boolean{
  return (b.type==='information'||b.type==='lien')&&b.linkMode!=='tab'&&isInayaInfoUrl(b.url);
}
export function inayaInfoLanguage(url:string,lang:StudioLanguage):string{
  if(!isInayaInfoUrl(url))return url;
  const u=new URL(url);
  // A protected preview must show its own translated Info page, not the live one.
  if(typeof location!=='undefined'&&/^novavisio-studio-[a-z0-9-]+-crm-novasphere\.vercel\.app$/.test(location.hostname)){
    u.hostname=location.hostname;
  }
  u.searchParams.set('lang',lang);
  return u.href;
}

export function InayaInfoSettings({language,active,sound}:{
  language:StudioLanguage;active:readonly StudioLanguage[];sound:SoundChoice;
}){
  const on=sound==='on', SoundIcon=on?Volume2:VolumeX;
  return <div className="nv-inaya-info-controls" role="group" aria-label={ui('settings',language)}>
    <button type="button" className="nv-inaya-info-sound" aria-label={ui('sound',language)} aria-pressed={on}
      onClick={()=>setSound(on?'off':'on')}>
      <SoundIcon size={18} aria-hidden="true"/>
      <span>{ui('sound',language)} · {ui(on?'soundOn':'soundOff',language)}</span>
    </button>
    <label className="nv-inaya-info-language">
      <Globe size={18} aria-hidden="true"/>
      <span>{ui('language',language)}</span>
      <select aria-label={ui('language',language)} value={language}
        onChange={event=>{
          const option=STUDIO_LANGUAGES.find(l=>l.code===event.currentTarget.value);
          if(option&&active.includes(option.code))setLang(option.code);
        }}>
        {STUDIO_LANGUAGES.filter(l=>active.includes(l.code)).map(l=>
          <option key={l.code} value={l.code} lang={l.code}>{l.flag} {l.name}</option>)}
      </select>
    </label>
  </div>;
}
