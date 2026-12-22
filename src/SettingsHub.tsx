import {useEffect,useState} from 'react';
import {ChevronDown,ChevronLeft,ChevronRight,MoveUpRight,Search} from 'lucide-react';
import type {HubSection} from './SectionHub';
import {matchesSearch} from './PreparationControls';
import './settingsHub.css';

/**
 * Paramètres de la visite regroupés en 4 familles (étape 3 de la refonte) :
 * un seul domicile par réglage, les 12 sections atteignables, recherche complète.
 * Colonne de gauche : recherche + familles et leurs entrées ; centre : la famille
 * ouverte, section dépliée et sœurs en lignes ouvrables ; l'aperçu en direct
 * (mode large) reste la colonne existante à droite, hors de ce composant.
 */
type Family={key:string;title:string;subtitle:string;keys:string[]};
const FAMILIES:Family[]=[
  {key:'visite',title:'La visite',subtitle:'Langues, agent et panoramas de la visite.',keys:['languages','agent','panoramas']},
  {key:'apparence',title:'Apparence',subtitle:'Ce que le visiteur voit à l’écran, dans toute la visite.',keys:['windows','halo','names','close']},
  {key:'boutons',title:'Boutons et icônes',subtitle:'Le bouton Paramètres et les icônes par défaut des popups.',keys:['button','media-icons']},
  {key:'acces',title:'Accès et options',subtitle:'Utilisateurs, téléchargement des médias et casque VR.',keys:['users','download','vr']},
];
/** Libellés courts affichés dans la navigation (les titres complets restent dans les données et la recherche). */
const LABELS:Record<string,string>={
  languages:'Langues de la visite',agent:'Agent immobilier',panoramas:'Panoramas → Galerie 360°',
  windows:'Animation des fenêtres',halo:'Cadre doré des photos et vidéos',names:'Nom des pièces (en haut)',
  close:'Croix de fermeture',button:'Bouton Paramètres','media-icons':'Icônes des popups par défaut',
  users:'Utilisateurs de la visite',download:'Télécharger les médias',vr:'Casque VR et regard',
};
const KEYWORDS:Record<string,string>={languages:'français anglais espagnol allemand néerlandais italien drapeaux',agent:'immobilier profil',users:'partage invitation équipe',panoramas:'scène ajouter supprimer galerie',windows:'animation durée ouverture fondu popup galerie plan',halo:'contour doré photo vidéo',names:'rectangle pièce titre',close:'croix fermeture couleur icône',button:'glossy pack normal survol pressé taille zoom roue crantée',vr:'casque réalité virtuelle hauteur regard WebXR',download:'zip télécharger photos vidéos médias visiteurs','media-icons':'icônes popups photo vidéo défaut prochaines'};

