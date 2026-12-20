import type {ReactNode} from 'react';
import type {Hotspot,Scene,StudioProject} from './storage';
import './pointsPanel.css';

/**
 * Panneau fusionné « Points » (maquette validée par Sylvain le 2026-12-20).
 *
 * Un seul panneau remplace, pour le module Points, l'éclatement actuel :
 * à gauche les tuiles de création et LA liste unique des points du panorama
 * (recherche + filtre), au centre le point sélectionné avec tout au même
 * endroit en un seul défilement sans onglets (l'inspecteur existant, reçu en
 * slot), à droite la vue d'arrivée (points de navigation) et la carte d'infos
 * du point. L'aperçu en direct existant (StudioPreview, rendu par main.tsx à
 * côté de ce panneau) montre le point sélectionné entouré en jaune.
 *
 * Ce composant ne contient AUCUNE logique métier nouvelle : les tuiles de
 * création, la liste, l'éditeur du point et la carte « Vue d'arrivée » sont
 * les blocs existants de main.tsx, reçus en propriétés (slots) et donc câblés
 * sur les mêmes états et handlers. Les anciens écrans restent atteignables
 * via « Écrans séparés » (voir main.tsx).
 */
export function PointsPanel({project,active,selected,creationTiles,pointsList,pointEditor,rightColumn,onSaveProject}:{
  project:StudioProject;
  active:Scene;
  selected:Hotspot|null;
  /** Tuiles de création existantes (5 types + Auto guidé) — bloc JSX de main.tsx. */
  creationTiles:ReactNode;
  /** Liste unique des points du panorama (recherche, filtre, actions) — bloc JSX de main.tsx. */
  pointsList:ReactNode;
  /** Inspecteur existant du point sélectionné, en un seul défilement sans onglets — bloc JSX de main.tsx. */
  pointEditor:ReactNode;
  /** Colonne de droite : carte « Vue d'arrivée » (navigation) + carte d'infos du point — bloc JSX de main.tsx. */
  rightColumn:ReactNode;
  onSaveProject:()=>void;
}){
  return <div className="nv-pfused">
    <div className="section-title">POINTS <span className="counter">{active.hotspots.length}</span></div>
    <p className="hint">Un seul panneau pour les points de « {active.name} » : crée un point, clique-le dans la liste, tout se règle ici. L’aperçu en direct reste visible à droite, le point modifié y est entouré en jaune.</p>
    <div className="nv-pfused-grid">
      <div className="nv-pfused-left">
        <section className="nv-pfused-card">
          <h4>Créer un point</h4>
          {creationTiles}
        </section>
        <section className="nv-pfused-card">
          <h4>Points de ce panorama <small>{active.hotspots.length} point{active.hotspots.length>1?'s':''}</small></h4>
          {pointsList}
        </section>
      </div>
      <div className="nv-pfused-center">
        {selected?<>
          <section className="nv-pfused-card nv-pfused-editorcard">
            {pointEditor}
          </section>
          <button type="button" className="nv-pfused-save" onClick={onSaveProject}>Enregistrer le point</button>
          <p className="nv-pfused-note">Destination, icône, sphère, effets, position : tout est dans ce panneau. Projet « {project.name} ».</p>
        </>:<section className="nv-pfused-card">
          <h4>Aucun point sélectionné</h4>
          <p className="hint">Clique un point dans la liste de gauche — ou directement dans le panorama — pour régler ici sa destination, son icône, sa sphère et ses effets. Pour en créer un, choisis un type ci-dessus puis clique dans le panorama.</p>
        </section>}
      </div>
      {selected&&<div className="nv-pfused-right">
        {rightColumn}
      </div>}
    </div>
  </div>;
}
