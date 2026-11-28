import {describe,it,expect} from 'vitest';
import {validateProject,newProject,uid} from '../src/storage';

describe('icône absente de la bibliothèque',()=>{
  it('ne bloque plus l’ouverture : le bouton reprend son pictogramme intégré',()=>{
    const p=newProject();
    const bar=[{...p.bottomBar[0],iconId:'absente',hoverIconId:'absente-2',pressedIconId:'absente-3',useCustomIcon:true},...p.bottomBar.slice(1)];
    const out=validateProject({...p,bottomBar:bar});
    expect(out.bottomBar[0].iconId).toBeUndefined();
    expect(out.bottomBar[0].hoverIconId).toBeUndefined();
    expect(out.bottomBar[0].pressedIconId).toBeUndefined();
    expect(out.bottomBar[0].useCustomIcon).toBe(false);
    expect(out.bottomBar[0].title).toBe(p.bottomBar[0].title);
  });
  it('répare aussi les points d’une scène',()=>{
    const p=newProject();
    const hotspot={id:uid(),type:'information' as const,title:'Point',text:'',target:'',yaw:0,pitch:0,url:'',iconId:'absente'} as never;
    const scene={id:uid(),name:'Salle',dataUrl:'data:image/jpeg;base64,AAAA',hotspots:[hotspot]};
    const out=validateProject({...p,scenes:[scene]});
    expect((out.scenes[0].hotspots[0] as {iconId?:string}).iconId).toBeUndefined();
  });
  it('garde les icônes qui existent',()=>{
    const p=newProject();
    const out=validateProject(p);
    expect(out.bottomBar.length).toBe(p.bottomBar.length);
  });
});
