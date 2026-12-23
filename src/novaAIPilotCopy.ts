import {projectJsonParts,type StudioProject,isCloudMediaRef} from './storage';
export const NOVAAI_PILOT_URL='https://novavisio-studio-git-test-chatgpt-crm-novasphere.vercel.app/atelier.html';
/** Explicit download only. Never transfer bytes to the pilot or a server. */
export function preparePilotCopy(project:StudioProject){
 const {publicScope:_removed,...local}=project;
 if(!local.scenes.length)throw Error('Aucun panorama dans cette visite.');
 // Reject references that would need a Cloud lookup in the isolated editor.
 const inspect=(v:unknown):boolean=>typeof v==='string'?isCloudMediaRef(v):Array.isArray(v)?v.some(inspect):!!v&&typeof v==='object'&&Object.values(v).some(inspect);
 if(inspect(local))throw Error('Certains médias ne sont pas disponibles localement. Récupère-les avant de créer la copie.');
 const copy={...local,name:local.name+' · Brouillon NovaAI TEST'};
 return {parts:projectJsonParts(copy),filename:(local.name.replace(/[^a-zA-Z0-9-]/g,'_')||'visite')+'-Brouillon-NovaAI-TEST.nvstudio.json'};
}
