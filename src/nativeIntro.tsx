import {useEffect,useRef,useState} from 'react';
import './nativeIntro.css';
import {INTRO_DEFAULT_COLORS,introWelcomeColor,type IntroDesign} from './introDesign';
import {readableOn} from './brandKit';
import {trimIcon} from './iconFit';
import {IntroIris} from './introIris';

/**
 * Introduction native : texte, logo, style et animation. Durée stricte, bouton « Découvrir » pour passer tout de suite.
 * Aucun réseau : seul le logo (déjà dans le projet) est affiché. Respecte le mouvement réduit.
 */
export function NativeIntro({design,cover,durationSec,onDone}:{
  design:IntroDesign;cover?:string;durationSec:number;onDone:()=>void;
}){
  const intro=useRef<HTMLDivElement>(null);
  const roundLogo=design.logoShape==='round'?design.logoDataUrl:undefined;
  const [trimmed,setTrimmed]=useState<{original:string;src:string}>();
  useEffect(()=>{
    if(!roundLogo)return;
    let active=true;
    void trimIcon(roundLogo,true).then(src=>{if(active)setTrimmed({original:roundLogo,src});});
    return ()=>{active=false;};
  },[roundLogo]);
  const circleFitted=!!roundLogo&&trimmed?.original===roundLogo&&trimmed.src!==roundLogo;
  const logo=circleFitted?trimmed.src:design.logoDataUrl;
  useEffect(()=>{
    const ms=Math.max(2,Math.min(60,durationSec))*1000;
    const fade=Math.min(350,ms/4);
    const a=window.setTimeout(()=>{intro.current?.classList.add('is-ending');},ms-fade);
    const b=window.setTimeout(onDone,ms);
    return ()=>{window.clearTimeout(a);window.clearTimeout(b);};
  },[durationSec,onDone]);
  const staged=design.animation==='iris'||design.animation==='curtain'||design.animation==='sweep';
  // Versions du flux de création : 1 badge rond et 3 éditoriale s'arrêtent sur
  // l'interface révélée (fond crème) ; 2 photo plein écran voilée.
  const version=design.version;
  const coverImage=version===2?(design.backgroundImageUrl||cover):version?undefined:cover;
  const hasCover=staged&&!!coverImage;
  const background=version===1||version===3?'#f3ead9':design.backgroundColor??INTRO_DEFAULT_COLORS.background;
  const accent=design.buttonColor??INTRO_DEFAULT_COLORS.button;
  const text=hasCover?'#fff':readableOn(background);
  const welcome=design.welcomeColor??introWelcomeColor(accent,hasCover?'#394846':background);
  return <div ref={intro} className={'nv-native-intro is-'+design.styleId+' is-anim-'+design.animation+(staged?' nv-ni-staged':'')+(hasCover?' nv-ni-has-cover':'')+(version?' nv-ni-version-'+version:'')} role="dialog" aria-label="Introduction de la visite"
    style={{'--ni-bg':background,'--ni-accent':accent,'--ni-text':version&&!hasCover?'#3d2c1e':text} as React.CSSProperties}>
    {design.animation==='iris'&&<IntroIris/>}
    {hasCover&&<div className="nv-ni-cover" aria-hidden="true"><img src={coverImage} alt=""/></div>}
    {logo&&<img className={'nv-ni-logo nv-ni-logo-'+(design.logoShape??'original')+(circleFitted?' nv-ni-logo-fitted':'')} src={logo} alt=""/>}
    <div className="nv-ni-copy">
      {design.title&&<h1 className="nv-ni-title">{design.title}</h1>}
      {design.subtitle&&<p className="nv-ni-sub" style={{color:welcome}}>{design.subtitle}</p>}
      <button type="button" className="nv-ni-button" style={{color:readableOn(accent)}} onClick={onDone}>{design.buttonLabel||'Découvrir'}</button>
    </div>
    {version&&<p className="nv-ni-signature">Visite immersive by <strong>NovaVisio</strong></p>}
  </div>;
}
