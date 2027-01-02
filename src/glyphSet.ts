import {Home,Info,CalendarDays,MapPin,Phone,Globe,ArrowRight,Menu,Star,Utensils,Images,LayoutGrid,Camera,Video,Map as MapIcon,Rotate3d,Volume2,VolumeX,Settings as SettingsIcon,Wrench} from 'lucide-react';

/** Pictogrammes utilisés par la barre, les flèches et les boutons de la visite.
 *  UN SEUL endroit pour ajouter une icône : une ligne ici (pictogramme en traits, sans couleur propre) suffit —
 *  elle apparaît dans « Icône de base » et prend seule les couleurs des deux barres (Pilule et Classique). */
export const glyphs = {home:Home,info:Info,calendar:CalendarDays,map:MapPin,phone:Phone,web:Globe,arrow:ArrowRight,menu:Menu,star:Star,utensils:Utensils,images:Images,grid:LayoutGrid,camera:Camera,video:Video,plan:MapIcon,panorama:Rotate3d,soundOn:Volume2,soundOff:VolumeX,settings:SettingsIcon,wrench:Wrench};

/** Nom affiché dans le menu « Icône de base » (la clé technique reste celle de `glyphs`). */
export const GLYPH_LABELS:Record<keyof typeof glyphs,string>={home:'accueil',info:'info',calendar:'calendrier',map:'localisation',phone:'téléphone',web:'site web',arrow:'flèche',menu:'menu',star:'étoile',utensils:'restaurant',images:'photos',grid:'grille',camera:'appareil photo',video:'vidéo',plan:'carte',panorama:'panorama',soundOn:'son activé',soundOff:'son coupé',settings:'paramètres',wrench:'clé'};
