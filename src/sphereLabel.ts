import {visitorSceneName} from './sceneDisplayName';
/**
 * Libellé sous les sphères de navigation : option du projet (onglet Panoramas, `sphereLabels`).
 * Quand elle est active, le nom du panorama de destination s'affiche sous chaque sphère, dans l'éditeur comme dans la visite.
 *
 * Les fabriques de marqueurs (éditeur et visite) n'ont pas accès à la liste des panoramas : le composant du visualiseur
 * dépose ici la table « id du panorama → nom » avant chaque synchronisation des marqueurs (même principe que le contour
 * de détourage en cours). `undefined` = option désactivée, aucun libellé.
 */
let names:Record<string,string>|undefined;

export function setSphereNames(next:Record<string,string>|undefined){names=next;}

const ESC:Record<string,string>={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
const escapeHtml=(value:string)=>value.replace(/[&<>"']/g,c=>ESC[c]);

/** Table « id → nom » prête à passer au visualiseur ; `undefined` si l'option est désactivée. */
export function sphereNamesFor<T extends {id:string;name:string}>(enabled:boolean|undefined,scenes:readonly T[],nameOf:(scene:T)=>string=s=>s.name):Record<string,string>|undefined{
  if(!enabled)return undefined;
  const table:Record<string,string>={};
  for(const scene of scenes){const label=visitorSceneName(nameOf(scene),'');if(label)table[scene.id]=label;}
  return table;
}

/** Fragment HTML du libellé à ajouter dans le marqueur d'une sphère ('' si l'option est désactivée ou la destination inconnue). */
export function sphereLabelHtml(target:string|undefined):string{
  const label=target?names?.[target]:undefined;
  return label?'<span class="nv-sphere-label">'+escapeHtml(label)+'</span>':'';
}

/**
 * Mémoïsation sans hook (utilisable après un `return` anticipé) : la même table est renvoyée tant que son contenu ne change pas,
 * pour ne pas relancer la synchronisation des marqueurs à chaque rendu.
 */
export function createSphereNamesMemo(){
  let key='null',last:Record<string,string>|undefined;
  return (table:Record<string,string>|undefined)=>{
    const next=JSON.stringify(table??null);
    if(next!==key){key=next;last=table;}
    return last;
  };
}
