import {uid,type BottomBarItem,getFloorPlans,roomNameVisible,updateBarStyle,isSafeVideoData,DEFAULT_INTERACTIVE_EFFECT,validInteractiveEffect,frameSignalFor,type BarStyle,type StudioProject,type Scene,type Hotspot} from './storage';
import {pointContrast,pointPalette,setPointPalette,styledPointGlyph} from './pointIconPalette';
import {resolveSceneTransition} from './transitionPrefs';
import {GRADE_KEYS,GRADE_LABELS,ZERO_GRADE,type PhotoGrade} from './photoGrade';
import {panoramaArrivalZoom} from './panoramaLens';
import {directionArrowFor} from './directionArrow';
import {infoSettingsBarItem} from './InayaInfoSettings';
import {planButtonPalette} from './planButtonTheme';
import {NOVAAI_MODEL_MEMORY} from './novaAIMemory';
import {barKind} from './barKind';
import {prepareExistingMusic} from './novaAIMusicReuse';
import {proposeMissingNavigation} from './novaAINavigationDraft';

/** Single closed registry: schema, scope, docs, shortcut and writer share one descriptor.
 * No arbitrary patch, code, publication, storage or network primitive. */
type Scope='projet'|'espace'|'panorama'|'point';
export type NovaAITarget={portee:Scope;ref?:string};
type Context={effectiveBar?:BarStyle;spaceId?:string|null;sceneId?:string;pointId?:string;lastSphereId?:string};
type ResolvedTarget={scope:Scope;spaceId?:string|null;scene?:Scene;point?:Hotspot};
export type NovaAIPreviewLine={label:string;before:string;after:string;warning?:string};
export type NovaAIActionPreview={token:string;projectName:string;sceneName?:string;lines:NovaAIPreviewLine[];noChange?:boolean};
type Field<T>={doc:string;json:Record<string,unknown>;limits?:{min?:number;max?:number;maxLength?:number;format?:'hex'|'colorOrBar'};is:(v:unknown)=>v is T};
type Fields=Record<string,Field<unknown>>;
type Values<F extends Fields>={[P in keyof F]:F[P] extends Field<infer V>?V:never};
type Payload<K extends string,F extends Fields>={kind:K;cible?:NovaAITarget}&Values<F>;
type Prepared={next:StudioProject;lines:NovaAIPreviewLine[]};
const agentCallLink=(phone:string)=>{const number=phone.replace(/^(\+33|0033)\s*\(0\)/,'$1').replace(/[\s().-]/g,'');return /^\+?\d{6,15}$/.test(number)?'tel:'+number:'';};
const HEX=/^#[0-9a-f]{6}$/i;
const color=(value:unknown):value is string=>typeof value==='string'&&HEX.test(value);
const obj=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
const exact=(value:Record<string,unknown>,keys:string[])=>Object.keys(value).length===keys.length&&keys.every(k=>Object.prototype.hasOwnProperty.call(value,k));
const fail=(msg='Plan d’action invalide ou non pris en charge dans NovaStudio TEST.'):never=>{throw new Error(msg);};
export class NovaAIUnknownRequest extends Error{constructor(){super('NovaAI ne maîtrise pas encore ce réglage. Aucune modification n’a été faite.');this.name='NovaAIUnknownRequest';}}
const bool:Field<boolean>={doc:'true|false',json:{type:'boolean'},is:(v):v is boolean=>typeof v==='boolean'};
const hex:Field<string>={limits:{format:'hex'},doc:'#rrggbb',json:{type:'string',description:'Couleur hexadécimale #rrggbb'},is:color};
const option=<const T extends string>(...opts:T[]):Field<T>=>({doc:opts.join('|'),json:{type:'string',enum:[...opts]},is:(v):v is T=>typeof v==='string'&&opts.includes(v as T)});
const range=(min:number,max:number,integer=true):Field<number>=>({limits:{min,max},doc:min+'..'+max,json:{type:integer?'integer':'number',description:'Valeur '+min+' à '+max+' inclusive'},is:(v):v is number=>typeof v==='number'&&Number.isFinite(v)&&(!integer||Number.isInteger(v))&&v>=min&&v<=max});
const plain=(max:number):Field<string>=>({limits:{maxLength:max},doc:'texte 1..'+max,json:{type:'string',description:'Texte de 1 à '+max+' caractères, fourni explicitement'},is:(v):v is string=>typeof v==='string'&&v.trim()===v&&v.length>0&&v.length<=max&&!/[\u0000-\u001f<>]/.test(v)});
const colorOrBar:Field<string>={limits:{format:'colorOrBar'},doc:'bar|#rrggbb',json:{type:'string',description:'bar ou couleur hex #rrggbb'},is:(v):v is string=>v==='bar'||color(v)};
type Meta={doc:string;synonyms:string[];scopes:Scope[];defaultScope:Scope|'context';reads:string[];writes:string[];risk:'R1'|'R2';conflict?:(action:Record<string,unknown>,other:Record<string,unknown>)=>string|undefined;slot?:(action:Record<string,unknown>)=>string;model?:boolean;dynamicModel?:boolean};
function describe<const K extends string,const F extends Fields>(kind:K,schema:F,meta:Meta,prepare:(project:StudioProject,action:Payload<K,F>,target:ResolvedTarget,ctx:Required<Pick<Context,'effectiveBar'>>&Context)=>Prepared,shortcut?:(q:string)=>Payload<K,F>|undefined,check?:(action:Payload<K,F>)=>void){
 return {kind,schema,...meta,prepare,shortcut,validate(raw:Record<string,unknown>):Payload<K,F>{
   if(!exact(raw,['kind',...Object.keys(schema),...(raw.cible===undefined?[]:['cible'])])||raw.kind!==kind)return fail();
   for(const [key,field] of Object.entries(schema))if(!field.is(raw[key]))return fail();
   if(raw.cible!==undefined){const t=raw.cible;if(!obj(t)||!exact(t,t.ref===undefined?['portee']:['portee','ref'])||!meta.scopes.includes(t.portee as Scope)|| (t.ref!==undefined&&!plain(120).is(t.ref))|| (t.portee==='projet'&&t.ref!==undefined))return fail('Cible invalide ou non prise en charge.');}
   const action={...raw,...(raw.cible===undefined?{}:{cible:{...(raw.cible as NovaAITarget)}})} as Payload<K,F>;check?.(action);return action;
 }};
}
const namedColors:Record<string,string>={bleu:'#305090',bleue:'#305090',blanc:'#ffffff',blanche:'#ffffff',noir:'#171717',noire:'#171717',rose:'#ffc1d9',roses:'#ffc1d9',bleus:'#305090',bleues:'#305090',blancs:'#ffffff',blanches:'#ffffff',noirs:'#171717',noires:'#171717',turquoise:'#208090',vert:'#26765d',verte:'#26765d',rouge:'#d93b3b',jaune:'#f5b324'};
const normalize=(value:string)=>value.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim().replace(/[.!?]+$/,'');
const cleanStart=(q:string)=>q.replace(/^(?:s'il te plait[, ]*|peux[- ]tu\s+|je voudrais que tu\s+|je veux que tu\s+|je voudrais\s+|je veux\s+)/,'').trim();
const colorWord='(?:#[a-f0-9]{6}|bleu(?:e)?s?|blanc(?:he)?s?|noir(?:e)?s?|roses?|turquoise|vert(?:e)?|rouge|jaune)';
const oneColor=(v:string)=>color(v)?v:namedColors[v];
const on=(state:boolean|undefined)=>state===true?'Activé':'Désactivé';

const scenePatch=(project:StudioProject,scene:Scene,patch:Partial<Scene>,line:NovaAIPreviewLine):Prepared=>({next:{...project,scenes:project.scenes.map(s=>s.id===scene.id?{...s,...patch}:s)},lines:[line]});
const pointPatch=(project:StudioProject,target:ResolvedTarget,patch:Partial<Hotspot>,line:NovaAIPreviewLine):Prepared=>{const scene=target.scene!,point=target.point!;return scenePatch(project,scene,{hotspots:scene.hotspots.map(h=>h.id===point.id?{...h,...patch}:h)},line);};
const labelFor=(label:string,target:ResolvedTarget)=>label+(target.scene?' · '+target.scene.name:'')+(target.point?' · '+target.point.title:'');
const requireWholeProject=(ctx:Context)=>{if(ctx.spaceId)return fail('Ce réglage est commun à toute la visite. Ouvre Projet complet avant de le modifier.');};
const activeEffect=(t:ResolvedTarget)=>{
 const h=t.point!;
 if(h.sphere||directionArrowFor(h)||!validInteractiveEffect(h.interactiveEffect)||h.interactiveEffect.kind==='none')return fail('Sélectionne un point avec un effet interactif explicitement activé. Aucun effet n’a été inventé.');
 return h.interactiveEffect;
};
const requireVideo360=(scene:Scene)=>{if(scene.kind!=='video360'||!isSafeVideoData(scene.video360DataUrl)||!scene.video360DataUrl.startsWith('data:video/'))return fail('Ce panorama ne contient pas de vidéo immersive importée. Aucun média n’a été ajouté.');};
const DESCRIPTORS=[
 describe('close-color',{color:colorOrBar},{doc:"Croix fermeture (pas position).",synonyms:["croix", "fermeture"],scopes:["projet"],defaultScope:"projet",reads:["barStyle", "closeButtonColor", "closeIconId"],writes:["closeButtonColor", "closeButtonInk", "closeIconId", "closeIconHoverId", "closeIconPressedId"],risk:'R1'},(project,action,_target,ctx)=>{let next=project;const lines:NovaAIPreviewLine[]=[];const effectiveBar=ctx.effectiveBar;
const bg=action.color==='bar'?effectiveBar.button:action.color,ink=action.color==='bar'?effectiveBar.icon:undefined;
        if(!color(bg)||(ink!==undefined&&!color(ink)))return fail('La palette réelle de la barre n’est pas disponible.');
        lines.push({label:'Croix de fermeture · toute la visite',before:next.closeIconId?'Picto de croix personnalisé':next.closeButtonColor??'Couleur héritée de la barre',after:bg+(ink?' / '+ink:' · pictogramme contrasté automatiquement'),...(next.closeIconId?{warning:'Le pack de croix personnalisé sera désactivé pour appliquer la couleur ; ses images restent en bibliothèque.'}:{})});
        next={...next,closeButtonColor:bg,closeButtonInk:ink,closeIconId:undefined,closeIconHoverId:undefined,closeIconPressedId:undefined};
 return {next,lines};
 },q=>{
const closeColor=new RegExp(`^(?:mets?|mettre|passe|change|colore|change la couleur de) (?:la|les) croix(?: de fermeture)?(?: partout)? (?:en|de couleur|avec la couleur) (${colorWord})$`).exec(q);
  if(closeColor)return {kind:'close-color',color:oneColor(closeColor[1])};
  if(/^(?:harmonise|mets?|mettre|applique|reprends?|reprendre) (?:la|les) croix(?: de fermeture)?(?: partout)? (?:avec|aux|selon|comme|avec les|avec la|avec les couleurs de la|aux couleurs de la|comme la) (?:couleurs? de la )?barre(?: du bas)?$/.test(q))return {kind:'close-color',color:'bar'};
 }),
 describe('center-plan',{enabled:bool},{doc:"Bouton plan centré en haut.",synonyms:["plan", "centre", "centrer"],scopes:["projet"],defaultScope:"projet",reads:["floorPlans", "barStyle", "spaces"],writes:["barStyle.planHautDroite","barStyle.useBarGlyphs"],risk:'R1'},(project,action,_target,ctx)=>{let next=project;const lines:NovaAIPreviewLine[]=[];const spaceId=ctx.spaceId;
if(action.enabled&&!getFloorPlans(next).some(p=>!!p.imageDataUrl&&(!spaceId||!p.spaceId||p.spaceId===spaceId)))return fail('Aucun plan disponible dans cet espace. Importe le plan avant de centrer son bouton.');
        lines.push({label:'Bouton Plan · toute la visite',before:next.barStyle.planHautDroite?'Centré en haut':'Mini-plan habituel',after:action.enabled?'Centré en haut':'Mini-plan habituel'});
        next={...next,barStyle:updateBarStyle(next.barStyle,{planHautDroite:action.enabled})};
 return {next,lines};
 },q=>{
if(/^(?:mets?|mettre|centre|affiche|active) (?:le )?(?:bouton )?plan(?: (?:au centre|centre|en haut|tout en haut|au milieu|centre en haut|au centre en haut|en haut au centre|en haut au milieu|au milieu tout en haut|tout en haut au milieu|tout en haut au centre))+$/i.test(q))return {kind:'center-plan',enabled:true};
  if(/^(?:desactive|retire|enleve|masque) (?:le )?bouton plan(?: (?:centre|en haut|centre en haut))?$/.test(q))return {kind:'center-plan',enabled:false};
 }),
 describe('settings-button',{enabled:bool},{doc:'Bouton Paramètres/réglages/engrenage du visiteur en bas à droite, pas le panneau d’édition.',synonyms:['bouton paramètres','panneau paramètre','engrenage','bouton réglages','bas à droite'],scopes:['projet'],defaultScope:'projet',reads:['settingsButtonVisible','bottomBar'],writes:['settingsButtonVisible'],risk:'R1',model:false,dynamicModel:true},(p,a,_t,ctx)=>{
   if(ctx.spaceId)return fail('Le bouton Paramètres est commun à toute la visite. Ouvre Projet complet pour confirmer la modification de tous les espaces.');
   const before=p.settingsButtonVisible??!p.bottomBar.some(infoSettingsBarItem);
   return {next:{...p,settingsButtonVisible:a.enabled},lines:[{label:'Bouton Paramètres du visiteur · projet complet',before:before?'Affiché':'Masqué',after:a.enabled?'Affiché':'Masqué',warning:'Tous les espaces de ce projet sont concernés. Les autres boutons, couleurs, icônes et réglages de l’éditeur restent intacts.'}]};
 },q=>{
   // Generic "panneau" or "réglages" can mean the editor. Only the visitor
   // control at bottom right (or explicitly named visitor settings) is safe.
   const verb='(supprimes?|masques?|enleves?|caches?|retires?|desactives?|affiches?|remets?|reactives?)';
   const article="(?:le |la |les |un |une |l['’])?";
   const precise="(?:boutons? (?:des? )?parametres?)(?: (?:tout )?en bas(?: a droite)?| (?:tout )?en bas de l['’]ecran(?: a droite)?| a droite en bas| du bas(?: a droite)?)?";
   const ambiguous="(?:panneaux? (?:des? )?(?:parametres?|reglages?)|boutons? (?:des? )?reglages?|(?:icones? |boutons? )?(?:(?:de |d['’])?(?:l['’])?)?engrenages?|parametres?|reglages?)";
   const visitor="(?: du visiteur| de la visite(?: immersive)?)";
   const bottomRight="(?: (?:tout )?en bas a droite(?: de l['’]ecran)?| (?:tout )?en bas de l['’]ecran a droite| a droite en bas| du bas a droite)";
   const m=new RegExp('^'+verb+' '+article+'(?:'+precise+'|'+ambiguous+'(?:'+visitor+'(?:'+bottomRight+')?|'+bottomRight+'(?:'+visitor+')?))$').exec(q);
   if(m)return {kind:'settings-button',enabled:/^(?:affiches?|remets?|reactives?)$/.test(m[1])};
 }),
 describe('sphere-labels',{enabled:bool},{doc:"Noms SOUS les sphères, pas bandeau du haut.",synonyms:["spher", "libelle", "nom", "sous"],scopes:["projet"],defaultScope:"projet",reads:["scenes", "sphereLabels"],writes:["sphereLabels"],risk:'R1'},(project,action,_target,_ctx)=>{let next=project;const lines:NovaAIPreviewLine[]=[];
if(action.enabled&&!next.scenes.some(s=>s.hotspots.some(p=>p.type==='navigation'&&p.sphere&&next.scenes.some(t=>t.id===p.target))))return fail('Aucune sphère de navigation reliée dans cette visite. Ajoute les liaisons avant d’afficher leurs noms.');
        lines.push({label:'Nom des destinations sous les sphères',before:on(next.sphereLabels),after:on(action.enabled)});next={...next,sphereLabels:action.enabled};
 return {next,lines};
 },q=>{
if(/^(?:affiche|montre|active|mets?|mettre) (?:les )?(?:noms|libelles|titres)(?: des panoramas)? sous (?:les )?spheres(?: de navigation)?$/.test(q))return {kind:'sphere-labels',enabled:true};
  if(/^(?:masque|desactive|retire|enleve|supprime) (?:les )?(?:noms|libelles|titres)(?: des panoramas)? sous (?:les )?spheres(?: de navigation)?$/.test(q))return {kind:'sphere-labels',enabled:false};
 }),
 describe('room-names',{enabled:bool},{doc:"Bandeau nom EN HAUT (visite; pas sphères, VR ou renommage).",synonyms:["nom", "titre", "bandeau", "rectangle", "haut", "piece"],scopes:["projet", "espace", "panorama"],defaultScope:"context",reads:["scenes", "spaces", "hideRoomNames"],writes:["hideRoomNames", "spaces.*.showRoomName", "scenes.*.showRoomName"],risk:'R1',conflict:(a,b)=>a.kind===b.kind&&(!a.cible||(a.cible as NovaAITarget).portee==='projet'||!b.cible||(b.cible as NovaAITarget).portee==='projet')?'Applique séparément les changements de nom en haut à l’échelle globale et locale.':undefined},(project,action,target,_ctx)=>{let next=project;const lines:NovaAIPreviewLine[]=[];const spaceId=target.scope==='espace'?target.spaceId:null;
if(target.scope==='panorama'){
 const scene=target.scene!;
 if(action.enabled&&next.hideRoomNames)return fail('Les noms sont masqués dans toute la visite. Retire d’abord le masquage global.');
 return scenePatch(next,scene,{showRoomName:action.enabled},{label:labelFor('Nom en haut',target),before:on(roomNameVisible(next,scene,'visit')),after:on(action.enabled),warning:'Nom enregistré, VR et libellés des sphères conservés.'});
}
const space=spaceId?(next.spaces??[]).find(sp=>sp.id===spaceId):undefined;
        if(spaceId&&!space)return fail('L’espace sélectionné n’existe plus. Aucun changement.');
        const scenes=next.scenes.filter(sc=>!sc.excluded&&(!space||space.sceneIds.includes(sc.id)));
        if(!scenes.length)return fail('Aucun panorama visible dans ce périmètre.');
        // Dans une visite exportée d'un espace, seules les préférences de
        // cet espace sont héritées (les scènes gardent la priorité).
        const visible=(p:StudioProject,selectedSpace:typeof space)=>
          scenes.filter(sc=>roomNameVisible(selectedSpace?{...p,spaces:[selectedSpace]}:p,sc,'visit')).length;
        const summary=(n:number)=>n===0?'Masqué sur tous les panoramas':n===scenes.length?'Affiché sur tous les panoramas':n+' sur '+scenes.length+' panoramas affichés';
        const before=visible(next,space);
        let warning='Noms enregistrés, libellés sous les sphères et réglages du casque (VR) conservés.';
        if(space){
          if(action.enabled&&next.hideRoomNames)return fail('Les noms sont masqués dans toute la visite. Retire d’abord le masquage global dans Projet complet pour pouvoir les afficher dans cet espace.');
          if(scenes.some(sc=>sc.showRoomName!==undefined&&sc.showRoomName!==action.enabled))
            return fail('Des panoramas de cet espace ont un réglage individuel contraire. Pour ne pas modifier les autres espaces, harmonise ces réglages individuellement avant de relancer la commande.');
          const updated={...space,showRoomName:action.enabled};
          next={...next,spaces:next.spaces?.map(sp=>sp.id===space.id?updated:sp)};
          lines.push({label:'Nom du panorama en haut · '+space.name,before:summary(before),after:summary(visible(next,updated)),warning:warning+' Les autres espaces ne sont pas modifiés.'});
        }else{
          next={...next,hideRoomNames:action.enabled?undefined:true};
          const after=visible(next,undefined);
          if(action.enabled&&after<scenes.length)warning+=' Les choix individuels et ceux des dossiers reprennent effet.';
          lines.push({label:'Nom du panorama en haut · projet complet',before:summary(before),after:summary(after),warning});
        }
 return {next,lines};
 },q=>{
const roomVerb=/^(affiche|montre|active|masque|cache|desactive|retire|enleve|supprime) (.+)$/.exec(q);
  const roomTitle="(?:le |les )?(?:noms?|libelles?|titres?)(?: (?:des|du|de la) (?:panoramas?|pieces?))?";
  const roomTop="(?:tout )?en haut(?: (?:de la visite|de l['’]ecran|du panorama))?";
  if(roomVerb&&(new RegExp('^(?:'+roomTop+' '+roomTitle+'|'+roomTitle+' '+roomTop+'|(?:le )?(?:rectangle|bandeau) (?:avec|du) '+roomTitle+')$').test(roomVerb[2])))
    return {kind:'room-names',enabled:/^(?:affiche|montre|active)$/.test(roomVerb[1])};
 }),
 describe('point-palette',{source:option('bar')},{doc:"Pictos des points, pas sphères ni logos.",synonyms:["point", "picto", "couleur", "harmonis"],scopes:["projet"],defaultScope:"projet",reads:["scenes", "barStyle", "pointIconPalette"],writes:["pointIconPalette", "icons"],risk:'R1'},(project,_action,_target,ctx)=>{let next=project;const lines:NovaAIPreviewLine[]=[];const effectiveBar=ctx.effectiveBar;
const count=next.scenes.reduce((n,s)=>n+s.hotspots.filter(p=>!p.sphere&&!!styledPointGlyph(p.iconId)).length,0);
        if(!count)return fail('Aucun pictogramme de point généré à harmoniser. Les logos et sphères restent intacts.');
        const p={background:effectiveBar.button,ink:effectiveBar.icon};const before=pointPalette(next);
        lines.push({label:`Palette des ${count} pictogramme${count>1?'s':''} de points générés`,before:`${before.background} / ${before.ink}`,after:`${p.background} / ${p.ink} · inversion au survol`,warning:'Logos personnalisés, images et sphères conservés.'});
        next=setPointPalette(next,p);
 return {next,lines};
 },q=>{
if(/^(?:harmonise|mets?|mettre|recolorie|reprends?|reprendre) (?:les )?(?:points|pictos des points|pictogrammes des points|icones des points) (?:avec|aux|selon|comme|aux couleurs de la|comme la|avec les couleurs de la) (?:couleurs de la )?barre(?: du bas)?$/.test(q)||/^reprends? les couleurs de la barre(?: du bas)? pour les (?:points|pictos des points|pictogrammes des points)$/.test(q))return {kind:'point-palette',source:'bar'};
 }),
 describe('bar-palette',{background:hex,ink:hex},{doc:"Fond des boutons + pictos de barre (pas bandeau).",synonyms:["barre", "picto", "fond", "couleur"],scopes:["projet"],defaultScope:"projet",reads:["barStyle", "bottomBar"],writes:["barStyle.button","barStyle.icon","barStyle.useBarGlyphs"],risk:'R1',conflict:(_a,b)=>b.kind==='point-palette'||(b.kind==='close-color'&&b.color==='bar')?'Applique d’abord la palette de la barre, puis celle des points ou des croix.':undefined},(project,action,_target,_ctx)=>{let next=project;const lines:NovaAIPreviewLine[]=[];
if(next.bottomBar.some(b=>b.useCustomIcon!==true&&!!b.iconId&&!next.barStyle.useBarGlyphs))return fail('Cette barre utilise un pack d’images. Pour préserver ses images, change d’abord son mode dans les réglages de la barre.');
        lines.push({label:'Couleurs des boutons intégrés de la barre',before:`${next.barStyle.button} / ${next.barStyle.icon}`,after:`${action.background} / ${action.ink}`,warning:'Le fond du bandeau et les images personnalisées explicitement choisies restent inchangés.'});
        next={...next,barStyle:updateBarStyle(next.barStyle,{button:action.background,icon:action.ink})};
 return {next,lines};
 },q=>{
const bar=new RegExp(`^(?:mets?|mettre|applique) (?:la )?barre(?: du bas)?(?: avec| :) (?:fond|boutons|fond des boutons) (${colorWord}) (?:et|,) (?:pictos|pictogrammes|icones) (${colorWord})$`).exec(q);
  if(bar)return {kind:'bar-palette',background:oneColor(bar[1]),ink:oneColor(bar[2])};
 },action=>{if(pointContrast({background:action.background,ink:action.ink})<3)return fail('Les deux couleurs de la barre doivent être suffisamment contrastées.');}),
 describe('transition',{ms:range(0,3000),style:option('crossfade','dark')},{doc:'Fondu arrivée; défaut projet ou panorama précis, pas animation fenêtre.',synonyms:['fondu','transition','passage'],scopes:['projet','panorama'],defaultScope:'projet',reads:['transitionMs','transitionStyle','scenes'],writes:['transitionMs','transitionStyle','scenes.*.transitionMs','scenes.*.transitionStyle'],risk:'R1'},(p,a,t)=>{
   const current=resolveSceneTransition(t.scene??{},p),after=a.ms+' ms · '+(a.style==='crossfade'?'Fondu enchaîné':'Fondu sombre');
   const line={label:labelFor('Transition',t),before:current.transitionMs+' ms · '+current.transitionStyle,after};
   if(t.scene)return scenePatch(p,t.scene,{transitionMs:a.ms,transitionStyle:a.style},line);
   return {next:{...p,transitionMs:a.ms,transitionStyle:a.style},lines:[{...line,warning:'Les réglages propres aux panoramas restent prioritaires.'}]};
 },q=>{const m=/^(?:mets?|regle) (?:la )?transition (?:en )?(fondu enchaine|fondu sombre) (?:a )?(\d+) ms$/.exec(q);if(m)return {kind:'transition',ms:Number(m[2]),style:m[1]==='fondu sombre'?'dark':'crossfade'};}),
 describe('frame-halo',{enabled:bool},{doc:'Cadre doré global photo/vidéo, pas effet halo d’un point.',synonyms:['cadre','dore','contour','aureole'],scopes:['projet'],defaultScope:'projet',reads:['hideFrameHalo'],writes:['hideFrameHalo'],risk:'R1'},(p,a)=>({next:{...p,hideFrameHalo:a.enabled?undefined:true},lines:[{label:'Cadre doré des médias · visite entière',before:on(!p.hideFrameHalo),after:on(a.enabled),warning:'Les choix propres aux points sont conservés.'}]}),q=>{const m=/^(affiche|active|masque|desactive|supprime) (?:le )?cadre dore(?: partout)?$/.exec(q);if(m)return {kind:'frame-halo',enabled:['affiche','active'].includes(m[1])};}),
 describe('scene-grade',{control:option(...GRADE_KEYS),value:range(-100,100)},{doc:'Retouche photo panorama: luminosité=exposure; valeur absolue, pas fichier.',synonyms:['luminos','eclair','plus clair','expos','contraste','satur','vibrance','temperature','retouche','points forts'],scopes:['panorama'],defaultScope:'panorama',reads:['scenes.*.grade'],writes:['scenes.*.grade'],risk:'R1',slot:a=>String(a.control)},(p,a,t)=>{
   if(t.scene!.kind==='video360')return fail('La retouche concerne une photo panoramique, pas une vidéo 360°.');
   const grade:PhotoGrade={...ZERO_GRADE,...t.scene!.grade},before=grade[a.control];grade[a.control]=a.value;
   return scenePatch(p,t.scene!,{grade},{label:labelFor(GRADE_LABELS[a.control],t),before:String(before),after:String(a.value),warning:'Le fichier image et les autres éléments ne changent pas.'});
 },q=>{const m=/^(?:mets?|regle) (?:la |le |l['’])?(luminosite|exposition|contraste|saturation|vibrance|temperature|points forts) (?:a )?([+-]?\d+)(?: %)?$/.exec(q);const mapping:Record<string,keyof PhotoGrade>={luminosite:'exposure',exposition:'exposure',contraste:'contrast',saturation:'saturation',vibrance:'vibrance',temperature:'temperature','points forts':'highlights'};if(m)return {kind:'scene-grade',control:mapping[m[1]],value:Number(m[2])};}),
 describe('scene-name',{name:plain(120)},{doc:'Renomme panorama, pas masque son titre.',synonyms:['renomm','appelle','nom du panorama'],scopes:['panorama'],defaultScope:'panorama',reads:['scenes.*.name'],writes:['scenes.*.name'],risk:'R1'},(p,a,t)=>scenePatch(p,t.scene!,{name:a.name},{label:labelFor('Nom enregistré',t),before:t.scene!.name,after:a.name,warning:'Les identifiants, liens et traductions sont conservés.'})),
 describe('scene-excluded',{excluded:bool},{doc:'Exclut/réintègre panorama sans supprimer; vérifie dernier visible.',synonyms:['exclu','reintegr','retire de la visite','masquer panorama'],scopes:['panorama'],defaultScope:'panorama',reads:['spaces','scenes'],writes:['scenes.*.excluded'],risk:'R2'},(p,a,t)=>{
   const s=t.scene!;if(a.excluded){
     if(!p.scenes.some(x=>x.id!==s.id&&!x.excluded))return fail('Impossible d’exclure le dernier panorama visible.');
     for(const sp of p.spaces??[]){if(sp.sceneIds.includes(s.id)&&(!p.scenes.some(x=>x.id!==s.id&&!x.excluded&&sp.sceneIds.includes(x.id))||sp.entrySceneId===s.id))return fail('Ce panorama est la seule scène visible ou l’entrée explicite d’un espace. Change d’abord son entrée.');}
   }
   return scenePatch(p,s,{excluded:a.excluded||undefined},{label:labelFor('Visibilité du panorama',t),before:s.excluded?'Exclu':'Inclus',after:a.excluded?'Exclu (conservé)':'Inclus',warning:'Image, points et liens conservés; vérifier les destinations de navigation.'});
 }),
 describe('intro-enabled',{enabled:bool},{doc:'Active/désactive intro existante, sans créer URL.',synonyms:['introduction','intro'],scopes:['projet'],defaultScope:'projet',reads:['introUrl','introEnabled'],writes:['introEnabled'],risk:'R1'},(p,a)=>{
   if(a.enabled&&!/^https:\/\/[^\s]+$/i.test(p.introUrl))return fail('Aucune introduction externe valide. Renseigne son URL HTTPS dans l’éditeur.');
   return {next:{...p,introEnabled:a.enabled},lines:[{label:'Introduction externe · visite entière',before:on(p.introEnabled),after:on(a.enabled)}]};
 },q=>{const m=/^(active|désactive|desactive|masque) (?:l['’])?intro(?:duction)?$/.exec(q);if(m)return {kind:'intro-enabled',enabled:m[1]==='active'};}),
 describe('intro-duration',{seconds:range(2,60)},{doc:'Durée introduction existante, secondes.',synonyms:['intro','duree','secondes'],scopes:['projet'],defaultScope:'projet',reads:['introDuration'],writes:['introDuration'],risk:'R1'},(p,a)=>({next:{...p,introDuration:a.seconds},lines:[{label:'Durée introduction',before:p.introDuration+' s',after:a.seconds+' s'}]})),
 describe('plan-shortcuts',{enabled:bool},{doc:'Raccourcis barre DANS fenêtre plan, pas bouton Plan.',synonyms:['raccourci','plan','fenetre'],scopes:['projet'],defaultScope:'projet',reads:['planShortcuts','floorPlans'],writes:['planShortcuts'],risk:'R1'},(p,a)=>{
   if(!getFloorPlans(p).some(x=>x.imageDataUrl))return fail('Aucun plan disponible.');
   return {next:{...p,planShortcuts:a.enabled},lines:[{label:'Raccourcis dans le plan',before:on(p.planShortcuts!==false),after:on(a.enabled)}]};
 }),
 describe('point-effect',{effect:option('none','halo','outline','pulse','bounce','shine','dot')},{doc:'Effet interactif point; paramètres existants conservés, pas cadre global.',synonyms:['halo','effet','lumineux','pulse','contour','rebond'],scopes:['point'],defaultScope:'point',reads:['scenes.*.hotspots.*.interactiveEffect'],writes:['scenes.*.hotspots.*.interactiveEffect'],risk:'R1'},(p,a,t)=>{
   if(t.point!.sphere||directionArrowFor(t.point!))return fail('Le halo interactif ne s’applique pas aux sphères ni aux flèches directionnelles.');
   const before=validInteractiveEffect(t.point!.interactiveEffect)?t.point!.interactiveEffect!:t.point!.type==='video'&&t.point!.mediaDisplay!=='popup'&&frameSignalFor(t.point!)==='none'?{...DEFAULT_INTERACTIVE_EFFECT,kind:'none' as const}:DEFAULT_INTERACTIVE_EFFECT;
   const effect={...before,kind:a.effect};
   if(!validInteractiveEffect(effect))return fail();
   return pointPatch(p,t,{interactiveEffect:effect},{label:labelFor('Effet du point',t),before:before.kind+' · '+before.intensity+' %',after:effect.kind+' · '+effect.duration+' s · '+effect.intensity+' % · '+effect.color,warning:effect.intensity===0&&effect.kind!=='none'?'Intensité actuelle à 0 : effet invisible jusqu’au réglage de l’intensité.':undefined});
 },q=>{const m=/^(?:mets?|active|applique) (?:le |un |l['’])?(halo lumineux|halo|rebond lent|respiration|contour pulse|reflet lumineux)$/.exec(q);const mapping:Record<string,'halo'|'bounce'|'pulse'|'outline'|'shine'>={'halo lumineux':'halo',halo:'halo','rebond lent':'bounce',respiration:'pulse','contour pulse':'outline','reflet lumineux':'shine'};if(m)return {kind:'point-effect',effect:mapping[m[1]]};if(/^(?:supprime|desactive|retire) (?:l['’]effet|le halo)(?: du point)?$/.test(q))return {kind:'point-effect',effect:'none'};}),
 describe('arrival-view',{yaw:range(-180,360,false),pitch:range(-89,89,false),zoom:range(0,100,false)},{doc:'Vue arrivée exacte: yaw/pitch en degrés, zoom 0..100. Ne pas inventer coordonnées.',synonyms:['vue cible','vue d\'arrivee','cadrage','orientation','yaw','pitch'],scopes:['panorama','point'],defaultScope:'panorama',reads:['scenes.*.arrivalYaw','scenes.*.hotspots.*.arrivalYaw'],writes:['scenes.*.arrivalYaw','scenes.*.arrivalPitch','scenes.*.arrivalZoom','scenes.*.arrivalZoomModel','scenes.*.hotspots.*.arrivalYaw','scenes.*.hotspots.*.arrivalPitch','scenes.*.hotspots.*.arrivalZoom','scenes.*.hotspots.*.arrivalZoomModel','scenes.*.hotspots.*.arrivalCustom'],risk:'R1',model:false},(p,a,t)=>{
   const before=t.point??t.scene!;
   const fmt=(v:number|undefined)=>v===undefined?'non défini':String(Math.round(v*180/Math.PI))+'°';
   const patch={arrivalYaw:((a.yaw*Math.PI/180)%(2*Math.PI)+2*Math.PI)%(2*Math.PI),arrivalPitch:a.pitch*Math.PI/180,arrivalZoom:a.zoom,arrivalZoomModel:'wide' as const};
   const line={label:labelFor('Vue d’arrivée',t),before:fmt(before.arrivalYaw)+' / '+fmt(before.arrivalPitch)+' / zoom '+panoramaArrivalZoom(before),after:a.yaw+'° / '+a.pitch+'° / zoom '+a.zoom};
   if(t.point){if(t.point.type!=='navigation'||!p.scenes.some(s=>s.id===t.point!.target&&!s.excluded))return fail('Sélectionne une flèche reliée à un panorama visible.');return pointPatch(p,t,{...patch,arrivalCustom:true},line);}
   return scenePatch(p,t.scene!,patch,{...line,warning:'Les flèches avec vue d’arrivée personnalisée restent prioritaires.'});
 },q=>{const m=/^vue (?:cible|d['’]arrivee) (panorama|point) yaw (-?\d+(?:\.\d+)?) pitch (-?\d+(?:\.\d+)?) zoom (\d+(?:\.\d+)?)$/.exec(q);if(m)return {kind:'arrival-view',cible:{portee:m[1]==='point'?'point':'panorama'},yaw:Number(m[2]),pitch:Number(m[3]),zoom:Number(m[4])};}),
 describe('bar-button-add',{button:option('call','gallery','both')},{doc:'Ajouter Appel et/ou Galerie des panoramas à la barre du bas, sans changer le style ni inventer de numéro.',synonyms:['bouton appel','appel et galerie','bouton galerie','telephone','appeler','ajouter bouton','barre du bas','galerie panoramas'],scopes:['projet'],defaultScope:'projet',reads:['bottomBar','barStyle','clientProfile','scenes','spaces'],writes:['bottomBar.*'],risk:'R2',model:false,dynamicModel:true},(p,a,_t,ctx)=>{
  requireWholeProject(ctx);if((p.spaces?.length??0)>1)return fail('Plusieurs espaces indépendants : configure ces boutons par espace pour ne pas partager le téléphone ou les panoramas entre visites. Aucun changement.');
  const added:BottomBarItem[]=[],lines:NovaAIPreviewLine[]=[];const common={target:'',text:'',url:''};
  const call=a.button==='call'||a.button==='both',gallery=a.button==='gallery'||a.button==='both';
  if(call){const existing=p.bottomBar.find(b=>b.type==='lien'&&barKind(b)==='phone');
   if(existing){const ready=/^tel:\+?\d{6,15}$/.test(existing.url);lines.push({label:'Bouton Appel',before:'Présent',after:ready?'Conservé':'À configurer',...(!ready?{warning:'Le bouton existe. Renseigne son numéro dans les réglages natifs ; aucun numéro inventé.'}:{})});}
   else{const phone=p.clientProfile?.agentPhone?.trim()||p.clientProfile?.phone?.trim()||'';const url=agentCallLink(phone);added.push({id:'novaai-call-'+uid(),title:url?'Appel':'Appel à configurer',type:'lien',...common,url,builtinIcon:'phone'});lines.push({label:'Bouton Appel',before:'Absent',after:url?'Ajouté':'Appel à configurer',warning:url?'Numéro existant de la fiche réutilisé localement. Aucun appel émis.':'Aucun numéro dans la fiche. Bouton de brouillon inactif : clique dessus dans l’éditeur pour renseigner le numéro. Export HTML bloqué tant que le lien d’appel est absent.'});}}
  if(gallery){const existing=p.bottomBar.find(b=>b.type==='gallery'&&!b.gallerySpaceIds?.length);
   if(existing){lines.push({label:'Bouton Galerie',before:'Présent',after:'Conservé'});}
   else{const allowed=p.spaces?.length===1?new Set(p.spaces[0].sceneIds):null;const visible=p.scenes.filter(s=>!s.excluded&&(!allowed||allowed.has(s.id)));if(!visible.length)return fail('Aucun panorama visible dans cette visite : la galerie serait vide. Aucun changement.');added.push({id:uid(),title:'Galerie',type:'gallery',...common,builtinIcon:'grid',gallery:visible.map(s=>({sceneId:s.id,label:s.name}))});lines.push({label:'Bouton Galerie',before:'Absent',after:'Ajouté',warning:visible.length+' panorama(s) visible(s), style actuel conservé.'});}}
  return {next:added.length?{...p,bottomBar:[...p.bottomBar,...added]}:p,lines};
 },q=>{const m=/^(?:(?:en bas(?: de la visite)?|dans la barre du bas)[ ,]+)?(?:d['’])?(?:ajoute|ajouter|rajoute|rajouter|mets|mettre) (?:le |les |un |des )?(?:boutons? )?(appel(?:er)?|telephone|galerie(?: des panoramas)?)(?: et (?:le |la |un )?(?:bouton )?(appel(?:er)?|telephone|galerie(?: des panoramas)?))?(?: (?:en bas|dans la barre du bas))?$/.exec(q);if(!m)return;const first=m[1].startsWith('galerie')?'gallery':'call',second=m[2]?(m[2].startsWith('galerie')?'gallery':'call'):null;return {kind:'bar-button-add',button:second&&second!==first?'both':first};}),
 describe('bar-width',{px:range(240,1400)},{doc:'Largeur fixe de la barre visiteur en pixels (pas taille bouton).',synonyms:['largeur de la barre','barre large','barre etroite','largeur barre'],scopes:['projet'],defaultScope:'projet',reads:['barStyle.width','bottomBar'],writes:['barStyle.width'],risk:'R1',model:false,dynamicModel:true},(p,a,_t,ctx)=>{
  requireWholeProject(ctx);if(!p.bottomBar.length)return fail('Aucun bouton dans la barre du visiteur.');
  return {next:{...p,barStyle:{...p.barStyle,width:a.px}},lines:[{label:'Largeur de la barre du visiteur',before:p.barStyle.width?p.barStyle.width+' px':'Automatique',after:a.px+' px',warning:'La largeur reste adaptée à la taille de l’écran.'}]};
 }),
 describe('bar-roundness',{px:range(0,60)},{doc:'Arrondi extérieur de la barre visiteur en px, pas rayon des boutons.',synonyms:['arrondi','coins arrondis','rayon barre','angle barre'],scopes:['projet'],defaultScope:'projet',reads:['barStyle.roundness','bottomBar'],writes:['barStyle.roundness'],risk:'R1',model:false,dynamicModel:true},(p,a,_t,ctx)=>{
  requireWholeProject(ctx);if(!p.bottomBar.length)return fail('Aucun bouton dans la barre du visiteur.');
  return {next:{...p,barStyle:{...p.barStyle,roundness:a.px}},lines:[{label:'Arrondi extérieur de la barre visiteur',before:p.barStyle.roundness+' px',after:a.px+' px'}]};
 }),
 describe('bar-presentation',{feature:option('pill','relief','trim'),enabled:bool},{doc:'Barre visiteur : pilule blanche, relief 3D ou marges des images rognées.',synonyms:['pilule','relief','rogner','marges transparentes','boutons 3d'],scopes:['projet'],defaultScope:'projet',reads:['barStyle','barIconTrim','bottomBar'],writes:['barStyle.barrePilule','barStyle.boutonsRelief3D','barIconTrim'],risk:'R1',model:false,dynamicModel:true},(p,a,_t,ctx)=>{
  requireWholeProject(ctx);if(!p.bottomBar.length)return fail('Aucun bouton dans la barre du visiteur.');
  const field=a.feature==='pill'?'barrePilule':'boutonsRelief3D',before=a.feature==='trim'?p.barIconTrim:p.barStyle[field];
  const label=a.feature==='pill'?'Pilule blanche':a.feature==='relief'?'Relief des boutons':'Rognage des marges transparentes';
  return {next:a.feature==='trim'?{...p,barIconTrim:a.enabled}:{...p,barStyle:{...p.barStyle,[field]:a.enabled}},lines:[{label,before:on(before),after:on(a.enabled),warning:'Les images originales, couleurs et actions restent intactes.'}]};
 }),
 describe('plan-color',{state:option('normal','hover','pressed'),field:option('background','ink','outline'),color:hex},{doc:'Couleur du bouton Plan centré, état explicitement choisi.',synonyms:['plan','survol','bouton plan','couleur plan','contour plan'],scopes:['projet'],defaultScope:'projet',reads:['barStyle','floorPlans','bottomBar'],writes:['barStyle.planButtonColors'],risk:'R1',model:false,dynamicModel:true,conflict:(_a,b)=>b.kind==='bar-palette'?'Applique d’abord la palette de la barre, puis la couleur du Plan pour vérifier son contraste réel.':undefined},(p,a,_t,ctx)=>{
  requireWholeProject(ctx);if(!p.barStyle.planHautDroite||!getFloorPlans(p).some(x=>x.imageDataUrl))return fail('Le bouton Plan centré n’est pas actif ou aucun plan n’est disponible.');
  const base=ctx.effectiveBar,bar=p.bottomBar.find(x=>x.type==='plan')?.buttonColors;
  const before=planButtonPalette(base,bar)[a.state][a.field],style={...p.barStyle,planButtonColors:{...p.barStyle.planButtonColors,[a.state]:{...p.barStyle.planButtonColors?.[a.state],[a.field]:a.color}}};
  const shown=planButtonPalette({...base,planButtonColors:style.planButtonColors},bar)[a.state][a.field];
  return {next:{...p,barStyle:style},lines:[{label:'Plan · '+a.state+' · '+a.field,before,after:shown,warning:shown.toLowerCase()!==a.color.toLowerCase()?'Encre corrigée automatiquement pour conserver le contraste.':'Les autres états du bouton gardent leurs réglages (héritage normal si absent).'}]};
 }),
 describe('point-effect-intensity',{percent:range(0,100)},{doc:'Intensité de l’effet interactif existant du point (0–100 %).',synonyms:['intensite','effet','halo','force du halo'],scopes:['point'],defaultScope:'point',reads:['scenes.*.hotspots.*.interactiveEffect'],writes:['scenes.*.hotspots.*.interactiveEffect'],risk:'R1',model:false,dynamicModel:true},(p,a,t)=>{
  const e=activeEffect(t);return pointPatch(p,t,{interactiveEffect:{...e,intensity:a.percent}},{label:labelFor('Intensité de l’effet',t),before:e.intensity+' %',after:a.percent+' %',warning:a.percent===0?'L’effet devient invisible, mais son réglage est conservé.':undefined});
 }),
 describe('point-effect-duration',{seconds:range(1,10,false)},{doc:'Durée d’un cycle de l’effet interactif existant en secondes.',synonyms:['duree du halo','duree effet','vitesse effet','cycle du halo','animation du point'],scopes:['point'],defaultScope:'point',reads:['scenes.*.hotspots.*.interactiveEffect'],writes:['scenes.*.hotspots.*.interactiveEffect'],risk:'R1',model:false,dynamicModel:true},(p,a,t)=>{
  const e=activeEffect(t);return pointPatch(p,t,{interactiveEffect:{...e,duration:a.seconds}},{label:labelFor('Durée de l’effet',t),before:e.duration+' s',after:a.seconds+' s'});
 }),
 describe('point-effect-color',{color:hex},{doc:'Couleur de l’effet interactif existant, pas icône ni sphère.',synonyms:['couleur halo','couleur du halo','couleur effet','couleur de l effet','halo'],scopes:['point'],defaultScope:'point',reads:['scenes.*.hotspots.*.interactiveEffect'],writes:['scenes.*.hotspots.*.interactiveEffect'],risk:'R1',model:false,dynamicModel:true},(p,a,t)=>{
  const e=activeEffect(t);return pointPatch(p,t,{interactiveEffect:{...e,color:a.color}},{label:labelFor('Couleur de l’effet',t),before:e.color,after:a.color});
 }),
 describe('media-display',{mode:option('popup','inline')},{doc:'Photo ou vidéo existante : popup ou incrustation déjà cadrée, sans créer de géométrie.',synonyms:['popup','pop-up','incrustation','affichage media','plein ecran'],scopes:['point'],defaultScope:'point',reads:['scenes.*.hotspots'],writes:['scenes.*.hotspots.*.mediaDisplay','scenes.*.hotspots.*.videoOpenFullscreen'],risk:'R1',model:false,dynamicModel:true},(p,a,t)=>{
  const h=t.point!,photo=h.type==='image'&&!!h.imageDataUrl?.startsWith('data:image/'),video=h.type==='video'&&isSafeVideoData(h.videoDataUrl)&&h.videoDataUrl.startsWith('data:video/');
  if(!photo&&!video)return fail('Sélectionne un point photo ou vidéo local existant, hors PDF seul et URL externe.');
  if(a.mode==='inline'&&!h.frameSphericalCorners&&!h.frameCorners)return fail('Le cadrage de l’incrustation n’est pas enregistré. Règle les quatre coins dans l’éditeur avant cette commande.');
  const label=(m:'popup'|'inline')=>m==='popup'?'Popup':'Incrustation';
  return pointPatch(p,t,{mediaDisplay:a.mode,...(video&&a.mode==='popup'?{videoOpenFullscreen:true}:{})},{label:labelFor('Affichage du média',t),before:label(h.mediaDisplay??'inline'),after:label(a.mode),warning:'Le média original et ses coordonnées sont conservés. Une vidéo en popup ouvre en plein écran.'});
 }),
 describe('video360-playback',{feature:option('autoplay','loop','muted'),enabled:bool},{doc:'Vidéo immersive 360° attachée : lecture automatique, boucle ou muet.',synonyms:['video 360','lecture automatique','boucle video','couper son video','muet'],scopes:['panorama'],defaultScope:'panorama',reads:['scenes.*.kind','scenes.*.video360DataUrl','scenes.*.video360Autoplay','scenes.*.video360Loop','scenes.*.video360Muted'],writes:['scenes.*.video360Autoplay','scenes.*.video360Loop','scenes.*.video360Muted'],risk:'R1',model:false,dynamicModel:true},(p,a,t)=>{
  const sc=t.scene!;requireVideo360(sc);
  const field=a.feature==='autoplay'?'video360Autoplay':a.feature==='loop'?'video360Loop':'video360Muted';
  const before=a.feature==='muted'?sc[field]===true:sc[field]!==false;
  return scenePatch(p,sc,{[field]:a.enabled},{label:labelFor('Vidéo immersive · '+a.feature,t),before:on(before),after:on(a.enabled),warning:a.feature==='autoplay'?'Le navigateur peut bloquer la lecture automatique sonore.':undefined});
 }),
 describe('video360-volume',{percent:range(0,100)},{doc:'Volume de la vidéo immersive 360° attachée (pas musique).',synonyms:['volume video','son video 360','volume de la video immersive'],scopes:['panorama'],defaultScope:'panorama',reads:['scenes.*.kind','scenes.*.video360DataUrl','scenes.*.video360Volume','scenes.*.video360Muted'],writes:['scenes.*.video360Volume'],risk:'R1',model:false,dynamicModel:true},(p,a,t)=>{
  const sc=t.scene!;requireVideo360(sc);if(sc.video360Muted===true)return fail('La vidéo est muette. Réactive explicitement son son avant de modifier le volume.');
  return scenePatch(p,sc,{video360Volume:a.percent},{label:labelFor('Volume vidéo immersive',t),before:(sc.video360Volume??100)+' %',after:a.percent+' %'});
 }),
 describe('window-animation',{style:option('fade','soft','slide','rise'),ms:range(200,2000)},{doc:'Ouverture des fenêtres globales : style doux et durée explicites; pas transition entre panoramas.',synonyms:['animation fenetre','ouverture fenetre','fondu fenetre','duree ouverture','popup animation'],scopes:['projet'],defaultScope:'projet',reads:['windowAnimation','windowAnimationMs','scenes','bottomBar'],writes:['windowAnimation','windowAnimationMs'],risk:'R1',model:false,dynamicModel:true},(p,a,_t,ctx)=>{
  requireWholeProject(ctx);
  return {next:{...p,windowAnimation:a.style,windowAnimationMs:a.ms},lines:[{label:'Animation générale des fenêtres',before:(p.windowAnimation??'fade')+' · '+(p.windowAnimationMs??700)+' ms',after:a.style+' · '+a.ms+' ms',warning:'Les points et boutons ayant un style individuel le conservent. Pas de flash ni rebond.'}]};
 }),
 describe('vr-enabled',{enabled:bool},{doc:'Autorise ou masque le mode casque VR du projet; pas bandeau de noms.',synonyms:['vr','casque','realite virtuelle','webxr'],scopes:['projet'],defaultScope:'projet',reads:['vrEnabled'],writes:['vrEnabled'],risk:'R1',model:false,dynamicModel:true},(p,a,_t,ctx)=>{
  requireWholeProject(ctx);
  return {next:{...p,vrEnabled:a.enabled},lines:[{label:'Mode casque VR du projet',before:on(p.vrEnabled!==false),after:on(a.enabled),warning:'La disponibilité réelle dépend du casque et du navigateur.'}]};
 }),
 describe('music-reuse',{source:plain(120)},{
  doc:'Reprendre une musique de fond importée de la visite (même piste, volume, boucle). source : nom exact fourni, espace source ou « camping »/« projet » si unique. Cible ici = espace ouvert, sinon panorama. Ne jamais inventer un titre ni une URL.',
  synonyms:['musique','musical','sonorise','sonoriser','sonorisation','fond sonore','ambiance sonore','piste audio','meme piste','musique du camping','reprends la piste','bande son'],
  scopes:['espace','panorama','projet'],defaultScope:'context',reads:['audioTracks','scenes.*.musicTrackId','spaces','defaultMusicTrackId'],
  writes:['scenes.*.musicTrackId','scenes.*.audioEnabled'],risk:'R2',model:false,dynamicModel:true,
  conflict:(a,b)=>a.kind===b.kind?'Prépare séparément les reprises de musique pour vérifier chaque cible.':undefined
 },(p,a,t)=>prepareExistingMusic(p,a.source,t as Parameters<typeof prepareExistingMusic>[2]),q=>{
   // Local fast path for reuse intent, not arbitrary soundtrack commands.
   // The typed semantic model action handles other phrasings.
   if(/\b(?:ne pas|pas|sans|supprime|retire|enleve|arrete|coupe|telecharge|importe|cree|genere|compose|joue|ecoute|volume|plus fort|moins fort|nouvelle|autre)\b/.test(q))return;
   if(!/\b(?:musique|piste audio|fond sonore|ambiance sonore|bande son)\b/.test(q)||! /\b(?:applique|appliquer|reprends?|reprendre|reutilise|reutiliser|mets?|mettre|ajoute|ajouter|utilise|utiliser|garde|copie|copier|sonorise|sonoriser|veux|voudrais|souhaite)\b/.test(q))return;
   if(!/\b(?:meme|existante|aussi|deja|du camping|du projet|de la visite|celle|reprends?|reprendre|reutilise|reutiliser|copie|copier)\b/.test(q))return;
   const source=/\b(?:du camping|celle du camping)\b/.test(q)?'camping':/\b(?:du projet|de la visite|meme|existante|deja)\b/.test(q)?'projet':undefined;
   if(!source)return;
   // Do not discard an explicit named source or target in the shortcut.
   const relative=q.replace(/\b(?:du camping|du projet|de la visite|dans cet espace|dans ce panorama|sur ce panorama|dans l['’]espace actuel|sur l['’]espace actuel|dans toute la visite|dans tout le projet|sur tous les espaces|sur tous les panoramas|pour cet espace|pour ce panorama|ici|aussi)\b/g,'');
   if(/\b(?:dans|sur|pour|depuis|vers|que|comme|de|du|des)\b|\bd['’]/.test(relative))return;
   // Named source references require the semantic resolver rather than silently ignoring them.
   if(/\b(?:de l['’]espace|du panorama|de la chambre|de la cuisine|du salon|de l['’]entree|de la terrasse)\b/.test(q))return;
   const cible=/\b(?:tout le projet|toute la visite|tous les espaces)\b/.test(q)?{portee:'projet' as const}: /\b(?:ce panorama|cette image|cette photo)\b/.test(q)?{portee:'panorama' as const}:undefined;
   return {kind:'music-reuse',source,...(cible?{cible}:{})};
 }),
 describe('navigation-draft',{},{
  doc:'Prépare des sphères de navigation manquantes, provisoires, dans le périmètre explicite.',
  synonyms:['sphere','navigation','liaison','parcours','tout le projet','toute la visite'],
  scopes:['projet','espace'],defaultScope:'context',reads:['scenes','spaces','floorPlan','floorPlans','barStyle'],
  writes:['scenes.*.hotspots'],risk:'R2',model:false,dynamicModel:true,
  conflict:()=> 'Prépare les liaisons provisoires séparément des autres modifications pour vérifier chaque destination.'
 },(p,_a,t,ctx)=>{
  if(t.scope==='projet'&&ctx.spaceId)return fail('Ouvre Projet complet pour analyser tous les espaces.');
  const result=proposeMissingNavigation(p,{spaceId:t.scope==='espace'?t.spaceId:null,lastSphereId:ctx.lastSphereId});
  return {next:result.next,lines:result.lines};
 },q=>{
  if(/^(?:cree(?:r|s)?|ajoute(?:r|s)?|genere(?:r|s)?|propose(?:r|s)?) (?:des |les )?spheres?(?: de navigation)?(?: manquantes?)?(?: (?:dans |sur )?(?:toute la visite|tout le projet|l['’]espace actuel))?$/.test(q))return {kind:'navigation-draft',...(q.includes('tout le projet')?{cible:{portee:'projet' as const}}:{})};
 }),
] as const;
type Descriptor=(typeof DESCRIPTORS)[number];
export type NovaAIAction=ReturnType<Descriptor['validate']>;
export type NovaAIActionPlan={version:1;actions:NovaAIAction[]};
export const NOVAAI_REGISTRY_VERSION=1;
export const novaAIActionCatalogue=DESCRIPTORS.map(({kind,doc,synonyms,scopes,defaultScope,reads,writes,risk,schema,model,dynamicModel})=>({kind,doc,synonyms,scopes,defaultScope,reads,writes,risk,schema:Object.fromEntries(Object.entries(schema).map(([k,v])=>[k,v.doc])),model:model!==false,dynamicModel:dynamicModel===true}));
const byKind=new Map<string,Descriptor>(DESCRIPTORS.map(d=>[d.kind,d]));
/** Wire schema v2 (legacy v1 plans without cible remain valid).
 * OpenAI requires every field on strict objects, so optional cible/ref are nullable.
 * Numeric bounds and hex contrast are also validated in the editor independently. */
export const NOVAAI_MODEL_WIRE_VERSION=2;
function modelRegistry(protocol:2|3){return DESCRIPTORS.filter(d=>d.model!==false||(protocol===3&&d.dynamicModel===true)).map(d=>({
 kind:d.kind,doc:d.doc,synonyms:d.synonyms,scopes:d.scopes,defaultScope:d.defaultScope,
 schema:{type:'object',additionalProperties:false,properties:{kind:{type:'string',enum:[d.kind]},...Object.fromEntries(Object.entries(d.schema).map(([k,v])=>[k,v.json])),
 cible:{anyOf:[{type:'null'},{type:'object',additionalProperties:false,properties:{portee:{type:'string',enum:d.scopes},ref:{type:['string','null'],description:'Libellé exact fourni ou ici ; null pour projet ou sélection actuelle'}},required:['portee','ref']}]}},required:['kind',...Object.keys(d.schema),'cible']}
}));}
export const novaAIModelRegistry=modelRegistry(2);
/** Static, serializable server manifest. Never contains project state or executable writers. */
export const novaAIDynamicManifest={protocol:3,planVersion:1,memory:NOVAAI_MODEL_MEMORY,actions:modelRegistry(3).map(d=>({...d,parameters:Object.fromEntries(Object.entries(DESCRIPTORS.find(x=>x.kind===d.kind)!.schema).map(([k,v])=>[k,{...v.json,...v.limits}]))}))};
export function novaAIModelSchema(request:string,protocol:2|3=2){
 const kinds=selectNovaAIModelCatalogue(request,protocol).map(d=>d.kind);
 return {type:'object',additionalProperties:false,properties:{version:{type:'integer',enum:[1]},actions:{type:'array',items:{anyOf:modelRegistry(protocol).filter(d=>kinds.includes(d.kind)).map(d=>d.schema)}}},required:['version','actions']};
}

export function validateNovaAIActionPlan(value:unknown):NovaAIActionPlan{
 if(!obj(value)||!exact(value,['version','actions'])||value.version!==1||!Array.isArray(value.actions)||value.actions.length<1||value.actions.length>4)return fail();
 const actions:NovaAIAction[]=[],seen=new Set<string>();
 for(const raw of value.actions){if(!obj(raw)||typeof raw.kind!=='string')return fail();const d=byKind.get(raw.kind);if(!d)return fail();const a=d.validate(raw);
   // One write of a kind per target; aliases resolving to same object are checked again during preparation.
   const key=a.kind+':'+(d.slot?.(a)??'')+':'+JSON.stringify(a.cible??null);if(seen.has(key))return fail();seen.add(key);actions.push(a);
 }
 for(const a of actions){const d=byKind.get(a.kind)!;for(const b of actions){if(a===b)continue;const conflict=d.conflict?.(a,b);if(conflict)return fail(conflict);}}
 return {version:1,actions};
}
function parseClause(raw:string):NovaAIAction{
 const q=cleanStart(normalize(raw));
 if(/croix/.test(q)&&/position|centree?|milieu|a gauche|a droite|en haut/.test(q))return fail('Le réglage de position de la croix n’est pas encore disponible dans ce build TEST. Aucun changement.');
 const matches=DESCRIPTORS.flatMap(d=>{const a=d.shortcut?.(q);return a?[a]:[];});
 if(matches.length===0)throw new NovaAIUnknownRequest();if(matches.length>1)return fail('Demande ambiguë. Précise le réglage visé. Aucune action.');
 return matches[0];
}
export function parseNovaAIActionRequest(request:string):NovaAIActionPlan{
 const raw=request.trim();if(!raw||raw.length>3000)return fail();
 if(raw.startsWith('{')){try{return validateNovaAIActionPlan(JSON.parse(raw));}catch(e){if(e instanceof SyntaxError)return fail('JSON de proposition invalide.');throw e;}}
 const clauses=raw.split(/;|\n|\s+puis\s+/i).map(s=>s.trim()).filter(Boolean);
 if(clauses.length>4)return fail('Quatre actions maximum dans une proposition.');
 return validateNovaAIActionPlan({version:1,actions:clauses.map(parseClause)});
}
function unique<T>(xs:T[],msg:string):T{if(xs.length!==1){const candidates=xs.slice(0,3).map(x=>{const v=x as {name?:string;title?:string};return v.name??v.title??'';}).filter(Boolean);return fail(msg+(candidates.length?' Candidats locaux : '+candidates.join(' / ')+'.':''));}return xs[0];}
function resolveTarget(p:StudioProject,action:NovaAIAction,d:Descriptor,ctx:Context):ResolvedTarget{
 const scope=action.cible?.portee??(d.kind==='music-reuse'?(ctx.spaceId?'espace':'panorama'):d.defaultScope==='context'?(ctx.spaceId?'espace':'projet'):d.defaultScope),ref=action.cible?.ref;
 if(scope==='projet')return {scope};
 if(scope==='espace'){
   if(!ref&&ctx.spaceId&&!(p.spaces??[]).some(s=>s.id===ctx.spaceId))return fail('L’espace sélectionné n’existe plus. Aucun changement.');
   const sp=unique((p.spaces??[]).filter(s=>!ref||normalize(ref)==='ici'?s.id===ctx.spaceId:normalize(s.name)===normalize(ref)),'Espace absent ou ambigu. Sélectionne un seul espace.');
   if(ctx.spaceId&&sp.id!==ctx.spaceId)return fail('Ouvre d’abord l’espace concerné.');
   return {scope,spaceId:sp.id};
 }
 const sp=ctx.spaceId?(p.spaces??[]).find(s=>s.id===ctx.spaceId):undefined;
 if(ctx.spaceId&&!sp)return fail('L’espace sélectionné n’existe plus. Aucun changement.');
 const scenes=p.scenes.filter(s=>!sp||sp.sceneIds.includes(s.id));
 const scene=unique(scenes.filter(s=>scope==='point'||!ref||normalize(ref)==='ici'?s.id===ctx.sceneId:normalize(s.name)===normalize(ref)),'Panorama absent ou ambigu. Sélectionne un panorama précis.');
 // Edits to shared scene state affect multiple spaces. Require full-project view instead of silently crossing space boundaries.
 if(sp&&(p.spaces??[]).some(s=>s.id!==sp.id&&s.sceneIds.includes(scene.id)))return fail('Ce panorama est partagé par plusieurs espaces. Ouvre Projet complet pour modifier le panorama commun.');
 if(scope==='panorama')return {scope,scene};
 const point=unique(scene.hotspots.filter(h=>!ref||['ici','ce point'].includes(normalize(ref))?h.id===ctx.pointId:normalize(h.title)===normalize(ref)),'Point absent ou ambigu. Sélectionne le point concerné.');
 return {scope,scene,point};
}
/** Compare only changed object branches; arrays use stable index paths. Paths declared as
 * parent groups allow descendants, wildcard matches exactly one component. */
export function novaAIChangedPaths(before:unknown,after:unknown,path:string[]=[]):string[][]{
 if(Object.is(before,after))return [];
 if((obj(before)&&obj(after))||(Array.isArray(before)&&Array.isArray(after))){
   const a=before as Record<string,unknown>,b=after as Record<string,unknown>;
   return [...new Set([...Object.keys(a),...Object.keys(b)])].flatMap(k=>novaAIChangedPaths(a[k],b[k],[...path,k]));
 }
 return [path];
}
const declaredPath=(path:string[],allowed:string[])=>allowed.some(rule=>{const parts=rule.split('.');return parts.length<=path.length&&parts.every((part,i)=>part==='*'||part===path[i]);});
/** All edits are pure; a failed action means no result and no editor write. */
export function prepareNovaAIProjectActions(project:StudioProject,plan:unknown,ctx:Context={}):Prepared{
 const checked=validateNovaAIActionPlan(plan);let next=project;const lines:NovaAIPreviewLine[]=[],seen=new Set<string>();
 for(const a of checked.actions){const d=byKind.get(a.kind)!;
   const target=resolveTarget(project,a,d,ctx);if(ctx.spaceId&&target.scope==='projet')return fail('Ce réglage concerne toute la visite. Ouvre Projet complet avant de le modifier.');const key=[a.kind,d.slot?.(a),target.scope,target.spaceId,target.scene?.id,target.point?.id].join('|');
   if(seen.has(key))return fail('Deux actions ciblent le même réglage.');seen.add(key);
   // Re-read the same uniquely resolved objects after prior edits, never re-resolve by changed names.
   const scene=target.scene?next.scenes.find(s=>s.id===target.scene!.id):undefined;
   const resolved={...target,scene,point:target.point?scene?.hotspots.find(h=>h.id===target.point!.id):undefined};
   // Discriminated registry cast is confined here: validation and lookup used the same kind.
   const prepare=d.prepare as (p:StudioProject,a:NovaAIAction,t:ResolvedTarget,c:Context&{effectiveBar:BarStyle})=>Prepared;
   const result=prepare(next,a,resolved,{...ctx,effectiveBar:ctx.effectiveBar??project.barStyle});
   if(novaAIChangedPaths(next,result.next).some(path=>!declaredPath(path,d.writes)))return fail('Une action a dépassé son périmètre déclaré. Aucun changement.');
   next=result.next;lines.push(...result.lines);
 }
 return {next,lines};
}
export function selectNovaAIModelCatalogue(request:string,protocol:2|3=2){
 const q=normalize(request);
 const eligible=novaAIActionCatalogue.filter(d=>d.model||(protocol===3&&d.dynamicModel));
 return eligible.map(d=>({d,score:d.synonyms.reduce((n,s)=>n+(q.includes(normalize(s))?1:0),0)}))
  .sort((a,b)=>b.score-a.score).slice(0,10).map(x=>x.d);
}
export function assertNovaAIRequestPrivacy(request:string,sensitive:readonly string[]=[]){
 const q=normalize(request);
 if(/https?:\/\/|\bwww\.|[\w.+-]+@[\w.-]+\.[a-z]{2,}|\b(?:sk-|gh[pousr]_)[a-z0-9_-]{20,}|\b[a-f0-9]{32,}\b|\beyJ[a-z0-9_-]{15,}\.[a-z0-9_-]{10,}\.|\b(?:api[_ -]?key|secret|mot de passe|token)\s*[:=]|(?:\+33|0)[1-9](?:[ .-]?\d){8}\b|\b\d{1,4}\s+(?:rue|avenue|boulevard|impasse|chemin|all[ée]e)\b/i.test(request)
 ||sensitive.some(v=>v.trim().length>=4&&q.includes(normalize(v))))return fail('Retire les noms clients, coordonnées, URL et secrets de la demande externe. Utilise des cibles locales comme « ici ».');
}
export function buildNovaAIModelActionRequest(request:string):string{
 const user=request.trim();if(!user)return fail('Décris d’abord l’action souhaitée.');assertNovaAIRequestPrivacy(user);
 const catalogue=selectNovaAIModelCatalogue(user).map(d=>d.kind+' ('+Object.entries(d.schema).map(([k,v])=>k+':'+v).join(',')+') '+d.doc+' Cibles:'+d.scopes.join('/')+'; défaut:'+d.defaultScope).join('\n');
 const prefix='PROPOSITION D’ACTIONS NOVASTUDIO TEST. Nova : retourne UNIQUEMENT un objet JSON strict, sans Markdown, selon {"version":1,"actions":[...]} ; maximum 4 actions distinctes. Registre actions v2. Chaque action contient kind + paramètres exacts du catalogue; cible facultative : "cible":{"portee":"panorama|point|espace|projet","ref":"ici ou libellé exact fourni"} (projet sans ref). Ne devine ni cible ni valeur. Aucun code, aucune publication, aucune donnée inventée. Ne mélange pas palette barre et copie aux points/croix. Si non reconnu ou ambigu, retourne {"version":1,"actions":[]}. Catalogue :\n';
 const result=prefix+catalogue+'\nDemande explicite : '+JSON.stringify(user);if(result.length>3000)return fail('Raccourcis la demande pour laisser la place au catalogue d’actions.');return result;
}
export function modelActionPlan(text:unknown,allowedKinds?:readonly string[],protocol:2|3=2):NovaAIActionPlan{
 if(typeof text!=='string'||text.length>3000)return fail('Nova n’a pas fourni de plan JSON valide. Aucune action.');
 try{const raw:unknown=JSON.parse(text.trim());if(!obj(raw)||!Array.isArray(raw.actions))return fail();
 if(exact(raw,['version','actions'])&&raw.version===1&&raw.actions.length===0)throw new NovaAIUnknownRequest();
 const actions=raw.actions.map(a=>{
   if(!obj(a))return a;
   if(a.cible===null){const clean={...a};delete clean.cible;return clean;}
   if(obj(a.cible)&&a.cible.ref===null&&exact(a.cible,['portee','ref']))return {...a,cible:{portee:a.cible.portee}};
   return a;
 });
 const p=validateNovaAIActionPlan({...raw,actions});if(p.actions.some(a=>(byKind.get(a.kind)?.model===false&&!(protocol===3&&byKind.get(a.kind)?.dynamicModel))||(allowedKinds&&!allowedKinds.includes(a.kind))))return fail();return p;}catch(error){if(error instanceof NovaAIUnknownRequest)throw error;return fail('Nova n’a pas fourni de plan JSON valide ou exécutable. Aucune action.');}
}
