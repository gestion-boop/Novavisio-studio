import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {useEffectiveBarTheme} from './barImageTheme';
import './soundChoiceTheme.css';
import {Volume2,VolumeX} from 'lucide-react';
import type {StudioProject,Scene,BarStyle,SoundChoiceStyle} from './storage';
import {setSound,useVisitorPrefs} from './visitorPrefs';
import {registerVrMusicController,type VrMusicResult} from './vrAudioBridge';

type SoundSide='on'|'off';
function readableInk(bg:string,preferred:string){
  const lum=(c:string)=>{const m=/^#([0-9a-f]{6})$/i.exec(c);if(!m)return null;const n=parseInt(m[1],16);const a=[n>>16&255,n>>8&255,n&255].map(x=>{const v=x/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});return .2126*a[0]+.7152*a[1]+.0722*a[2];};
  const b=lum(bg);if(b===null)return '#111111';
  const ratio=(c:string)=>{const l=lum(c);return l===null?0:(Math.max(b,l)+.05)/(Math.min(b,l)+.05);};
  return ratio(preferred)>=4.5?preferred:ratio('#ffffff')>ratio('#111111')?'#ffffff':'#111111';
}

function SoundGlyph({project,side}:{project:StudioProject;side:SoundSide}){
  const ids=side==='on'
    ?[project.soundOnIconId,project.soundOnHoverIconId,project.soundOnPressedIconId]
    :[project.soundOffIconId,project.soundOffHoverIconId,project.soundOffPressedIconId];
  const sources=ids.map(id=>project.icons?.find(icon=>icon.id===id)?.dataUrl||'');
  const normal=sources[0]||sources[1]||sources[2];
  if(!normal)return side==='on'?<Volume2 size={22}/>:<VolumeX size={22}/>;
  return <span className="nv-sound-glyph" aria-hidden="true">
    <img className="nv-sound-normal" src={normal} alt="" decoding="async"/>
    {sources[1]&&<img className="nv-sound-hover" src={sources[1]} alt=""/>}
    {sources[2]&&<img className="nv-sound-pressed" src={sources[2]} alt=""/>}
  </span>;
}

export function soundChoiceDefaults(theme:BarStyle):SoundChoiceStyle{
  return {sync:true,panelColor:theme.button,panelOutline:theme.buttonOutline,buttonOutline:theme.buttonOutline,iconOutline:theme.buttonOutline,buttonColor:theme.button,buttonInk:readableInk(theme.button,theme.icon),panelInk:readableInk(theme.button,theme.icon),panelWidth:2,buttonWidth:1,iconWidth:1};
}
export function SoundChoiceCard({project,theme,onChoose,preview=false}:{project:StudioProject;theme:BarStyle;onChoose?:(side:SoundSide)=>void;preview?:boolean}){
  const s=project.soundChoiceStyle;
  const custom=s?.sync===false;
  const panel=custom?s.panelColor??theme.button:theme.button;
  const buttonBg=custom?s.buttonColor??theme.button:theme.button;
  const soundTheme={'--nv-sound-bg':buttonBg,'--nv-sound-ink':custom&&s.buttonInk?s.buttonInk:readableInk(buttonBg,theme.icon),'--nv-sound-outline':custom?s.buttonOutline??theme.buttonOutline:theme.buttonOutline,'--nv-sound-panel':panel,'--nv-sound-panel-ink':custom&&s.panelInk?s.panelInk:readableInk(panel,theme.icon),...(custom?{'--nv-sound-panel-outline':s.panelOutline??theme.buttonOutline,'--nv-sound-panel-width':(s.panelWidth??2)+'px','--nv-sound-button-width':(s.buttonWidth??1)+'px','--nv-sound-icon-outline':s.iconOutline??theme.buttonOutline,'--nv-sound-icon-width':(s.iconWidth??1)+'px'}:{})} as CSSProperties;
  return <section className={'nv-sound-choice-dialog nv-sound-themed'+(custom?' nv-sound-custom':'')+(preview?' nv-sound-preview-card':'')} style={soundTheme}>
          <h2>Profitez de la visite immersive</h2>
          <p>Souhaitez-vous découvrir la visite avec de la musique ?</p>
          <div className="nv-sound-choice-actions">
            <button type="button" className="nv-sound-choice-button nv-no-fx" onClick={()=>onChoose?.('on')}>
              <SoundGlyph project={project} side="on"/><span>Avec le son</span>
            </button>
            <button type="button" className="nv-sound-choice-button nv-no-fx" onClick={()=>onChoose?.('off')}>
              <SoundGlyph project={project} side="off"/><span>Sans le son</span>
            </button>
          </div>
  </section>;
}

export function SoundChoiceAppearance({project,theme,onChange}:{project:StudioProject;theme:BarStyle;onChange:(s:SoundChoiceStyle|undefined)=>void}){
  const s={...soundChoiceDefaults(theme),...project.soundChoiceStyle};
  const patch=(p:Partial<SoundChoiceStyle>)=>onChange({...s,...p});
  return <div className="nv-sound-appearance">
    <label className="toggle-row"><input type="checkbox" checked={s.sync} onChange={e=>patch({sync:e.target.checked})}/> Synchroniser avec la barre du visiteur</label>
    <div className="nv-sound-inline-preview"><SoundChoiceCard project={project} theme={theme} preview/></div>
    <small className="hint-inline">Aperçu immédiat · survole ou presse les boutons pour tester les icônes, sans lancer de musique.</small>
    <fieldset disabled={s.sync} className="nv-sound-fields">
      {([['panelColor','Fond de la fenêtre'],['panelInk','Texte de la fenêtre'],['panelOutline','Contour de la fenêtre'],['buttonColor','Fond des boutons'],['buttonInk','Texte des boutons'],['buttonOutline','Contour des boutons'],['iconOutline','Contour des icônes']] as const).map(([key,label])=><label key={key}>{label}<input type="color" value={s[key]} onChange={e=>patch({[key]:e.target.value})}/><small>{s[key]}</small></label>)}
      {([['panelWidth','Épaisseur de la fenêtre'],['buttonWidth','Épaisseur des boutons'],['iconWidth','Épaisseur des icônes']] as const).map(([key,label])=><label key={key}>{label} : {s[key]} px<input type="range" min={0} max={8} step={1} value={s[key]} onChange={e=>patch({[key]:Number(e.target.value)})}/></label>)}
    </fieldset>
    <small className="hint-inline">Les contours ajoutés aux icônes PNG ne recolorent pas les pixels déjà présents dans l’image. Pour retirer un contour intégré, modifie le pack d’icônes.</small>
    <button type="button" className="style-reset" onClick={()=>onChange(undefined)}>Restaurer le thème automatique</button>
  </div>;
}

/** One player throughout the visit. The first sound choice is made by the visitor,
 * after the intro. This also satisfies browser audio autoplay restrictions. */
export function ContinuousMusic({project,scene,paused=false,showToggle=true}:{project:StudioProject;scene:Scene|null;paused?:boolean;showToggle?:boolean}){
  const audio=useRef<HTMLAudioElement>(null);
  const theme=useEffectiveBarTheme(project,project.barStyle);
  // Le choix du son est partagé avec le bouton « Paramètres » (même état).
  const choice=useVisitorPrefs().sound;
  const setChoice=setSound;
  const [playing,setPlaying]=useState(false);
  const [failed,setFailed]=useState(false);
  const track=project.audioTracks?.find(t=>t.id===scene?.musicTrackId);
  const source=track?(track.dataUrl||track.url||''):
    (scene?.audioEnabled===false?'':(scene?.audioDataUrl||scene?.audioUrl||''));
  const volume=Math.max(0,Math.min(100,track?.volume??scene?.audioVolume??50))/100;
  const loop=track?.loop??scene?.audioLoop!==false;

  const volRef=useRef(volume);volRef.current=volume;
  const sourceRef=useRef(source);sourceRef.current=source;
  const pausedRef=useRef(paused);pausedRef.current=paused;
  const fadeRaf=useRef(0);
  /** Fondu rapide du volume (sortie 350 ms, retour 450 ms) : la musique s'efface / revient sans coupure sèche. */
  const fade=(el:HTMLAudioElement,to:number,ms:number,done?:()=>void)=>{
    cancelAnimationFrame(fadeRaf.current);
    const from=el.volume,t0=performance.now();
    const step=(now:number)=>{
      const k=Math.min(1,(now-t0)/ms);
      el.volume=Math.max(0,Math.min(1,from+(to-from)*k));
      if(k<1)fadeRaf.current=requestAnimationFrame(step);else done?.();
    };
    fadeRaf.current=requestAnimationFrame(step);
  };
  useEffect(()=>()=>cancelAnimationFrame(fadeRaf.current),[]);
  useEffect(()=>registerVrMusicController({
    setPlaying(on:boolean):Promise<VrMusicResult>{
      const el=audio.current;
      if(!el)return Promise.resolve('unavailable');
      if(!on){
        cancelAnimationFrame(fadeRaf.current);
        el.pause();setPlaying(false);
        return Promise.resolve('stopped');
      }
      if(!sourceRef.current||!el.getAttribute('src'))return Promise.resolve('no-source');
      if(pausedRef.current)return Promise.resolve('paused');
      // Appel synchrone à play() dans l'événement WebXR de la gâchette.
      // Un effet React différé n'a pas toujours l'autorisation du navigateur Quest.
      cancelAnimationFrame(fadeRaf.current);
      el.volume=volRef.current;
      return el.play().then(()=>{setPlaying(true);setFailed(false);return 'playing' as const;})
        .catch(()=>{setPlaying(false);setFailed(true);return 'blocked' as const;});
    }
  }),[]);

  useEffect(()=>{
    const el=audio.current;if(!el)return;
    el.loop=loop;
    if(!el.paused&&!paused)el.volume=volume;
  },[volume,loop]);

  useEffect(()=>{
    const el=audio.current;if(!el)return;
    if(!source||choice!=='on'){
      cancelAnimationFrame(fadeRaf.current);el.pause();setPlaying(false);return;
    }
    if(paused){
      if(el.paused){setPlaying(false);return;}
      fade(el,0,350,()=>{el.pause();setPlaying(false);});
      return;
    }
    let disposed=false;
    if(el.paused)el.volume=0;
    void el.play().then(()=>{if(!disposed){setPlaying(true);setFailed(false);fade(el,volRef.current,450);}})
      .catch(()=>{if(!disposed){setPlaying(false);setFailed(true);}});
    // Do not stop the same track on navigation; the next effect manages playback.
    return ()=>{disposed=true;};
  },[source,paused,choice]);

  const choose=(next:'on'|'off')=>{
    const el=audio.current;
    setChoice(next);setFailed(false);
    if(next==='off'){el?.pause();setPlaying(false);return;}
    // Called during a real user gesture: invoke play synchronously here,
    // never only in an effect, so browsers grant permission for audio.
    if(el){el.volume=volRef.current;}
    if(el)void el.play().then(()=>{setPlaying(true);setFailed(false);})
      .catch(()=>{setPlaying(false);setFailed(true);});
  };

  return <div className="nv-audio-layer">
    <audio ref={audio} src={source||undefined} preload="auto" playsInline
      onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)}
      onError={()=>{if(source&&choice==='on')setFailed(true);}}/>
    {!!source&&!paused&&choice==='undecided'&&
      <div className="nv-sound-choice-backdrop" role="dialog" aria-modal="true" aria-label="Choisir le son de la visite">
        <SoundChoiceCard project={project} theme={theme} onChoose={choose}/>
      </div>}
    {showToggle&&!!source&&!paused&&choice!=='undecided'&&
      <button type="button" className="nv-audio-toggle"
        aria-label={choice==='on'?'Couper la musique':'Activer la musique'}
        title={choice==='on'?(playing?'Couper la musique':'Démarrer la musique'):'Activer la musique'}
        onClick={()=>choose(choice==='on'?'off':'on')}>
        <SoundGlyph project={project} side={choice}/>
        {failed&&<span className="nv-audio-warning">Réessayer</span>}
      </button>}
  </div>;
}
