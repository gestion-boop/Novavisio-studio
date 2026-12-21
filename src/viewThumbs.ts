/**
 * Vignettes « vue » des panoramas : au lieu de l'image 360° aplatie (déformée), on calcule la vue
 * que verrait le visiteur à l'arrivée (projection en perspective, champ de 92°). Définition élevée (640×400).
 */
export type ViewSource={dataUrl:string;yaw?:number;pitch?:number;sceneId?:string;/** Champ vertical en degrés pour la vue d’arrivée exacte. */fov?:number};
const OUT_W=512,OUT_H=320,SRC_W=2560,SRC_H=1280,FOV=92*Math.PI/180;
const cache=new Map<string,string>();
const MAX_CACHED_VIEWS=32;
const MAX_CACHE_CHARS=8*1024*1024;
let cacheChars=0;
const inFlight=new Map<string,Promise<string>>();
let decodeQueue:Promise<unknown>=Promise.resolve();
function remember(key:string,url:string){
  const old=cache.get(key);if(old){cacheChars-=old.length;cache.delete(key);}
  if(url.length>MAX_CACHE_CHARS)return;
  cache.set(key,url);cacheChars+=url.length;
  while(cache.size>MAX_CACHED_VIEWS||cacheChars>MAX_CACHE_CHARS){
    const first=cache.keys().next();if(first.done)break;
    cacheChars-=cache.get(first.value)!.length;cache.delete(first.value);
  }
}

export function renderViewThumb(src:ViewSource):Promise<string>{
  const key=(src.sceneId??'')+':'+src.dataUrl.length+':'+src.dataUrl.slice(0,64)+':'+src.dataUrl.slice(-64)+':'+(src.yaw??0).toFixed(2)+':'+(src.pitch??0).toFixed(2)+':'+(src.fov?.toFixed(2)??'galerie');
  const hit=cache.get(key);if(hit){cache.delete(key);cache.set(key,hit);return Promise.resolve(hit);}
  const active=inFlight.get(key);if(active)return active;
  const job=decodeQueue.then(()=>computeThumb(src,key)).finally(()=>inFlight.delete(key));
  inFlight.set(key,job);decodeQueue=job.catch(()=>{});
  return job;
}
async function computeThumb(src:ViewSource,key:string):Promise<string>{
  const response=await fetch(src.dataUrl);if(!response.ok)throw Error('Miniature indisponible');
  const blob=await response.blob();
  let bitmap:ImageBitmap;
  try{bitmap=await createImageBitmap(blob,{resizeWidth:SRC_W,resizeHeight:SRC_H,resizeQuality:'high'});}
  catch{bitmap=await createImageBitmap(blob);}
  try{
    const sw=Math.min(bitmap.width,SRC_W),sh=Math.min(bitmap.height,SRC_H);
    const sc=document.createElement('canvas');sc.width=sw;sc.height=sh;
    const sctx=sc.getContext('2d',{willReadFrequently:true});if(!sctx)throw new Error('canvas');
    sctx.drawImage(bitmap,0,0,sw,sh);
    const sdata=sctx.getImageData(0,0,sw,sh).data;
    const out=document.createElement('canvas');out.width=OUT_W;out.height=OUT_H;
    const octx=out.getContext('2d');if(!octx)throw new Error('canvas');
    const img=octx.createImageData(OUT_W,OUT_H),od=img.data;
    const pitchLimit=src.fov===undefined?0.6:Math.PI/2;
    const yaw=src.yaw??0,pitch=Math.max(-pitchLimit,Math.min(pitchLimit,src.pitch??0));
    const tanV=src.fov===undefined?Math.tan(FOV/2)*OUT_H/OUT_W:Math.tan(src.fov*Math.PI/360);
    const tanH=tanV*OUT_W/OUT_H;
    const cp=Math.cos(pitch),sp=Math.sin(pitch);
    for(let j=0;j<OUT_H;j++){
      const y=(1-2*(j+.5)/OUT_H)*tanV;
      for(let i=0;i<OUT_W;i++){
        const x=(2*(i+.5)/OUT_W-1)*tanH;
        const y1=y*cp+sp,z1=-y*sp+cp;
        const lon=Math.atan2(x,z1)+yaw,lat=Math.atan2(y1,Math.hypot(x,z1));
        let u=(lon/(2*Math.PI)+.5)%1;if(u<0)u+=1;
        const v=.5-lat/Math.PI;
        const fx=u*sw-.5,fy=Math.max(0,Math.min(sh-1.001,v*sh-.5));
        const x0=Math.floor(fx),y0=Math.floor(fy),tx=fx-x0,ty=fy-y0;
        const xa=((x0%sw)+sw)%sw,xb=(xa+1)%sw;
        const p00=(y0*sw+xa)*4,p10=(y0*sw+xb)*4,p01=((y0+1)*sw+xa)*4,p11=((y0+1)*sw+xb)*4,o=(j*OUT_W+i)*4;
        for(let c=0;c<3;c++)od[o+c]=(sdata[p00+c]*(1-tx)+sdata[p10+c]*tx)*(1-ty)+(sdata[p01+c]*(1-tx)+sdata[p11+c]*tx)*ty;
        od[o+3]=255;
      }
    }
    octx.putImageData(img,0,0);
    const url=out.toDataURL('image/jpeg',0.74);
    remember(key,url);
    return url;
  }finally{bitmap.close();}
}
