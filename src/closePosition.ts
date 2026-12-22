/** Position commune aux fenêtres de visite. Valeur absente = haut-centre. */
export const CLOSE_POSITIONS=['left','center','right'] as const;
export type ClosePosition=typeof CLOSE_POSITIONS[number];
export function resolveClosePosition(value:unknown):ClosePosition{
  return value==='left'||value==='right'?value:'center';
}
export function applyClosePosition(value:unknown){
  if(typeof document!=='undefined')document.documentElement.dataset.nvClosePosition=resolveClosePosition(value);
}
/** Centre de la pastille sur l'image projetée (zoom immersif 3D), sans sortir du viewport. */
export function immersiveCloseX(position:ClosePosition,left:number,right:number,width:number,buttonWidth=40){
  const center=position==='left'?left+buttonWidth/2+8:position==='right'?right-buttonWidth/2-8:(left+right)/2;
  return Math.max(0,Math.min(Math.max(0,width-buttonWidth),center-buttonWidth/2));
}
