import {newProject,openLocalProjectDb,readPanorama,isSafeFrameImage,SaveConflictError,uid,validateProject,projectJsonParts,type StudioProject,type StudioLanguage,type Hotspot} from './storage';
import {creationFileLabel,creationSkin,mediaSourceKey} from './creationFlow';
import {GIRAFFE_SPHERE_STYLE} from './giraffe';
import {materializeDraftAux,type DraftAuxMedia} from './novaAIDraftMedia';
export const NOVAAI_MAX_PANORAMAS=60;
const MAX_FILE=40*1024*1024,MAX_LOCAL_INPUT=360*1024*1024;
export type DraftSkin='novatour'|'immosphera'|'camping';
export type DraftPanorama={key:string;name:string;sourceKey:string;bytes:number;dataUrl:string};
export type VisitRoutePlan={version:1;order:string[];links:{from:string;to:string}[];skin:DraftSkin};
const exact=(v:Record<string,unknown>,keys:string[])=>Object.keys(v).length===keys.length&&keys.every(k=>Object.prototype.hasOwnProperty.call(v,k));
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const isSkin=(v:unknown):v is DraftSkin=>v==='novatour'||v==='immosphera'||v==='camping';
const fail=(message:string):never=>{throw Error(message);};

/** Import local uniquement, même compression et limite 2:1 que le placement d'une sphère. */
export async function importDraftPanoramas(files:File[],existing:DraftPanorama[],nextIndex:number,onProgress?:(done:number,total:number)=>void):Promise<DraftPanorama[]>{
  const seen=new Set(existing.map(p=>p.sourceKey));
  const fresh=files.filter(f=>{const key=mediaSourceKey(f.name,f.size);if(seen.has(key))return false;seen.add(key);return true;}).sort((a,b)=>a.name.localeCompare(b.name,'fr',{numeric:true,sensitivity:'base'}));
  if(existing.length+fresh.length>NOVAAI_MAX_PANORAMAS)return fail('Maximum 60 panoramas dans ce parcours TEST.');
  if(existing.reduce((n,p)=>n+p.bytes,0)+fresh.reduce((n,p)=>n+p.size,0)>MAX_LOCAL_INPUT)return fail('Import local trop lourd (360 Mo cumulés). Compresse les panoramas avant réessai.');
  const added:DraftPanorama[]=[];
  for(const [index,file] of fresh.entries()){
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>MAX_FILE||file.size<1)return fail('« '+file.name+' » : JPG, PNG ou WebP, 40 Mo maximum.');
    const bitmap=await createImageBitmap(file).catch(()=>fail('« '+file.name+' » : image illisible.'));
    try{if(bitmap.width!==2*bitmap.height)return fail('« '+file.name+' » : panorama 360° au format 2:1 requis (deux fois plus large que haut).');}finally{bitmap.close();}
    const dataUrl=await readPanorama(file);
    if(!isSafeFrameImage(dataUrl)||!dataUrl.startsWith('data:image/'))return fail('« '+file.name+' » : impossible de lire ce panorama local.');
    added.push({key:'P'+(nextIndex+index),name:creationFileLabel(file.name),sourceKey:mediaSourceKey(file.name,file.size),bytes:file.size,dataUrl});onProgress?.(index+1,fresh.length);
  }
  return added;
}
export function sequentialRoutePlan(panoramas:Pick<DraftPanorama,'key'>[],skin:DraftSkin):VisitRoutePlan{
  const order=panoramas.map(p=>p.key);return {version:1,order,links:order.slice(1).map((to,i)=>({from:order[i],to})),skin};
}
/** Protocole strict, aucune URL, aucun fichier, aucun ID de projet, aucun code. Les liens sont bidirectionnels. */
export function validateVisitRoutePlan(value:unknown,keys:string[]):VisitRoutePlan{
  if(!record(value)||!exact(value,['version','order','links','skin'])||value.version!==1||!isSkin(value.skin)||!Array.isArray(value.order)||!Array.isArray(value.links)||keys.length<1||keys.length>NOVAAI_MAX_PANORAMAS)return fail('Plan de parcours invalide.');
  const allowed=new Set(keys),order=value.order;if(allowed.size!==keys.length||keys.some(k=>!/^P[1-9][0-9]*$/.test(k))||order.length!==keys.length||new Set(order).size!==keys.length||order.some(k=>typeof k!=='string'||!allowed.has(k)))return fail('Chaque panorama P… doit apparaître une seule fois dans l’ordre.');
  if(value.links.length>keys.length*2||value.links.length<keys.length-1)return fail('Nombre de liens invalide. Tous les panoramas doivent rester accessibles.');
  const adjacent=new Map(keys.map(k=>[k,new Set<string>()]));const links:VisitRoutePlan['links']=[];
  for(const l of value.links){
    if(!record(l)||!exact(l,['from','to'])||typeof l.from!=='string'||typeof l.to!=='string'||l.from===l.to||!allowed.has(l.from)||!allowed.has(l.to)||adjacent.get(l.from)!.has(l.to))return fail('Lien invalide, en double, vers soi-même ou vers un panorama inexistant.');
    adjacent.get(l.from)!.add(l.to);adjacent.get(l.to)!.add(l.from);links.push({from:l.from,to:l.to});
  }
  if([...adjacent.values()].some(s=>s.size>4))return fail('Maximum quatre destinations par panorama pour que les sphères restent lisibles.');
  const visited=new Set<string>(),queue=[order[0] as string];while(queue.length){const key=queue.shift()!;if(visited.has(key))continue;visited.add(key);queue.push(...adjacent.get(key)!);}
  if(visited.size!==keys.length)return fail('Parcours incomplet : au moins un panorama serait inaccessible.');
  return {version:1,order:order as string[],links,skin:value.skin};
}
export function buildNovaAIVisitDraft({name,panoramas,plan,languages,aux=[]}:{name:string;panoramas:DraftPanorama[];plan:unknown;languages:StudioLanguage[];aux?:DraftAuxMedia[]}):StudioProject{
  const title=name.trim();if(!title||title.length>120)return fail('Indique le nom de la nouvelle visite (120 caractères maximum).');
  if(panoramas.reduce((n,r)=>n+r.bytes,0)+aux.reduce((n,r)=>n+r.bytes,0)>MAX_LOCAL_INPUT)return fail('Import local trop lourd (360 Mo cumulés).');
  const valid=validateVisitRoutePlan(plan,panoramas.map(p=>p.key));
  if(!panoramas.every(p=>!!p.name.trim()&&p.name.trim().length<=100&&isSafeFrameImage(p.dataUrl)&&p.dataUrl.startsWith('data:image/')))return fail('Un panorama ou son nom est invalide.');
  if(!languages.length||languages.some(l=>!['fr','en','es','de','nl','it'].includes(l)))return fail('Choisis au moins une langue.');
  const ids=new Map(valid.order.map(k=>[k,uid()])),rows=new Map(panoramas.map(p=>[p.key,p])),adj=new Map(valid.order.map(k=>[k,[] as string[]]));
  for(const {from,to} of valid.links){adj.get(from)!.push(to);adj.get(to)!.push(from);}
  const base=newProject(),skin=valid.skin==='novatour'?null:creationSkin(valid.skin);
  const scenes=valid.order.map(k=>{const row=rows.get(k)!;const destinations=adj.get(k)!.sort((a,b)=>valid.order.indexOf(a)-valid.order.indexOf(b));const hotspots:Hotspot[]=destinations.map((to,i)=>({...GIRAFFE_SPHERE_STYLE,id:uid(),type:'navigation',title:rows.get(to)!.name.trim(),text:'',target:ids.get(to)!,novaAIProvisional:true,yaw:(i-(destinations.length-1)/2)*.65,pitch:-.18,...(skin&&valid.skin==='immosphera'?{}:{sphereRimColor:skin?.colors.button??'#208090'})}));return {id:ids.get(k)!,name:row.name.trim(),dataUrl:row.dataUrl,hotspots};});
  const palette=skin?.colors;const {mediaLibrary,floorPlans,photoCategories}=materializeDraftAux(aux);
  // Deux commandes déjà opérationnelles. Ne pas inventer de coordonnées, tarif, lien de réservation ou logo.
  const draft:StudioProject={...base,name:title,scenes,languages:[...new Set(languages)],preparationComplete:true,sphereLabels:true,introEnabled:false,...(mediaLibrary.length?{mediaLibrary,photoCategories}:{}),...(floorPlans.length?{floorPlans}:{}),bottomBar:[{id:uid(),title:'Panoramas',type:'gallery',target:'',text:'',url:'',builtinIcon:'grid',gallery:scenes.map(s=>({sceneId:s.id,label:s.name}))},{id:uid(),title:'Départ',type:'navigation',target:scenes[0].id,text:'',url:'',builtinIcon:'home'},...(mediaLibrary.length?[{id:uid(),title:'Photos',type:'photos' as const,target:'',text:'',url:'',builtinIcon:'images'}]:[])],barStyle:{...base.barStyle,barrePilule:true,useBarGlyphs:true,...(palette?{background:palette.background,outline:palette.outline,button:palette.button,buttonOutline:palette.outline,icon:palette.icon}:{})},closeButtonColor:palette?.button??base.barStyle.button,closeButtonInk:palette?.icon??base.barStyle.icon,vrEnabled:false};
  return validateProject(draft);
}
export type NovaAIArchive={id:string;name:string;at:number;kind:'working'|'saved';sceneCount:number};
const META='novaai-archive-index:v1:',DATA='novaai-archive-project:v1:';
async function readArchiveRows<T>(read:(store:IDBObjectStore)=>IDBRequest<T>):Promise<T>{const db=await openLocalProjectDb();try{return await new Promise((ok,no)=>{const tx=db.transaction('projects','readonly');const request=read(tx.objectStore('projects'));tx.oncomplete=()=>ok(request.result);tx.onabort=()=>no(tx.error??Error('Archive illisible.'));});}finally{db.close();}}
export async function listNovaAIArchives():Promise<NovaAIArchive[]>{const result=await readArchiveRows<NovaAIArchive[]>(s=>s.getAll(IDBKeyRange.bound(META,META+'\uffff')));return result.sort((a,b)=>b.at-a.at);}
export async function readNovaAIArchive(id:string):Promise<StudioProject|null>{const p=await readArchiveRows<StudioProject|undefined>(s=>s.get(DATA+id));return p??null;}
export function downloadNovaAIProject(p:StudioProject,suffix=''){const url=URL.createObjectURL(new Blob(projectJsonParts(p),{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=(p.name.replace(/[^\p{L}\p{N}-]+/gu,'_')||'visite')+suffix+'.nvstudio.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);}
/** Commutation atomique : anciennes versions gardées sous des identifiants indépendants, pointeur current changé uniquement si tout est durable. */
export async function storeNewNovaAIVisit({draft,previous,expected,previousDirty,stillCurrent}:{draft:StudioProject;previous:StudioProject;expected:string|null;previousDirty:boolean;stillCurrent:()=>boolean}):Promise<{stamp:string;archives:NovaAIArchive[]}>{
  const db=await openLocalProjectDb();const stamp=new Date().toISOString();const archives:NovaAIArchive[]=[];
  try{return await new Promise((resolve,reject)=>{
    const tx=db.transaction('projects','readwrite'),store=tx.objectStore('projects');let problem:Error|null=null;
    const current=store.get('current');
    current.onsuccess=()=>{
      const stored=current.result as StudioProject|undefined;
      if((stored?.updatedAt??null)!==expected||!stillCurrent()){problem=new SaveConflictError();tx.abort();return;}
      try{
        const archive=(p:StudioProject,kind:NovaAIArchive['kind'])=>{const meta={id:uid(),name:p.name,at:Date.now(),kind,sceneCount:p.scenes.length};store.put(p,DATA+meta.id);store.put(meta,META+meta.id);archives.push(meta);};
        if(stored&&previousDirty)archive(stored,'saved');
        if(stored||previousDirty||previous.scenes.length||previous.preparationComplete)archive(previous,'working');
        store.put({...draft,updatedAt:stamp},'current');
      }catch(e){problem=e instanceof Error?e:Error('Archive impossible.');tx.abort();}
    };
    tx.oncomplete=()=>resolve({stamp,archives});tx.onabort=()=>reject(problem??tx.error??Error('Stockage local indisponible. Aucun ancien projet remplacé.'));
  });}finally{db.close();}
}
