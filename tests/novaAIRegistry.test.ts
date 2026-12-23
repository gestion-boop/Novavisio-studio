import {describe,it,expect,vi} from 'vitest';
import {newProject,validateProject,type StudioProject} from '../src/storage';
import {novaAIActionCatalogue,prepareNovaAIProjectActions,parseNovaAIActionRequest,validateNovaAIActionPlan,modelActionPlan,buildNovaAIModelActionRequest,selectNovaAIModelCatalogue,novaAIChangedPaths,novaAIModelSchema,assertNovaAIRequestPrivacy,NovaAIUnknownRequest,type NovaAIAction} from '../src/novaAIActions';
import {pendingNovaAICall,checkProject} from '../src/projectCheck';
import {readNovaAIJournal,writeNovaAIJournal,clearNovaAIJournal} from '../src/novaAIJournal';
import {NOVAAI_DOMAIN_RULES} from '../src/novaAIMemory';
const img='data:image/jpeg;base64,AAAA';
const token='109b1605-017a-4b2f-9000-2ad0d31cdac9',other='209b1605-017a-4b2f-9000-2ad0d31cdac9';
const p=():StudioProject=>({...newProject(),name:'CLIENT-SECRET-FIXTURE',introUrl:'https://example.test/intro',preparationComplete:true,scenes:[
 {id:'p1',name:'Entrée',dataUrl:img,hotspots:[{id:'pt',title:'Info',type:'information',target:'',text:'TEXT-PRIVATE-FIXTURE',yaw:0,pitch:0},{id:'arrow',title:'Suite',type:'navigation',target:'p2',text:'',yaw:0,pitch:0,sphere:true}]},
 {id:'p2',name:'Cuisine',dataUrl:img,hotspots:[]},
 {id:'p3',name:'Jardin',dataUrl:img,hotspots:[]},
],spaces:[{id:'sp',name:'Maison',sceneIds:['p1','p2']},{id:'sp2',name:'Extérieur',sceneIds:['p3']}],floorPlans:[{id:'plan',name:'RDC',imageDataUrl:img,points:[]}],bottomBar:[]});
const ctx={sceneId:'p1',pointId:'pt'};
const actions:NovaAIAction[]=[
 {kind:'close-color',color:'#305090'}, {kind:'center-plan',enabled:true}, {kind:'sphere-labels',enabled:true}, {kind:'room-names',enabled:false},
 {kind:'settings-button',enabled:false}, {kind:'bar-palette',background:'#305090',ink:'#ffffff'},
 {kind:'transition',ms:700,style:'crossfade'}, {kind:'frame-halo',enabled:false},
 {kind:'scene-grade',control:'exposure',value:25,cible:{portee:'panorama',ref:'Cuisine'}},
 {kind:'scene-name',name:'Salle à manger',cible:{portee:'panorama',ref:'Cuisine'}},
 {kind:'scene-excluded',excluded:true,cible:{portee:'panorama',ref:'Cuisine'}}, {kind:'intro-enabled',enabled:true},
 {kind:'intro-duration',seconds:12}, {kind:'plan-shortcuts',enabled:false},
 {kind:'point-effect',effect:'halo'}, {kind:'arrival-view',yaw:20,pitch:-12,zoom:25}
];
function prepare(project:StudioProject,action:NovaAIAction,context=ctx){return prepareNovaAIProjectActions(project,{version:1,actions:[action]},context);}
describe('Registre unique et mutations bornées',()=>{
 it('expose 31 kinds uniques avec schéma, docs, risques, scope et chemins',()=>{
  expect(novaAIActionCatalogue).toHaveLength(31);expect(new Set(novaAIActionCatalogue.map(d=>d.kind)).size).toBe(31);
  for(const d of novaAIActionCatalogue){expect(d.doc).not.toBe('');if(d.kind!=='navigation-draft')expect(Object.keys(d.schema).length).toBeGreaterThan(0);expect(d.writes.length).toBeGreaterThan(0);expect(d.reads.length).toBeGreaterThan(0);}
 });
 it.each(actions)('valide, prévisualise, préserve le snapshot, revalide le projet: $kind',a=>{
  const original=p(),serialized=JSON.stringify(original);const next=prepare(original,a);
  expect(next.lines).toHaveLength(1);expect(JSON.stringify(original)).toBe(serialized);
  expect(()=>validateProject(next.next)).not.toThrow();
  expect(next.next.scenes.map(s=>s.id)).toEqual(original.scenes.map(s=>s.id));
  expect(next.next.scenes.map(s=>s.dataUrl)).toEqual(original.scenes.map(s=>s.dataUrl));
  expect(next.next.introUrl).toBe(original.introUrl);
  const d=novaAIActionCatalogue.find(d=>d.kind===a.kind)!;
  for(const path of novaAIChangedPaths(original,next.next))expect(d.writes.some(w=>w.split('.').every((part,i)=>part==='*'||part===path[i]))).toBe(true);
  if(a.kind!=='scene-name')expect(prepare(next.next,a).next).toEqual(next.next);
 });
 it.each(['Je veux que tu supprimes le bouton paramètre en bas à droite','Supprime les boutons paramètres','Masques le bouton paramètres','Masque le bouton des paramètres en bas','Enlève le bouton paramètre en bas à droite','Cache le bouton paramètre','Retire le bouton paramètres','Désactive le bouton paramètres','enlève le panneau paramètre en bas a droite','masque les panneaux de paramètres en bas à droite','Retire l’engrenage en bas à droite','Enlève le bouton réglages en bas à droite','Cache les réglages du visiteur','Masque le panneau de réglages de la visite immersive'])('masque le bouton spécifique: %s',q=>{
   const project=p();const result=prepareNovaAIProjectActions(project,parseNovaAIActionRequest(q),ctx);
   expect(result.lines[0]).toMatchObject({before:'Affiché',after:'Masqué'});expect(novaAIChangedPaths(project,result.next)).toEqual([['settingsButtonVisible']]);
 });
 it.each(['Affiche le bouton paramètres','Remets le bouton paramètres en bas à droite','Réactive les boutons paramètres','Remets l’engrenage en bas à droite','Affiche le panneau paramètres en bas à droite'])('réaffiche : %s',q=>{
   const project={...p(),settingsButtonVisible:false};const r=prepareNovaAIProjectActions(project,parseNovaAIActionRequest(q),ctx);
   expect(r.lines[0]).toMatchObject({before:'Masqué',after:'Affiché'});expect(r.next.settingsButtonVisible).toBe(true);
 });
 it('hérite de la disponibilité Info réelle, conserve style et icônes, et refuse depuis un espace',()=>{
   const project={...p(),bottomBar:[{id:'info',type:'information' as const,title:'Info',target:'',text:'Info',url:''}],settingsIconId:'photo-icon',settingsColor:'#305090'};
   const q=parseNovaAIActionRequest('Remets le bouton paramètres');
   expect(prepareNovaAIProjectActions(project,q,ctx).lines[0].before).toBe('Masqué');
   expect(novaAIChangedPaths(project,prepareNovaAIProjectActions(project,q,ctx).next)).toEqual([['settingsButtonVisible']]);
   expect(()=>prepareNovaAIProjectActions(project,q,{...ctx,spaceId:'sp'})).toThrow('Projet complet');
   expect(()=>prepareNovaAIProjectActions(project,{version:1,actions:[{kind:'settings-button',enabled:true,cible:{portee:'projet'}}]},{...ctx,spaceId:'sp'})).toThrow('Projet complet');
   expect(()=>validateNovaAIActionPlan({version:1,actions:[{kind:'settings-button',enabled:true,cible:{portee:'espace'}}]})).toThrow();
   expect(()=>modelActionPlan(JSON.stringify(q))).toThrow('Aucune action');
   expect(selectNovaAIModelCatalogue('bouton paramètres').some(d=>d.kind==='settings-button')).toBe(false);
 });
 it.each(['Supprime les paramètres techniques','Supprime le menu des paramètres','Cache le bouton Plan','Supprime le bouton paramètre de l’éditeur','Supprime le bouton paramètres et le menu','Ne supprime pas le bouton paramètres','Supprime le panneau paramètres','Retire le panneau de réglages de l’éditeur en bas à droite','Enlève le panneau de l’éditeur en bas à droite','Masque les réglages','Enlève le panneau paramètre à droite','Enlève l’engrenage','Retire le panneau paramètres en bas à droite et le Plan'])('ne confond pas : %s',q=>expect(()=>parseNovaAIActionRequest(q)).toThrow(NovaAIUnknownRequest));
 it('point-palette garde icons et points via primitive réelle (canvas mock)',()=>{
   const project=p();project.scenes[0].hotspots[0].iconId='nv-point-mono-v1-info-normal';project.icons=[{id:'nv-point-mono-v1-info-normal',name:'Point Info',dataUrl:img}];
   const draw={setTransform:()=>{},clearRect:()=>{},beginPath:()=>{},arc:()=>{},fill:()=>{},stroke:()=>{}};
   vi.stubGlobal('document',{createElement:()=>({getContext:()=>draw,toDataURL:()=> 'data:image/png;base64,AAAA'})});vi.stubGlobal('Path2D',class{});
   try{const result=prepare(project,{kind:'point-palette',source:'bar'});expect(result.next.pointIconPalette).toEqual({background:project.barStyle.button,ink:project.barStyle.icon});expect(result.next.scenes).toBe(project.scenes);expect(()=>validateProject(result.next)).not.toThrow();expect(prepare(result.next,{kind:'point-palette',source:'bar'}).next).toEqual(result.next);}finally{vi.unstubAllGlobals();}
 });
 it('garde la retouche d’une pièce dans sa scène et refuse la pièce partagée depuis un espace',()=>{
   const project=p(),a: NovaAIAction={kind:'scene-grade',control:'contrast',value:20,cible:{portee:'panorama',ref:'CUISINE'}};
   const next=prepareNovaAIProjectActions(project,{version:1,actions:[a]},{sceneId:'p1',spaceId:'sp'}).next;
   expect(next.scenes[0]).toBe(project.scenes[0]);expect(next.scenes[2]).toBe(project.scenes[2]);expect(next.scenes[1].grade?.contrast).toBe(20);
   project.spaces![1].sceneIds.push('p2');expect(()=>prepareNovaAIProjectActions(project,{version:1,actions:[a]},{sceneId:'p1',spaceId:'sp'})).toThrow('partagé');
 });
 it('refuse cible ambiguë, cible absente, point non sélectionné, dernière scène et action dangereuse',()=>{
   const project=p();project.scenes[2].name='Cuisine';const grade: NovaAIAction={kind:'scene-grade',control:'exposure',value:10,cible:{portee:'panorama',ref:'Cuisine'}};
   expect(()=>prepare(project,grade)).toThrow('ambigu');expect(()=>prepare(project,{...grade,cible:{portee:'panorama',ref:'inconnue'}})).toThrow('absent');
   expect(()=>prepareNovaAIProjectActions(project,{version:1,actions:[{kind:'point-effect',effect:'halo'}]},{sceneId:'p1'})).toThrow('Point absent');
   expect(()=>prepare({...project,spaces:[],scenes:[project.scenes[0]]},{kind:'scene-excluded',excluded:true})).toThrow('dernier');
   expect(()=>validateNovaAIActionPlan({version:1,actions:[{kind:'scene-grade',control:'contrast',value:150}]})).toThrow();
   expect(()=>validateNovaAIActionPlan({version:1,actions:[{kind:'scene-grade',control:'contrast',value:20,cible:{portee:'espace',ref:'Maison'}}]})).toThrow();
   const before=JSON.stringify(project);expect(()=>prepareNovaAIProjectActions(project,{version:1,actions:[{kind:'close-color',color:'#ffffff'},grade]},ctx)).toThrow();expect(JSON.stringify(project)).toBe(before);
 });
 it('plusieurs réglages de retouche indépendants sur la même photo, une seule transaction',()=>{
  const plan=parseNovaAIActionRequest('Règle la luminosité à 24 ; Règle le contraste à -12');
  const r=prepareNovaAIProjectActions(p(),plan,ctx);
  expect(r.next.scenes[0].grade).toMatchObject({exposure:24,contrast:-12});expect(r.lines).toHaveLength(2);
  expect(()=>parseNovaAIActionRequest('Règle la luminosité à 24 ; Règle la luminosité à 22')).toThrow();
 });
 it('deux noms en haut sur deux scènes distinctes, jamais labels sous sphères',()=>{
  const project={...p(),sphereLabels:true};const r=prepareNovaAIProjectActions(project,{version:1,actions:[{kind:'room-names',enabled:false,cible:{portee:'panorama',ref:'Cuisine'}},{kind:'room-names',enabled:false,cible:{portee:'panorama',ref:'Jardin'}}]},ctx);
  expect(r.next.scenes.map(s=>s.showRoomName)).toEqual([undefined,false,false]);expect(r.next.sphereLabels).toBe(true);
  expect(()=>prepareNovaAIProjectActions(project,{version:1,actions:[{kind:'room-names',enabled:false,cible:{portee:'panorama',ref:'Entrée'}},{kind:'room-names',enabled:true,cible:{portee:'panorama',ref:'ici'}}]},ctx)).toThrow('même réglage');
 });
 it('catalogue limité, contrat v1, aucune donnée projet/historique, modèle hors catalogue refusé',()=>{
  const q='Règle le contraste et la luminosité de la photo';const c=selectNovaAIModelCatalogue(q);expect(c[0].kind).toBe('scene-grade');expect(c.length).toBeLessThanOrEqual(10);
  const prompt=buildNovaAIModelActionRequest(q);expect(prompt.length).toBeLessThanOrEqual(3000);expect(prompt).toContain('PROPOSITION D’ACTIONS NOVASTUDIO TEST.');expect(prompt).not.toContain('CLIENT-SECRET-FIXTURE');expect(prompt).not.toContain('TEXT-PRIVATE-FIXTURE');expect(prompt).not.toContain('Camping Figurotta');expect(prompt).not.toContain('2026-12-23.2');
  expect(()=>modelActionPlan(JSON.stringify({version:1,actions:[{kind:'arrival-view',yaw:0,pitch:0,zoom:20}]}))).toThrow('Aucune action');
  expect(()=>modelActionPlan(JSON.stringify({version:1,actions:[{kind:'close-color',color:'#ffffff'}]}),['scene-grade'])).toThrow('Aucune action');
 });
 it('wire v2 : cible nullable strict, v1 conservé, filtrage mots privés et distinctions de refus',()=>{
  const text=JSON.stringify({version:1,actions:[{kind:'close-color',color:'#ffffff',cible:null},{kind:'scene-grade',control:'contrast',value:10,cible:{portee:'panorama',ref:null}}]});
  expect(modelActionPlan(text).actions).toEqual([{kind:'close-color',color:'#ffffff'},{kind:'scene-grade',control:'contrast',value:10,cible:{portee:'panorama'}}]);
  const schema=novaAIModelSchema('Règle le contraste de la cuisine');expect(schema.properties.actions.items.anyOf.some(x=>x.properties.kind.enum[0]==='scene-grade')).toBe(true);
  for(const sample of ['https://exemple.fr','sylvain@example.fr','06 11 22 33 44','42 rue du test','token: xyz','sk-abcdefghijklmnopqrstuvwxyz'])expect(()=>assertNovaAIRequestPrivacy(sample)).toThrow('Retire');
  expect(()=>assertNovaAIRequestPrivacy('Renomme CLIENT SECRET', ['CLIENT SECRET'])).toThrow('Retire');
  expect(()=>parseNovaAIActionRequest('Je voudrais une teinte bleue pour chacun des boutons de fermeture')).toThrow(NovaAIUnknownRequest);
  expect(()=>parseNovaAIActionRequest('Mets la croix au milieu en haut')).not.toThrow(NovaAIUnknownRequest);
 });
 it.each(['Publie la visite','Supprime les panoramas','Envoie les plans au client','Mets la croix au milieu en haut','Supprime les sphères','Change le code de la porte','Télécharge tous les projets','Mets les croix en bleu puis supprime les panoramas','console.log(42)','Achète une licence','Donne accès aux dossiers voisins','Copie les fichiers sur main','Réécris le HTML public'])('refuse les requêtes hors périmètre : %s',q=>expect(()=>parseNovaAIActionRequest(q)).toThrow());
});
describe('Mémoire métier statique et journal privé local',()=>{
 it('versionné, n’injecte aucun exemple client et garde règles globales/visit distinctes',()=>{
   expect(NOVAAI_DOMAIN_RULES.version).toBe('2026-12-23.2');
   expect(NOVAAI_DOMAIN_RULES.rules.some(r=>r.scope==='global')).toBe(true);expect(NOVAAI_DOMAIN_RULES.rules.some(r=>r.scope==='scope')).toBe(true);
   const s=JSON.stringify(NOVAAI_DOMAIN_RULES);for(const word of ['Figurotta','Narbonnais','Mandat - 180','84,5','historique brut des conversations'])expect(s).not.toContain(word);
 });
 it('ne stocke que taxonomy kinds/scopes, sépare les documents, borne et efface',()=>{
   const xs=new Map<string,string>(),store={getItem:(k:string)=>xs.get(k)??null,setItem:(k:string,v:string)=>{xs.set(k,v);},removeItem:(k:string)=>{xs.delete(k);}};
   const plan=validateNovaAIActionPlan({version:1,actions:[{kind:'scene-name',name:'CLIENT-SECRET-FIXTURE',cible:{portee:'panorama',ref:'TEXT-PRIVATE-FIXTURE'}}]});
   writeNovaAIJournal(token,'applied',plan,store);writeNovaAIJournal(token,'unknown',undefined,store);expect(readNovaAIJournal(other,store)).toEqual([]);
   expect(readNovaAIJournal(token,store)[0]).toMatchObject({result:'applied',kinds:['scene-name'],scopes:['panorama']});expect([...xs.values()].join('')).not.toContain('CLIENT-SECRET-FIXTURE');expect([...xs.values()].join('')).not.toContain('TEXT-PRIVATE-FIXTURE');
   for(let i=0;i<60;i++)writeNovaAIJournal(token,'unknown',undefined,store);expect(readNovaAIJournal(token,store)).toHaveLength(50);
   clearNovaAIJournal(token,store);expect(readNovaAIJournal(token,store)).toEqual([]);
 });
});


