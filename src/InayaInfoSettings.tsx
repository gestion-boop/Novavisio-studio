import {Volume2,VolumeX} from 'lucide-react';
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

function LanguageFlag({code,fallback}:{code:StudioLanguage;fallback:string}){
  if(code==='fr')return <svg className="nv-inaya-flag" viewBox="0 0 24 16" aria-hidden="true">
    <path fill="#fff" d="M0 0h24v16H0z"/><path fill="#002395" d="M0 0h8v16H0z"/><path fill="#ED2939" d="M16 0h8v16h-8z"/>
  </svg>;
  if(code==='en')return <svg className="nv-inaya-flag" viewBox="0 0 24 16" aria-hidden="true">
    <path fill="#012169" d="M0 0h24v16H0z"/><path stroke="#fff" strokeWidth="3.3" d="m0 0 24 16M24 0 0 16"/><path stroke="#c8102e" strokeWidth="1.25" d="m0 0 24 16M24 0 0 16"/>
    <path stroke="#fff" strokeWidth="5.6" d="M12 0v16M0 8h24"/><path stroke="#c8102e" strokeWidth="3.25" d="M12 0v16M0 8h24"/>
  </svg>;
  return <span className="nv-inaya-flag-emoji" aria-hidden="true">{fallback}</span>;
}

export function InayaInfoSettings({language,active,sound}:{
  language:StudioLanguage;active:readonly StudioLanguage[];sound:SoundChoice;
}){
  const on=sound==='on', SoundIcon=on?Volume2:VolumeX;
  return <div className="nv-inaya-info-controls" role="group" aria-label={ui('settings',language)}>
    <button type="button" className="nv-inaya-info-sound nv-no-fx" aria-label={ui('sound',language)} aria-pressed={on}
      title={ui('sound',language)+' · '+ui(on?'soundOn':'soundOff',language)}
      onClick={()=>setSound(on?'off':'on')}>
      <span className="nv-inaya-control-glyph"><SoundIcon size={16} aria-hidden="true"/></span>
    </button>
    <div className="nv-inaya-info-flags" role="group" aria-label={ui('language',language)}>
      {STUDIO_LANGUAGES.filter(l=>active.includes(l.code)).map(l=>
        <button key={l.code} type="button" className="nv-inaya-info-flag-button nv-no-fx"
          lang={l.code} aria-label={l.name} title={l.name} aria-pressed={language===l.code} onClick={()=>setLang(l.code)}>
          <span className="nv-inaya-control-glyph"><LanguageFlag code={l.code} fallback={l.flag}/></span>
        </button>)}
    </div>
  </div>;
}
