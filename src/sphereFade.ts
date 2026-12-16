/**
 * Fondu des sphères pendant un changement de panorama enchaîné (crossfade).
 *
 * Pendant le fondu, le visualiseur ne mélange que les textures des deux panoramas : les marqueurs
 * (et donc les sphères 3D qui les suivent) ne sont remplacés qu'à la toute fin, dans le « commit ».
 * Sans ce fondu propre aux sphères, celles de la scène sortante restaient affichées à pleine opacité
 * pendant tout le mélange, accrochées à une image qui n'était déjà plus la leur, puis disparaissaient
 * d'un coup au profit des nouvelles : le visiteur voyait les bulles « se repositionner » pendant la
 * transition. Ici, la couche des sphères fond avec l'image sortante (même durée, même courbe
 * inOutCubic que l'animation du visualiseur), puis les sphères de la scène entrante réapparaissent
 * en douceur une fois les marqueurs remplacés.
 *
 * Machine à états pure (horloge injectée par l'appelant) : la couche 3D l'avance à chaque image.
 */
export type SphereFade = {
  /** Arme le fondu pour la prochaine transition enchaînée (durée du fondu du panorama, en ms). */
  prepare:(durationMs:number)=>void;
  /** Le panorama entrant est chargé et son fondu démarre : les sphères sortantes commencent à fondre. */
  panoramaLoaded:(now?:number)=>void;
  /** Les marqueurs de la nouvelle scène sont en place (ou annulation) : les sphères réapparaissent en douceur. */
  reveal:(now?:number)=>void;
  /** Désarme et réaffiche en douceur (transition sans fondu, erreur, destruction). */
  cancel:(now?:number)=>void;
  /** Signal de secours : les marqueurs ont changé alors que la couche était fondue → réapparition. */
  markersChanged:(now?:number)=>void;
  /** Opacité courante de la couche (0 à 1) à l'instant `now` ; fait avancer l'état. */
  opacity:(now:number)=>number;
  /** Vrai tant qu'une rampe d'opacité est en cours (la couche doit continuer à se redessiner). */
  readonly animating:boolean;
};

const inOutCubic=(p:number)=>p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2;
const clamp01=(n:number)=>Math.max(0,Math.min(1,n));
/** Durée de réapparition : proportionnelle au fondu, bornée pour rester réactive. */
const revealDuration=(fadeMs:number)=>Math.max(120,Math.min(280,Math.round(fadeMs*.35)));
/** Au-delà de ce délai après la fin du fondu sortant, une couche restée invisible se réaffiche seule. */
const SAFETY_MS=1200;

export function createSphereFade():SphereFade{
  let value=1;                                   // opacité courante
  let ramp:{from:number;to:number;start:number;dur:number}|null=null;
  let armed=0;                                   // durée armée en attente du chargement (0 = pas armé)
  let lastFadeMs=450;                            // durée du dernier fondu sortant (pour la réapparition)
  let hiddenSince:number|null=null;              // instant où l'opacité a atteint 0 sans réapparition
  let lastNow=0;

  const startRamp=(to:number,dur:number,now:number)=>{
    if(dur<=0||value===to){value=to;ramp=null;return;}
    ramp={from:value,to,start:now,dur};
  };
  const doReveal=(now:number)=>{
    hiddenSince=null;
    startRamp(1,revealDuration(lastFadeMs),now);
  };

  return {
    prepare(durationMs){
      if(durationMs>0)armed=durationMs;
    },
    panoramaLoaded(now){
      if(now!==undefined)lastNow=now;
      if(!armed)return;
      lastFadeMs=armed;armed=0;
      startRamp(0,lastFadeMs,lastNow);
    },
    reveal(now){if(now!==undefined)lastNow=now;armed=0;doReveal(lastNow);},
    cancel(now){if(now!==undefined)lastNow=now;armed=0;doReveal(lastNow);},
    markersChanged(now){
      if(now!==undefined)lastNow=now;
      if(hiddenSince!==null||(ramp&&ramp.to===0))doReveal(lastNow);
    },
    opacity(now){
      lastNow=now;
      if(ramp){
        const p=ramp.dur<=0?1:clamp01((now-ramp.start)/ramp.dur);
        value=ramp.from+(ramp.to-ramp.from)*inOutCubic(p);
        if(p>=1){value=ramp.to;ramp=null;if(value===0)hiddenSince=now;}
      }
      if(hiddenSince!==null&&now-hiddenSince>SAFETY_MS)doReveal(now);
      return value;
    },
    get animating(){return ramp!==null;},
  };
}
