import {withClientAutomation} from './clientAutomation';
import {newProject,validateProject,type StudioProject,type BarStyle,type BottomBarItem} from './storage';
import {DEFAULT_VR_MENU} from './vrMenu';

const globalIcons=['closeIconId','closeIconHoverId','closeIconPressedId','soundOnIconId','soundOnHoverIconId','soundOnPressedIconId','soundOffIconId','soundOffHoverIconId','soundOffPressedIconId','settingsIconId','settingsHoverIconId','settingsPressedIconId'] as const;
export type Skin={version:1;id:string;name:string;updatedAt:string;appearance:StudioProject};

export function captureSkin(project:StudioProject,name:string,id:string=crypto.randomUUID()):Skin {
  const appearances=project.bottomBar.map(item=>({id:item.id,title:item.title,type:item.type,...(item.type==='gallery'?{gallery:[]}:{}),...(item.type==='photos'?{photos:[]}:{}),text:'',url:'',target:'',builtinIcon:item.builtinIcon,iconId:item.iconId,hoverIconId:item.hoverIconId,pressedIconId:item.pressedIconId,iconSize:item.iconSize}));
  const nav=project.defaultNavigationIcon??(project.iconPackId==='classic'?undefined:inferNavigation(project));
  const appearance:StudioProject={...newProject(),name:'Skin',vrEnabled:project.vrEnabled,defaultPhotoIcon:project.defaultPhotoIcon,defaultVideoIcon:project.defaultVideoIcon,barStyle:{...project.barStyle},bottomBar:appearances,
    icons:project.icons,buttonSets:project.buttonSets,languages:project.languages,introUrl:project.introUrl,introEnabled:project.introEnabled,introDuration:project.introDuration,defaultNavigationIcon:nav,iconPackId:project.iconPackId,
    barIconTrim:project.barIconTrim,settingsIconSize:project.settingsIconSize,settingsIconZoom:project.settingsIconZoom,
    settingsBurger:project.settingsBurger,settingsPanelColor:project.settingsPanelColor,settingsColor:project.settingsColor,settingsIconColor:project.settingsIconColor,closeButtonColor:project.closeButtonColor,closeButtonInk:project.closeButtonInk,closeButtonPosition:project.closeButtonPosition,glossyStyle:project.glossyStyle,vrMenu:project.vrMenu};
  for(const key of globalIcons)appearance[key]=project[key];
  return validateSkin({version:1,id,name:name.trim(),updatedAt:new Date().toISOString(),appearance});
}
function inferNavigation(project:StudioProject){
  const counts=new Map<string,{iconId:string;hoverIconId?:string;pressedIconId?:string;iconSize:number;count:number}>();
  for(const scene of project.scenes)for(const point of scene.hotspots){
    if(point.type!=='navigation'||!point.iconId)continue;
    const value={iconId:point.iconId,hoverIconId:point.hoverIconId,pressedIconId:point.pressedIconId,iconSize:point.iconSize??28};
    const key=[value.iconId,value.hoverIconId??'',value.pressedIconId??'',value.iconSize].join('|');
    counts.set(key,{...value,count:(counts.get(key)?.count??0)+1});
  }
  const favorite=project.favoriteNavigationIconSet&&counts.get(project.favoriteNavigationIconSet);
  const best=favorite||[...counts.values()].sort((a,b)=>b.count-a.count)[0];
  if(!best)return undefined;
  const {count,...value}=best;return value;
}
export function validateSkin(value:unknown):Skin {
  const skin=value as Skin;
  if(!skin||skin.version!==1||typeof skin.id!=='string'||!skin.id||skin.id.length>100||typeof skin.name!=='string'||!skin.name.trim()||skin.name.length>80)throw Error('Skin non reconnu');
  const source=skin.appearance;
  if(!source||!Array.isArray(source.icons)||!Array.isArray(source.bottomBar))throw Error('Présentation du skin invalide');
  const appearance=validateProject({...newProject(),name:'Skin',icons:source.icons,barStyle:source.barStyle,
    vrEnabled:source.vrEnabled,introUrl:source.introUrl,introEnabled:source.introEnabled,introDuration:source.introDuration,
    bottomBar:source.bottomBar.map(item=>({id:item.id,title:item.title,type:(['navigation','information','lien','gallery','plan','photos'] as const).find(t=>t===item.type)??'information',...(item.type==='gallery'?{gallery:[]}:{}),target:'',text:'',url:'',builtinIcon:item.builtinIcon,iconId:item.iconId,hoverIconId:item.hoverIconId,pressedIconId:item.pressedIconId,iconSize:item.iconSize})),
    defaultPhotoIcon:source.defaultPhotoIcon,defaultVideoIcon:source.defaultVideoIcon,languages:source.languages,buttonSets:source.buttonSets,defaultNavigationIcon:source.defaultNavigationIcon,iconPackId:source.iconPackId,
    barIconTrim:source.barIconTrim,settingsIconSize:source.settingsIconSize,settingsIconZoom:source.settingsIconZoom,
    settingsBurger:source.settingsBurger,settingsPanelColor:source.settingsPanelColor,settingsColor:source.settingsColor,settingsIconColor:source.settingsIconColor,closeButtonColor:source.closeButtonColor,closeButtonInk:source.closeButtonInk,closeButtonPosition:source.closeButtonPosition,glossyStyle:source.glossyStyle,vrMenu:source.vrMenu,
    ...Object.fromEntries(globalIcons.map(key=>[key,source[key]]))});
  return {version:1,id:skin.id,name:skin.name.trim(),updatedAt:typeof skin.updatedAt==='string'?skin.updatedAt:new Date().toISOString(),appearance};
}
export function applySkin(project:StudioProject,skin:Skin):StudioProject {
  const source=validateSkin(skin).appearance;
  const icons=[...project.icons];
  const ids=new Map<string,string>();
  for(const icon of source.icons){
    const same=icons.find(existing=>existing.dataUrl===icon.dataUrl);
    const id=same?.id??(icons.some(existing=>existing.id===icon.id)?crypto.randomUUID():icon.id);
    ids.set(icon.id,id);if(!same)icons.push({...icon,id});
  }
  const remap=(id?:string)=>id?ids.get(id):undefined;
  const barIdMap=new Map<string,string>();
  // Projet sans boutons (nouveau projet) : le skin apporte ses boutons avec leur signification (accueil, galerie, appel…).
  const slots=project.bottomBar.length===0?source.bottomBar.map(v=>{
    const id=crypto.randomUUID();
    barIdMap.set(v.id,id);
    return {
      id,title:v.title,type:v.type,target:'',text:'',url:'',builtinIcon:v.builtinIcon,
      ...(v.type==='gallery'?{gallery:[]}:{}),
      ...(v.type==='photos'?{photos:[]}:{}),
      iconId:remap(v.iconId),hoverIconId:remap(v.hoverIconId),pressedIconId:remap(v.pressedIconId),iconSize:v.iconSize
    } as BottomBarItem;
  }):null;
  const bottomBar=slots??project.bottomBar.map((item,index)=>{
    const visual=source.bottomBar.find(b=>b.title===item.title)??source.bottomBar.find(b=>b.builtinIcon&&b.builtinIcon===item.builtinIcon)??source.bottomBar[index];
    if(!visual)return item;
    barIdMap.set(visual.id,item.id);
    const fixPhotosType=visual.type==='photos'&&item.type==='information'&&!item.text.trim()&&!item.url.trim();
    return {...item,...(fixPhotosType?{type:'photos' as const,photos:item.photos??[]}:{}),...Object.fromEntries(['iconId','hoverIconId','pressedIconId'].map(key=>[key,remap(visual[key as keyof BottomBarItem] as string|undefined)])),iconSize:visual.iconSize,builtinIcon:visual.builtinIcon};
  });
  const buttonSets=[...(project.buttonSets??[])];
  for(const set of source.buttonSets??[]){
    const mapped={...set,iconId:remap(set.iconId)!,hoverIconId:remap(set.hoverIconId),pressedIconId:remap(set.pressedIconId)};
    if(buttonSets.some(existing=>existing.iconId===mapped.iconId&&existing.hoverIconId===mapped.hoverIconId&&existing.pressedIconId===mapped.pressedIconId&&existing.iconSize===mapped.iconSize))continue;
    buttonSets.push({...mapped,id:buttonSets.some(existing=>existing.id===mapped.id)?crypto.randomUUID():mapped.id});
  }
  const mediaDefaults=Object.fromEntries((['defaultPhotoIcon','defaultVideoIcon'] as const).map(key=>{const value=source[key];return [key,value?{...value,iconId:remap(value.iconId)!,hoverIconId:remap(value.hoverIconId),pressedIconId:remap(value.pressedIconId)}:undefined]}));
  const nav=source.defaultNavigationIcon;
  const remapVrCol=(col?:string[])=>col?.map(id=>{
    if(!id.startsWith('bar:'))return id;
    const mapped=barIdMap.get(id.slice(4));
    return mapped?'bar:'+mapped:'';
  });
  const mappedVrMenu=source.vrMenu?{...source.vrMenu,left:remapVrCol(source.vrMenu.left)??[],right:remapVrCol(source.vrMenu.right)??[]}:project.vrMenu;
  const isImmo=/immosphera/i.test(skin.name.normalize('NFD').replace(/[\u0300-\u036f]/g,''));
  const isLegacyMenu=!mappedVrMenu||(mappedVrMenu.left.join(',')==='gallery,up,counter,down,home'&&mappedVrMenu.right.join(',')==='sound,plan,help,exit');
  const finalVrMenu=isImmo&&isLegacyMenu?{...DEFAULT_VR_MENU,themed:mappedVrMenu?.themed??false,autoOpen:true}:mappedVrMenu;
  // Disposition de la barre portée par le skin (appearance.barStyle) : les deux options
  // barrePilule / planHautDroite du skin sont recopiées dans le barStyle du projet.
  // Un skin qui ne les définit pas (tous les skins créés avant cette évolution) ne
  // touche pas à la disposition du projet : ses deux réglages sont conservés tels quels.
  const barStyle:BarStyle={...source.barStyle};
  if(barStyle.barrePilule===undefined&&project.barStyle.barrePilule!==undefined)barStyle.barrePilule=project.barStyle.barrePilule;
  if(barStyle.planHautDroite===undefined&&project.barStyle.planHautDroite!==undefined)barStyle.planHautDroite=project.barStyle.planHautDroite;
  const next={...project,...mediaDefaults,icons,bottomBar,buttonSets,barStyle,languages:source.languages,vrEnabled:isImmo?true:source.vrEnabled,iconPackId:source.iconPackId,
    barIconTrim:source.barIconTrim,settingsIconSize:source.settingsIconSize,settingsIconZoom:source.settingsIconZoom,
    settingsBurger:source.settingsBurger,settingsPanelColor:source.settingsPanelColor,settingsColor:source.settingsColor,settingsIconColor:source.settingsIconColor,
    closeButtonColor:source.closeButtonColor,closeButtonInk:source.closeButtonInk,closeButtonPosition:source.closeButtonPosition??project.closeButtonPosition,
    glossyStyle:source.glossyStyle??project.glossyStyle,
    vrMenu:finalVrMenu,
    defaultNavigationIcon:nav?{...nav,iconId:remap(nav.iconId)!,hoverIconId:remap(nav.hoverIconId),pressedIconId:remap(nav.pressedIconId)}:undefined,
    favoriteNavigationIconSet:undefined};
  for(const key of globalIcons)next[key]=remap(source[key]);
  // L'intro du skin s'applique seulement si le projet n'a pas déjà la sienne.
  if(!project.introUrl&&source.introUrl){next.introUrl=source.introUrl;next.introEnabled=source.introEnabled??true;next.introDuration=source.introDuration??project.introDuration;}
  return withClientAutomation(validateProject(next));
}

