import {updateBarStyle,type BarStyle,type StudioProject} from './storage';
import {paletteFromLogo} from './svgIcons';
import {readableOn} from './brandKit';
import {cloudConfigured,supabase} from './cloud';

/** Propositions de couleurs pour le skin de la barre, calculées à partir du logo (ou, à défaut, d'une photo) de l'établissement. */
const toRgb=(hex:string):[number,number,number]=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)) as [number,number,number];
const toHex=(rgb:number[])=>'#'+rgb.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');
const mix=(a:string,b:string,t:number)=>{const [x,y]=[toRgb(a),toRgb(b)];return toHex(x.map((v,i)=>v*(1-t)+y[i]*t));};
const readable=readableOn;

export type SkinProposal={name:string;style:Pick<BarStyle,'background'|'outline'|'button'|'buttonOutline'|'icon'>};
export const applyLogoBarPalette=(style:BarStyle,palette:SkinProposal['style']):BarStyle=>
  updateBarStyle(style,{...palette,logoPalette:true,useBarGlyphs:true});
/**
 * Applique une palette logo à TOUT le projet : les boutons qui ont un
 * pictogramme intégré repassent en pictogrammes recolorés aux couleurs du
 * logo — c'est ici, au moment de l'application, que `useCustomIcon` leur est
 * retiré (même geste que `recolorBarIcons` pour un changement de couleurs).
 * Les images affectées restent en place (rien n'est supprimé) et les boutons
 * sans pictogramme intégré gardent leur image. Un pack appliqué explicitement
 * à un bouton APRÈS la palette repose `useCustomIcon` et s'affiche donc
 * immédiatement, partout (voir `barUsesIconImage`).
 */
export const applyLogoBarPaletteToProject=(project:StudioProject,palette:SkinProposal['style']):StudioProject=>({
  ...project,
  barStyle:applyLogoBarPalette(project.barStyle,palette),
  bottomBar:project.bottomBar.map(item=>item.builtinIcon&&item.useCustomIcon?{...item,useCustomIcon:false}:item),
});
export const matchesLogoBarPalette=(style:BarStyle,palette:SkinProposal['style']):boolean=>
  style.logoPalette===true&&(['background','outline','button','buttonOutline','icon'] as const).every(k=>style[k].toLowerCase()===palette[k].toLowerCase());

export function proposalsFrom(primary:string,accent:string):SkinProposal[]{
  const dark=(c:string,t:number)=>mix(c,'#000000',t),light=(c:string,t:number)=>mix(c,'#ffffff',t);
  return [
    {name:'Couleur du logo',style:{background:light(primary,.9),outline:light(primary,.5),button:primary,buttonOutline:dark(primary,.3),icon:readable(primary)}},
    {name:'Accent du logo',style:{background:light(accent,.9),outline:light(accent,.5),button:accent,buttonOutline:dark(accent,.3),icon:readable(accent)}},
    {name:'Sombre élégant',style:{background:mix('#14181d',primary,.16),outline:accent,button:dark(primary,.25),buttonOutline:accent,icon:readable(dark(primary,.25))}},
    {name:'Clair et sobre',style:{background:'#f4f1ea',outline:light(primary,.55),button:primary,buttonOutline:accent,icon:readable(primary)}}
  ];
}
/** Télécharge l'image par le serveur NovaStudio (le site d'origine n'autorise généralement pas la lecture de ses pixels). */
async function viaProxy(url:string):Promise<string>{
  if(!cloudConfigured)throw Error('Cloud non configuré');
  const {data}=await supabase().auth.getSession();
  const token=data.session?.access_token;
  if(!token)throw Error('Connexion Cloud requise');
  const response=await fetch('/api/novagen-image?url='+encodeURIComponent(url),{headers:{authorization:'Bearer '+token},cache:'no-store'});
  if(!response.ok)throw Error('Image inaccessible');
  return URL.createObjectURL(await response.blob());
}
export async function proposalsFromImages(urls:string[]):Promise<SkinProposal[]>{
  for(const url of urls){
    let local='';
    const own=/^(data|blob):/.test(url);   // logo importé depuis l'ordinateur : déjà lisible, pas besoin du serveur
    try{
      local=own?url:await viaProxy(url);
      const {primary,accent}=await paletteFromLogo(local);
      return proposalsFrom(primary,accent);
    }catch{/* on essaie l'image suivante */}
    finally{if(local&&!own)URL.revokeObjectURL(local);}
  }
  throw Error('Aucune couleur détectable : le logo et les photos ne sont pas lisibles.');
}

/** Style de la barre du bas déduit du logo : couleur dominante pour les boutons, tons clairs pour le fond, pictogramme lisible. `null` si le logo n'a pas de couleur exploitable (noir et blanc, illisible…). */
export async function barStyleFromLogo(logo?:string):Promise<SkinProposal['style']|null>{
  if(!logo)return null;
  try{return (await proposalsFromImages([logo]))[0].style;}catch{return null;}
}

/** Palettes standard proposées quand le logo n'est pas lisible. */
export const PRESET_PROPOSALS:SkinProposal[]=[
  {name:'Camping',style:{background:'#f0e9d8',outline:'#91816b',button:'#536e28',buttonOutline:'#859652',icon:'#fff4cf'}},
  {name:'Océan',style:{background:'#e0eff3',outline:'#6591a5',button:'#176a91',buttonOutline:'#62a4bc',icon:'#ffffff'}},
  {name:'Graphite',style:{background:'#28333d',outline:'#718692',button:'#15212b',buttonOutline:'#546b7a',icon:'#ffffff'}},
  {name:'NovaTour',style:{background:'#ffffff',outline:'#305090',button:'#305090',buttonOutline:'#224a95',icon:'#ffffff'}}
];
