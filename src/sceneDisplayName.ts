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

/** Nom propre à montrer au visiteur, ou le libellé de repli si le nom est technique. */
export function visitorSceneName(raw:string|undefined|null,fallback='Panorama'):string{
  const name=(raw??'').trim();
  return isTechnicalSceneName(name)?fallback:name;
}

/**
 * Titre d'un point de liaison nettoyé pour l'infobulle :
 * « Retour vers CAM02972G0-PR0220-PAN032 » devient « Retour » (ou
 * « Retour vers Terrasse » si la destination a un vrai nom), jamais le fichier.
 */
export function cleanNavigationTitle(title:string|undefined|null,destinationName?:string):string{
  const raw=(title??'').trim();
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
