export const STAGING_STYLES = ['scandinavian','modern','industrial','japandi','mediterranean'] as const;
export type StagingStyle = typeof STAGING_STYLES[number];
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
export function stagingStyles(views?:StagingViews){return STAGING_STYLES.filter(id=>Object.prototype.hasOwnProperty.call(views??{},id));}
