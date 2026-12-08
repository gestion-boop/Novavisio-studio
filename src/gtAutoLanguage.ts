import type {StudioProject,StudioLanguage} from './storage';
import {infoSettingsTheme} from './InayaInfoSettings';

const studioOrigin='https://novavisio-studio.vercel.app';
const gtNativePage=/^\/gt-auto-service-(?:info|galerie|recyclage|intro)(?:\/index\.html|\/)?$/;
const frenchName=(s:string)=>s.trim().normalize('NFC').toLocaleLowerCase('fr');
const labels:Readonly<Record<string,readonly [string,string,string]>>={
  'carte':['Map','Mapa','Karte'],
  'appeler':['Call','Llamar','Anrufen'],
  'photos':['Photos','Fotos','Fotos'],
  'espaces':['Spaces','Espacios','Bereiche'],
  'informations':['Information','Información','Informationen'],
  'rue':['Street','Calle','Straße'],
  'extérieur':['Outside','Exterior','Außenbereich'],
  'devant atelier':['Workshop entrance','Entrada al taller','Werkstatteingang'],
  'coin recyclage':['Recycling area','Zona de reciclaje','Recyclingbereich'],
  'devant entrée':['Main entrance','Entrada principal','Haupteingang'],
  'réception clients':['Customer reception','Recepción de clientes','Kundenempfang'],
  'espaces recyclage':['Recycling area','Zona de reciclaje','Recyclingbereich'],
  'recyclage':['Recycling','Reciclaje','Recycling'],
  'aller vers…':['Go to…','Ir a…','Weiter zu…'],
  'retour vers rue':['Back to the street','Volver a la calle','Zurück zur Straße'],
  'retour vers devant garage':['Back to the front of the garage','Volver a la entrada del garaje','Zurück zur Garageneinfahrt'],
  'retour vers extérieur':['Back outside','Volver al exterior','Zurück nach draußen'],
  'attention à la marche':['Mind the step','Cuidado con el escalón','Vorsicht, Stufe'],
  'horaires':['Opening hours','Horario','Öffnungszeiten'],
  'téléchargement':['Download','Descarga','Download'],
};
// Fill only missing translations on the already-published GT Auto tour.
// No database write, no replacement of the author's translations, and no effect on other projects.
function fill(base:string,existing?:Partial<Record<'en'|'es'|'de',string>>){
  const entry=labels[frenchName(base)];
  return entry?{en:entry[0],es:entry[1],de:entry[2],...Object.fromEntries(Object.entries(existing??{}).filter(([,v])=>v?.trim()))}:existing;
}
function isRecycling(raw?:string){
  try{const u=new URL(raw??'');return u.origin===studioOrigin&&/^\/gt-auto-service-recyclage(?:\/index\.html|\/)?$/.test(u.pathname);}catch{return false;}
}
export function localizeGtAuto(project:StudioProject|null):StudioProject|null{
  if(!project || !project.bottomBar?.some(b=>b.linkMode!=='tab'&&infoSettingsTheme(b.url)==='gt-auto'))return project;
  return {...project,bottomBar:project.bottomBar.map(b=>({...b,titleTranslations:fill(b.title,b.titleTranslations)})),
    scenes:project.scenes.map(s=>{
      const name=/^CAM02972G0-PR0222-PAN001$/i.test(s.name)?'Coin recyclage':s.name;
      return {...s,name,nameTranslations:fill(name,s.nameTranslations),hotspots:s.hotspots.map(h=>{
        const title=isRecycling(h.url)&&frenchName(h.title)==='ouvrir un lien'?'Recyclage':
          h.type==='image'&&/^[a-f0-9-]{36}$/i.test(h.title)?'Photos':h.title;
        return {...h,title,titleTranslations:fill(title,h.titleTranslations)};
      })};
    })};
}

export function gtAutoPageInLanguage(raw:string,lang:StudioLanguage,active:readonly StudioLanguage[]):string{
  try{
    const u=new URL(raw);
    if(u.origin===studioOrigin&&gtNativePage.test(u.pathname)){
      u.searchParams.set('lang',lang);
      u.searchParams.set('langs',active.join(','));
      const h=location.hostname;
      if(['localhost','127.0.0.1'].includes(h)||/^novavisio-studio-[a-z0-9-]+-crm-novasphere\.vercel\.app$/.test(h)){
        const at=new URL(u.pathname+u.search+u.hash,location.origin);
        return at.href;
      }
    }
    else if(u.origin==='https://www.google.com'&&u.pathname.startsWith('/maps/'))u.searchParams.set('hl',lang);
    return u.href;
  }catch{return raw;}
}
