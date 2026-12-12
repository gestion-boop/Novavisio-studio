import {barUsesIconImage,type StudioProject} from './storage';

export type BarTheme={button:string;buttonOutline:string;icon:string};

/** Image du premier bouton de la barre quand la barre est dessinée par des images (cas des packs) : c'est elle qui donne les vraies couleurs vues à l'écran. */
export function barIconOf(project:Pick<StudioProject,'bottomBar'|'icons'|'barStyle'|'iconPaletteSource'>):string|undefined{
  if(project.iconPaletteSource==='project')return undefined;
  for(const item of project.bottomBar){
    if(!item.iconId||!barUsesIconImage(project.barStyle,item))continue;
    const icon=project.icons.find(i=>i.id===item.iconId);
    if(icon?.dataUrl)return icon.dataUrl;
  }
  return undefined;
}

const hex=(r:number,g:number,b:number)=>'#'+[r,g,b].map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');

/** Lit les couleurs réelles d'un bouton rond : corps (anneau intermédiaire), contour (bord), pictogramme (point du centre le plus éloigné du corps). */
export async function themeFromBarIcon(url:string):Promise<BarTheme|null>{
  try{
    const img=new Image();
    img.src=url;
    await img.decode();
    const N=96;
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=N;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    if(!ctx)return null;
    ctx.drawImage(img,0,0,N,N);
    const data=ctx.getImageData(0,0,N,N).data;
    const ring=(r0:number,r1:number)=>{
      const px:number[][]=[];
      for(let y=0;y<N;y++)for(let x=0;x<N;x++){
        const d=Math.hypot(x+.5-N/2,y+.5-N/2)/(N/2);
        const o=(y*N+x)*4;
        if(d>=r0&&d<r1&&data[o+3]>200)px.push([data[o],data[o+1],data[o+2]]);
      }
      return px;
    };
    const avg=(px:number[][])=>px.length?[0,1,2].map(i=>px.reduce((s,p)=>s+p[i],0)/px.length):null;
    const body=avg(ring(.62,.8));
    const edge=avg(ring(.9,.98))??body;
    const centre=ring(0,.45);
    if(!body||!edge||centre.length<10)return null;
    const dist=(p:number[])=>Math.hypot(p[0]-body[0],p[1]-body[1],p[2]-body[2]);
    const far=[...centre].sort((a,b)=>dist(b)-dist(a)).slice(0,Math.max(5,Math.floor(centre.length*.08)));
    const glyph=avg(far)!;
    return {button:hex(body[0],body[1],body[2]),buttonOutline:hex(edge![0],edge![1],edge![2]),icon:hex(glyph[0],glyph[1],glyph[2])};
  }catch{return null;}
}
