/** Champs de traduction (anglais, espagnol, allemand, néerlandais) à côté d'un texte français.
 * Repliés par défaut (remarque Sylvain 2026-12-13 : panneau inutile au premier
 * regard) ; dépliés d'office quand une traduction existe déjà. */
export const TRANSLATED_LANGS = [
  {code:'en',label:'Anglais',flag:'🇬🇧'},
  {code:'es',label:'Espagnol',flag:'🇪🇸'},
  {code:'de',label:'Allemand',flag:'🇩🇪'},
  {code:'nl',label:'Néerlandais',flag:'🇳🇱'},
  {code:'it',label:'Italien',flag:'🇮🇹'},
] as const;
export type TranslationMap = Partial<Record<'en'|'es'|'de'|'nl'|'it',string>>;

export function TranslationInputs({values,onChange,multiline=false,maxLength=200,label='Traductions'}:{
  values:TranslationMap|undefined;onChange:(next:TranslationMap)=>void;multiline?:boolean;maxLength?:number;label?:string;
}){
  const filled=TRANSLATED_LANGS.filter(l=>(values?.[l.code]??'').trim()).length;
  return <details className="nv-translation-fields" open={filled>0}>
    <summary>{label}{filled?` (${filled} remplie${filled>1?'s':''})`:''} — laisser vide = texte français</summary>
    {TRANSLATED_LANGS.map(l=>{
      const value=values?.[l.code]??'';
      const set=(text:string)=>onChange({...values,[l.code]:text});
      return <label key={l.code}>{l.flag} {l.label}
        {multiline
          ? <textarea rows={4} maxLength={maxLength} value={value} onChange={e=>set(e.target.value)}/>
          : <input value={value} maxLength={maxLength} onChange={e=>set(e.target.value)}/>}
      </label>;
    })}
  </details>;
}
