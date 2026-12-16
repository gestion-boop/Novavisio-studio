import './progressBar.css';
import {progressPercent,progressText} from './progress';

/**
 * Barre de progression des chargements (demandée par Sylvain le 2026-12-14) :
 * bien visible, dans le design blanc/bleu de l'interface (dégradé
 * pétrole → turquoise de la charte). Avec un total connu, elle affiche la
 * part chargée (« 46/70 · 66 % ») ; sans total, elle défile en mode
 * indéterminé — jamais de faux pourcentage. En ton « warning » (chargement
 * interrompu), elle reste figée là où elle s'est arrêtée, en ambre :
 * pas de 100 % trompeur.
 */
export function ProgressBar({done,total,tone='normal',label,text:textOverride}:{
  done?:number;total?:number;tone?:'normal'|'warning';label?:string;
  /** Libellé imposé (ex. octets « 1,6 Mo / 7,0 Mo · 23 % ») au lieu du compteur « X/Y · Z % ». */
  text?:string;
}){
  const pct=done!==undefined&&total!==undefined?progressPercent(done,total):null;
  const text=textOverride!==undefined?textOverride:(done!==undefined&&total!==undefined?progressText(done,total):null);
  return <div className={'nv-progress'+(tone==='warning'?' is-warning':'')} role="progressbar"
    aria-label={label??'Chargement en cours'}
    {...(pct!==null
      ?{'aria-valuemin':0,'aria-valuemax':100,'aria-valuenow':pct,...(text?{'aria-valuetext':text}:{})}
      :{'aria-busy':true})}>
    <div className="nv-progress-track">
      {pct!==null
        ?<div className="nv-progress-fill" style={{width:pct+'%'}}/>
        :<div className={'nv-progress-fill '+(tone==='warning'?'is-frozen':'is-indeterminate')}/>}
    </div>
    {text&&<span className="nv-progress-text">{text}</span>}
  </div>;
}
