import {isSafeVideoData,readImage,VIDEO_MAX_BYTES} from './storage';

export const VIDEO_FILE_ACCEPT='video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov';
export const isMovFile=(file:Pick<File,'type'|'name'>)=>file.type==='video/quicktime'||/\.mov$/i.test(file.name);
const compatibleType=(file:Pick<File,'type'|'name'>)=>['video/mp4','video/webm'].includes(file.type)?file.type:
  /\.mp4$/i.test(file.name)?'video/mp4':/\.webm$/i.test(file.name)?'video/webm':'';
export const isVideoImport=(file:Pick<File,'type'|'name'>)=>isMovFile(file)||!!compatibleType(file);
type ConversionResult={buffer:ArrayBuffer;mime:'video/mp4'|'video/webm'}|{error:string}|{progress:number};
async function convertMov(file:File,onProgress?:(percent:number)=>void):Promise<File>{
  const worker=new Worker(new URL('./movImport.worker.ts',import.meta.url),{type:'module'});
  return new Promise((resolve,reject)=>{
    const close=()=>{clearTimeout(timer);worker.terminate();};
    const fail=(message:string)=>{close();reject(Error(message));};
    const timer=setTimeout(()=>fail('La conversion MOV prend trop de temps. Essaie une vidéo plus courte ou un MP4 H.264.'),8*60_000);
    worker.onerror=()=>fail('Impossible de lancer la conversion MOV. Actualise NovaStudio et réessaie.');
    worker.onmessageerror=()=>fail('La conversion MOV n’a pas pu être terminée.');
    worker.onmessage=({data}:MessageEvent<ConversionResult>)=>{
      if('progress' in data){onProgress?.(data.progress);return;}
      if('error' in data){fail(data.error);return;}
      close();
      const extension=data.mime==='video/mp4'?'mp4':'webm';
      resolve(new File([data.buffer],file.name.replace(/\.[^.]+$/,'')+'.'+extension,{type:data.mime}));
    };
    try{worker.postMessage({file,limit:VIDEO_MAX_BYTES});}
    catch{fail('Impossible de lire ce fichier MOV.');}
  });
}
export async function prepareVideoFile(file:File,onProgress?:(percent:number)=>void):Promise<File>{
  if(!file.size)throw Error('Le fichier vidéo est vide.');
  if(file.size>VIDEO_MAX_BYTES)throw Error('Vidéo trop lourde : 250 Mo maximum.');
  if(isMovFile(file)){
    onProgress?.(0);
    return convertMov(file,onProgress);
  }
  const type=compatibleType(file);
  if(!type)throw Error('Choisis une vidéo MOV, MP4 ou WebM.');
  if(file.type===type)return file;
  // Some file pickers only supply an extension. Verify the container in that case.
  const head=new Uint8Array(await file.slice(0,12).arrayBuffer());
  const correct=type==='video/mp4'?String.fromCharCode(...head.slice(4,8))==='ftyp':
    head[0]===0x1a&&head[1]===0x45&&head[2]===0xdf&&head[3]===0xa3;
  if(!correct)throw Error('Le contenu du fichier ne correspond pas à son format vidéo.');
  return new File([file],file.name,{type});
}
export async function readImportedVideo(file:File,onProgress?:(percent:number)=>void):Promise<string>{
  const data=await readImage(await prepareVideoFile(file,onProgress));
  if(!isSafeVideoData(data))throw Error('Fichier vidéo incompatible.');
  return data;
}
