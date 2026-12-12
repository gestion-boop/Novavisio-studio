/**
 * Copie de secours locale (brouillon dans le navigateur) des projets reliés au Cloud.
 * Désactivée = « Cloud seulement » : rien n'est écrit dans le stockage du navigateur pour ces projets ; la seule sauvegarde est
 * celle de la disquette (Cloud). Les projets non reliés au Cloud gardent toujours leur copie locale (c'est leur seul enregistrement).
 */
const KEY='nvstudio-cloud-only';
export const localDraftAllowed=():boolean=>{try{return localStorage.getItem(KEY)!=='1';}catch{return true;}};
export const setLocalDraftAllowed=(on:boolean)=>{try{if(on)localStorage.removeItem(KEY);else localStorage.setItem(KEY,'1');}catch{/* stockage indisponible : rien à régler */}};
