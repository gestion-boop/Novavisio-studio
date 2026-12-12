import type {Hotspot,StudioProject} from './storage';
import {resolveLink} from './mediaLinks';

export type MediaEntry={kind:'photo'|'video'|'panorama';name:string;source:string;from:string};

const EXT:Record<string,string>={'image/jpeg':'jpg','image/jpg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif','image/avif':'avif','image/heic':'heic','video/mp4':'mp4','video/webm':'webm','video/quicktime':'mov','video/ogg':'ogv'};
/** Nom de fichier lisible et sûr (sans accents ni caractères interdits). */
export function safeFileName(raw:string,fallback='media'):string{
  const s=raw.normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-zA-Z0-9._ -]+/g,' ').replace(/\s+/g,' ').trim().replace(/\.+$/,'').slice(0,80);
  return s||fallback;
}
export function dataUrlMime(dataUrl:string):string{return /^data:([^;,]+)/.exec(dataUrl)?.[1]?.toLowerCase()??'';}
export function extensionFor(source:string,kind:'photo'|'video'|'panorama'):string{
  const mime=dataUrlMime(source);
  if(mime&&EXT[mime])return EXT[mime];
  const m=/\.([a-z0-9]{2,4})(?:[?#]|$)/i.exec(source.split('?')[0]);
  if(m)return m[1].toLowerCase()==='jpeg'?'jpg':m[1].toLowerCase();
  return kind==='video'?'mp4':'jpg';
}

/** Toutes les photos et vidéos du projet (cadres incrustés, popups, galeries), sans doublon. Les panoramas sont facultatifs. */
export function collectProjectMedia(project:StudioProject,opts:{panoramas?:boolean}={}):MediaEntry[]{
  const out:MediaEntry[]=[];const seen=new Set<string>();
  const add=(kind:MediaEntry['kind'],name:string,source:string|undefined,from:string)=>{
    if(!source)return;
    if(!(source.startsWith('data:')||/^https?:\/\//i.test(source)))return;
    const key=kind+'|'+(source.length>200?source.slice(0,120)+source.length+source.slice(-60):source);
    if(seen.has(key))return;seen.add(key);out.push({kind,name,source,from});
  };
  const fromHotspot=(h:Hotspot,where:string)=>{
    const label=h.title||where;
    if(h.type==='image'||(h.type==='information'&&(h.imageDataUrl||h.imageUrl)))add('photo',label,h.imageDataUrl||h.imageUrl,where);
    if(h.type==='video')add('video',label,h.videoDataUrl||h.videoUrl,where);
  };
  for(const sc of project.scenes)for(const h of sc.hotspots)fromHotspot(h,sc.name);
  for(const item of project.mediaLibrary??[]){const r=resolveLink(item);add(item.kind==='video'?'video':'photo',item.name||'Média',item.kind==='video'?r.video:r.image,'Bibliothèque');}
  for(const b of project.bottomBar??[])for(const item of b.photos??[]){const r=resolveLink(item);add(item.kind==='video'?'video':'photo',item.name||b.title||'Photo',item.kind==='video'?r.video:r.image,b.title||'Barre');}
  if(opts.panoramas)for(const sc of project.scenes)add('panorama',sc.name,sc.dataUrl,'Panoramas');
  return out;
}

async function toBlob(source:string):Promise<Blob>{
  const res=await fetch(source);
  if(!res.ok)throw new Error('HTTP '+res.status);
  return res.blob();
}
function saveBlob(blob:Blob,fileName:string){
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');a.href=url;a.download=fileName;a.rel='noopener';document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),4000);
}
/** Télécharge UN fichier (photo ou vidéo). Une adresse distante qui refuse le téléchargement direct s'ouvre dans un nouvel onglet. */
export async function downloadMediaFile(source:string,title:string,kind:'photo'|'video'):Promise<boolean>{
  const name=safeFileName(title,kind==='video'?'video':'photo')+'.'+extensionFor(source,kind);
  try{saveBlob(await toBlob(source),name);return true;}
  catch{
    if(/^https?:\/\//i.test(source)){window.open(source,'_blank','noopener');return false;}
    return false;
  }
}
/** ZIP de toutes les photos et vidéos du projet. Retourne le nombre de fichiers ajoutés et la liste de ceux qui n'ont pas pu l'être. */
export async function downloadAllMedia(project:StudioProject,opts:{panoramas?:boolean;onProgress?:(done:number,total:number)=>void}={}):Promise<{added:number;failed:string[]}>{
  const entries=collectProjectMedia(project,{panoramas:opts.panoramas});
  if(!entries.length)return {added:0,failed:[]};
  const {default:JSZip}=await import('jszip');
  const zip=new JSZip();const failed:string[]=[];const used=new Set<string>();let added=0,done=0;
  const folder={photo:'photos',video:'videos',panorama:'panoramas'} as const;
  for(const e of entries){
    try{
      const blob=await toBlob(e.source);
      const base=safeFileName(e.name,e.kind);const ext=extensionFor(e.source,e.kind);
      let path=folder[e.kind]+'/'+base+'.'+ext;let n=2;
      while(used.has(path.toLowerCase()))path=folder[e.kind]+'/'+base+' ('+n++ +').'+ext;
      used.add(path.toLowerCase());zip.file(path,blob);added++;
    }catch{failed.push(e.name+' ('+e.from+')');}
    opts.onProgress?.(++done,entries.length);
  }
  if(failed.length)zip.file('LISEZ-MOI.txt','Ces fichiers n’ont pas pu être téléchargés (adresse distante inaccessible ou refusée) :\n\n'+failed.map(f=>'- '+f).join('\n')+'\n');
  if(!added&&!failed.length)return {added:0,failed:[]};
  saveBlob(await zip.generateAsync({type:'blob',compression:'STORE'}),safeFileName(project.name,'visite')+' - photos et videos.zip');
  return {added,failed};
}
