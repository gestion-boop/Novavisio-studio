import {useId} from 'react';
import {STUDIO_LANGUAGES,type StudioLanguage} from './storage';

export function VisitorLanguageSelect({label,active,language,onSelect}:{
  label:string;active:readonly StudioLanguage[];language:StudioLanguage;onSelect:(language:StudioLanguage)=>void;
}){
  const titleId=useId();
  const options=STUDIO_LANGUAGES.filter(option=>active.includes(option.code));
  if(!options.length)return null;
  return <section className="nv-vs-languages" aria-labelledby={titleId}>
    <strong id={titleId}>{label}</strong>
    <div className="nv-vs-row nv-vs-language-grid">
      {options.map(option=><button type="button" key={option.code} lang={option.code}
        className={language===option.code?'is-on':''}
        aria-pressed={language===option.code} onClick={()=>onSelect(option.code)}>
        <span className="nv-vs-language-flag" aria-hidden="true">{option.flag}</span>
        <span>{option.name}</span>
      </button>)}
    </div>
  </section>;
}
