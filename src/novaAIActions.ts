import {getFloorPlans,updateBarStyle,type BarStyle,type StudioProject} from './storage';
import {pointContrast,pointPalette,setPointPalette,styledPointGlyph} from './pointIconPalette';

/** Catalogue fermé de capacités de l'éditeur réellement présentes dans cette branche.
 * Les textes/JSON du modèle sont des propositions : jamais du JS, jamais un patch générique. */
export type NovaAIAction =
  | {kind:'close-color'; color:'bar'|string}
  | {kind:'center-plan'; enabled:boolean}
  | {kind:'sphere-labels'; enabled:boolean}
  | {kind:'point-palette'; source:'bar'}
  | {kind:'bar-palette'; background:string; ink:string};
export type NovaAIActionPlan={version:1;actions:NovaAIAction[]};
export type NovaAIPreviewLine={label:string;before:string;after:string;warning?:string};
export type NovaAIActionPreview={token:string;projectName:string;sceneName?:string;lines:NovaAIPreviewLine[]};
const HEX=/^#[0-9a-f]{6}$/i;
const color=(value:unknown):value is string=>typeof value==='string'&&HEX.test(value);
const obj=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);
const exact=(value:Record<string,unknown>,keys:string[])=>Object.keys(value).length===keys.length&&keys.every(k=>Object.prototype.hasOwnProperty.call(value,k));
const fail=(msg='Plan d’action invalide ou non pris en charge dans NovaStudio TEST.'):never=>{throw new Error(msg);};

