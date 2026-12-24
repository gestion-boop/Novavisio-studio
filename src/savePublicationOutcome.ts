import type {CloudLink} from './cloud';
export type PostSaveTarget={name:string;space:{id:string}|null;link:CloudLink|null};
/** Publication lookup must never be treated as failure of an already-confirmed
 * working copy sync. The caller handles this as an independent operation.
 * In particular, never fall back to the master, cached or arbitrary link. */
export async function resolvePostSaveTarget<T extends PostSaveTarget>(target:T,master:CloudLink|null,resolve:(masterId:string,spaceId:string)=>Promise<CloudLink|null>):Promise<T>{
  if(!target.space)return target;
  if(!master)throw Error('Projet principal non lié : aucune publication effectuée.');
  const link=await resolve(master.projectId,target.space.id);
  if(link?.projectId===master.projectId)throw Error('Le lien du projet principal ne peut pas être utilisé pour cet espace.');
  return {...target,link};
}
export function savedPublicationWarning(reason:unknown):string{
  return 'Enregistré dans Supabase · aucun lien public actualisé : '+(reason instanceof Error?reason.message:String(reason));
}
