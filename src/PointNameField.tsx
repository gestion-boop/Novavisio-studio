import {useEffect,useRef,useState} from 'react';
import {Edit3,MoreVertical,Copy} from 'lucide-react';
import './pointNameField.css';

/** Champ « Nom du point » + bouton à droite ouvrant un menu contextuel (pour l'instant : appliquer ce nom à tous les points du projet). */
export function PointNameField({value,total,placeholder,onChange,onApplyAll}:{value:string;total:number;placeholder?:string;onChange:(title:string)=>void;onApplyAll:()=>void}){
  const [open,setOpen]=useState(false);
  const box=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(!open)return;
    const away=(e:MouseEvent)=>{if(!box.current?.contains(e.target as Node))setOpen(false);};
    const esc=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.stopPropagation();setOpen(false);}};
    document.addEventListener('mousedown',away);document.addEventListener('keydown',esc,true);
    return()=>{document.removeEventListener('mousedown',away);document.removeEventListener('keydown',esc,true);};
  },[open]);
  const name=value.trim();
  const apply=()=>{
    setOpen(false);
    if(!name)return;
    if(window.confirm('Donner le nom « '+name+' » aux '+total+' point'+(total>1?'s':'')+' du projet ? (Annulable avec le bouton Annuler.)'))onApplyAll();
  };
  return <div className="nv-context-rename nv-point-name" ref={box}>
    <span><Edit3 size={15}/> Nom du point</span>
    <div className="nv-point-name-row">
      <input value={value} placeholder={placeholder} onChange={e=>onChange(e.target.value)}/>
      <button type="button" className="nv-point-name-menu-btn" aria-haspopup="menu" aria-expanded={open} aria-label="Options du nom du point" title="Options du nom" onClick={()=>setOpen(o=>!o)}><MoreVertical size={18}/></button>
      {open&&<div className="nv-point-name-menu" role="menu">
        <button type="button" role="menuitem" disabled={!name} onClick={apply}><Copy size={15}/> Appliquer à tous les points du projet</button>
      </div>}
    </div>
  </div>;
}
