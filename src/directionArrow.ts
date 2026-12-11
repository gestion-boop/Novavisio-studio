export const ARROW_DIRECTIONS = [
  [0,'Droite'],[45,'Bas droite'],[90,'Bas'],[135,'Bas gauche'],
  [180,'Gauche'],[225,'Haut gauche'],[270,'Haut'],[315,'Haut droite'],
] as const;
export type DirectionArrow = {angle:number;size:number;color:string;motion:'none'|'bounce';duration:number;intensity:number};
export const DEFAULT_DIRECTION_ARROW:DirectionArrow={angle:0,size:58,color:'#ffd166',motion:'none',duration:2.5,intensity:45};
const inRange=(v:unknown,min:number,max:number)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
export function isDirectionArrow(value:unknown):value is DirectionArrow{
  if(!value||typeof value!=='object')return false;
  const a=value as Partial<DirectionArrow>;
  return Number.isInteger(a.angle)&&inRange(a.angle,0,359)&&inRange(a.size,32,115)&&
    typeof a.color==='string'&&/^#[a-f0-9]{6}$/i.test(a.color)&&(a.motion==='none'||a.motion==='bounce')&&
    inRange(a.duration,1,7)&&inRange(a.intensity,0,100);
}
type ArrowPoint={type:string;sphere?:boolean;directionArrow?:DirectionArrow};
export const supportsDirectionArrow=(point:ArrowPoint)=>point.type==='information'||(point.type==='navigation'&&!point.sphere);
export function directionArrowFor(point:ArrowPoint):DirectionArrow|undefined{
  return supportsDirectionArrow(point)&&isDirectionArrow(point.directionArrow)?point.directionArrow:undefined;
}
/** Fixed markup and validated numeric/hex inputs only: used in the PSV marker and the editor preview. */
export function directionArrowHtml(a:DirectionArrow):string {
  if(!isDirectionArrow(a))return '';
  const shape='M8 26h31L28 15l6-6 22 21-22 21-6-6 11-11H8z';
  return '<span class="nv-direction-arrow" style="--nv-arrow-angle:'+a.angle+'deg;--nv-arrow-color:'+a.color+';--nv-arrow-duration:'+a.duration+'s;--nv-arrow-travel:'+(a.intensity*.18)+'px"><span class="nv-direction-orient"><span class="nv-direction-drive'+(a.motion==='bounce'&&a.intensity>0?' has-bounce':'')+'"><svg viewBox="0 0 64 60" aria-hidden="true" focusable="false"><path d="'+shape+'" fill="none" stroke="#101c29" stroke-width="5" stroke-linejoin="round"/><path d="'+shape+'" fill="var(--nv-arrow-color)" stroke="#fff4d5" stroke-opacity=".55" stroke-width="1" stroke-linejoin="round"/></svg></span></span></span>';
}
