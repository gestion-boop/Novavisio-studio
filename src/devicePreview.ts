import type {StudioProject} from './storage';

export const DEVICE_PREVIEW_EVENT='nvstudio:device-preview';
export const DEVICE_PREVIEW_VIEW='nvstudio:device-view';
/** Cadrage temporaire d’édition/lecture, indépendant des vues enregistrées dans la visite. */
export type PreviewArrivalLink={fromSceneId:string;hotspotId:string};
export type PreviewView={sceneId:string;yaw:number;pitch:number;zoom:number;night?:boolean;spaceId?:string|null;via?:PreviewArrivalLink};
export const isPreviewView=(value:unknown):value is PreviewView=>{
  if(!value||typeof value!=='object')return false;
  const v=value as PreviewView;
  return typeof v.sceneId==='string'&&Number.isFinite(v.yaw)&&Number.isFinite(v.pitch)&&Number.isFinite(v.zoom)&&
    Math.abs(v.pitch)<=Math.PI/2&&v.zoom>=0&&v.zoom<=100&&
    (v.night===undefined||typeof v.night==='boolean')&&(v.spaceId==null||typeof v.spaceId==='string')&&
    (v.via===undefined||!!v.via&&typeof v.via.fromSceneId==='string'&&typeof v.via.hotspotId==='string');
};
export const DEVICE_PREVIEW_EXIT='nvstudio:device-preview-exit';
export type DevicePreviewData={project:StudioProject;sceneId:string;entryId?:string;view?:PreviewView;initialPreview?:{sceneId:string;source:string;url:string};pickRequest?:string;
  /** Mode « éditer les points » de l'aperçu Studio : un clic sur un point existant le SÉLECTIONNE
   * (événement DEVICE_PREVIEW_SELECT) au lieu de l'ouvrir comme un visiteur. true = sélection ;
   * absent ou false = comportement visiteur (tester la visite). N'a d'effet qu'en aperçu Studio. */
  pointSelect?:boolean;dragRequest?:string};
export const previewDevices={
  tablet:{label:'Tablette',width:820,height:1180},
  mobile:{label:'Mobile',width:390,height:844},
} as const;
export type PreviewDevice='desktop'|keyof typeof previewDevices;

export const DEVICE_PREVIEW_PICK='nvstudio:device-pick';
export type PreviewPick={request:string;sceneId:string;yaw:number;pitch:number;spaceId?:string|null;night:boolean;targetId?:string};
export const isPreviewPick=(value:unknown):value is PreviewPick=>{
  if(!value||typeof value!=='object')return false;
  const p=value as PreviewPick;
  return typeof p.request==='string'&&typeof p.night==='boolean'&&(p.targetId===undefined||typeof p.targetId==='string')&&isPreviewView({...p,zoom:0});
};

/** Clic sur un point existant dans l'aperçu Studio (mode sélection) : la visite
 * signale le point cliqué, le Studio ouvre ses réglages dans le panneau de la vague. */
export const DEVICE_PREVIEW_SELECT='nvstudio:device-select';
export type PreviewSelect={sceneId:string;hotspotId:string;spaceId?:string|null;night:boolean};
export const isPreviewSelect=(value:unknown):value is PreviewSelect=>{
  if(!value||typeof value!=='object')return false;
  const s=value as PreviewSelect;
  return typeof s.sceneId==='string'&&!!s.sceneId&&typeof s.hotspotId==='string'&&!!s.hotspotId&&
    typeof s.night==='boolean'&&(s.spaceId==null||typeof s.spaceId==='string');
};

/** Ordre du Studio vers la visite : « aller à la destination de cette sphère »,
 * en suivant la vue d'arrivée propre à la sphère (même chemin que le clic visiteur). */
export const DEVICE_PREVIEW_JUMP='nvstudio:device-jump';
export type PreviewJump={fromSceneId:string;hotspotId:string};
export const isPreviewJump=(value:unknown):value is PreviewJump=>{
  if(!value||typeof value!=='object')return false;
  const j=value as PreviewJump;
  return typeof j.fromSceneId==='string'&&!!j.fromSceneId&&typeof j.hotspotId==='string'&&!!j.hotspotId;
};
/** Internal drag payload: never accept files, URLs or ordinary text as scene IDs. */
export const PREVIEW_SCENE_MIME='application/x-nvstudio-scene';
export function readPreviewSceneDrag(data:DataTransfer,request:string):string|undefined{
  try {
    if(!Array.from(data.types).includes(PREVIEW_SCENE_MIME))return;
    const value=JSON.parse(data.getData(PREVIEW_SCENE_MIME));
    if(value.request===request&&typeof value.targetId==='string'&&value.targetId.length>0&&value.targetId.length<=200)return value.targetId;
  }catch{/* External or malformed payloads are not navigation destinations. */}
}
