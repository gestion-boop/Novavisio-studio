import type {StudioLanguage} from './storage';

/**
 * Textes fixes de la visite (paramètres, plan, fenêtres) dans les 6 langues de la visite.
 * Le français est la langue de référence : une clé absente dans une langue retombe sur le français.
 */
export const UI_TEXTS = {
  currentArea:{fr:'Espace visité',en:'Current area',es:'Zona visitada',de:'Aktueller Bereich',nl:'Huidige ruimte',it:'Spazio attuale'},
  dayNight:{fr:'Mode jour et nuit',en:'Day and night mode',es:'Modo día y noche',de:'Tag- und Nachtmodus',nl:'Dag- en nachtmodus',it:'Modalità giorno e notte'},
  day:{fr:'Jour',en:'Day',es:'Día',de:'Tag',nl:'Dag',it:'Giorno'},
  night:{fr:'Nuit',en:'Night',es:'Noche',de:'Nacht',nl:'Nacht',it:'Notte'},
  visitNavigation:{fr:'Navigation de la visite',en:'Tour navigation',es:'Navegación de la visita',de:'Tour-Navigation',nl:'Tournavigatie',it:'Navigazione della visita'},
  loadingPanorama:{fr:'Chargement du panorama…',en:'Loading panorama…',es:'Cargando panorámica…',de:'Panorama wird geladen…',nl:'Panorama wordt geladen…',it:'Caricamento del panorama…'},
  preparingVisit:{fr:'Préparation de votre visite immersive…',en:'Preparing your immersive tour…',es:'Preparando tu visita inmersiva…',de:'Die immersive Tour wird vorbereitet…',nl:'Je immersieve rondleiding wordt voorbereid…',it:'Preparazione della visita immersiva…'},
  settings:{fr:'Paramètres',en:'Settings',es:'Ajustes',de:'Einstellungen',nl:'Instellingen',it:"Impostazioni"},
  settingsTitle:{fr:'Paramètres : plan, son et langue',en:'Settings: plan, sound and language',es:'Ajustes: plano, sonido e idioma',de:'Einstellungen: Plan, Ton und Sprache',nl:'Instellingen: plattegrond, geluid en taal',it:"Impostazioni: mappa, audio e lingua"},
  showPlan:{fr:'Afficher le plan',en:'Show the plan',es:'Mostrar el plano',de:'Plan anzeigen',nl:'Plattegrond tonen',it:"Mostra la mappa"},
  sound:{fr:'Son',en:'Sound',es:'Sonido',de:'Ton',nl:'Geluid',it:"Audio"},
  soundOn:{fr:'Activé',en:'On',es:'Activado',de:'An',nl:'Aan',it:"Attivo"},
  soundOff:{fr:'Coupé',en:'Off',es:'Silenciado',de:'Aus',nl:'Uit',it:"Disattivato"},
  language:{fr:'Langue',en:'Language',es:'Idioma',de:'Sprache',nl:'Taal',it:"Lingua"},
  planTitle:{fr:'Plan de la visite',en:'Visit map',es:'Plano de la visita',de:'Besuchsplan',nl:'Plattegrond van de visite',it:"Mappa della visita"},
  planHelp:{fr:'Cliquez sur un point pour rejoindre son panorama. Le point en couleur indique votre position.',en:'Click a point to go to its panorama. The coloured point shows where you are.',es:'Haga clic en un punto para ir a su panorámica. El punto de color indica dónde está usted.',de:'Klicken Sie auf einen Punkt, um zu seinem Panorama zu gelangen. Der farbige Punkt zeigt Ihre Position.',nl:'Klik op een punt om naar het bijbehorende panorama te gaan. Het gekleurde punt toont uw positie.',it:"Seleziona un punto per raggiungere il panorama. Il punto colorato indica la tua posizione."},
  placedCount:{fr:'panoramas placés',en:'panoramas placed',es:'panorámicas colocadas',de:'Panoramen platziert',nl:'panorama’s geplaatst',it:"panorami posizionati"},
  goTo:{fr:'Aller à : ',en:'Go to: ',es:'Ir a: ',de:'Gehe zu: ',nl:'Ga naar: ',it:"Vai a: "},
  select:{fr:'Sélectionner : ',en:'Select: ',es:'Seleccionar: ',de:'Auswählen: ',nl:'Selecteer: ',it:"Seleziona: "},
  removePoint:{fr:'Retirer le point : ',en:'Remove point: ',es:'Quitar punto: ',de:'Punkt entfernen: ',nl:'Punt verwijderen: ',it:"Rimuovi il punto: "},
  preview360:{fr:'Aperçu 360°',en:'360° preview',es:'Vista previa 360°',de:'360°-Vorschau',nl:'360°-voorbeeld',it:"Anteprima a 360°"},
  backToPlan:{fr:'Revenir au plan',en:'Back to the map',es:'Volver al plano',de:'Zurück zum Plan',nl:'Terug naar de plattegrond',it:"Torna alla mappa"},
  close:{fr:'Fermer',en:'Close',es:'Cerrar',de:'Schließen',nl:'Sluiten',it:"Chiudi"},
  pointOnPlan:{fr:'Point {n} sur le plan',en:'Point {n} on the map',es:'Punto {n} en el plano',de:'Punkt {n} auf dem Plan',nl:'Punt {n} op de plattegrond',it:"Punto {n} sulla mappa"},
  toPlace:{fr:'À placer sur le plan',en:'To place on the map',es:'Por colocar en el plano',de:'Auf dem Plan platzieren',nl:'Nog op de plattegrond plaatsen',it:"Da posizionare sulla mappa"},
  view360:{fr:'Voir {name} en 360°',en:'View {name} in 360°',es:'Ver {name} en 360°',de:'{name} in 360° ansehen',nl:'{name} bekijken in 360°',it:"Guarda {name} a 360°"},
  noInfo:{fr:'Aucune information renseignée.',en:'No information available.',es:'No hay información disponible.',de:'Keine Informationen vorhanden.',nl:'Geen informatie beschikbaar.',it:"Nessuna informazione disponibile."},
  photos:{fr:'Photos',en:'Photos',es:'Fotos',de:'Fotos',nl:'Foto’s',it:"Foto"},
  panoramas:{fr:'Panoramas',en:'Panoramas',es:'Panorámicas',de:'Panoramen',nl:'Panorama’s',it:"Panorami"},
  noPlanPoint:{fr:'Aucun panorama accessible n’est placé sur ce plan.',en:'No accessible panorama is placed on this map.',es:'Ninguna panorámica accesible está colocada en este plano.',de:'Auf diesem Plan ist kein zugängliches Panorama platziert.',nl:'Er is geen toegankelijk panorama op deze plattegrond geplaatst.',it:"Su questa mappa non è presente alcun panorama accessibile."},
  quitVr:{fr:'Quitter la VR',en:'Exit VR',es:'Salir de RV',de:'VR beenden',nl:'VR verlaten',it:"Esci dalla modalità VR"},
  infoTitle:{fr:'Informations',en:'Information',es:'Información',de:'Informationen',nl:'Informatie',it:"Informazioni"},
  linkTitle:{fr:'Lien',en:'Link',es:'Enlace',de:'Link',nl:'Link',it:"Link"},
  videoTitle:{fr:'Vidéo',en:'Video',es:'Vídeo',de:'Video',nl:'Video',it:"Video"},
  webPage:{fr:'Page web',en:'Web page',es:'Página web',de:'Webseite',nl:'Webpagina',it:"Pagina web"},
  webLinkTitle:{fr:'Lien internet',en:'Web link',es:'Enlace de internet',de:'Internetlink',nl:'Internetlink',it:"Link web"},
  openInBrowser:{fr:'Ouvrir cette page dans le navigateur du casque.',en:'Open this page in the headset browser.',es:'Abra esta página en el navegador de las gafas.',de:'Diese Seite im Browser der Brille öffnen.',nl:'Open deze pagina in de browser van de bril.',it:"Apri questa pagina nel browser del visore."},
  badUrl:{fr:'Adresse web indisponible',en:'Web address unavailable',es:'Dirección web no disponible',de:'Webadresse nicht verfügbar',nl:'Webadres niet beschikbaar',it:"Indirizzo web non disponibile"},
  openSite:{fr:'↗ Ouvrir le site',en:'↗ Open the site',es:'↗ Abrir el sitio',de:'↗ Website öffnen',nl:'↗ Site openen',it:"↗ Apri il sito"},
  loading:{fr:'Chargement…',en:'Loading…',es:'Cargando…',de:'Wird geladen…',nl:'Laden…',it:"Caricamento…"},
  noLink:{fr:'Aucun lien renseigné.',en:'No link provided.',es:'No hay ningún enlace.',de:'Kein Link angegeben.',nl:'Geen link ingevuld.',it:"Nessun link disponibile."},
  photoLoading:{fr:'Photo en cours de chargement…',en:'Photo loading…',es:'Cargando la foto…',de:'Foto wird geladen…',nl:'Foto wordt geladen…',it:"Caricamento della foto…"},
  photoFail:{fr:'Impossible de charger cette photo.',en:'This photo could not be loaded.',es:'No se pudo cargar esta foto.',de:'Dieses Foto konnte nicht geladen werden.',nl:'Deze foto kon niet worden geladen.',it:"Impossibile caricare questa foto."},
  noPhoto:{fr:'Aucune photo dans cette galerie.',en:'No photo in this gallery.',es:'No hay fotos en esta galería.',de:'Keine Fotos in dieser Galerie.',nl:'Geen foto’s in deze galerie.',it:"Questa galleria non contiene foto."},
  unavailable:{fr:'Ce panorama n’est pas encore disponible.',en:'This panorama is not available yet.',es:'Esta panorámica aún no está disponible.',de:'Dieses Panorama ist noch nicht verfügbar.',nl:'Dit panorama is nog niet beschikbaar.',it:"Questo panorama non è ancora disponibile."},
  unavailableAny:{fr:'Panorama indisponible.',en:'Panorama unavailable.',es:'Panorámica no disponible.',de:'Panorama nicht verfügbar.',nl:'Panorama niet beschikbaar.',it:"Panorama non disponibile."},
  videoClassic:{fr:'Cette vidéo se lit dans la visite classique.',en:'This video plays in the standard visit.',es:'Este vídeo se reproduce en la visita clásica.',de:'Dieses Video wird im klassischen Besuch abgespielt.',nl:'Deze video wordt afgespeeld in de klassieke rondleiding.',it:"Questo video si riproduce nella visita standard."},
  videoPlayHint:{fr:'Touche ❚❚ / ▶ pour lancer la vidéo.',en:'Press ❚❚ / ▶ to start the video.',es:'Pulse ❚❚ / ▶ para iniciar el vídeo.',de:'Taste ❚❚ / ▶ drücken, um das Video zu starten.',nl:'Druk op ❚❚ / ▶ om de video te starten.',it:"Premi ❚❚ / ▶ per avviare il video."},
  playFail:{fr:'Lecture impossible.',en:'Playback not possible.',es:'No se puede reproducir.',de:'Wiedergabe nicht möglich.',nl:'Afspelen is niet mogelijk.',it:"Impossibile avviare la riproduzione."},
  buttonClassic:{fr:'Ce bouton s’ouvre dans la visite classique.',en:'This button opens in the standard visit.',es:'Este botón se abre en la visita clásica.',de:'Diese Schaltfläche öffnet sich im klassischen Besuch.',nl:'Deze knop opent in de klassieke rondleiding.',it:"Questo pulsante si apre nella visita standard."},
  planUnset:{fr:'Le plan de cette visite n’est pas configuré.',en:'The map of this visit is not set up.',es:'El plano de esta visita no está configurado.',de:'Der Plan dieses Besuchs ist nicht eingerichtet.',nl:'De plattegrond van deze rondleiding is niet ingesteld.',it:"La mappa di questa visita non è configurata."},
  planLoading:{fr:'Chargement du plan…',en:'Loading the map…',es:'Cargando el plano…',de:'Plan wird geladen…',nl:'Plattegrond laden…',it:"Caricamento della mappa…"},
  planFail:{fr:'Impossible de charger le plan.',en:'The map could not be loaded.',es:'No se pudo cargar el plano.',de:'Der Plan konnte nicht geladen werden.',nl:'De plattegrond kon niet worden geladen.',it:"Impossibile caricare la mappa."},
  items:{fr:'éléments',en:'items',es:'elementos',de:'Elemente',nl:'items',it:"elementi"},
  panoramaCount:{fr:'panoramas',en:'panoramas',es:'panorámicas',de:'Panoramen',nl:'panorama’s',it:"panorami"},
  page:{fr:'page',en:'page',es:'página',de:'Seite',nl:'pagina',it:"pagina"},
  spaces:{fr:'Espaces',en:'Spaces',es:'Espacios',de:'Bereiche',nl:'Ruimten',it:"Aree"},
  plan:{fr:'Plan',en:'Map',es:'Plano',de:'Plan',nl:'Plattegrond',it:"Mappa"},
  galleryEmpty:{fr:"Aucun espace ni panorama dans ce panneau.",en:"No areas or panoramas in this panel.",es:"No hay zonas ni panorámicas en este panel.",de:"Keine Bereiche oder Panoramen in diesem Fenster.",nl:"Dit venster bevat geen ruimtes of panorama’s.",it:"Nessuna area o panorama in questo pannello."},
  galleryLook:{fr:"Aperçu 360° de {name}",en:"360° preview of {name}",es:"Vista previa de {name} en 360°",de:"360°-Vorschau von {name}",nl:"360°-voorbeeld van {name}",it:"Anteprima a 360° di {name}"},
  galleryDrag:{fr:"Glisse pour tourner à 360°",en:"Drag to look around",es:"Arrastra para mirar alrededor",de:"Ziehen, um sich umzusehen",nl:"Sleep om rond te kijken",it:"Trascina per guardarti intorno"},
  gallerySubtitle:{fr:'Choisissez un panorama pour continuer la visite',en:'Choose a panorama to continue the tour',es:'Elige una panorámica para continuar la visita',de:'Wähle ein Panorama, um die Tour fortzusetzen',nl:'Kies een panorama om de rondleiding voort te zetten',it:'Scegli un panorama per proseguire la visita'},
  galleryGo:{fr:"Aller dans ce panorama",en:"Go to this panorama",es:"Ir a esta panorámica",de:"Zu diesem Panorama wechseln",nl:"Ga naar dit panorama",it:"Vai a questo panorama"},
} as const;
export type UiKey = keyof typeof UI_TEXTS;

