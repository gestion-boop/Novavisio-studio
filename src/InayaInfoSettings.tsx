import {useEffect,useRef,useState} from 'react';
import {ChevronDown,Volume2,VolumeX} from 'lucide-react';
import {isRestaurantMenuButton,refusesEmbedding,STUDIO_LANGUAGES,type BottomBarItem,type StudioLanguage} from './storage';
import {isDirectVideoLink} from './linkPlayback';
import {ui} from './i18n';
import {setLang,setSound,type SoundChoice} from './visitorPrefs';
import './inayaInfoSettings.css';

const studioHost='novavisio-studio.vercel.app';
const bureauHost='aubureaunarbonnepointinfo.vercel.app';
const miozaHost='miozafinal-crm-novasphere.vercel.app';
export type InfoSettingsTheme='standard'|'inaya'|'bureau'|'mioza'|'gaia'|'gt-auto'|'figurotta'|'narbonnais';
export function infoSettingsTheme(raw?:string):InfoSettingsTheme|undefined{
  if(!raw)return;
  try{
    const url=new URL(raw);
    if(url.origin==='https://'+studioHost&&/^\/inaya-b-infos-prestige(?:\/index\.html|\/)?$/.test(url.pathname))return 'inaya';
    if(url.origin==='https://instant-narbonnais-info.vercel.app'&&/^\/(?:index\.html)?$/.test(url.pathname))return 'narbonnais';
    if(url.origin==='https://'+bureauHost&&/^\/(?:index\.html)?$/.test(url.pathname))return 'bureau';
    if(url.origin==='https://'+studioHost&&/^\/mioza-infos(?:\/index\.html|\/)?$/.test(url.pathname))return 'mioza';
    if(url.origin==='https://'+studioHost&&/^\/gaia-infos(?:\/index\.html|\/)?$/.test(url.pathname))return 'gaia';
    if(url.origin==='https://'+studioHost&&/^\/gt-auto-service-info(?:\/index\.html|\/)?$/.test(url.pathname))return 'gt-auto';
    if(url.origin==='https://'+studioHost&&/^\/campingfigurotta-infos(?:\/index\.html|\/)?$/.test(url.pathname))return 'figurotta';
    if(url.origin==='https://'+miozaHost&&/^\/(?:index\.html)?$/.test(url.pathname))return 'mioza';
  }catch{return;}
}
export function infoSettingsBarItem(b:BottomBarItem):boolean{
  const link=b.url?.trim();
  if(isRestaurantMenuButton(b))return false;
  if(b.type!=='information'&&!(b.type==='lien'&&infoSettingsTheme(b.url)))return false;
  return !link ? b.type==='information' : b.linkMode!=='tab'&&/^https?:\/\//i.test(link)&&!refusesEmbedding(link)&&!isDirectVideoLink(link);
}
export function infoSettingsPage(url:string,lang:StudioLanguage):string{
  const theme=infoSettingsTheme(url);
  if(!theme)return url;
  const u=new URL(url);
  const localPreview=typeof location!=='undefined'&&['localhost','127.0.0.1'].includes(location.hostname);
  const preview=typeof location!=='undefined'&&/^novavisio-studio-[a-z0-9-]+-crm-novasphere\.vercel\.app$/.test(location.hostname);
  if(theme==='bureau'){
    const localized=new URL('/au-bureau-infos/',localPreview||preview?location.origin:'https://'+studioHost);
    localized.search=u.search;
    localized.searchParams.set('lang',lang);
    return localized.href;
  }
  if(theme==='gt-auto'||theme==='figurotta'){
    const localized=new URL(theme==='figurotta'?'/campingfigurotta-infos/':'/gt-auto-service-info/',localPreview||preview?location.origin:'https://'+studioHost);
    localized.search=u.search;
    localized.hash=u.hash;
    localized.searchParams.set('lang',lang);
    localized.searchParams.set('controls','visit');
    return localized.href;
  }
  if(preview&&u.hostname===studioHost)u.hostname=location.hostname;
  u.searchParams.set('lang',lang);
  return u.href;
}

export function withInfoLanguage(raw:string,lang:StudioLanguage,active:readonly StudioLanguage[]):string{
  try {
    const url=new URL(raw);
    if(url.protocol!=='https:'&&url.protocol!=='http:')return raw;
    url.searchParams.set('lang',lang);
    url.searchParams.set('langs',active.join(','));
    return url.href;
  }catch{return raw;}
}

