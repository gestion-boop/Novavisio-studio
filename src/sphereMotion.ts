export const SPHERE_LOCATOR_YELLOW="#ffd166";

/** Le halo reste identifiable même entre deux ondes et sur les appareils qui réduisent les animations. */
const steadyHalo=(ripple:number)=>ripple>0?.30+.34*Math.min(100,ripple)/100:0;
export function sphereMotion(now:number,id:string,bounce=0,ripple=0,reduced=false){
  const halo=steadyHalo(ripple);
  if(reduced||(!bounce&&!ripple))return {grow:1,pull:0,rippleSize:1.13,rippleAlpha:halo};
  let seed=0;for(let i=0;i<id.length;i++)seed=(seed*31+id.charCodeAt(i))>>>0;
  const phase=((now+(seed%1250))/3900)%1;
  const t=phase/.54;
  const pulse=t<1?Math.sin(2*Math.PI*t)*Math.sin(Math.PI*t)**2:0;
  const wave=phase/.58;
  const swell=wave<1?Math.sin(Math.PI*wave):0;
  return {grow:1+.16*(bounce/100)*pulse,pull:.26*(bounce/100)*pulse,
    rippleSize:1.13+.10*swell,rippleAlpha:halo+(ripple/100)*.29*swell};
}
/** Rejoue l'effet dès le clic, tout en gardant un halo fixe hors de l’animation. */
export function spherePreviewMotion(elapsed:number,bounce=0,ripple=0,reduced=false){
  const halo=steadyHalo(ripple);
  if(reduced)return {grow:1,pull:0,rippleSize:1.13,rippleAlpha:halo};
  const t=Math.max(0,elapsed)/980;
  const envelope=t<1?Math.sin(Math.PI*t):0;
  const pulse=t<1?Math.sin(2*Math.PI*t)*envelope**.65:0;
  return {grow:1+.19*(bounce/100)*pulse,pull:.28*(bounce/100)*pulse,
    rippleSize:1.13+.13*envelope,rippleAlpha:halo+.33*(ripple/100)*envelope};
}
export function sphereDiameter(size?:number){return Math.max(40,Math.min(120,size??90));}
export function sphereProjectedRadius(depth:number,diameter:number,viewportHeight:number,vfovRadians:number){
  const q=diameter/viewportHeight*Math.tan(vfovRadians/2);
  return depth*q/Math.sqrt(1+q*q);
}
