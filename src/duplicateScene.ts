import type {Scene,StudioProject} from './storage';

/**
 * Duplique un panorama : la copie est INDÉPENDANTE.
 *  - elle n'appartient à aucun espace (même si l'original en fait partie) et n'est placée sur aucun plan ni dans aucune galerie ;
 *  - elle ne partage aucun objet avec l'original (modifier l'une ne change jamais l'autre) ;
 *  - ses points sont recopiés avec de nouveaux identifiants ; une flèche qui menait à l'original lui-même mène à la copie ;
 *  - les flèches des AUTRES panoramas qui menaient à l'original ne sont pas touchées.
 * La copie est rangée juste après l'original dans la liste des panoramas du projet.
 */
export function duplicateScene(project:StudioProject,id:string,newId:()=>string):{project:StudioProject;copy:Scene}|null{
  const source=project.scenes.find(sc=>sc.id===id);
  if(!source)return null;
  const copyId=newId();
  const copy:Scene={
    ...structuredClone(source),
    id:copyId,
    name:source.name+' (copie)',
    hotspots:source.hotspots.map(h=>({...structuredClone(h),id:newId(),...(h.type==='navigation'&&h.target===id?{target:copyId}:{})})),
  };
  return {copy,project:{...project,scenes:project.scenes.flatMap(sc=>sc.id===id?[sc,copy]:[sc])}};
}