function LanguageFlag({code,fallback}:{code:StudioLanguage;fallback:string}){
  if(code==='fr')return <svg className="nv-inaya-flag" viewBox="0 0 24 16" aria-hidden="true">
    <path fill="#fff" d="M0 0h24v16H0z"/><path fill="#002395" d="M0 0h8v16H0z"/><path fill="#ED2939" d="M16 0h8v16h-8z"/>
  </svg>;
  if(code==='en')return <svg className="nv-inaya-flag" viewBox="0 0 24 16" aria-hidden="true">
    <path fill="#012169" d="M0 0h24v16H0z"/><path stroke="#fff" strokeWidth="3.3" d="m0 0 24 16M24 0 0 16"/><path stroke="#c8102e" strokeWidth="1.25" d="m0 0 24 16M24 0 0 16"/>
    <path stroke="#fff" strokeWidth="5.6" d="M12 0v16M0 8h24"/><path stroke="#c8102e" strokeWidth="3.25" d="M12 0v16M0 8h24"/>
  </svg>;
  if(code==='it')return <svg className="nv-inaya-flag" viewBox="0 0 24 16" aria-hidden="true"><path fill="#fff" d="M0 0h24v16H0z"/><path fill="#009246" d="M0 0h8v16H0z"/><path fill="#ce2b37" d="M16 0h8v16h-8z"/></svg>;
  const colors=code==='es'?['#aa151b','#f1bf00','#aa151b']:code==='de'?['#000','#dd0000','#ffce00']:code==='nl'?['#ae1c28','#fff','#21468b']:null;
  if(colors)return <svg className="nv-inaya-flag" viewBox="0 0 24 16" aria-hidden="true">{colors.map((color,i)=><rect key={i} width="24" height={code==='es'?[4,8,4][i]:16/3+.03} y={code==='es'?[0,4,12][i]:i*16/3} fill={color}/>)}</svg>;
  return <span className="nv-inaya-flag-emoji" aria-hidden="true">{fallback}</span>;
}

function CompactLanguage({language,active}:{language:StudioLanguage;active:readonly StudioLanguage[]}){
  const [open,setOpen]=useState(false);
  const wrap=useRef<HTMLDivElement>(null);
  const trigger=useRef<HTMLButtonElement>(null);
  const choices=STUDIO_LANGUAGES.filter(lang=>active.includes(lang.code));
  const selected=choices.find(lang=>lang.code===language)??choices[0];
  useEffect(()=>{
    if(!open)return;
    const dismiss=(e:PointerEvent)=>{if(e.target instanceof Node&&!wrap.current?.contains(e.target))setOpen(false);};
    document.addEventListener('pointerdown',dismiss,true);
    return ()=>document.removeEventListener('pointerdown',dismiss,true);
  },[open]);
  if(!selected)return null;
  const alternatives=choices.filter(lang=>lang.code!==selected.code);
  return <div ref={wrap} className="nv-compact-language" onKeyDown={e=>{
    if(e.key==='Escape'&&open){e.preventDefault();e.stopPropagation();setOpen(false);trigger.current?.focus();}
  }} onBlur={e=>{if(e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget as Node))setOpen(false);}}>
    <button ref={trigger} type="button" className="nv-compact-language-active nv-no-fx"
      aria-label={ui('language',language)+' : '+selected.name} aria-expanded={open} disabled={!alternatives.length}
      onClick={()=>setOpen(!open)} title={selected.name}>
      <LanguageFlag code={selected.code} fallback={selected.flag}/>
      {alternatives.length>0&&<ChevronDown size={13} aria-hidden="true"/>}
    </button>
    {open&&<div className="nv-compact-language-list" role="group" aria-label={ui('language',language)}>
      {alternatives.map(lang=><button type="button" key={lang.code} className="nv-no-fx" lang={lang.code}
        onClick={()=>{setLang(lang.code);setOpen(false);trigger.current?.focus();}}>
        <LanguageFlag code={lang.code} fallback={lang.flag}/><span>{lang.name}</span>
      </button>)}
    </div>}
  </div>;
}

export function InfoSettings({language,active,sound,theme}:{
  language:StudioLanguage;active:readonly StudioLanguage[];sound:SoundChoice;theme:InfoSettingsTheme;
}){
  const on=sound==='on', SoundIcon=on?Volume2:VolumeX;
  const compact=theme==='narbonnais';
  return <div className={'nv-inaya-info-controls nv-centered-info-controls'+(compact?' nv-narbonnais-info-controls':theme==='bureau'?' nv-bureau-info-controls':theme==='mioza'?' nv-bureau-info-controls nv-mioza-info-controls':theme==='gaia'?' nv-bureau-info-controls nv-gaia-info-controls':theme==='gt-auto'?' nv-bureau-info-controls nv-gt-info-controls':theme==='figurotta'?' nv-figurotta-info-controls':'')} role="group" aria-label={ui('settings',language)}>
    <button type="button" className="nv-inaya-info-sound nv-no-fx" aria-label={ui('sound',language)} aria-pressed={on}
      title={ui('sound',language)+' · '+ui(on?'soundOn':'soundOff',language)}
      onClick={()=>setSound(on?'off':'on')}>
      <span className="nv-inaya-control-glyph"><SoundIcon size={16} aria-hidden="true"/></span>
    </button>
    {compact?<CompactLanguage language={language} active={active}/>:<div className="nv-inaya-info-flags" role="group" aria-label={ui('language',language)}>
      {STUDIO_LANGUAGES.filter(l=>active.includes(l.code)).map(l=>
        <button key={l.code} type="button" className="nv-inaya-info-flag-button nv-no-fx"
          lang={l.code} aria-label={l.name} title={l.name} aria-pressed={language===l.code} onClick={()=>setLang(l.code)}>
          <span className="nv-inaya-control-glyph"><LanguageFlag code={l.code} fallback={l.flag}/></span>
        </button>)}
    </div>}
  </div>;
}