export function validateNovaAIActionPlan(value:unknown):NovaAIActionPlan{
  if(!obj(value)||!exact(value,['version','actions'])||value.version!==1||!Array.isArray(value.actions)||value.actions.length<1||value.actions.length>4)return fail();
  const actions:NovaAIAction[]=[],seen=new Set<string>();
  for(const a of value.actions){
    if(!obj(a)||typeof a.kind!=='string'||seen.has(a.kind))return fail();
    switch(a.kind){
      case 'close-color':if(!exact(a,['kind','color'])||(a.color!=='bar'&&!color(a.color)))return fail();actions.push({kind:a.kind,color:a.color});break;
      case 'center-plan':case 'sphere-labels':if(!exact(a,['kind','enabled'])||typeof a.enabled!=='boolean')return fail();actions.push({kind:a.kind,enabled:a.enabled});break;
      case 'point-palette':if(!exact(a,['kind','source'])||a.source!=='bar')return fail();actions.push({kind:'point-palette',source:'bar'});break;
      case 'bar-palette':if(!exact(a,['kind','background','ink'])||!color(a.background)||!color(a.ink)||pointContrast({background:a.background,ink:a.ink})<3)return fail('Les deux couleurs de la barre doivent être suffisamment contrastées.');actions.push({kind:a.kind,background:a.background,ink:a.ink});break;
      default:return fail();
    }
    seen.add(a.kind);
  }
  // Deux actions dépendantes dans une même demande rendraient la provenance des couleurs ambiguë.
  if(seen.has('bar-palette')&&(seen.has('point-palette')||actions.some(a=>a.kind==='close-color'&&a.color==='bar')))return fail('Applique d’abord la palette de la barre, puis celle des points ou des croix.');
  return {version:1,actions};
}
const namedColors:Record<string,string>={bleu:'#305090',bleue:'#305090',blanc:'#ffffff',blanche:'#ffffff',noir:'#171717',noire:'#171717',rose:'#ffc1d9',roses:'#ffc1d9',bleus:'#305090',bleues:'#305090',blancs:'#ffffff',blanches:'#ffffff',noirs:'#171717',noires:'#171717',turquoise:'#208090',vert:'#26765d',verte:'#26765d',rouge:'#d93b3b',jaune:'#f5b324'};
const normalize=(value:string)=>value.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim().replace(/[.!?]+$/,'');
const cleanStart=(q:string)=>q.replace(/^(?:s'il te plait[, ]*|peux[- ]tu\s+|je voudrais que tu\s+|je veux que tu\s+|je voudrais\s+|je veux\s+)/,'').trim();
const colorWord='(?:#[a-f0-9]{6}|bleu(?:e)?s?|blanc(?:he)?s?|noir(?:e)?s?|roses?|turquoise|vert(?:e)?|rouge|jaune)';
const oneColor=(v:string)=>color(v)?v:namedColors[v];
function parseClause(raw:string):NovaAIAction{
  const q=cleanStart(normalize(raw));
  if(/croix/.test(q)&&/position|centree?|milieu|a gauche|a droite|en haut/.test(q))return fail('Le réglage de position de la croix n’est pas encore disponible dans ce build TEST. Aucun changement.');
  const closeColor=new RegExp(`^(?:mets?|mettre|passe|change|colore|change la couleur de) (?:la|les) croix(?: de fermeture)?(?: partout)? (?:en|de couleur|avec la couleur) (${colorWord})$`).exec(q);
  if(closeColor)return {kind:'close-color',color:oneColor(closeColor[1])};
  if(/^(?:harmonise|mets?|mettre|applique|reprends?|reprendre) (?:la|les) croix(?: de fermeture)?(?: partout)? (?:avec|aux|selon|comme|avec les|avec la|avec les couleurs de la|aux couleurs de la|comme la) (?:couleurs? de la )?barre(?: du bas)?$/.test(q))return {kind:'close-color',color:'bar'};
  if(/^(?:mets?|mettre|centre|affiche|active) (?:le )?(?:bouton )?plan(?: (?:au centre|centre|en haut|tout en haut|au milieu|centre en haut|au centre en haut|en haut au centre|en haut au milieu|au milieu tout en haut|tout en haut au milieu|tout en haut au centre))+$/i.test(q))return {kind:'center-plan',enabled:true};
  if(/^(?:desactive|retire|enleve|masque) (?:le )?bouton plan(?: (?:centre|en haut|centre en haut))?$/.test(q))return {kind:'center-plan',enabled:false};
  if(/^(?:affiche|montre|active|mets?|mettre) (?:les )?(?:noms|libelles|titres)(?: des panoramas)? sous (?:les )?spheres(?: de navigation)?$/.test(q))return {kind:'sphere-labels',enabled:true};
  if(/^(?:masque|desactive|retire|enleve|supprime) (?:les )?(?:noms|libelles|titres)(?: des panoramas)? sous (?:les )?spheres(?: de navigation)?$/.test(q))return {kind:'sphere-labels',enabled:false};
  if(/^(?:harmonise|mets?|mettre|recolorie|reprends?|reprendre) (?:les )?(?:points|pictos des points|pictogrammes des points|icones des points) (?:avec|aux|selon|comme|aux couleurs de la|comme la|avec les couleurs de la) (?:couleurs de la )?barre(?: du bas)?$/.test(q)||/^reprends? les couleurs de la barre(?: du bas)? pour les (?:points|pictos des points|pictogrammes des points)$/.test(q))return {kind:'point-palette',source:'bar'};
  const bar=new RegExp(`^(?:mets?|mettre|applique) (?:la )?barre(?: du bas)?(?: avec| :) (?:fond|boutons|fond des boutons) (${colorWord}) (?:et|,) (?:pictos|pictogrammes|icones) (${colorWord})$`).exec(q);
  if(bar)return {kind:'bar-palette',background:oneColor(bar[1]),ink:oneColor(bar[2])};
  return fail('Cette demande n’est pas une action exécutable reconnue. Essaie une commande du catalogue ou consulte les IA pour un avis ; aucune modification n’a été faite.');
}
export function parseNovaAIActionRequest(request:string):NovaAIActionPlan{
  const raw=request.trim();if(!raw||raw.length>3000)return fail();
  if(raw.startsWith('{')){try{return validateNovaAIActionPlan(JSON.parse(raw));}catch(e){if(e instanceof SyntaxError)return fail('JSON de proposition invalide.');throw e;}}
  const clauses=raw.split(/;|\n|\s+puis\s+/i).map(s=>s.trim()).filter(Boolean);
  if(clauses.length>4)return fail('Quatre actions maximum dans une proposition.');
  return validateNovaAIActionPlan({version:1,actions:clauses.map(parseClause)});
}
const on=(state:boolean|undefined)=>state===true?'Activé':'Désactivé';
/** Calcule le résultat à montrer avant toute écriture. Toutes les primitives sont celles de l'éditeur. */
export function prepareNovaAIProjectActions(project:StudioProject,plan:unknown,{effectiveBar=project.barStyle,spaceId}:{effectiveBar?:BarStyle;spaceId?:string|null}={}):{next:StudioProject;lines:NovaAIPreviewLine[]}{
  const checked=validateNovaAIActionPlan(plan);let next=project;const lines:NovaAIPreviewLine[]=[];
  for(const action of checked.actions){
    switch(action.kind){
      case 'close-color':{
        const bg=action.color==='bar'?effectiveBar.button:action.color,ink=action.color==='bar'?effectiveBar.icon:undefined;
        if(!color(bg)||(ink!==undefined&&!color(ink)))return fail('La palette réelle de la barre n’est pas disponible.');
        lines.push({label:'Croix de fermeture · toute la visite',before:next.closeIconId?'Picto de croix personnalisé':next.closeButtonColor??'Couleur héritée de la barre',after:bg+(ink?' / '+ink:' · pictogramme contrasté automatiquement'),...(next.closeIconId?{warning:'Le pack de croix personnalisé sera désactivé pour appliquer la couleur ; ses images restent en bibliothèque.'}:{})});
        next={...next,closeButtonColor:bg,closeButtonInk:ink,closeIconId:undefined,closeIconHoverId:undefined,closeIconPressedId:undefined};break;
      }
      case 'center-plan':{
        if(action.enabled&&!getFloorPlans(next).some(p=>!!p.imageDataUrl&&(!spaceId||!p.spaceId||p.spaceId===spaceId)))return fail('Aucun plan disponible dans cet espace. Importe le plan avant de centrer son bouton.');
        lines.push({label:'Bouton Plan · toute la visite',before:next.barStyle.planHautDroite?'Centré en haut':'Mini-plan habituel',after:action.enabled?'Centré en haut':'Mini-plan habituel'});
        next={...next,barStyle:updateBarStyle(next.barStyle,{planHautDroite:action.enabled})};break;
      }
      case 'sphere-labels':{
        if(action.enabled&&!next.scenes.some(s=>s.hotspots.some(p=>p.type==='navigation'&&p.sphere&&next.scenes.some(t=>t.id===p.target))))return fail('Aucune sphère de navigation reliée dans cette visite. Ajoute les liaisons avant d’afficher leurs noms.');
        lines.push({label:'Nom des destinations sous les sphères',before:on(next.sphereLabels),after:on(action.enabled)});next={...next,sphereLabels:action.enabled};break;
      }
      case 'point-palette':{
        const count=next.scenes.reduce((n,s)=>n+s.hotspots.filter(p=>!p.sphere&&!!styledPointGlyph(p.iconId)).length,0);
        if(!count)return fail('Aucun pictogramme de point généré à harmoniser. Les logos et sphères restent intacts.');
        const p={background:effectiveBar.button,ink:effectiveBar.icon};const before=pointPalette(next);
        lines.push({label:`Palette des ${count} pictogramme${count>1?'s':''} de points générés`,before:`${before.background} / ${before.ink}`,after:`${p.background} / ${p.ink} · inversion au survol`,warning:'Logos personnalisés, images et sphères conservés.'});
        next=setPointPalette(next,p);break;
      }
      case 'bar-palette':{
        if(next.bottomBar.some(b=>b.useCustomIcon!==true&&!!b.iconId&&!next.barStyle.useBarGlyphs))return fail('Cette barre utilise un pack d’images. Pour préserver ses images, change d’abord son mode dans les réglages de la barre.');
        lines.push({label:'Couleurs des boutons intégrés de la barre',before:`${next.barStyle.button} / ${next.barStyle.icon}`,after:`${action.background} / ${action.ink}`,warning:'Le fond du bandeau et les images personnalisées explicitement choisies restent inchangés.'});
        next={...next,barStyle:updateBarStyle(next.barStyle,{button:action.background,icon:action.ink})};break;
      }
    }
  }
  return {next,lines};
}

/** Le modèle ne reçoit que ce catalogue statique et la demande explicite, jamais le projet local. */
export function buildNovaAIModelActionRequest(request:string):string{
  const user=request.trim();if(!user)return fail('Décris d’abord l’action souhaitée.');
  const prefix='PROPOSITION D’ACTIONS NOVASTUDIO TEST. Nova : retourne UNIQUEMENT un objet JSON strict, sans Markdown, selon {"version":1,"actions":[...]} ; maximum 4 actions distinctes. Aucun code, aucune publication, aucune donnée inventée. Catalogue : {"kind":"close-color","color":"bar"} ou couleur #rrggbb ; {"kind":"center-plan","enabled":true} (ou false) ; {"kind":"sphere-labels","enabled":true} (ou false) ; {"kind":"point-palette","source":"bar"} ; {"kind":"bar-palette","background":"#305090","ink":"#ffffff"} (deux couleurs contrastées). Ne combine pas la modification de la palette de barre avec la copie de cette palette aux points/croix dans le même plan. Si non reconnu, retourne {"version":1,"actions":[]}. Le projet vérifie ses propres prérequis, tu ne les connais pas. Demande explicite : ';
  const result=prefix+JSON.stringify(user);if(result.length>3000)return fail('Raccourcis la demande pour laisser la place au catalogue d’actions.');return result;
}
export function modelActionPlan(text:unknown):NovaAIActionPlan{
  if(typeof text!=='string'||text.length>3000)return fail('Nova n’a pas fourni de plan JSON valide. Aucune action.');
  try{return validateNovaAIActionPlan(JSON.parse(text.trim()));}catch{return fail('Nova n’a pas fourni de plan JSON valide ou exécutable. Aucune action.');}
}
