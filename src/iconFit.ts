/** Mesure les marges transparentes d'une icône PNG et renvoie le zoom (en %) qui la fait remplir son bouton comme les autres icônes. */

/**
 * Part du cadre occupée par le contenu visible d'une image dessinée « contain »
 * dans un carré : plus grande dimension de la boîte englobante des pixels
 * non transparents (alpha > seuil), rapportée au côté du carré.
 * Fonction pure (pixels RGBA), partagée par la mesure navigateur et les tests.
 * Renvoie 1 quand aucun pixel visible n'est trouvé (rien à compenser).
 */
export function iconFillFromPixels(data:Uint8ClampedArray,width:number,height:number,threshold=40):number{
  let x0=width,y0=height,x1=-1,y1=-1;
  for(let yy=0;yy<height;yy++)for(let xx=0;xx<width;xx++){
    if(data[(yy*width+xx)*4+3]>threshold){if(xx<x0)x0=xx;if(xx>x1)x1=xx;if(yy<y0)y0=yy;if(yy>y1)y1=yy;}
  }
  if(x1<0)return 1;
  return Math.max((x1-x0+1)/width,(y1-y0+1)/height);
}

const fillCache=new Map<string,Promise<number>>();
/**
 * Mesure (une fois par source, avec cache) la part du cadre qu'occupe le contenu
 * visible d'une icône, dessinée « contain » dans un carré de 160 px — la même
 * mesure que l'outil d'ajustement automatique de l'éditeur. 1 = plein cadre,
 * 0.5 = le dessin n'occupe que la moitié du cadre (marges transparentes).
 */
export function measureIconFill(dataUrl:string):Promise<number>{
  let p=fillCache.get(dataUrl);
  if(p)return p;
  p=new Promise<number>(resolve=>{
    const img=new Image();
    img.onload=()=>{
      try{
        const N=160,c=document.createElement('canvas');c.width=c.height=N;
        const x=c.getContext('2d',{willReadFrequently:true})!;
        const s=Math.min(N/img.naturalWidth,N/img.naturalHeight);
        x.drawImage(img,(N-img.naturalWidth*s)/2,(N-img.naturalHeight*s)/2,img.naturalWidth*s,img.naturalHeight*s);
        resolve(iconFillFromPixels(x.getImageData(0,0,N,N).data,N,N));
      }catch{resolve(1);}
    };
    img.onerror=()=>resolve(1);
    img.src=dataUrl;
  });
  fillCache.set(dataUrl,p);
  if(fillCache.size>150){const first=fillCache.keys().next().value;if(first)fillCache.delete(first);}
  return p;
}

/**
 * Zoom de compensation des marges transparentes : le contenu visible est amené
 * à ≈ 97 % du cadre (la cible historique de l'ajustement automatique), sans
 * jamais réduire une icône déjà pleine, et borné à ×2,5 comme l'outil manuel.
 */
export function contentZoomForFill(fill:number):number{
  if(!(fill>0)||fill>=0.97)return 1;
  return Math.min(2.5,0.97/fill);
}

export function autoIconZoom(dataUrl:string):Promise<number>{
  return measureIconFill(dataUrl).then(fill=>Math.max(100,Math.min(250,Math.round(97/fill/5)*5)));
}

/* ——— Rognage automatique des marges transparentes : toutes les icônes d'une barre remplissent leur bouton de la même façon ——— */
const trimCache=new Map<string,Promise<string>>();
/** Renvoie l'icône recadrée sur son contenu visible (carré centré). Si elle remplit déjà son cadre, elle est renvoyée telle quelle. */
export function trimIcon(dataUrl:string,fitCircle=false):Promise<string>{
  const cacheKey=fitCircle?'circle:'+dataUrl:dataUrl;
  let p=trimCache.get(cacheKey);
  if(p)return p;
  p=new Promise<string>(resolve=>{
    const img=new Image();
    img.onload=()=>{
      try{
        const scale=Math.min(1,512/Math.max(img.naturalWidth,img.naturalHeight));
        const W=Math.max(1,Math.round(img.naturalWidth*scale)),H=Math.max(1,Math.round(img.naturalHeight*scale));
        const c=document.createElement('canvas');c.width=W;c.height=H;
        const x=c.getContext('2d',{willReadFrequently:true})!;x.drawImage(img,0,0,W,H);
        const d=x.getImageData(0,0,W,H).data;
        let x0=W,y0=H,x1=-1,y1=-1;
        for(let yy=0;yy<H;yy++)for(let xx=0;xx<W;xx++)if(d[(yy*W+xx)*4+3]>24){if(xx<x0)x0=xx;if(xx>x1)x1=xx;if(yy<y0)y0=yy;if(yy>y1)y1=yy;}
        if(x1<0){resolve(dataUrl);return;}
        const bw=x1-x0+1,bh=y1-y0+1;
        let side=Math.max(bw,bh);
        if(fitCircle){
          const cx=x0+bw/2,cy=y0+bh/2;
          let radiusSquared=0;
          for(let yy=y0;yy<=y1;yy++)for(let xx=x0;xx<=x1;xx++){
            if(d[(yy*W+xx)*4+3]>24){
              radiusSquared=Math.max(radiusSquared,(xx+.5-cx)**2+(yy+.5-cy)**2);
            }
          }
          side=Math.max(side,Math.ceil(2*(Math.sqrt(radiusSquared)+1)/.96));
        }
        // Déjà bien rempli (≥ 96 % dans les deux sens) : on ne touche à rien.
        if(!fitCircle&&bw/W>=0.96&&bh/H>=0.96){resolve(dataUrl);return;}
        const o=document.createElement('canvas');o.width=o.height=side;
        o.getContext('2d')!.drawImage(c,x0,y0,bw,bh,(side-bw)/2,(side-bh)/2,bw,bh);
        resolve(o.toDataURL('image/png'));
      }catch{resolve(dataUrl);}
    };
    img.onerror=()=>resolve(dataUrl);
    img.src=dataUrl;
  });
  trimCache.set(cacheKey,p);
  if(trimCache.size>150){const first=trimCache.keys().next().value;if(first)trimCache.delete(first);}
  return p;
}
