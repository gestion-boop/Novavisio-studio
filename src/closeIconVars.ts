import type {CustomIcon} from './storage';

/**
 * Variables CSS de l'icône de fermeture (normal, survol, clic).
 * Un état sans image reprend celui d'avant (clic → survol → normal) : sinon la variable valait « none » et la croix DISPARAISSAIT
 * dès que la souris passait dessus (la règle de survol remplace l'image de fond par cette variable).
 */
export function closeIconCssVars(icons:readonly CustomIcon[]|undefined,ids:{normal?:string;hover?:string;pressed?:string}):Record<string,string>{
  const url=(id?:string)=>{const d=id?icons?.find(i=>i.id===id)?.dataUrl:undefined;return d?'url("'+d+'")':undefined;};
  const normal=url(ids.normal)??'none';
  const hover=url(ids.hover)??normal;
  const pressed=url(ids.pressed)??hover;
  return {'--nv-close-icon-image':normal,'--nv-close-icon-hover-image':hover,'--nv-close-icon-pressed-image':pressed};
}
