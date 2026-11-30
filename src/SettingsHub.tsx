import {useState,type CSSProperties} from 'react';
import {ChevronLeft,Search} from 'lucide-react';
import type {HubSection} from './SectionHub';
import {matchesSearch} from './PreparationControls';
export function SettingsHub({sections,open,onOpenChange}:{sections:HubSection[];open:string|null;onOpenChange:(key:string|null)=>void}){
  const [query,setQuery]=useState('');
  const current=sections.find(s=>s.key===open);
  const groups=[{title:'Visite et accès',keys:['languages','agent','users','panoramas']},{title:'Apparence et interactions',keys:['windows','halo','names','close','button']},{title:'Réalité virtuelle',keys:['vr']}];
  const keywords:Record<string,string>={languages:'français anglais espagnol allemand néerlandais italien drapeaux',agent:'immobilier profil',users:'partage invitation équipe',panoramas:'scène ajouter supprimer',windows:'animation durée ouverture fondu popup galerie plan',halo:'contour doré photo vidéo',names:'rectangle pièce titre',close:'croix fermeture couleur icône',button:'glossy pack normal survol pressé taille zoom roue crantée',vr:'casque réalité virtuelle hauteur regard WebXR'};
  const visible=sections.filter(s=>matchesSearch(s.title+' '+(s.hint??'')+' '+(keywords[s.key]??''),query));
  return <div className="nv-settings-hub">
    <div className="nv-settings-search" role="search"><Search size={18}/><input type="search" aria-label="Rechercher un réglage" placeholder="Rechercher un réglage…" value={query} onChange={e=>{setQuery(e.target.value);onOpenChange(null);}}/></div>
    {current?<div className="nv-hub-detail"><div className="nv-hub-detail-head"><button type="button" className="nv-hub-back" onClick={()=>onOpenChange(null)}><ChevronLeft size={18}/> Retour</button><strong>{current.title}</strong></div><div className="nv-hub-detail-body">{current.content}</div></div>:<>
    {groups.map(g=>{const items=visible.filter(s=>g.keys.includes(s.key));return items.length?<section key={g.title}><h3 className="nv-settings-family-label">{g.title}</h3><div className="nv-hub-tiles">{items.map(s=><button key={s.key} type="button" className="nv-app-tile nv-hub-tile" style={{'--tile-tone':s.tone} as CSSProperties} onClick={()=>onOpenChange(s.key)}><span className="nv-app-tile-icon">{s.icon}</span><span className="nv-app-tile-label">{s.title}</span><small className="nv-hub-hint">{s.hint}</small></button>)}</div></section>:null;})}
    {!visible.length&&<p>Aucun réglage correspondant.</p>}</>}
  </div>;
}
