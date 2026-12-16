import {SettingsBurger} from './SettingsBurger';
import {settingsBurgerAppearance,settingsFollowBar} from './settingsButton';
import {GENERAL_ICONS} from './generalIconCatalog';
import type {GeneralIconDesign} from './generalIconDesign';
import {useEffectiveBarTheme} from './barImageTheme';
import {useEffect,useRef,useState} from 'react';
import {mountSpherePreview} from './sphereLayer';
import {SPHERE_LOCATOR_YELLOW} from './sphereMotion';
import type {CSSProperties} from 'react';
import type {BottomBarItem,Scene,StudioProject} from './storage';
import {barUsesIconImage} from './storage';
import {BarGlyph} from './EditorPanorama';
import {pick} from './i18n';

/**
 * Aperçu en direct de la grande fenêtre de réglages : vue d'ensemble du panorama (tous les points à leur place)
 * et barre du bas telle que la verra le visiteur. L'élément en cours de modification est entouré en jaune.
 */
export function StudioPreview({project,scene,thumb,selectedBarId,selectedPointId,onSelectBar,onSelectPoint,section,sphereThumb,iconDraft}:{project:StudioProject;scene?:Scene;thumb?:string;selectedBarId?:string;selectedPointId?:string;onSelectBar?:(id:string)=>void;onSelectPoint?:(id:string)=>void;section?:string;sphereThumb?:string;iconDraft?:GeneralIconDesign|null}){
  const bar=project.bottomBar??[];
  const sphereTheme=useEffectiveBarTheme(project,project.barStyle);
  const settingsBar=useEffectiveBarTheme(settingsFollowBar(project)?project:null,project.barStyle,true);
  const night=false;
  const points=(scene?.hotspots??[]).filter(h=>h.type!=='navigation'||true);
  const selectedBar=bar.find(b=>b.id===selectedBarId);
  const selectedPoint=points.find(h=>h.id===selectedPointId);
  const [state,setState]=useState<'normal'|'hover'|'pressed'>('normal');
  const host=useRef<HTMLButtonElement>(null);
  const replay=useRef({id:undefined as string|undefined,time:-Infinity});
  const playSphere=(id=selectedPointId)=>{replay.current={id,time:performance.now()};if(webglError)setSampleRun(n=>n+1);};
  const [webglError,setWebglError]=useState(false);
  const [sampleRun,setSampleRun]=useState(0);
  const data=useRef({size:90,rim:'#9fe3ff',fill:undefined as string|undefined,accent:undefined as string|undefined,glow:7,zoom:25,bounce:0,ripple:0,replayAt:-Infinity,hover:false,pressed:false});
  data.current={size:selectedPoint?.iconSize??90,rim:selectedPoint?.sphereThemeColor?sphereTheme[selectedPoint.sphereThemeColor]:selectedPoint?.sphereRimColor??'#9fe3ff',fill:selectedPoint?.sphereFillColor,accent:selectedPoint?.sphereAccentColor,glow:selectedPoint?.sphereRimIntensity??7,zoom:selectedPoint?.sphereZoom??25,bounce:selectedPoint?.sphereBounce??0,ripple:selectedPoint?.sphereRipple??0,replayAt:-Infinity,hover:state!=='normal',pressed:state==='pressed'};
  const showSphere=section==='spheres'&&!!selectedPoint?.sphere;
  useEffect(()=>{if(!showSphere||!host.current)return;setWebglError(false);try{return mountSpherePreview(host.current,()=>({...data.current,replayAt:replay.current.id===selectedPoint?.id?replay.current.time:-Infinity}),sphereThumb);}catch{setWebglError(true);}},[showSphere,sphereThumb,selectedPoint?.id]);
  // Activer ou ajuster un effet rejoue le test, sans demander un deuxième clic.
  useEffect(()=>{
    if(showSphere&&(data.current.bounce>0||data.current.ripple>0))playSphere(selectedPoint?.id);
  },[showSphere,selectedPoint?.id,selectedPoint?.sphereBounce,selectedPoint?.sphereRipple]);
  const pack=(ids:(string|undefined)[],fallback:string)=>{const id=state==='pressed'?ids[2]??ids[1]??ids[0]:state==='hover'?ids[1]??ids[0]:ids[0];const src=project.icons.find(i=>i.id===id)?.dataUrl;return src?<img src={src} alt="" style={{width:72,height:72,objectFit:'contain'}}/>:<BarGlyph name={fallback}/>;};
  // Grande prévisualisation d'un bouton de la barre : même règle de rendu que la barre réelle
  // (visiteur tour.tsx, mini-barre ci-dessous, SetupBarPreview) — barUsesIconImage décide.
  // Quand la barre dessine les pictogrammes intégrés aux couleurs actuelles, l'image affectée
  // au bouton n'est PAS rendue par la barre : l'aperçu montre donc le pictogramme intégré sur
  // un disque aux couleurs courantes de la barre, et non l'ancien pack encore affecté au bouton
  // (avant : disque bordeaux/or d'un ancien thème alors que la barre affichée était bleu clair).
  // En mode pictogrammes, les trois états partagent les mêmes couleurs, comme chez le visiteur
  // (le survol n'y change que la position, pas les couleurs).
  const barPreview=(item:BottomBarItem)=>{
    if(barUsesIconImage(project.barStyle,item))return pack([item.iconId,item.hoverIconId,item.pressedIconId],item.builtinIcon??'info');
    return <span className="nv-sp-btn" aria-hidden="true" style={{background:project.barStyle.button,color:project.barStyle.icon,borderWidth:project.barStyle.glossyOutlineWidth,borderColor:project.barStyle.buttonOutline,width:72,height:72,flex:'0 0 auto'}}><BarGlyph name={item.builtinIcon??'info'}/></span>;
  };
  const DraftGlyph=GENERAL_ICONS.find(i=>i.label===iconDraft?.motif)?.Glyph;
  const caption=selectedBar?'Bouton « '+pick(selectedBar.title,selectedBar.titleTranslations,'fr')+' » entouré en jaune.'
    :selectedPoint?'Point « '+(selectedPoint.title||selectedPoint.type)+' » entouré en jaune.'
    :'Le bouton ou le point que tu modifies est entouré en jaune.';
  return <section className="nv-studio-preview" aria-label="Aperçu en direct" style={{'--nv-sphere-locator':SPHERE_LOCATOR_YELLOW} as CSSProperties}>
    <h4>Aperçu en direct</h4>
    <div className="nv-sp-pano" style={thumb&&!night?{backgroundImage:'url("'+thumb+'")'}:undefined}>
      {!thumb&&<span className="nv-sp-empty">Aucun panorama affiché</span>}
      {points.map(h=>{
        const x=((h.yaw+Math.PI)/(2*Math.PI))*100,y=((Math.PI/2-h.pitch)/Math.PI)*100;
        return <button type="button" onClick={()=>{onSelectPoint?.(h.id);if(section==='spheres'&&h.sphere)playSphere(h.id);}} aria-label={h.title||h.type} key={h.id} className={'nv-sp-pt'+(h.id===selectedPointId?' is-selected':'')+' is-'+h.type} style={{left:Math.min(97,Math.max(3,x))+'%',top:Math.min(94,Math.max(6,y))+'%'}} title={h.title}>{project.icons.find(i=>i.id===h.iconId)&&<img src={project.icons.find(i=>i.id===h.iconId)!.dataUrl} alt="" style={{width:'100%',height:'100%',objectFit:'contain'}}/>}</button>;
      })}
    </div>
    <div className="nv-sp-screen">
      {section&&<div style={{position:'absolute',inset:'12px 10px 90px',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:10,overflow:'hidden'}}>
        {section==='spheres'?<><strong>Sphère de navigation</strong>{showSphere?<button type="button" ref={host} className="nv-no-fx nv-sp-sphere-sample" aria-label="Tester le rebond et le halo" title="Clique pour rejouer les effets activés" onClick={()=>playSphere()} onPointerEnter={()=>setState('hover')} onPointerLeave={()=>setState('normal')} onPointerDown={()=>setState('pressed')} onPointerUp={()=>setState('hover')} onPointerCancel={()=>setState('normal')} onFocus={()=>setState('hover')} onBlur={()=>setState('normal')} style={{width:'100%',height:200,minHeight:100,flex:'0 1 200px',cursor:'pointer'}}>{webglError&&<span key={sampleRun} aria-hidden="true" className={'nv-sp-sphere-fallback'+(data.current.bounce>0?' has-bounce':'')+(data.current.ripple>0?' has-halo':'')} style={{'--nv-sphere-demo-size':Math.max(40,Math.min(105,data.current.size))+'px','--nv-sphere-demo-rim':data.current.rim} as CSSProperties}/>}</button>:<small>Sélectionne une sphère 3D.</small>}{webglError&&<small>Aperçu simplifié : le rendu 3D est indisponible sur cet appareil.</small>}{selectedPoint&&<small>{selectedPoint.iconSize??90} px · Contour {selectedPoint.sphereRimIntensity??7}%</small>}</>:
        section==='sound'?<><strong>Choix du son</strong><div style={{display:'flex',gap:12}}>{pack([project.soundOnIconId,project.soundOnHoverIconId,project.soundOnPressedIconId],'volume2')}{pack([project.soundOffIconId,project.soundOffHoverIconId,project.soundOffPressedIconId],'volumeX')}</div></>:
        section==='settings'?<><strong>Paramètres</strong>{project.settingsBurger?.enabled?<span style={{width:72,height:72}}><SettingsBurger {...settingsBurgerAppearance(project.settingsBurger,settingsBar)} state={state}/></span>:pack([project.settingsIconId,project.settingsHoverIconId,project.settingsPressedIconId],'settings')}</>:
        section==='close'?<><strong>Croix de fermeture</strong>{pack([project.closeIconId,project.closeIconHoverId,project.closeIconPressedId],'x')}</>:
        section==='general'&&iconDraft&&DraftGlyph?<><strong>{iconDraft.motif}</strong><div className={'nv-general-icon-swatch '+iconDraft.shape+' '+iconDraft.finish+' '+state} style={{backgroundColor:iconDraft.finish==='clear'?'transparent':iconDraft.background,borderWidth:iconDraft.outlineWidth,borderColor:iconDraft.finish==='clear'?'transparent':iconDraft.outline,color:iconDraft.foreground}}><DraftGlyph size={44}/></div></>:
        selectedBar?<><strong>{selectedBar.title}</strong>{barPreview(selectedBar)}</>:
        selectedPoint?<><strong>{selectedPoint.title}</strong>{pack([selectedPoint.iconId,selectedPoint.hoverIconId,selectedPoint.pressedIconId],'info')}</>:<small>Choisis une icône à personnaliser.</small>}
        <div style={{display:'flex',gap:4,flexWrap:'wrap',justifyContent:'center'}}>{(['normal','hover','pressed'] as const).map(k=><button key={k} type="button" aria-pressed={state===k} className={state===k?'primary':'tool'} onClick={()=>{setState(k);if(showSphere&&k==='pressed')playSphere();}}>{k==='normal'?'Normal':k==='hover'?'Survol':'Pressé'}</button>)}</div>
      </div>}
      <div className={"nv-sp-bar"+(project.iconPaletteSource==='project'?" nv-master-bar":"")} style={project.iconPaletteSource==='project'?{borderWidth:project.barStyle.outlineWidth,borderColor:project.barStyle.buttonOutline,'--nv-button-outline':project.barStyle.buttonOutline} as import('react').CSSProperties:undefined} aria-label="Boutons de la barre">
        {bar.length===0&&<span className="nv-sp-empty">Aucun bouton dans la barre</span>}
        {bar.map(item=>{
          const icon=barUsesIconImage(project.barStyle,item)&&project.icons.find(i=>i.id===item.iconId);
          return <button type="button" onClick={()=>onSelectBar?.(item.id)} key={item.id} className={'nv-sp-btn'+(project.iconPaletteSource==='project'?' nv-no-fx':'')+(item.id===selectedBarId?' is-selected':'')} title={pick(item.title,item.titleTranslations,'fr')} style={{background:project.barStyle.button,color:project.barStyle.icon,borderWidth:project.barStyle.glossyOutlineWidth===undefined?undefined:icon?0:project.barStyle.glossyOutlineWidth,borderColor:project.barStyle.buttonOutline,padding:0}}>
            {icon?<img src={icon.dataUrl} alt=""/>:<BarGlyph name={item.builtinIcon??'info'}/>}
          </button>;
        })}
      </div>
    </div>
    <p className="nv-sp-cap">{caption}</p>
  </section>;
}