export function SettingsHub({sections,open,onOpenChange,onSave,compact=false}:{compact?:boolean;sections:HubSection[];open:string|null;onOpenChange:(key:string|null)=>void;onSave?:()=>void}){
  const [query,setQuery]=useState('');
  const [localFamily,setLocalFamily]=useState<string|null>(null);
  const byKey=new Map(sections.map(s=>[s.key,s]));
  // Aucune section ne doit pouvoir disparaître : celles qui ne sont rangées dans
  // aucune famille (c'était le cas de « download » et « media-icons ») tombent
  // dans une famille « Autres réglages » de secours.
  const covered=new Set(FAMILIES.flatMap(f=>f.keys));
  const extra=sections.filter(s=>!covered.has(s.key));
  const families:Family[]=extra.length?[...FAMILIES,{key:'autres',title:'Autres réglages',subtitle:'Réglages complémentaires de la visite.',keys:extra.map(s=>s.key)}]:FAMILIES;
  const familyKeyOf=(key:string)=>families.find(f=>f.keys.includes(key))?.key;
  useEffect(()=>{if(open){const fk=familyKeyOf(open);if(fk)setLocalFamily(fk);}/* eslint-disable-next-line react-hooks/exhaustive-deps */},[open ]);
  const detailFamily=families.find(f=>f.key===(localFamily??'visite'))??families[0];
  const famSections=(f:Family)=>f.keys.map(k=>byKey.get(k)).filter((s):s is HubSection=>!!s);
  const visible=sections.filter(s=>matchesSearch((LABELS[s.key]??s.title)+' '+s.title+' '+(s.hint??'')+' '+(KEYWORDS[s.key]??''),query));
  const openSection=(s:HubSection)=>{if(s.onClick){s.onClick();return;}setLocalFamily(familyKeyOf(s.key)??null);onOpenChange(s.key);};
  const label=(s:HubSection)=>LABELS[s.key]??s.title;
  return <div className={'nv-settings-hub nv-setfam'+(open?' has-open':'')+(compact?' nv-set-compact':'')}>
    <div className="nv-settings-search" role="search"><Search size={18}/><input type="search" aria-label="Rechercher un réglage" placeholder="Rechercher un réglage…" value={query} onChange={e=>{setQuery(e.target.value);onOpenChange(null);}}/></div>
    {query.trim()?<div className="nv-set-results">
      {visible.length?visible.map(s=><button key={s.key} type="button" className="nv-set-result" onClick={()=>{openSection(s);setQuery('');}}>
        <span className="nv-set-entry-icon">{s.icon}</span>
        <span className="nv-set-result-text"><strong>{label(s)}</strong><small>{families.find(f=>f.keys.includes(s.key))?.title??''}{s.hint?' · '+s.hint:''}</small></span>
        {s.onClick?<MoveUpRight size={16}/>:<ChevronRight size={16}/>}</button>)
      :<p className="nv-set-empty">Aucun réglage correspondant.</p>}
    </div>:compact?<div className="nv-set-compact-layout">
      {open&&byKey.get(open)?.content!==undefined?<><button type="button" className="nv-set-back" onClick={()=>onOpenChange(null)}><ChevronLeft size={17}/> Tous les réglages</button><h3>{label(byKey.get(open)!)}</h3><div className="nv-set-section-body nv-hub-detail-body">{byKey.get(open)?.content}</div></>:families.map(f=><section className="nv-set-compact-family" key={f.key}><h3>{f.title}</h3>{famSections(f).map(s=><button type="button" key={s.key} className="nv-set-row" onClick={()=>openSection(s)}><span className="nv-set-row-text"><strong>{label(s)}</strong>{s.hint&&<small>{s.hint}</small>}</span>{s.onClick?<MoveUpRight size={16}/>:<ChevronRight size={16}/>}</button>)}</section>)}
      {onSave&&<button type="button" className="nv-set-save" onClick={onSave}>Enregistrer le brouillon</button>}
    </div>:<div className="nv-set-layout">
      <nav className="nv-set-nav" aria-label="Familles de réglages">
        {families.map(f=>{const isCurrent=f.key===detailFamily.key;return <section key={f.key} className={'nv-set-family'+(isCurrent?' is-current':'')}>
          <button type="button" className="nv-set-family-title" onClick={()=>setLocalFamily(f.key)}>{f.title}</button>
          <div className="nv-set-entries">
            {famSections(f).map(s=><button key={s.key} type="button" className={'nv-set-entry'+(open===s.key?' is-active':'')} aria-current={open===s.key||undefined} onClick={()=>openSection(s)}>
              <span className="nv-set-entry-icon">{s.icon}</span>
              <span className="nv-set-entry-label">{label(s)}</span>
              {s.onClick&&<MoveUpRight size={15} className="nv-set-entry-arrow"/>}
            </button>)}
          </div>
        </section>;})}
      </nav>
      <div className="nv-set-detail">
        {open&&<button type="button" className="nv-set-back" onClick={()=>onOpenChange(null)}><ChevronLeft size={17}/> Tous les réglages</button>}
        <div className="nv-set-detail-head"><h3>{detailFamily.title}</h3><p>{detailFamily.subtitle}</p></div>
        <div className="nv-set-sections">
          {famSections(detailFamily).map(s=>s.onClick
            ?<button key={s.key} type="button" className="nv-set-row" onClick={()=>openSection(s)}>
              <span className="nv-set-row-text"><strong>{label(s)}</strong>{s.hint&&<small>{s.hint}</small>}</span>
              <MoveUpRight size={18}/>
            </button>
            :open===s.key
            ?<div key={s.key} className="nv-set-section">
              <button type="button" className="nv-set-section-head" aria-expanded="true" onClick={()=>onOpenChange(null)}>
                <strong>{label(s)}</strong><ChevronDown size={18}/>
              </button>
              <div className="nv-set-section-body nv-hub-detail-body">{s.content}</div>
            </div>
            :<button key={s.key} type="button" className="nv-set-row" onClick={()=>openSection(s)}>
              <span className="nv-set-row-text"><strong>{label(s)}</strong>{s.hint&&<small>{s.hint}</small>}</span>
              <ChevronRight size={18}/>
            </button>)}
        </div>
        {onSave&&<button type="button" className="nv-set-save" onClick={onSave}>Enregistrer le brouillon</button>}
      </div>
    </div>}
  </div>;
}
