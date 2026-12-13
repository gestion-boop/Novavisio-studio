import {stripTechnicalNameSuffix,visitorSceneName} from './sceneDisplayName';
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
  for(const scene of scenes){const label=sphereLabelText(visitorSceneName(nameOf(scene),''));if(label)table[scene.id]=label;}
  return table;
}

/**
 * Libellé de sphère allégé (demande de Sylvain, 2026-12-13) : sous les sphères, uniquement le nom
 * de la pièce, SANS la superficie — « Chambre 19,9 m² » → « Chambre », « Séjour – entrée 58,3 m² »
 * → « Séjour – entrée ». Le nom stocké du panorama ne change pas : l'en-tête en haut de l'écran,
 * les listes d'espaces, les plans et l'infobulle gardent le nom complet avec la superficie.
 * Seul CET affichage est allégé, ici, au moment de construire la table des libellés.
 *
 * Formes retirées : la mention « N m² » (ou « N m2 ») en fin de nom, avec son séparateur ;
 * la même mention au milieu quand elle est suivie d'un séparateur et d'un suffixe
 * (« Chambre 19,5 m² – mezzanine » → « Chambre – mezzanine ») ; et le nombre décimal final
 * isolé, reste de superficie sans « m² » écrit (« Salle de bains – chambre 19,9 » →
 * « Salle de bains – chambre »). Un nombre entier final n'est jamais touché : « Chambre 1 »
 * ou « Salon 360 » sont des noms, pas des superficies. Si l'allègement vidait le libellé
 * (nom = superficie seule), le nom d'origine est conservé.
 */
export function sphereLabelText(raw:string|undefined|null):string{
  // Suffixe technique « (PAN024) » éventuellement présent dans le nom stocké :
  // jamais sous la sphère, seul le nom de la pièce (voir sceneDisplayName).
  const name=stripTechnicalNameSuffix(raw);
  if(!name)return name;
  let light=name
    // Mention « N m² » suivie d'un séparateur et d'un suffixe : on ne retire que la mention.
    .replace(/\s*\d+(?:[.,]\d+)?\s*m(?:²|2)\s*(?=[–—·-]\s*\S)/gi,' ')
    // Mention « N m² » en fin de nom, avec le séparateur qui la précède.
    .replace(/[\s,;·–—-]*\d+(?:[.,]\d+)?\s*m(?:²|2)\s*$/i,'')
    // Nombre décimal final isolé (superficie sans « m² » écrit).
    .replace(/[\s,;·–—-]+\d+[.,]\d+\s*$/,'')
    .replace(/\s+/g,' ')
    .replace(/^[\s,;·–—-]+|[\s,;·–—-]+$/g,'')
    .trim();
  return light||name;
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
