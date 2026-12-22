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
export type DevicePreviewData={project:StudioProject;sceneId:string;entryId?:string;view?:PreviewView;pickRequest?:string;inspectRequest?:string};
export const previewDevices={
  tablet:{label:'Tablette',width:820,height:1180},
  mobile:{label:'Mobile',width:390,height:844},
} as const;
export type PreviewDevice='desktop'|keyof typeof previewDevices;

export const DEVICE_PREVIEW_PICK='nvstudio:device-pick';
export type PreviewPick={request:string;sceneId:string;yaw:number;pitch:number;spaceId?:string|null;night:boolean;pointId?:string};
export const isPreviewPick=(value:unknown):value is PreviewPick=>{
  if(!value||typeof value!=='object')return false;
  const p=value as PreviewPick;
  return typeof p.request==='string'&&typeof p.night==='boolean'&&(p.pointId===undefined||typeof p.pointId==='string')&&isPreviewView({...p,zoom:0});
};
