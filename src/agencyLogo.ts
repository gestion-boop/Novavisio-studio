const maxLogoLength=98_304;
const logoPrefix='data:image/webp;base64,';
const rasterTypes=new Set(['image/png','image/jpeg','image/webp']);

export const isUploadedAgencyLogo=(value:string)=>value.length<=maxLogoLength&&value.startsWith(logoPrefix)&&
  /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(value.slice(logoPrefix.length))&&value.length>logoPrefix.length;

export async function encodeAgencyLogo(file:File):Promise<string>{
  if(!rasterTypes.has(file.type))throw new Error('Choisis une image PNG, JPG ou WebP.');
  if(!file.size||file.size>5*1024*1024)throw new Error('Le logo doit peser moins de 5 Mo.');
  const header=new Uint8Array(await file.slice(0,12).arrayBuffer());
  const starts=(...bytes:number[])=>bytes.every((byte,i)=>header[i]===byte);
  const valid=file.type==='image/png'?starts(137,80,78,71,13,10,26,10):
    file.type==='image/jpeg'?starts(255,216,255):
    starts(82,73,70,70)&&header.slice(8,12).join(',')==='87,69,66,80';
  if(!valid)throw new Error('Ce fichier ne correspond pas au format de l’image.');
  let bitmap:ImageBitmap;
  try{bitmap=await createImageBitmap(file);}catch{throw new Error('Impossible de lire cette image.');}
  try{
    const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d');
    if(!ctx)throw new Error('Impossible de préparer le logo sur ce navigateur.');
    for(const maxEdge of [512,384,256]){
      const scale=Math.min(1,maxEdge/Math.max(bitmap.width,bitmap.height));
      canvas.width=Math.max(1,Math.round(bitmap.width*scale));
      canvas.height=Math.max(1,Math.round(bitmap.height*scale));
      ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
      const url=canvas.toDataURL('image/webp',0.86);
      if(isUploadedAgencyLogo(url))return url;
    }
    throw new Error('Impossible de préparer ce logo. Essaie une image plus simple.');
  }finally{bitmap.close();}
}
