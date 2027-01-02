export const STAGING_STYLES = ['scandinavian','modern','industrial','japandi','mediterranean'] as const;
export const ARTISAN_STYLES = ['cosy','artisan-industrial','vintage','contemporary'] as const;
export type StagingStyle = typeof STAGING_STYLES[number] | typeof ARTISAN_STYLES[number];
export type StagingViews = Partial<Record<StagingStyle,string>>;
const labels:Record<string,readonly string[]> = {
  fr:['Ambiance','Vue d’origine','Scandinave','Moderne','Industriel','Japandi','Méditerranéen contemporain','Projection d’aménagement','Chargement…','Impossible de charger cette ambiance. Réessayer.','Fermer'],
  en:['Style','Original view','Scandinavian','Modern','Industrial','Japandi','Contemporary Mediterranean','Virtual staging','Loading…','Could not load this style. Try again.','Close'],
  es:['Ambiente','Vista original','Escandinavo','Moderno','Industrial','Japandi','Mediterráneo contemporáneo','Decoración virtual','Cargando…','No se pudo cargar el ambiente. Inténtalo de nuevo.','Cerrar'],
  de:['Einrichtung','Originalansicht','Skandinavisch','Modern','Industriell','Japandi','Mediterran-modern','Virtuelle Einrichtung','Wird geladen…','Stil konnte nicht geladen werden. Erneut versuchen.','Schließen'],
  nl:['Sfeer','Origineel beeld','Scandinavisch','Modern','Industrieel','Japandi','Modern mediterraan','Virtuele inrichting','Laden…','Stijl kon niet worden geladen. Probeer opnieuw.','Sluiten'],
  it:['Stile','Vista originale','Scandinavo','Moderno','Industriale','Japandi','Mediterraneo contemporaneo','Allestimento virtuale','Caricamento…','Impossibile caricare lo stile. Riprova.','Chiudi'],
};
export function stagingLabels(lang='fr'){return labels[lang]??labels.fr;}
export function stagingStyleOrder(afterOnly=false):readonly StagingStyle[]{return afterOnly?ARTISAN_STYLES:STAGING_STYLES;}
export function stagingStyleLabel(id:StagingStyle,lang='fr'){const legacy=STAGING_STYLES.indexOf(id as typeof STAGING_STYLES[number]);if(legacy>=0)return stagingLabels(lang)[2+legacy];return ({cosy:'Cosy','artisan-industrial':'Industrielle',vintage:'Vintage',contemporary:'Contemporaine'} as Record<string,string>)[id]??id;}
export function stagingStyles(views?:StagingViews,afterOnly=false){return stagingStyleOrder(afterOnly).filter(id=>Object.prototype.hasOwnProperty.call(views??{},id));}
/** Resolve every recognized style slot, regardless of the scene's currently selected mode.
 * Keep empty slots for lazy loading, but never pass an unresolved cloud reference to the viewer. */
export function hydrateStagingViews(views:StagingViews,resolve:(value?:string)=>string|undefined):StagingViews{
  const result:StagingViews={};
  for(const id of [...STAGING_STYLES,...ARTISAN_STYLES]){
    if(Object.prototype.hasOwnProperty.call(views,id))result[id]=resolve(views[id])??'';
  }
  return result;
}
export function readyStagingTexture(value?:string):string|undefined{
  return value&&!value.startsWith('nvmedia:')?value:undefined;
}
/** An artisan style is a texture of the After state, never a Day/Night replacement. */
export function stagingTextureFor(scene:{dataUrl:string;stagingMode?:'after'},after:boolean,afterTexture?:string,style?:string,base?:string):string{const ready=readyStagingTexture(style);if(after&&afterTexture)return scene.stagingMode==='after'&&ready?ready:afterTexture;return (scene.stagingMode==='after'?undefined:ready)||base||scene.dataUrl;}
