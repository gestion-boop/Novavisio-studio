import type {BarStyle,CustomIcon,Hotspot,StudioProject} from './storage';

export const pointGlyphs={
  pin:{label:'Localisation',path:'M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 0-6 0 3 3 0 0 0 6 0Z'},
  info:{label:'Information',path:'M21 12a9 9 0 1 0-18 0 9 9 0 0 0 18 0ZM12 11v5m0-8h.01'},
  link:{label:'Lien',path:'M10 13.5a4 4 0 0 0 5.7 0l3.5-3.5a4 4 0 0 0-5.7-5.7L12 6m2 4.5a4 4 0 0 0-5.7 0L4.8 14a4 4 0 1 0 5.7 5.7l1.5-1.6'},
  photo:{label:'Photo',path:'M6 4h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3Zm4.5 5a1.5 1.5 0 1 0-3 0 1.5 1.5 0 0 0 3 0ZM3 17l5-4 3 2 4-5 6 6'},
  video:{label:'Vidéo',path:'M5 5h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm9 5 7-4v12l-7-4'},
  key:{label:'Clé',path:'M12.5 8a4.5 4.5 0 1 0-9 0 4.5 4.5 0 0 0 9 0ZM11 11l9 9m-4-4 2-2m-5-1 2-2'},
} as const;
export type PointGlyph=keyof typeof pointGlyphs;
export type PointIconPalette={background:string;ink:string};
export const defaultPointGlyphs:Record<Hotspot['type'],PointGlyph>={navigation:'pin',information:'info',lien:'link',image:'photo',video:'video'};
const fallback:PointIconPalette={background:'#fff9ed',ink:'#254650'};
const validColor=(v:unknown):v is string=>typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v);
export function validPointPalette(value:unknown):value is PointIconPalette{
  return !!value&&typeof value==='object'&&validColor((value as PointIconPalette).background)&&validColor((value as PointIconPalette).ink);
}
export function pointPalette(project:{pointIconPalette?:PointIconPalette;barStyle:BarStyle}):PointIconPalette{
  return validPointPalette(project.pointIconPalette)?project.pointIconPalette:fallback;
}
const rgb=(v:string)=>[1,3,5].map(i=>parseInt(v.slice(i,i+2),16));
function light(v:string){
  return rgb(v).map(i=>i/255).map(i=>i<=.04045?i/12.92:((i+.055)/1.055)**2.4).reduce((s,i,n)=>s+i*[.2126,.7152,.0722][n],0);
}
export function pointContrast(p:PointIconPalette){
  const a=light(p.background),b=light(p.ink);
  return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
}
/** Copie le disque et l'encre visibles, sans reprendre les images de la barre.
 *  Si nécessaire, ajuste seulement la luminosité de l'encre pour rester lisible. */
export function pointPaletteFromBar(bar:Pick<BarStyle,'button'|'icon'>):PointIconPalette|null{
  const p={background:bar.button,ink:bar.icon};
  if(!validPointPalette(p))return null;
  if(pointContrast(p)>=3)return p;
  const target=pointContrast({...p,ink:'#ffffff'})>=pointContrast({...p,ink:'#000000'})?255:0;
  const channels=rgb(p.ink);
  for(let i=1;i<=100;i++){
    const ink='#'+channels.map(v=>Math.round(v+(target-v)*i/100).toString(16).padStart(2,'0')).join('');
    const adjusted={...p,ink};
    if(pointContrast(adjusted)>=3)return adjusted;
  }
  return null;
}
const states=['normal','hover','pressed'] as const;
const generatedId=(glyph:PointGlyph,state:typeof states[number])=>'nv-point-mono-v1-'+glyph+'-'+state;
export function styledPointGlyph(id?:string):PointGlyph|undefined{
  const match=id?.match(/^nv-point-mono-v1-(pin|info|link|photo|video|key)-normal$/);
  return match?.[1] as PointGlyph|undefined;
}
export function pointStateColors(p:PointIconPalette,state:typeof states[number]){
  return state==='normal'?p:{background:p.ink,ink:p.background};
}
function renderSet(glyph:PointGlyph,p:PointIconPalette):CustomIcon[]{
  const canvas=document.createElement('canvas');canvas.width=canvas.height=120;
  const c=canvas.getContext('2d');if(!c)throw Error('Création de l’icône impossible.');
  return states.map(state=>{
    const col=pointStateColors(p,state);
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,120,120);
    c.beginPath();c.arc(60,60,state==='pressed'?52:56,0,Math.PI*2);
    c.fillStyle=col.background;c.fill();c.strokeStyle=col.ink;c.lineWidth=3;c.stroke();
    c.setTransform(3,0,0,3,24,24);c.lineWidth=1.65;c.lineCap='round';c.lineJoin='round';
    c.stroke(new Path2D(pointGlyphs[glyph].path));
    const dataUrl=canvas.toDataURL('image/png');
    return {id:generatedId(glyph,state),name:'Point · '+pointGlyphs[glyph].label+' · '+state,dataUrl};
  });
}
function replaceIcons(current:CustomIcon[],incoming:CustomIcon[]){
  const ids=new Set(incoming.map(i=>i.id));
  const result=[...current.filter(i=>!ids.has(i.id)),...incoming];
  if(result.length>150)throw Error('La bibliothèque est pleine (150 icônes).');
  return result;
}
export function addPointGlyph(project:StudioProject,point:Hotspot,glyph:PointGlyph){
  const [iconId,hoverIconId,pressedIconId]=states.map(s=>generatedId(glyph,s));
  const existing=[iconId,hoverIconId,pressedIconId].every(id=>project.icons.some(i=>i.id===id));
  const icons=existing?project.icons:replaceIcons(project.icons,renderSet(glyph,pointPalette(project)));
  return {point:{...point,iconId,hoverIconId,pressedIconId},icons};
}
export function setPointPalette(project:StudioProject,p:PointIconPalette):StudioProject{
  if(!validPointPalette(p)||pointContrast(p)<3)throw Error('Choisis deux couleurs plus contrastées pour garder les pictos lisibles.');
  const used=(Object.keys(pointGlyphs) as PointGlyph[]).filter(glyph=>states.some(s=>project.icons.some(i=>i.id===generatedId(glyph,s))));
  const replacements=used.flatMap(glyph=>renderSet(glyph,p)).filter(i=>project.icons.some(old=>old.id===i.id));
  return {...project,pointIconPalette:p,icons:replaceIcons(project.icons,replacements)};
}

/** Harmonise aussi les repères standards qui n'ont aucun pictogramme personnalisé.
 * Les sphères, flèches historiques, PDF, incrustations et logos restent intacts. */
export function adoptPointPalette(project:StudioProject,p:PointIconPalette):StudioProject{
  let next=setPointPalette(project,p);
  const scenes=next.scenes.map(scene=>({...scene,hotspots:scene.hotspots.map(point=>{
    if(point.iconId||point.hoverIconId||point.pressedIconId)return point;
    if(point.type!=='lien'&&point.type!=='information'&&
      !((point.type==='image'||point.type==='video')&&point.mediaDisplay==='popup'&&!point.pdf))return point;
    const styled=addPointGlyph(next,point,defaultPointGlyphs[point.type]);
    next={...next,icons:styled.icons};
    return styled.point;
  })}));
  return {...next,scenes};
}
