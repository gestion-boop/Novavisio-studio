import type {StudioProject} from './storage';

export const DEVICE_PREVIEW_EVENT='nvstudio:device-preview';
export type DevicePreviewData={project:StudioProject;sceneId:string;topLeftSettings:boolean};
export const previewDevices={
  tablet:{label:'Tablette',width:820,height:1180},
  mobile:{label:'Mobile',width:390,height:844},
} as const;
export type PreviewDevice='desktop'|keyof typeof previewDevices;
