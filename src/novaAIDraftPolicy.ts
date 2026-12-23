import type {StudioProject} from './storage';
/** Durable project-local publication hold. Never drop it on ordinary editor edits or Undo. */
export const holdNovaAIPublication=(p:StudioProject,cloudId:string|null):StudioProject=>p.novaAIDraftOnly?p:{...p,novaAIDraftOnly:true,novaAIDraftCloudId:cloudId};
export const keepNovaAIHold=(current:StudioProject,next:StudioProject):StudioProject=>current.novaAIDraftOnly&&(!next.novaAIDraftOnly||next.novaAIDraftCloudId!==current.novaAIDraftCloudId)?{...next,novaAIDraftOnly:true,novaAIDraftCloudId:current.novaAIDraftCloudId??null}:next;
export const requiresNovaAIReview=(p:Pick<StudioProject,'novaAIDraftOnly'>)=>p.novaAIDraftOnly===true;
export function assertNovaAICloudTarget(p:StudioProject,projectId:string|null,takeover=false){
 if(!requiresNovaAIReview(p))return;
 if(takeover||!projectId||p.novaAIDraftCloudId!==projectId)throw Error('Brouillon NovaAI : sauvegarde Cloud refusée. Le projet lié a changé ou un conflit doit être résolu manuellement.');
}
export function assertNovaAIPublicationAllowed(p:Pick<StudioProject,'novaAIDraftOnly'>){if(requiresNovaAIReview(p))throw Error('Brouillon NovaAI non publié : valide la version dans le parcours de publication distinct (indisponible dans ce pilote). Les liens existants restent intacts.');}
