import {describe,expect,it} from 'vitest';
import {isCloudMediaRef,newProject,validateProject,type Hotspot,type Scene,type StudioProject} from '../src/storage';
import {downloadSnapshotMedia,mediaSlots,missingCloudMedia} from '../src/cloud';

/**
 * Un seul fichier mort du Cloud ne doit plus bloquer tout un projet
 * (constat réel du 2026-12-14 : Will's Hotel, vidéo .mp4 irrécupérable,
 * ouverture interrompue à 98/99 médias). L'emplacement du média manquant
 * conserve sa référence `nvmedia:` d'origine : l'élément reste présent,
 * marqué, remplaçable — et l'enregistrement ne tente pas de le ré-envoyer.
 */
const DEAD_VIDEO='nvmedia:uid-1/projet-1/cb5b862d965a8d62d20b.mp4';
const DEAD_PANO='nvmedia:uid-1/projet-1/0123456789abcdef0123456789abcdef.jpg';
const GOOD_PANO='data:image/jpeg;base64,/9j/4AAQSkZJRg==';

const videoPoint=(dataUrl:string):Hotspot=>({id:'h-video',type:'video',title:'Vidéo de la chambre',text:'',target:'',yaw:0.4,pitch:0,videoDataUrl:dataUrl});
const scene=(patch:Partial<Scene>):Scene=>({id:'s1',name:'Accueil',dataUrl:GOOD_PANO,hotspots:[],...patch});
const project=(patch:Partial<StudioProject>):StudioProject=>({...newProject(),name:'Will’s Hotel (test)',...patch});

describe('références Cloud `nvmedia:`',()=>{
  it('reconnaît une référence bien formée (uid/projet/fichier)',()=>{
    expect(isCloudMediaRef(DEAD_VIDEO)).toBe(true);
    expect(isCloudMediaRef('nvmedia:uid-1/projet-1/hash.web4096.jpg')).toBe(true);
  });
  it('refuse les URL, les schémas et les formes libres',()=>{
    for(const bad of ['nvmedia:','nvmedia:avec espace.mp4','https://exemple.fr/x.mp4','javascript:alert(1)','data:video/mp4;base64,AAAA','',undefined,null,42])
      expect(isCloudMediaRef(bad)).toBe(false);
  });
});

describe('validateProject tolère un média Cloud manquant',()=>{
  it('point vidéo dont le fichier est mort : le projet reste valide et le point est conservé',()=>{
    const p=project({scenes:[scene({hotspots:[videoPoint(DEAD_VIDEO)]})]});
    const out=validateProject(p);
    expect(out.scenes).toHaveLength(1);
    expect(out.scenes[0].hotspots).toHaveLength(1);
    expect(out.scenes[0].hotspots[0].videoDataUrl).toBe(DEAD_VIDEO);
  });
  it('panorama lui-même manquant : la scène reste présente avec sa référence',()=>{
    const out=validateProject(project({scenes:[scene({dataUrl:DEAD_PANO})]}));
    expect(out.scenes[0].dataUrl).toBe(DEAD_PANO);
  });
  it('PDF de point et vidéo de bibliothèque en référence : acceptés',()=>{
    const p=project({
      scenes:[scene({hotspots:[{id:'h-pdf',type:'image',title:'Doc',text:'',target:'',yaw:0,pitch:0,pdf:{name:'Brochure',data:DEAD_VIDEO.replace('.mp4','.pdf')}}]})],
      mediaLibrary:[{id:'m1',kind:'video',name:'Vidéo morte',url:'',provider:'local',data:DEAD_VIDEO}],
      floorPlan:{imageDataUrl:DEAD_PANO,name:'Plan',points:[]},
    });
    const out=validateProject(p);
    expect(out.scenes[0].hotspots[0].pdf?.data).toContain('.pdf');
    expect(out.mediaLibrary?.[0].data).toBe(DEAD_VIDEO);
  });
  it('continue de refuser une valeur qui n’est ni un média intégré ni une référence Cloud',()=>{
    expect(()=>validateProject(project({scenes:[scene({dataUrl:'https://exemple.fr/pano.jpg'})]}))).toThrow();
    expect(()=>validateProject(project({scenes:[scene({hotspots:[videoPoint('nvmedia:avec espace.mp4')]})]}))).toThrow();
  });
});

