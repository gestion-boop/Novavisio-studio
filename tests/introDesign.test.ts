import {contrastRatio} from '../src/brandKit';
import {describe,expect,it} from 'vitest';
import {INTRO_STYLES,INTRO_ANIMATIONS,DEFAULT_INTRO_DESIGN,validateIntroDesign,nativeIntroActive,introDurationSec,introWelcomeColor,INTRO_LIMITS} from '../src/introDesign';

const ok={...DEFAULT_INTRO_DESIGN,enabled:true,title:'Ariya',subtitle:'Bien-être',styleId:'luxe' as const};
describe('introduction native (logique pure)',()=>{
  it('7 styles, libellés non vides',()=>{
    expect(INTRO_STYLES.length).toBe(7);
    for(const s of INTRO_STYLES) expect(s.label.length).toBeGreaterThan(0);
  });
  it('accepte une introduction valide',()=>{
    expect(validateIntroDesign(ok).title).toBe('Ariya');
  });
  it('conserve les animations historiques et valide les nouvelles entrées',()=>{
    for(const id of ['fade','zoom','slide','iris','curtain','sweep']){
      expect(INTRO_ANIMATIONS.some(animation=>animation.id===id)).toBe(true);
      expect(validateIntroDesign({...ok,animation:id}).animation).toBe(id);
    }
  });
  it('refuse un style, une animation ou une longueur hors limites',()=>{
    expect(()=>validateIntroDesign({...ok,styleId:'inconnu'})).toThrow();
    expect(()=>validateIntroDesign({...ok,animation:'explosion'})).toThrow();
    expect(()=>validateIntroDesign({...ok,title:'x'.repeat(INTRO_LIMITS.title+1)})).toThrow();
  });
  it('valide les cadres de logo et accepte les intros existantes sans cadre explicite',()=>{
    expect(validateIntroDesign(ok).logoShape).toBeUndefined();
    expect(validateIntroDesign({...ok,logoShape:'round',animation:'iris'})).toMatchObject({logoShape:'round',animation:'iris'});
    expect(validateIntroDesign({...ok,logoShape:'square',animation:'sweep'})).toMatchObject({logoShape:'square',animation:'sweep'});
    expect(()=>validateIntroDesign({...ok,logoShape:'triangle'})).toThrow('Forme du logo invalide');
  });
  it('refuse un logo non image ou trop lourd',()=>{
    expect(()=>validateIntroDesign({...ok,logoDataUrl:'data:text/html;base64,AAAA'})).toThrow();
    expect(()=>validateIntroDesign({...ok,logoDataUrl:'data:image/png;base64,'+'A'.repeat(INTRO_LIMITS.logoChars)})).toThrow();
    expect(()=>validateIntroDesign({...ok,logoDataUrl:'data:image/png;base64,iVBORw0KGgo='})).not.toThrow();
  });
  it('accepte le logo distant https détecté par l’analyse du site client',()=>{
    for(const logo of [
      'https://maison.saintcrescent.com/wp-content/uploads/logo.png',
      'https://exemple.fr/logo.JPG?v=2',
      'https://exemple.fr/assets/logo.webp#v1',
    ])expect(validateIntroDesign({...ok,logoDataUrl:logo}).logoDataUrl).toBe(logo);
  });
  it('refuse un logo distant non https, non image ou trop long',()=>{
    for(const logo of [
      'http://exemple.fr/logo.png',
      'https://exemple.fr/logo.svg',
      'https://exemple.fr/page.html',
      'https://exemple.fr/logo.png avec espace',
      'https://exemple.fr/'+'a'.repeat(2048)+'.png',
      'javascript:alert(1)',
    ])expect(()=>validateIntroDesign({...ok,logoDataUrl:logo})).toThrow('Logo d’introduction invalide');
  });
  it('accepte les versions d’intro iris du flux de création et la photo de fond',()=>{
    for(const version of [1,2,3] as const)
      expect(validateIntroDesign({...ok,animation:'iris',version}).version).toBe(version);
    expect(validateIntroDesign({...ok,animation:'iris',version:2,backgroundImageUrl:'https://exemple.fr/salle.jpg'}).backgroundImageUrl)
      .toBe('https://exemple.fr/salle.jpg');
    expect(()=>validateIntroDesign({...ok,version:4 as never})).toThrow('Version d’introduction invalide');
    expect(()=>validateIntroDesign({...ok,version:2,backgroundImageUrl:'http://exemple.fr/salle.jpg'})).toThrow('Photo de fond');
  });
  it('une URL externe existante reste prioritaire',()=>{
    expect(nativeIntroActive({introUrl:'https://intro.exemple.fr/',introDesign:ok})).toBe(false);
    expect(nativeIntroActive({introUrl:'',introDesign:ok})).toBe(true);
    expect(nativeIntroActive({introUrl:'',introDesign:{...ok,enabled:false}})).toBe(false);
    expect(nativeIntroActive({introUrl:''})).toBe(false);
  });
  it('durée bornée : 2 à 60 s, 6 s par défaut',()=>{
    expect(introDurationSec({})).toBe(6);
    expect(introDurationSec({introDuration:1})).toBe(2);
    expect(introDurationSec({introDuration:500})).toBe(60);
    expect(introDurationSec({introDuration:NaN})).toBe(6);
  });
});

it('conserve ou ajuste la teinte du texte d’accueil selon le fond',()=>{
  expect(introWelcomeColor('#224a95','#ffffff')).toBe('#224a95');
  for(const [accent,background] of [['#224a95','#394846'],['#a3ca26','#ffffff'],['#777777','#767676']]){
    expect(contrastRatio(introWelcomeColor(accent,background),background)).toBeGreaterThanOrEqual(4.5);
  }
});
