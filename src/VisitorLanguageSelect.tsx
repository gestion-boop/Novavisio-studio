import {STUDIO_LANGUAGES,type StudioLanguage} from './storage';

export function VisitorLanguageSelect({label,active,language,onSelect}:{
  label:string;active:readonly StudioLanguage[];language:StudioLanguage;onSelect:(language:StudioLanguage)=>void;
}){
  const options=STUDIO_LANGUAGES.filter(option=>active.includes(option.code));
  if(!options.length)return null;
  return <label className="nv-vs-language-control">
    <span>{label}</span>
    <select value={options.some(option=>option.code===language)?language:options[0].code}
      onChange={event=>{
        const option=options.find(item=>item.code===event.currentTarget.value);
        if(option)onSelect(option.code);
      }}>
      {options.map(option=><option key={option.code} value={option.code}>{option.flag} {option.name}</option>)}
    </select>
  </label>;
}
