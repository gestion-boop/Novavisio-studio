export const SPHERE_LOCATOR_YELLOW="#ffd166";

/** Les valeurs 0 ou absentes désactivent l’effet ; la course reste petite quelle que soit la taille du point. */
export function sphereMotion(now:number,id:string,bounce=0,ripple=0,reduced=false){
  if(reduced||(!bounce&&!ripple))return {grow:1,pull:0,rippleSize:1,rippleAlpha:0};
  let seed=0;for(let i=0;i<id.length;i++)seed=(seed*31+id.charCodeAt(i))>>>0;
  const phase=((now+(seed%1700))/5200)%1;
  const t=phase/.34;
  const pulse=t<1?Math.sin(2*Math.PI*t)*Math.sin(Math.PI*t)**2:0;
  const wave=phase/.43;
  return {grow:1+.045*(bounce/100)*pulse,pull:.18*(bounce/100)*pulse,
    rippleSize:1.14+.15*Math.min(1,wave),rippleAlpha:wave<1?.60*(ripple/100)*Math.sin(Math.PI*wave)*(1-wave*.32):0};
}
/** Rejoue l'effet dès le clic dans l'aperçu, indépendamment de la phase de la visite. */
export function spherePreviewMotion(elapsed:number,bounce=0,ripple=0,reduced=false){
  const t=Math.max(0,elapsed)/900;
  const pulse=!reduced&&t<1?Math.sin(2*Math.PI*t)*Math.sin(Math.PI*t)**.65:0;
  const wave=t<1?(reduced?1:Math.min(1,t/.12)*(1-t)**.7):0;
  return {grow:1+.105*(bounce/100)*pulse,pull:.24*(bounce/100)*pulse,
    rippleSize:reduced?1.18:1.14+.18*Math.min(1,t),rippleAlpha:.86*(ripple/100)*wave};
}
export function sphereDiameter(size?:number){return Math.max(40,Math.min(120,size??90));}
export function sphereProjectedRadius(depth:number,diameter:number,viewportHeight:number,vfovRadians:number){
  const q=diameter/viewportHeight*Math.tan(vfovRadians/2);
  return depth*q/Math.sqrt(1+q*q);
}
