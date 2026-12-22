/**
 * Nom d'espace affichable côté visiteur.
 *
 * Un panorama importé garde souvent son nom de fichier technique
 * (« CAM02972G0-PR0220-PAN032 », « IMG_4021 », « DSC_0102.jpg ») tant que
 * Sylvain ne l'a pas renommé. Ce nom technique ne doit jamais apparaître
 * dans la visite (infobulle d'un point de liaison, Espaces, plan, sphère) :
 * on affiche le nom donné à la scène, sinon un libellé propre.
 */
export function isTechnicalSceneName(raw:string|undefined|null):boolean{
  const name=(raw??'').trim();
  if(!name)return true;
  if(/\.(jpe?g|png|webp|gif|mp4|mov|webm|tiff?)$/i.test(name))return true;
  // Préfixes d'appareil photo / caméra 360 suivis de chiffres ou de codes.
  if(/^(cam|img|dsc|dji|gopr|gopro|pan|vid|mvimg|pxl|photo|image|scan)[-_ ]?\d/i.test(name))return true;
  if(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(name))return true;
  // Code tout en majuscules/chiffres/tirets sans espace, avec au moins un chiffre :
  // « CAM02972G0-PR0220-PAN032 », « PR0220-PAN032 »… Un vrai nom d'espace a
  // des minuscules ou des espaces (« Terrasse », « Chambre 1 », « Salle à manger »).
  if(!/\s/.test(name)&&/\d/.test(name)&&name===name.toUpperCase()&&name.length>=6)return true;
  // Nom composé uniquement de segments codés séparés par - ou _ avec chiffres.
  if(/^[A-Za-z]{1,5}\d{2,}([\-_][A-Za-z0-9]+)+$/.test(name))return true;
  return false;
}

/**
 * Retire un suffixe technique final entre parenthèses du nom d'un panorama :
 * « Chambre 19,9 m² (PAN024) » → « Chambre 19,9 m² ». Certains projets portent
 * ce suffixe dans le nom stocké lui-même (référence du fichier source Giraffe,
 * ajoutée lors d'un renommage) ; Sylvain ne veut voir que le nom de la pièce
 * (2026-12-13 : « ne mets pas les noms comme pano… que le nom »). On ne touche
 * jamais aux données : le retrait se fait uniquement à l'affichage.
 *
 * Le suffixe n'est retiré que s'il a la forme d'un code technique : un seul
 * jeton lettres/chiffres/tirets contenant un chiffre et au moins une lettre,
 * soit mentionnant PAN (« PAN024 », « PAN 024 », « PR0220-PAN032 »), soit tout
 * en majuscules (« IMG_4021 », « DSC_0102 »). Un vrai complément de nom entre
 * parenthèses est conservé : « Chambre (rez-de-chaussée) », « Salon (360) »,
 * « Pièce (19,9 m²) ». Si le nom n'est que le suffixe, il est conservé tel quel
 * (le contrôle `isTechnicalSceneName` prend ensuite le relais côté visiteur).
 */
export function stripTechnicalNameSuffix(raw:string|undefined|null):string{
  const name=(raw??'').trim();
  const match=/^(.*\S)\s*\(([^()]*)\)\s*$/.exec(name);
  if(!match)return name;
  const code=match[2].replace(/\s+/g,'');
  const isCode=/^[A-Za-z0-9_.-]+$/.test(code)&&/\d/.test(code)&&/[A-Za-z]/.test(code)
    &&(/pan/i.test(code)||code===code.toUpperCase());
  return isCode?match[1].trim():name;
}

/**
 * Nom de panorama prêt à afficher : nom stocké sans son éventuel suffixe
 * technique « (PAN…) ». Contrairement à `visitorSceneName`, aucun libellé de
 * repli n'est substitué : c'est la forme à utiliser dans l'éditeur (listes,
 * titres de scène), où le nom reste celui du projet, suffixe en moins.
 */
export function displaySceneName(raw:string|undefined|null):string{
  return stripTechnicalNameSuffix(raw);
}

/** Nom propre à montrer au visiteur, ou le libellé de repli si le nom est technique. */
export function visitorSceneName(raw:string|undefined|null,fallback='Panorama'):string{
  const name=stripTechnicalNameSuffix(raw);
  return isTechnicalSceneName(name)?fallback:name;
}

/**
 * Titre d'un point de liaison nettoyé pour l'infobulle :
 * « Retour vers CAM02972G0-PR0220-PAN032 » devient « Retour » (ou
 * « Retour vers Terrasse » si la destination a un vrai nom), jamais le fichier.
 */
export function cleanNavigationTitle(title:string|undefined|null,destinationName?:string):string{
  const raw=stripTechnicalNameSuffix(title);
  const match=/^(Aller|Retour) vers\s+(.+)$/i.exec(raw);
  if(match){
    const verb=/^retour$/i.test(match[1])?'Retour':'Aller';
    const captured=match[2].trim();
    if(!isTechnicalSceneName(captured))return raw;
    const dest=visitorSceneName(destinationName,'');
    if(dest)return `${verb} vers ${dest}`;
    return verb==='Retour'?'Retour':'Panorama suivant';
  }
  if(isTechnicalSceneName(raw)){
    const dest=visitorSceneName(destinationName,'');
    return dest||'Panorama suivant';
  }
  return raw;
}

/** Titre à poser à la création d'une flèche vers une destination. */
export function navigationTitleFor(destinationName:string|undefined|null):string{
  const dest=visitorSceneName(destinationName,'');
  return dest?`Aller vers ${dest}`:'Panorama suivant';
}

/**
 * Noms de panoramas portés par AU MOINS deux scènes, comparés sur le nom
 * AFFICHÉ (`displaySceneName`, suffixe technique « (PAN…) » retiré, espaces
 * de bord ignorés, noms vides exclus) : c'est le nom que l'utilisateur voit
 * en double dans la galerie. Deux noms stockés différents par leur seul
 * suffixe technique (« Salle de bains 8,6 m² (PAN020) » / « (PAN023) »)
 * comptent donc comme un doublon, et l'ensemble retourné contient les noms
 * affichés. Sert à signaler les doublons dans la galerie de l'éditeur
 * (lot P2) : deux pièces homonymes se confondent dans la visite, mais rien
 * n'est renommé automatiquement.
 */
export function duplicateSceneNames(scenes:readonly {name:string}[]):Set<string>{
  const counts=new Map<string,number>();
  for(const scene of scenes){
    const name=displaySceneName(scene.name);
    if(name)counts.set(name,(counts.get(name)??0)+1);
  }
  return new Set([...counts].filter(([,n])=>n>=2).map(([name])=>name));
}
