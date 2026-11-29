import type {Scene,StudioProject} from './storage';
import {barUsesIconImage} from './storage';
import {BarGlyph} from './EditorPanorama';
import {pick} from './i18n';

/**
 * Aperçu en direct de la grande fenêtre de réglages : vue d'ensemble du panorama (tous les points à leur place)
 * et barre du bas telle que la verra le visiteur. L'élément en cours de modification est entouré en jaune.
 */
export function StudioPreview({project,scene,thumb,selectedBarId,selectedPointId,onSelectBar,onSelectPoint}:{project:StudioProject;scene?:Scene;thumb?:string;selectedBarId?:string;selectedPointId?:string;onSelectBar?:(id:string)=>void;onSelectPoint?:(id:string)=>void}){
  const bar=project.bottomBar??[];
  const night=false;
  const points=(scene?.hotspots??[]).filter(h=>h.type!=='navigation'||true);
  const selectedBar=bar.find(b=>b.id===selectedBarId);
  const selectedPoint=points.find(h=>h.id===selectedPointId);
  const caption=selectedBar?'Bouton « '+pick(selectedBar.title,selectedBar.titleTranslations,'fr')+' » entouré en jaune.'
    :selectedPoint?'Point « '+(selectedPoint.title||selectedPoint.type)+' » entouré en jaune.'
    :'Le bouton ou le point que tu modifies est entouré en jaune.';
  return <section className="nv-studio-preview" aria-label="Aperçu en direct">
    <h4>Aperçu en direct</h4>
    <div className="nv-sp-pano" style={thumb&&!night?{backgroundImage:'url("'+thumb+'")'}:undefined}>
      {!thumb&&<span className="nv-sp-empty">Aucun panorama affiché</span>}
      {points.map(h=>{
        const x=((h.yaw+Math.PI)/(2*Math.PI))*100,y=((Math.PI/2-h.pitch)/Math.PI)*100;
        return <button type="button" onClick={()=>onSelectPoint?.(h.id)} aria-label={h.title||h.type} key={h.id} className={'nv-sp-pt'+(h.id===selectedPointId?' is-selected':'')+' is-'+h.type} style={{left:Math.min(97,Math.max(3,x))+'%',top:Math.min(94,Math.max(6,y))+'%'}} title={h.title}>{project.icons.find(i=>i.id===h.iconId)&&<img src={project.icons.find(i=>i.id===h.iconId)!.dataUrl} alt="" style={{width:'100%',height:'100%',objectFit:'contain'}}/>}</button>;
      })}
    </div>
    <div className="nv-sp-screen">
      <div className="nv-sp-bar" aria-label="Boutons de la barre">
        {bar.length===0&&<span className="nv-sp-empty">Aucun bouton dans la barre</span>}
        {bar.map(item=>{
          const icon=barUsesIconImage(project.barStyle,item)&&project.icons.find(i=>i.id===item.iconId);
          return <button type="button" onClick={()=>onSelectBar?.(item.id)} key={item.id} className={'nv-sp-btn'+(item.id===selectedBarId?' is-selected':'')} title={pick(item.title,item.titleTranslations,'fr')} style={{background:project.barStyle.button,color:project.barStyle.icon,borderColor:project.barStyle.buttonOutline,padding:0}}>
            {icon?<img src={icon.dataUrl} alt=""/>:<BarGlyph name={item.builtinIcon??'info'}/>}
          </button>;
        })}
      </div>
    </div>
    <p className="nv-sp-cap">{caption}</p>
  </section>;
}
