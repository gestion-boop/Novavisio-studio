import {getFloorPlans,type StudioProject,type Scene,type Hotspot} from './storage';
import {resolveNavigationTarget} from './spaces';
import {lastPreviewSphere,previewSphereStyle} from './previewNavigation';

export const NOVAAI_NAV_MAX_SCENES=60;
export const NOVAAI_NAV_MAX_ADDITIONS=120;
type EdgeReason='ordre-provisoire'|'retour-manquant';
export type NavigationCandidate={sourceId:string;targetId:string;sourceName:string;targetName:string;reason:EdgeReason;hotspot:Hotspot;planEvidence:'même-plan'|'plan-inconnu'|'liaison-existante'};
export type NavigationDraftResult={next:StudioProject;lines:{label:string;before:string;after:string;warning?:string}[];candidates:NavigationCandidate[];skippedShared:number;skippedVideo:number;skippedVariants:number;unconnectedGroups:number};
export type NavigationDraftContext={spaceId?:string|null;lastSphereId?:string};
/** Pure, deterministic proposal. No discovery of physical adjacency; order is only a provisional
 * suggestion. Callers must show all directed pairs and ask for confirmation before committing. */
export function proposeMissingNavigation(p:StudioProject,ctx:NavigationDraftContext={}):NavigationDraftResult{
 const spaces=p.spaces??[],active=ctx.spaceId?spaces.find(s=>s.id===ctx.spaceId):undefined;
 if(ctx.spaceId&&!active)throw Error('Espace sélectionné introuvable.');
 const visible=p.scenes.filter(s=>!s.excluded&&(!active||active.sceneIds.includes(s.id)));
 const memberships=(id:string)=>spaces.filter(sp=>sp.sceneIds.includes(id));
 const skippedShared=visible.filter(s=>memberships(s.id).length>1).length;
 const skippedVideo=visible.filter(s=>s.kind==='video360').length;
 // A source used for Jour/Nuit or Avant/Après may be visible as a separate stored scene.
 // Do not infer it is an independently navigable physical location; existing manual points stay intact.
 const variantSources=new Set(p.scenes.flatMap(s=>s.nightSourceSceneId&&s.nightSourceSceneId!==s.id?[s.nightSourceSceneId]:[]));
 const skippedVariants=visible.filter(s=>variantSources.has(s.id)).length;
 const eligible=visible.filter(s=>s.kind!=='video360'&&!variantSources.has(s.id)&&memberships(s.id).length<=1);
 if(eligible.length>NOVAAI_NAV_MAX_SCENES)throw Error('Plus de 60 panoramas éligibles : ouvre un espace plus petit pour préparer les liaisons.');
 const groups=new Map<string,Scene[]>();
 for(const s of eligible){const k=memberships(s.id)[0]?.id??'';groups.set(k,[...(groups.get(k)??[]),s]);}
 const candidates:NavigationCandidate[]=[];
 // IDs deterministic for identical snapshots, globally collision-safe; no random source/network.
 const ids=new Set(p.scenes.flatMap(s=>s.hotspots.map(h=>h.id)));let serial=0;
 const newId=()=>{let id:string;do{id='novaai-nav-'+(++serial);}while(ids.has(id));ids.add(id);return id;};
 const planIds=(s:Scene,key:string)=>getFloorPlans(p).flatMap((f,i)=>f.spaceId&&f.spaceId!==key?[]:f.points.some(pt=>pt.sceneId===s.id)?[i]:[]);
 const planFor=(a:Scene,b:Scene,key:string)=>{const ap=planIds(a,key),bp=planIds(b,key);if(ap.length>1||bp.length>1)return 'ambiguous';if(ap.length&&bp.length)return ap[0]===bp[0]?'même-plan':'different';return 'plan-inconnu';};
 // Avoid visual overlap with existing points using a small angular minimum; no claim to know doors.
 const position=(s:Scene)=>{
   const occupied=[...s.hotspots,...candidates.filter(c=>c.sourceId===s.id).map(c=>c.hotspot)];
   const offsets=[0,.65,-.65,1.3,-1.3,1.95,-1.95,2.6,-2.6,Math.PI];
   for(const pitch of [-.18,-.43,.07,-.68,.32]){
     for(const yaw of offsets){
       if(occupied.every(h=>Math.hypot(Math.atan2(Math.sin(h.yaw-yaw),Math.cos(h.yaw-yaw))*Math.cos(pitch),h.pitch-pitch)>.24))return {yaw,pitch};
     }
   }
   throw Error('Aucun emplacement provisoire libre pour « '+s.name+' ». Place les sphères manuellement.');
 };
 let unconnectedGroups=0;
 for(const [key,scenes] of groups){
   const byId=new Map(scenes.map(s=>[s.id,s]));
   const inScope=p.scenes.filter(s=>key?memberships(s.id).some(sp=>sp.id===key):!memberships(s.id).length);
   const graph=inScope.filter(s=>!s.excluded&&s.kind!=='video360');
   const graphIds=new Set(graph.map(s=>s.id));
   const adj=new Map(graph.map(s=>[s.id,new Set<string>()]));
   for(const s of graph)for(const h of s.hotspots){
     if(h.type!=='navigation')continue;const t=resolveNavigationTarget(p,h);
     if(t&&t!==s.id&&graphIds.has(t))adj.get(s.id)!.add(t);
   }
   const reachable=(from:string,to:string,weak=false):boolean=>{
     const stack=[from],seen=new Set<string>();
     while(stack.length){const s=stack.pop()!;if(s===to)return true;if(seen.has(s))continue;seen.add(s);
       for(const t of adj.get(s)??[])if(!seen.has(t))stack.push(t);
       if(weak)for(const [a,ts] of adj)if(ts.has(s)&&!seen.has(a))stack.push(a);
     }return false;
   };
   const add=(a:Scene,b:Scene,reason:EdgeReason,evidence:NavigationCandidate['planEvidence'])=>{
     // Existing user points (including arrows, explicit targets and space targets) always win.
     if(adj.get(a.id)!.has(b.id)||a.hotspots.some(h=>h.type==='navigation'&&h.target===b.id))return;
     if(candidates.length>=NOVAAI_NAV_MAX_ADDITIONS||a.hotspots.length+candidates.filter(c=>c.sourceId===a.id).length>=1000)throw Error('Limite de liaisons provisoires atteinte ; réduis le périmètre.');
     const previous=lastPreviewSphere(scenes,a.id,ctx.lastSphereId);
     const style=previous?previewSphereStyle(previous):{sphere:true as const,sphereThemeColor:'buttonOutline' as const};
     const hotspot:Hotspot={...style,id:newId(),type:'navigation',title:b.name,text:'',target:b.id,...position(a),novaAIProvisional:true};
     candidates.push({sourceId:a.id,targetId:b.id,sourceName:a.name,targetName:b.name,reason,hotspot,planEvidence:evidence});adj.get(a.id)!.add(b.id);
   };
   // Direct manual connections only: add a possible return if no route back exists.
   // Provisional or dynamic space jumps are not evidence of physical adjacency.
   for(const a of scenes)for(const h of a.hotspots){
     if(h.type!=='navigation'||h.targetSpaceId||h.novaAIProvisional||!h.target||h.target===a.id||!byId.has(h.target))continue;
     const b=byId.get(h.target)!;
     if(!reachable(b.id,a.id))add(b,a,'retour-manquant','liaison-existante');
   }
   // Only adjacent entries in this scope's own order, never different known plans.
   for(let i=1;i<inScope.length;i++){
     const a=inScope[i-1],b=inScope[i];if(!byId.has(a.id)||!byId.has(b.id)||reachable(a.id,b.id,true))continue;
     const evidence=planFor(a,b,key);if(evidence==='different'||evidence==='ambiguous')continue;
     add(a,b,'ordre-provisoire',evidence);add(b,a,'ordre-provisoire',evidence);
   }
   const seen=new Set<string>();let count=0;
   for(const s of scenes){if(seen.has(s.id))continue;count++;for(const t of scenes)if(reachable(s.id,t.id,true))seen.add(t.id);}
   unconnectedGroups+=Math.max(0,count-1);
 }
 const next=candidates.length?{...p,scenes:p.scenes.map(s=>{
   const added=candidates.filter(c=>c.sourceId===s.id).map(c=>c.hotspot);return added.length?{...s,hotspots:[...s.hotspots,...added]}:s;
 })}:p;
 const warning='Propositions provisoires : vérifier les bonnes destinations sur le plan, la position et la vue d’arrivée. Aucun lien physique n’est certifié. Aucun ancien point n’est modifié.';
 const lines=[{label:'Liaisons proposées · '+(active?.name??'projet complet (espaces séparés)'),before:'Points existants conservés',after:candidates.length+' sphère(s) à vérifier',warning:[warning,skippedShared?skippedShared+' panorama(s) commun(s) à plusieurs espaces laissés intacts.':'',skippedVideo?skippedVideo+' vidéo(s) 360° laissée(s) intacte(s).':'',skippedVariants?skippedVariants+' source(s) de comparaison jour/nuit ou avant/après laissée(s) intacte(s).':'',unconnectedGroups?unconnectedGroups+' composante(s) supplémentaire(s) sans liaison sûre à proposer ; contrôle manuel.':''].filter(Boolean).join(' ')},...candidates.map(c=>({label:c.sourceName+' → '+c.targetName,before:'Aucune liaison dans ce sens',after:c.reason==='retour-manquant'?'Retour possible · sphère 3D':'Liaison selon l’ordre · sphère 3D',warning:c.planEvidence==='même-plan'?'Même plan, mais trajet non vérifié.':c.planEvidence==='liaison-existante'?'L’aller existe ; vérifier si un retour est adapté.':'Plan ou proximité physique non confirmés.'}))];
 return {next,lines,candidates,skippedShared,skippedVideo,skippedVariants,unconnectedGroups};
}