const DEFAULT_SKIN_KEY='novavisio-default-skin-id';
/** Préférence locale : ce modèle est appliqué uniquement à la création d'un nouveau projet. */
export function defaultSkinId():string|null{
  try{return localStorage.getItem(DEFAULT_SKIN_KEY);}catch{return null;}
}
export function chooseDefaultSkin(id:string|null):void{
  try{if(id)localStorage.setItem(DEFAULT_SKIN_KEY,id);else localStorage.removeItem(DEFAULT_SKIN_KEY);}
  catch{throw Error('Impossible de mémoriser le modèle par défaut dans ce navigateur.');}
}
export async function newProjectFromDefaultSkin():Promise<StudioProject>{
  const fresh=newProject(),id=defaultSkinId();
  if(!id)return fresh;
  try{
    const skins=await listSkins();
    const selected=skins.find(s=>s.id===id);
    return selected?applySkin(fresh,selected):fresh;
  }catch{return fresh;}
}

async function skinDb():Promise<IDBDatabase>{
  return new Promise((resolve,reject)=>{const req=indexedDB.open('novavisio-skins-v1',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('skins',{keyPath:'id'});
    req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
  });
}
export async function listSkins():Promise<Skin[]>{
  const db=await skinDb();return new Promise((resolve,reject)=>{const tx=db.transaction('skins','readonly');const req=tx.objectStore('skins').getAll();
    tx.oncomplete=()=>{db.close();resolve((req.result as Skin[]).map(validateSkin).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)));};
    tx.onerror=()=>{db.close();reject(tx.error);};
  });
}
export async function storeSkin(skin:Skin){
  const valid=validateSkin(skin),db=await skinDb();
  return new Promise<void>((resolve,reject)=>{const tx=db.transaction('skins','readwrite');tx.objectStore('skins').put(valid);
    tx.oncomplete=()=>{db.close();resolve();};tx.onabort=tx.onerror=()=>{db.close();reject(tx.error??Error('Sauvegarde du skin impossible'));};
  });
}
export async function deleteSkin(id:string){
  const db=await skinDb();return new Promise<void>((resolve,reject)=>{const tx=db.transaction('skins','readwrite');tx.objectStore('skins').delete(id);
    tx.oncomplete=()=>{db.close();resolve();};tx.onabort=tx.onerror=()=>{db.close();reject(tx.error);};
  });
}
export function exportSkin(skin:Skin){
  const url=URL.createObjectURL(new Blob([JSON.stringify(validateSkin(skin))],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download=skin.name.replace(/[^a-zA-Z0-9_-]/g,'_')+'.nvskin.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
