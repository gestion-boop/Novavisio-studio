import {describe,expect,it} from 'vitest';
import {newProject,validateProject,type Scene} from '../src/storage';
import {markersForScene} from '../src/EditorPanorama';

const img='data:image/jpeg;base64,AAAA';
const scene=(extra:Record<string,unknown>={})=>({id:'a',name:'Salon',dataUrl:img,hotspots:[],...extra}) as unknown as Scene;

describe('bascule Avant / Après',()=>{
  it('valide le mode et les textes du bouton, rejette les valeurs hors limites',()=>{
    const out=validateProject({...newProject(),scenes:[scene({pairMode:'beforeafter',pairToLabel:'Après',pairBackLabel:'Avant'})]});
    expect(out.scenes[0].pairMode).toBe('beforeafter');
    expect(out.scenes[0].pairToLabel).toBe('Après');
    expect(out.scenes[0].pairBackLabel).toBe('Avant');
    expect(()=>validateProject({...newProject(),scenes:[scene({pairMode:'weird'})]})).toThrow();
    expect(()=>validateProject({...newProject(),scenes:[scene({pairToLabel:'x'.repeat(41)})]})).toThrow();
  });
  it('vue Après : aucun marqueur ; vue Avant : les points sont affichés',()=>{
    const s=scene({hotspots:[
      {id:'h1',type:'information',title:'Info',text:'',target:'',yaw:0,pitch:0},
      {id:'h2',type:'navigation',title:'Vers b',text:'',target:'b',yaw:40,pitch:0},
    ]});
    expect(markersForScene(s,[],400,'',true,60,false,false,false).length).toBeGreaterThan(0);
    expect(markersForScene(s,[],400,'',true,60,false,true,true)).toHaveLength(0);
  });
});
