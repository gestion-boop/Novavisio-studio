import {describe,expect,it} from 'vitest';
import {collectProjectMedia,extensionFor,safeFileName} from '../src/mediaDownload';
import type {StudioProject} from '../src/storage';

const hs=(o:Record<string,unknown>)=>({id:'x'+Math.random(),title:'',text:'',target:'',yaw:0,pitch:0,...o});
const project=(scenes:unknown[],extra:Record<string,unknown>={})=>({version:1,name:'Will’s Hôtel',scenes,bottomBar:[],icons:[],...extra}) as unknown as StudioProject;

describe('téléchargement des photos et vidéos',()=>{
  it('nettoie les noms de fichiers (accents, caractères interdits)',()=>{
    expect(safeFileName('Réception : l’accueil / 2')).toBe('Reception l accueil 2');
    expect(safeFileName('///')).toBe('media');
  });
  it('choisit l’extension d’après le type du fichier',()=>{
    expect(extensionFor('data:image/png;base64,AAA','photo')).toBe('png');
    expect(extensionFor('data:video/webm;base64,AAA','video')).toBe('webm');
    expect(extensionFor('https://x.fr/a/b/photo.JPEG?v=2','photo')).toBe('jpg');
    expect(extensionFor('https://x.fr/video','video')).toBe('mp4');
  });
  it('liste photos et vidéos du projet, sans doublon, panoramas seulement si demandé',()=>{
    const img='data:image/jpeg;base64,AAAA',vid='data:video/mp4;base64,BBBB';
    const p=project([{id:'s1',name:'Accueil',dataUrl:'data:image/jpeg;base64,PANO',hotspots:[
      hs({type:'image',title:'Tablette',imageDataUrl:img}),hs({type:'image',title:'Copie',imageDataUrl:img}),
      hs({type:'video',title:'Présentation',videoDataUrl:vid}),hs({type:'navigation',title:'Flèche'}),
      hs({type:'video',title:'Externe',videoUrl:'https://exemple.fr/v.mp4'})]}]);
    const m=collectProjectMedia(p);
    expect(m.map(e=>e.kind+':'+e.name)).toEqual(['photo:Tablette','video:Présentation','video:Externe']);
    expect(collectProjectMedia(p,{panoramas:true}).some(e=>e.kind==='panorama')).toBe(true);
  });
  it('ignore les sources non autorisées',()=>{
    const p=project([{id:'s1',name:'A',dataUrl:'',hotspots:[hs({type:'image',title:'X',imageDataUrl:'javascript:alert(1)'})]}]);
    expect(collectProjectMedia(p)).toEqual([]);
  });
});