/** Texte d'interface dans la langue donnée ({n}, {name} remplacés si fournis). */
export function ui(key:UiKey,lang:StudioLanguage|string,vars?:Record<string,string|number>):string{
  const entry:Partial<Record<string,string>>=UI_TEXTS[key];
  let text=entry[lang]??entry.fr??key;
  if(vars)for(const [k,v] of Object.entries(vars))text=text.split('{'+k+'}').join(String(v));
  return text;
}

/**
 * Contenu de la visite : le texte de référence (français) est remplacé par la traduction de la langue du visiteur
 * si elle existe, sinon le français s'affiche.
 */
export function pick(base:string|undefined,translations:Partial<Record<string,string>>|undefined,lang:StudioLanguage|string):string{
  if(lang==='fr')return base??'';
  const t=translations?.[lang];
  return (t&&t.trim())?t:(base??'');
}

/** Libellés de navigation usuels des visites existantes. Une traduction saisie reste prioritaire.
 * Ne jamais traduire par fragments : les noms propres et les textes personnalisés sont conservés.
 */
const visitNavigationRows:ReadonlyArray<readonly [string,string,string,string,string,string]> = [
  [
    "Entrée extérieure",
    "Outside entrance",
    "Entrada exterior",
    "Außeneingang",
    "Buiteningang",
    "Ingresso esterno"
  ],
  [
    "Réception",
    "Reception",
    "Recepción",
    "Empfang",
    "Receptie",
    "Reception"
  ],
  [
    "Espace banquette côté droit",
    "Right-side booth seating",
    "Zona de bancos a la derecha",
    "Sitznischen rechts",
    "Zithoek met banken rechts",
    "Zona divanetti a destra"
  ],
  [
    "Comptoir",
    "Bar counter",
    "Barra",
    "Bartheke",
    "Bar",
    "Bancone"
  ],
  [
    "Allée centrale côté gauche",
    "Central aisle, left side",
    "Pasillo central, lado izquierdo",
    "Mittelgang, linke Seite",
    "Middenpad, links",
    "Corridoio centrale, lato sinistro"
  ],
  [
    "Espace allée gauche",
    "Left aisle seating",
    "Zona del pasillo izquierdo",
    "Sitzbereich am linken Gang",
    "Zithoek aan het linkerpad",
    "Zona del corridoio sinistro"
  ],
  [
    "Espace allée droite",
    "Right aisle seating",
    "Zona del pasillo derecho",
    "Sitzbereich am rechten Gang",
    "Zithoek aan het rechterpad",
    "Zona del corridoio destro"
  ]
];
const visitNavigation = new Map(visitNavigationRows.map(([name,en,es,de,nl,it])=>[name.toLocaleLowerCase('fr'),{en,es,de,nl,it}]));
const standardLabels:ReadonlyMap<string,UiKey> = new Map<string,UiKey>([
  ['espaces','spaces'],['panoramas','panoramas'],['photos','photos'],['informations','infoTitle'],['plan','plan'],
]);
export function visitLabel(base:string|undefined,translations:Partial<Record<string,string>>|undefined,lang:string):string{
  if(lang==='fr'||!base)return base??'';
  const authored=translations?.[lang];
  if(authored?.trim())return authored;
  const key=base.trim().normalize('NFC').toLocaleLowerCase('fr');
  const standard=standardLabels.get(key);
  if(standard)return ui(standard,lang);
  const known:Partial<Record<string,string>>|undefined=visitNavigation.get(key);
  return known?.[lang]??base;
}
