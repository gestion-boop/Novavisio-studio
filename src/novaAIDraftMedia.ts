import {isSafeFrameImage,readImage,type FloorPlan,type MediaLinkItem,uid} from './storage';
export type GiraffeAuxFile={file:File;key:string;kind:'photo'|'photo-ai'|'plan'|'plan-ai'|'plan-3d';name:string;building?:string;floor?:string;packed?:boolean};
export type DraftAuxMedia={key:string;kind:'photo'|'plan';name:string;bytes:number;storedBytes:number;dataUrl:string;group?:string;level?:number;building?:string;floor?:string};
const MAX_FILE=40*1024*1024,MAX_INPUT=360*1024*1024;
const safeLabel=(s:string)=>s.replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,120)||'Média Giraffe';
export const rasterExtension=(file:File)=>/\.(jpe?g|png|webp)$/i.exec(file.name)?.[1]?.toLowerCase();
export const isRasterAux=(row:GiraffeAuxFile)=>!!rasterExtension(row.file)&&row.kind!=='plan-3d'&&!row.packed;
const norm=(s:string|undefined)=>s?.trim().toLowerCase()||'';
export function planGroup(row:GiraffeAuxFile):string{
 // No fabricated floor from filename. Missing floor is one unresolved group requiring review.
 const raw=norm(row.floor),canonical=/^-?\d{1,2}$/.test(raw)?String(Number(raw)):raw;
 return canonical?(norm(row.building)||'bâtiment non précisé')+' / '+canonical:'Étage non précisé';
}
export function planChoices(rows:GiraffeAuxFile[]){
 const groups=new Map<string,GiraffeAuxFile[]>();
 for(const row of rows.filter(r=>r.kind.startsWith('plan')&&isRasterAux(r))){const key=planGroup(row);groups.set(key,[...(groups.get(key)??[]),row]);}
 const rank=(r:GiraffeAuxFile)=>(r.kind==='plan'?0:10)+({png:0,webp:1,jpg:2,jpeg:2}[rasterExtension(r.file)??'']??9);
 return [...groups].map(([group,items])=>{const sorted=[...items].sort((a,b)=>rank(a)-rank(b)||a.key.localeCompare(b.key));const preferred=sorted.length===1&&(group!=='Étage non précisé'||groups.size===1)?sorted[0].key:group!=='Étage non précisé'&&sorted.length>1&&rank(sorted[0])<rank(sorted[1])?sorted[0].key:null;return {group,items:sorted,preferred};});
}
export function dataUrlBytes(data:string){const body=data.slice(data.indexOf(',')+1);return Math.max(0,Math.floor(body.length*3/4)-(body.endsWith('==')?2:body.endsWith('=')?1:0));}
function actualMime(bytes:Uint8Array){if(bytes[0]===255&&bytes[1]===216&&bytes[2]===255)return 'image/jpeg';
 if(bytes.length>=8&&[137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v))return 'image/png';
 if(bytes.length>=12&&String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP')return 'image/webp';return null;}
function planLevel(floor?:string){if(floor&&/^-?\d{1,2}$/.test(floor)){const n=Number(floor);if(n>=-5&&n<=60)return n;}return undefined;}
/** Raster only. No SVG, PDF, ZIP or GLB is parsed or displayed. Keep source geometry. */
export async function importDraftAuxFiles(rows:GiraffeAuxFile[],existing:DraftAuxMedia[],panoBytes:number,onProgress?:(done:number,total:number)=>void):Promise<DraftAuxMedia[]>{
 if(!rows.length||rows.length>60)throw Error('Choisis de 1 à 60 médias.');
 if(rows.some(r=>!isRasterAux(r)||r.file.size<1||r.file.size>MAX_FILE||!/^(?:photo|photo-ai|plan|plan-ai)-[1-9][0-9]{0,2}$/.test(r.key)))throw Error('Choisis uniquement des fichiers JPG, PNG ou WebP non groupés.');
 if(new Set(rows.map(r=>r.key)).size!==rows.length)throw Error('Média en double.');
 const selectedGroups=rows.filter(r=>r.kind.startsWith('plan')).map(planGroup);
 if(new Set(selectedGroups).size!==selectedGroups.length)throw Error('Un seul plan par bâtiment et étage. Choisis le format souhaité.');
 const fresh=rows.filter(r=>!existing.some(x=>x.key===r.key));
 for(const row of fresh.filter(r=>r.kind.startsWith('plan'))){if(existing.some(x=>x.kind==='plan'&&x.group===planGroup(row)))throw Error('Ce bâtiment/étage a déjà un plan. Retire l’ancien avant d’en choisir un autre.');}
 if(existing.length+fresh.length>120||panoBytes+existing.reduce((n,r)=>n+r.bytes,0)+fresh.reduce((n,r)=>n+r.file.size,0)>MAX_INPUT)throw Error('Limite locale de 360 Mo ou 120 médias complémentaires dépassée.');
 const result:DraftAuxMedia[]=[];
 for(const [index,row] of fresh.entries()){
   const file=row.file,mime=actualMime(new Uint8Array(await file.slice(0,12).arrayBuffer()));
   const ext=rasterExtension(file);if(!mime||mime!==(ext==='png'?'image/png':ext==='webp'?'image/webp':'image/jpeg'))throw Error('Format image illisible ou incohérent : '+safeLabel(row.name));
   const source=new File([file],file.name,{type:mime}),bitmap=await createImageBitmap(source).catch(()=>{throw Error('Image non décodable : '+safeLabel(row.name));});
   const plan=row.kind.startsWith('plan'),max=plan?4096:2560,limit=plan?6_000_000:12_000_000;
   let dataUrl:string;
   try{
    if(!bitmap.width||!bitmap.height||bitmap.width*bitmap.height>100_000_000)throw Error('Dimensions trop lourdes.');
    const ratio=Math.min(1,max/Math.max(bitmap.width,bitmap.height));
    const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*ratio));canvas.height=Math.max(1,Math.round(bitmap.height*ratio));
    const ctx=canvas.getContext('2d');if(!ctx)throw Error('Conversion image indisponible.');
    ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
    dataUrl=canvas.toDataURL(plan&&mime==='image/png'?'image/png':'image/webp',plan ? .95 : .88);
    if(dataUrl.length>limit||!isSafeFrameImage(dataUrl))dataUrl=canvas.toDataURL('image/webp',plan ? .92 : .82);
    if(dataUrl.length>limit||!isSafeFrameImage(dataUrl))dataUrl=canvas.toDataURL('image/jpeg',plan ? .9 : .78);
    // Keep lossless source for plans where possible; avoid expanding files.
    if(ratio===1&&Math.ceil(file.size/3)*4+64<=limit&&(plan&&mime==='image/png'||file.size<=dataUrlBytes(dataUrl)))dataUrl=await readImage(source);
    if(dataUrl.length>limit||!isSafeFrameImage(dataUrl)||!dataUrl.startsWith('data:image/'))throw Error('Image trop lourde après conversion.');
   }finally{bitmap.close();}
   result.push({key:row.key,kind:plan?'plan':'photo',name:plan?safeLabel((row.building?'Bâtiment '+row.building+' · ':'')+(row.floor?'Étage '+row.floor:'Plan · étage à préciser')):safeLabel(row.name),bytes:file.size,storedBytes:dataUrlBytes(dataUrl),dataUrl,...(plan?{group:planGroup(row),building:row.building,floor:row.floor,level:planLevel(row.floor)}:{})});
   onProgress?.(index+1,fresh.length);
 }
 return result;
}
export function materializeDraftAux(rows:DraftAuxMedia[]):{mediaLibrary:MediaLinkItem[];floorPlans:FloorPlan[];photoCategories:{id:string;name:string}[]}{
 if(rows.length>120||new Set(rows.map(r=>r.key)).size!==rows.length||rows.some(r=>!['photo','plan'].includes(r.kind)||!r.name.trim()||r.name.length>120||!Number.isFinite(r.bytes)||r.bytes<1||r.bytes>MAX_FILE||!r.dataUrl.startsWith('data:image/')||!isSafeFrameImage(r.dataUrl)||r.dataUrl.length>(r.kind==='plan'?6_000_000:12_000_000)||(r.kind==='plan'&&!r.group)))throw Error('Médias du brouillon invalides.');
 const plans=rows.filter(r=>r.kind==='plan');if(new Set(plans.map(r=>r.group)).size!==plans.length)throw Error('Plusieurs plans pour le même étage.');
 const photoCategory=uid();
 const mediaLibrary=rows.filter(r=>r.kind==='photo').map(r=>({id:uid(),kind:'photo' as const,name:r.name,url:'',provider:'local' as const,data:r.dataUrl,categoryId:photoCategory}));
 const floorPlans=plans.map(r=>({id:uid(),name:r.name,imageDataUrl:r.dataUrl,points:[],...(r.level!==undefined?{level:r.level}:{})}));
 return {mediaLibrary,floorPlans,photoCategories:mediaLibrary.length?[{id:photoCategory,name:'Giraffe360'}]:[]};
}
