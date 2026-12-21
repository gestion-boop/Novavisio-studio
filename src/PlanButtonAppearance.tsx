import {useState} from 'react';
import {Map} from 'lucide-react';
import {BAR_BUTTON_COLORS,PLAN_BUTTON_STATES,type BarButtonColors,type BarStyle} from './storage';
import {planButtonPalette,planButtonVars} from './planButtonTheme';

const names={normal:'Normal',hover:'Survol',pressed:'Appuyé'};
const fields={background:'Fond',ink:'Pictogramme et texte',outline:'Contour'};

export function PlanButtonAppearance({style,barButton,onChange}:{style:BarStyle;barButton?:BarButtonColors;onChange:(patch:Partial<BarStyle>)=>void}){
  const [state,setState]=useState<typeof PLAN_BUTTON_STATES[number]>('normal');
  const palette=planButtonPalette(style,barButton);
  return <section id="nv-plan-button-appearance" tabIndex={-1} className="nv-plan-appearance" aria-label="Apparence du bouton Plan">
    <label className="toggle-row"><input type="checkbox" checked={style.planHautDroite===true}
      onChange={event=>onChange({planHautDroite:event.target.checked})}/> Afficher le bouton Plan en haut à droite</label>
    {style.planHautDroite===true&&<>
      <div className="nv-plan-state-tabs" role="group" aria-label="État du bouton Plan">
        {PLAN_BUTTON_STATES.map(key=><button type="button" key={key} aria-pressed={state===key} onClick={()=>setState(key)}>{names[key]}</button>)}
      </div>
      <span className="nv-plan-mock nv-plan-palette-button" data-plan-state={state} style={planButtonVars(style,barButton)} aria-label={'Aperçu du bouton Plan : '+names[state]}><Map size={18} aria-hidden="true"/> Plan</span>
      <div className="style-colors">{BAR_BUTTON_COLORS.map(({key})=>{
        const color=style.planButtonColors?.[state]?.[key]??palette[state][key];
        const label=fields[key]+' · '+names[state];
        return <label className="style-color-field" key={key}><span>{fields[key]}</span>
          <span className="style-picker"><input type="color" aria-label={label} value={color}
            onChange={event=>onChange({planButtonColors:{...style.planButtonColors,[state]:{...style.planButtonColors?.[state],[key]:event.target.value}}})}/><small>{color}</small></span>
        </label>;
      })}</div>
      <small className="hint-inline">Sans ces réglages, le bouton reprend les couleurs de la barre du bas. Si le texte manque de contraste, NovaStudio choisit une teinte plus lisible.</small>
      {style.planButtonColors&&<button type="button" className="style-reset" onClick={()=>onChange({planButtonColors:undefined})}>Reprendre les couleurs de la barre du bas</button>}
    </>}
  </section>;
}
