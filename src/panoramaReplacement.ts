export const panoramaReplacementName=(name:string)=>name.trim().replace(/\.(jpe?g|png|webp)$/i,'').normalize('NFC');

/** Match new daytime textures to existing scenes without changing their IDs. */
export function matchPanoramaReplacements<T extends {id:string;name:string}>(
  scenes:readonly T[], filenames:readonly string[]
):T[]{
  if(!filenames.length)throw new Error('Choisis au moins un fichier.');
  const used=new Set<string>();
  return filenames.map(filename=>{
    const candidates=scenes.filter(scene=>panoramaReplacementName(scene.name)===panoramaReplacementName(filename));
    if(candidates.length!==1)throw new Error(filename+' : '+(candidates.length?'plusieurs panoramas portent ce nom.':'aucun panorama ne porte exactement ce nom.'));
    const scene=candidates[0];
    if(used.has(scene.id))throw new Error(filename+' : ce panorama est déjà sélectionné.');
    used.add(scene.id);return scene;
  });
}
export function keepSceneSettings<T extends {id:string;dataUrl:string}>(scenes:readonly T[], urls:ReadonlyMap<string,string>):T[]{
  return scenes.map(scene=>urls.has(scene.id)?{...scene,dataUrl:urls.get(scene.id)!}:scene);
}

export const MAX_PANORAMA_IMPORT_MB=25;
export const MAX_PANORAMA_IMPORT_BYTES=MAX_PANORAMA_IMPORT_MB*1024*1024;

/** Validate dimensions without re-encoding or rotating the original pixels. */
function assertReplacementFile(file:File){
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size<1||file.size>MAX_PANORAMA_IMPORT_BYTES)
    throw new Error(file.name+' : choisis une image JPG, PNG ou WebP de '+MAX_PANORAMA_IMPORT_MB+' Mo maximum.');
}

export async function assertReplacementPhoto(file:File):Promise<void>{
  assertReplacementFile(file);
  const bitmap=await createImageBitmap(file);
  try{if(Math.abs(bitmap.width-bitmap.height*2)>1)throw new Error(file.name+' : l’image 360° doit être au format 2:1.');}
  finally{bitmap.close();}
}
/** Validate a batch without holding several decoded 360° images in memory. */
export async function validateReplacementBatch(files:readonly File[],onProgress?:(done:number,total:number)=>void):Promise<void>{
  files.forEach(assertReplacementFile);
  for(let i=0;i<files.length;i++){
    await assertReplacementPhoto(files[i]);
    onProgress?.(i+1,files.length);
  }
}
export function readReplacementPhoto(file:File):Promise<string>{
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(String(reader.result));
    reader.onerror=()=>reject(new Error('Lecture impossible : '+file.name));
    reader.readAsDataURL(file);
  });
}
