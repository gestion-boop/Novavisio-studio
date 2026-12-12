import {createPortal} from 'react-dom';
import {useEffect,useRef} from 'react';
import {RefreshCw} from 'lucide-react';
import {XMark} from './XMark';
import {CHANGELOG,formatChangelogDate} from './changelog';
import './changelog.css';

/** Fenêtre « Nouveautés » : journal des changements. Croix en haut, au milieu (règle de toutes les fenêtres). */
export function ChangelogDialog({buildLabel,updateAvailable,busy,onUpdate,onClose}:{buildLabel:string;updateAvailable:boolean;busy:boolean;onUpdate:()=>void;onClose:()=>void}){
  const host=useRef<HTMLElement>(null);
  useEffect(()=>{host.current?.focus({preventScroll:true});},[]);
  return createPortal(<div className="nv-changelog-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}}>
    <section ref={host} tabIndex={-1} className="nv-changelog" role="dialog" aria-modal="true" aria-label="Nouveautés de NovaStudio" onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();onClose();}}}>
      <button type="button" className="nv-gallery-close nv-changelog-close" aria-label="Fermer les nouveautés" onClick={onClose}><XMark/></button>
      <header><h2>Nouveautés de NovaStudio</h2><small>Version actuelle : {buildLabel}</small></header>
      <div className="nv-changelog-body">
        {CHANGELOG.map(entry=><article key={entry.date}>
          <h3>{formatChangelogDate(entry.date)}</h3>
          <ul>{entry.items.map((item,i)=><li key={i}>{item}</li>)}</ul>
        </article>)}
      </div>
      {updateAvailable&&<footer>
        <p>Une nouvelle version est disponible. Enregistre ton travail avec la disquette avant d’actualiser.</p>
        <button type="button" className="is-go" disabled={busy} onClick={onUpdate}><RefreshCw size={16}/> Actualiser maintenant</button>
      </footer>}
    </section>
  </div>,document.fullscreenElement??document.body);
}
