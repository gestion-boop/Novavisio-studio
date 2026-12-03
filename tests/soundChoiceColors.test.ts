import {describe,expect,it} from 'vitest';
import {validateSoundChoiceStyle} from '../src/storage';

describe('couleurs de la fenêtre de choix du son',()=>{
  it('accepte les nouvelles couleurs (fond et texte des boutons, texte de la fenêtre)',()=>{
    const s=validateSoundChoiceStyle({sync:false,buttonColor:'#00aa55',buttonInk:'#ffffff',panelInk:'#ffee00'});
    expect(s?.buttonColor).toBe('#00aa55');expect(s?.panelInk).toBe('#ffee00');
  });
  it('refuse une couleur mal formée',()=>{
    expect(()=>validateSoundChoiceStyle({sync:false,buttonInk:'rouge'})).toThrow();
    expect(()=>validateSoundChoiceStyle({sync:false,panelInk:'#fff'})).toThrow();
  });
  it('un ancien réglage (sans les nouvelles couleurs) reste valide',()=>{
    expect(validateSoundChoiceStyle({sync:true,panelColor:'#112233'})).toEqual({sync:true,panelColor:'#112233'});
  });
});
