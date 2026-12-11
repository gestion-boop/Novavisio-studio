/** Les valeurs 0 ou absentes désactivent l’effet ; la course reste petite quelle que soit la taille du point. */
export function sphereMotion(now:number,id:string,bounce=0,ripple=0,reduced=false){
  if(reduced||(!bounce&&!ripple))return {grow:1,pull:0,rippleSize:1,rippleAlpha:0};
  let seed=0;for(let i=0;i<id.length;i++)seed=(seed*31+id.charCodeAt(i))>>>0;
  const phase=((now+(seed%1700))/5200)%1;
  const t=phase/.34;
  const pulse=t<1?Math.sin(2*Math.PI*t)*Math.sin(Math.PI*t)**2:0;
  const wave=phase/.43;
  return {grow:1+.045*(bounce/100)*pulse,pull:.18*(bounce/100)*pulse,
    rippleSize:1.04+.17*Math.min(1,wave),rippleAlpha:wave<1?.29*(ripple/100)*Math.sin(Math.PI*wave)*(1-wave*.45):0};
}
export function sphereDiameter(size?:number){return Math.max(40,Math.min(120,size??90));}
export function sphereProjectedRadius(depth:number,diameter:number,viewportHeight:number,vfovRadians:number){
  const q=diameter/viewportHeight*Math.tan(vfovRadians/2);
  return depth*q/Math.sqrt(1+q*q);
}
