import {newProject,validateProject,checkProject,projectJsonParts} from './studio-model.mjs';
export {validateProject,checkProject,projectJsonParts};
const clean=s=>String(s??'').trim();
const fold=s=>clean(s).normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
const unquote=s=>clean(s).replace(/^["«“]|["»”]$/g,'').trim();
const name=s=>{if(typeof s!=='string'||!clean(s)||clean(s).length>120||/[\u0000-\u001f]/u.test(s))throw new Error('Choisis un nom de 1 à 120 caractères.');return clean(s);};
const simpleTransitions={fondu:'crossfade'};
export function demo(){
 const base=newProject();
 // Tiny synthetic panorama files are loaded by the UI before the demo is persisted.
 return {...base,name:'Atelier Horizon',bottomBar:base.bottomBar.filter(x=>x.type!=='plan'&&(x.type!=='lien'||x.url)),scenes:[
 {id:'hall',name:'Accueil',dataUrl:'/pano.webp',hotspots:[{id:'p1',type:'navigation',yaw:0,pitch:0,target:'gallery',title:'Galerie',text:''}]},
 {id:'gallery',name:'Galerie',dataUrl:'/pano.webp',hotspots:[{id:'p2',type:'navigation',yaw:0,pitch:0,target:'hall',title:'Accueil',text:''}]},
 {id:'terrace',name:'Terrasse',dataUrl:'/pano.webp',hotspots:[]}]};
}
export function localPlan(text){
 const raw=clean(text).replace(/[.!?]+$/,''); const normalized=fold(raw);
 const parts=raw.split(/\s*(?:;|\bpuis\b)\s*/i).filter(Boolean);
 if(parts.length>5)throw new Error('Cinq étapes maximum par mission.');
 const tasks=[];
 for(const p of parts){
  const n=fold(p).replace(/^(?:peux-tu|pourrais-tu|merci de)\s+/u,'').trim(); let m;
  if((m=p.match(/^(?:(?:peux-tu|pourrais-tu|merci de)\s+)?renomm(?:e|er|ez)\s+(?:(?:le|la)\s+)?(?:projet|visite)\s+(?:en|par)\s+(.+)/i))) tasks.push({type:'project.rename',name:unquote(m[1])});
  else if((m=p.match(/^(?:(?:peux-tu|pourrais-tu|merci de)\s+)?renomm(?:e|er|ez)\s+(?:(?:le|la)\s+)?(?:panorama\s+)?(.+?)\s+en\s+(.+)/i))) tasks.push({type:'scene.rename',scene:unquote(m[1]),name:unquote(m[2])});
  else if((m=p.match(/^(?:mets?|place|choisis|définis)\s+(.+?)\s+(?:en premier|en ouverture|au début|comme panorama de départ)$/i))) tasks.push({type:'scene.first',scene:unquote(m[1])});
  else if((m=p.match(/^(?:r[eéè]gle|mets?|applique)\s+(?:le\s+)?fondu\s+(?:à|a|de)\s+(\d+)\s*ms$/i))) tasks.push({type:'scene.fade',ms:Number(m[1])});
  else if(/^(?:(?:fais|faire|lance) (?:(?:un|le) )?)?(?:audit(?:e|er)?|verifie(?:r)?|controle(?:r)?)(?: (?:qualite|du projet|le projet|la visite|de la visite))?$/u.test(n)) tasks.push({type:'project.audit'});
  else return {reply:/^(bonjour|salut|hello)\b/u.test(normalized) ? 'Bonjour, je suis prête. Quel changement veux-tu tester dans NovaStudio ?' : 'Je peux renommer la visite ou un panorama, choisir le panorama de départ, régler le fondu et contrôler le projet. Quel changement veux-tu faire ?',actions:[]};
 }
 return {reply:'Voici la mission que je propose.',actions:tasks};
}
const keys={
 'project.rename':['name'], 'scene.rename':['scene','name'],'scene.first':['scene'],'scene.fade':['ms'],'project.audit':[]
};
function pick(project,s){
 if(typeof s!=='string'||!clean(s)||s.length>120)throw new Error('Précise le nom du panorama.');
 const matches=project.scenes.filter(x=>fold(s)===fold(x.name)&&!x.excluded);
 if(matches.length!==1)throw new Error(matches.length?'Plusieurs panoramas portent ce nom. Renomme-les dans NovaStudio pour les distinguer.':'Panorama introuvable : « '+s+' ».');
 return matches[0];
}
function failures(p){return new Set(checkProject(p).filter(x=>x.level==='error').map(x=>[x.kind,x.sceneId,x.hotspotId,x.barId].join('|')));}
export function simulate(input,actions){
 if(!Array.isArray(actions)||!actions.length||actions.length>5)throw new Error('Mission vide ou trop longue.');
 // Clone one working copy only. No action function receives storage/network capabilities.
 const p=structuredClone(input),before=failures(input),changes=[];
 for(const a of actions){
  if(!a||typeof a!=='object'||!Object.hasOwn(keys,a.type)||Object.keys(a).some(k=>k!=='type'&&!keys[a.type].includes(k)))throw new Error('Cette action n’est pas autorisée dans le pilote.');
  if(a.type==='project.rename'){const n=name(a.name);if(p.name!==n)changes.push('Projet : '+p.name+' → '+n);p.name=n;}
  if(a.type==='scene.rename'){const sc=pick(p,a.scene),n=name(a.name);if(p.scenes.some(x=>x.id!==sc.id&&fold(x.name)===fold(n)))throw new Error('Ce nom est déjà utilisé par un autre panorama.');if(sc.name!==n)changes.push('Panorama : '+sc.name+' → '+n);sc.name=n;}
  if(a.type==='scene.first'){const sc=pick(p,a.scene);if(p.scenes.find(x=>!x.excluded)?.id!==sc.id){p.scenes.splice(p.scenes.indexOf(sc),1);p.scenes.unshift(sc);changes.push('Panorama de départ → '+sc.name);}}
  if(a.type==='scene.fade'){
   if(!Number.isInteger(a.ms)||a.ms<200||a.ms>2500)throw new Error('Le fondu doit durer de 200 à 2 500 ms.');
   let count=0;for(const sc of p.scenes.filter(x=>!x.excluded)){if(sc.transitionMs!==a.ms||sc.transitionStyle!==simpleTransitions.fondu){sc.transitionMs=a.ms;sc.transitionStyle=simpleTransitions.fondu;count++;}}
   if(count)changes.push('Fondu de '+a.ms+' ms sur '+count+' panorama(s)');
  }
 }
 const validated=validateProject(p);
 const issues=checkProject(validated);
 const fresh=[...failures(validated)].filter(x=>!before.has(x));
 if(fresh.length)throw new Error('Mission bloquée : elle introduirait une nouvelle erreur dans le projet.');
 return {project:validated,changes,issues};
}
export function applyRevision(state,plan){
 if(plan.revision!==state.revision)throw new Error('Le projet a changé. Prépare une nouvelle mission.');
 const result=simulate(state.project,plan.actions);
 if(!result.changes.length)return {...state,report:result.issues};
 const revision=state.revision+1;
 return {...state,project:result.project,revision,report:result.issues,undo:[...state.undo.slice(-4),stripMedia(state.project)],journal:[{at:new Date().toISOString(),changes:result.changes},...state.journal].slice(0,20)};
}
const stripMedia=p=>({name:p.name,scenes:p.scenes.map(({id,name,transitionMs,transitionStyle})=>({id,name,transitionMs,transitionStyle}))});
export function undoRevision(state){
 if(!state.undo.length)throw new Error('Aucune mission à annuler.');
 const old=state.undo.at(-1),byId=new Map(state.project.scenes.map(s=>[s.id,s]));
 const project=validateProject({...state.project,name:old.name,scenes:old.scenes.map(s=>({...byId.get(s.id),...s,transitionMs:s.transitionMs,transitionStyle:s.transitionStyle}))});
 return {...state,project,revision:state.revision+1,report:checkProject(project),undo:state.undo.slice(0,-1),journal:[{at:new Date().toISOString(),changes:['Dernière mission annulée']},...state.journal].slice(0,20)};
}
export function initial(project){return {project,revision:1,undo:[],journal:[],memory:[],report:checkProject(project)};}