describe('downloadSnapshotMedia : un échec n’interrompt plus le chargement',()=>{
  const refs=['nvmedia:u/p/a.jpg','nvmedia:u/p/b.mp4','nvmedia:u/p/c.jpg'];
  it('les autres médias arrivent, le manquant est listé, la progression va au bout',async()=>{
    const seen:Array<{done?:number;total?:number}>= [];
    const {downloaded,missing}=await downloadSnapshotMedia(refs,async ref=>{
      if(ref===refs[1])throw new Error('Failed to fetch');
      return 'data:ok:'+ref;
    },(_m,c)=>{if(c)seen.push(c);});
    expect(downloaded.size).toBe(2);
    expect(downloaded.get(refs[0])).toBe('data:ok:'+refs[0]);
    expect(missing).toEqual([refs[1]]);
    expect(seen.at(-1)).toEqual({done:3,total:3});
  });
  it('tous les médias en échec : aucun rejet, tout est listé manquant',async()=>{
    const {downloaded,missing}=await downloadSnapshotMedia(refs,async()=>{throw new Error('Failed to fetch');},()=>{});
    expect(downloaded.size).toBe(0);
    expect(missing).toEqual(refs);
  });
  it('aucun échec : rien de manquant',async()=>{
    const {downloaded,missing}=await downloadSnapshotMedia(refs,async ref=>'data:ok:'+ref,()=>{});
    expect(downloaded.size).toBe(3);
    expect(missing).toEqual([]);
  });
});

describe('missingCloudMedia : repérage pour l’alerte et le marquage',()=>{
  it('liste les fichiers manquants par nom, avec leur nature, sans doublon',()=>{
    const p=project({scenes:[
      scene({hotspots:[videoPoint(DEAD_VIDEO)]}),
      {...scene({}),id:'s2',name:'Chambre',video360DataUrl:DEAD_VIDEO,kind:'video360'},
    ]});
    const missing=missingCloudMedia(p);
    expect(missing).toHaveLength(1);
    expect(missing[0].fileName).toBe('cb5b862d965a8d62d20b.mp4');
    expect(missing[0].kind).toBe('video');
    expect(missing[0].ref).toBe(DEAD_VIDEO);
  });
  it('ignore les médias intégrés et repère un panorama manquant',()=>{
    const p=project({scenes:[scene({}),scene({id:'s2',name:'Suite',dataUrl:DEAD_PANO})]});
    const missing=missingCloudMedia(p);
    expect(missing).toHaveLength(1);
    expect(missing[0].kind).toBe('panorama');
  });
  it('projet sain : aucun manquant',()=>{
    expect(missingCloudMedia(project({scenes:[scene({})]}))).toEqual([]);
  });
});

describe('enregistrement : le média absent n’est ni bloquant ni ré-envoyé',()=>{
  it('l’emplacement en référence Cloud ne fait pas partie des médias à envoyer (seuls les `data:` le sont)',()=>{
    const p=validateProject(project({scenes:[scene({hotspots:[videoPoint(DEAD_VIDEO)]})]}));
    const toUpload=mediaSlots(p).filter(s=>s.get()?.startsWith('data:'));
    // Le panorama intégré serait envoyé ; la vidéo morte ne l’est pas, et son
    // emplacement garde la référence d’origine dans le projet enregistré.
    expect(toUpload.some(s=>s.get()===DEAD_VIDEO)).toBe(false);
    const videoSlot=mediaSlots(p).find(s=>s.get()===DEAD_VIDEO);
    expect(videoSlot?.kind).toBe('video');
  });
});
