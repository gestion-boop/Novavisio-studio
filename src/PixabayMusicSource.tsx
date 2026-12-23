import {ExternalLink,Music} from 'lucide-react';
import './pixabayMusicSource.css';

/** External catalogue only: no embed, automated download or project data transfer. */
export function PixabayMusicSource(){
  return (
    <div className="nv-pixabay-music-source">
      <a className="nv-pixabay-music-search" href="https://pixabay.com/fr/music/" target="_blank" rel="noopener noreferrer">
        <Music size={19} aria-hidden="true"/>
        <span>Rechercher une musique sur Pixabay</span>
        <ExternalLink size={14} aria-hidden="true"/>
      </a>
      <p>Écoute et télécharge la piste MP3 sur Pixabay, puis importe le fichier ici. NovaStudio reste ouvert dans cet onglet.</p>
      <p className="nv-pixabay-music-license">Vérifie les conditions de la piste et conserve son certificat, s’il est disponible. Ne redistribue pas le MP3 seul. <a href="https://pixabay.com/service/license-summary/" target="_blank" rel="noopener noreferrer">Licence Pixabay</a></p>
    </div>
  );
}
