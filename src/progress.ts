/**
 * Progression comptée des chargements (demandée par Sylvain le 2026-12-14) :
 * les opérations Cloud annoncent leur avancement en X/Y (médias chargés,
 * fichiers envoyés, panoramas remplacés…). Le compteur voyage avec le
 * message texte historique pour piloter la barre de progression
 * (voir ProgressBar) sans casser les consommateurs qui n'affichent que
 * le texte : ils reçoivent toujours le même message, le compteur est en plus.
 */
export type ProgressCounts={done:number;total:number};
export type ProgressHandler=(message:string,counts?:ProgressCounts)=>void;

/** Pourcentage entier 0–100, ou null quand le total est inconnu ou invalide. */
export function progressPercent(done:number,total:number):number|null{
  if(!Number.isFinite(done)||!Number.isFinite(total)||total<=0)return null;
  return Math.min(100,Math.max(0,Math.round((done/total)*100)));
}

/** Libellé court « 46/70 · 66 % », ou null quand le total est inconnu. */
export function progressText(done:number,total:number):string|null{
  const pct=progressPercent(done,total);
  if(pct===null)return null;
  return done+'/'+total+' · '+pct+' %';
}