it('distingue réponse modèle vide valide et JSON invalide, sans plan vide exécutable',()=>{
 const empty={version:1,actions:[]};
 for(const protocol of [2,3] as const)expect(()=>modelActionPlan(JSON.stringify(empty),undefined,protocol)).toThrow(NovaAIUnknownRequest);
 expect(()=>validateNovaAIActionPlan(empty)).toThrow();
 for(const raw of ['pas du JSON','{\"version\":2,\"actions\":[]}','{\"version\":1,\"actions\":[],\"extra\":true}','{}','[]','{\"version\":1,\"actions\":[{\"kind\":\"inconnu\"}]}']){
  try{modelActionPlan(raw,undefined,3);throw Error('accepté à tort');}catch(e){expect(e).not.toBeInstanceOf(NovaAIUnknownRequest);expect((e as Error).message).toContain('Aucune action');}
 }
});


it('ajoute appel et galerie natifs, garde charte et ordre, refuse numéro absent et espaces multiples',()=>{
 const base={...p(),spaces:[],bottomBar:[{id:'home',title:'Départ',type:'navigation' as const,target:'p1',text:'',url:'',builtinIcon:'home'}],clientProfile:{...p().clientProfile,phone:'04 68 00 00 01',agentPhone:'06 00 00 00 02'} as StudioProject['clientProfile']};
 const q=parseNovaAIActionRequest("en bas d'ajouter le bouton appel et galerie");expect(q.actions).toEqual([{kind:'bar-button-add',button:'both'}]);
 const r=prepareNovaAIProjectActions(base,q,ctx);expect(r.next.bottomBar.map(b=>b.title)).toEqual(['Départ','Appel','Galerie']);expect(r.next.bottomBar[1].url).toBe('tel:0600000002');expect(r.next.bottomBar[2].gallery?.map(g=>g.sceneId)).toEqual(['p1','p2','p3']);expect(r.next.barStyle).toBe(base.barStyle);expect(r.next.scenes).toBe(base.scenes);expect(prepareNovaAIProjectActions(r.next,q,ctx).next).toBe(r.next);
 const missing=prepareNovaAIProjectActions({...base,clientProfile:undefined,bottomBar:[r.next.bottomBar[2]]},q,ctx);expect(missing.next.bottomBar.map(b=>b.title)).toEqual(['Galerie','Appel à configurer']);expect(missing.next.bottomBar[1].url).toBe('');expect(pendingNovaAICall(missing.next)).toBe(true);expect(checkProject(missing.next).some(i=>i.kind==='bar-link'&&i.level==='error')).toBe(true);expect(pendingNovaAICall({...missing.next,bottomBar:missing.next.bottomBar.map(b=>b.id.startsWith('novaai-call-')?{...b,url:'tel:0600000002'}:b)})).toBe(false);expect(pendingNovaAICall({...base,bottomBar:[{...r.next.bottomBar[1],id:'legacy',url:''}]})).toBe(false);expect(()=>prepareNovaAIProjectActions({...base,spaces:p().spaces},q,ctx)).toThrow('Plusieurs espaces');expect(()=>prepareNovaAIProjectActions(base,q,{...ctx,spaceId:'sp'})).toThrow('Projet complet');
 expect(selectNovaAIModelCatalogue('ajouter bouton appel et galerie',3).some(d=>d.kind==='bar-button-add')).toBe(true);expect(selectNovaAIModelCatalogue('ajouter bouton appel et galerie',2).some(d=>d.kind==='bar-button-add')).toBe(false);
 for(const text of ['Ajoute les boutons appel et galerie dans la barre du bas','Ajouter le bouton galerie et appel','Ajoute un bouton téléphone'])expect(parseNovaAIActionRequest(text).actions[0].kind).toBe('bar-button-add');
 for(const text of ['Supprime appel et galerie','Ne rajoute pas les boutons appel et galerie','Ajoute un point appel'])expect(()=>parseNovaAIActionRequest(text)).toThrow(NovaAIUnknownRequest);
});

it('portée globale refusée depuis espace actif même pour transition',()=>{expect(()=>prepareNovaAIProjectActions(p(),parseNovaAIActionRequest('Mets la transition en fondu enchaîné à 700 ms'),{...ctx,spaceId:'sp'})).toThrow('Projet complet');});
