# P3 — 12 descripteurs du registre dynamique, en test local uniquement

P2 figé est préservé. 29 actions exécutables du registre (28 candidates au modèle v3 ; 15 en v2 ; arrival-view reste coordonnées explicites locales). Tous les nouveaux descripteurs sont model:false,dynamicModel:true. Les actions entrent par JSON strict, pas par nouvelles expressions de commandes naturelles : sélection locale, consentement, requête minimale, schéma dynamique produit côté serveur, validation, proposition, confirmation, historique et Ctrl+Z. Dans l'éditeur réel, la disquette enregistre localement après application ; aucune publication ni mutation du Cloud.

| Action | Portée | Champ réellement consommé / garde |
|---|---|---|
| bar-width | projet complet | barStyle.width 240..1400 px (largeur fixe, écran responsive) |
| bar-roundness | projet complet | barStyle.roundness 0..60 px |
| bar-presentation | projet complet | pilule blanche / relief boutons / rognage marges; ne remplace ni icône ni référence |
| plan-color | projet complet | planButtonColors état normal/survol/appuyé, fond/encre/contour, effet de contraste réel via planButtonPalette; plan et bouton actif requis |
| point-effect-intensity | point | interactiveEffect.intensity 0..100 %, effet existant |
| point-effect-duration | point | interactiveEffect.duration 1..10 s, effet existant |
| point-effect-color | point | interactiveEffect.color hex, effet existant |
| media-display | point | mediaDisplay, vidéo popup videoOpenFullscreen=true comme l'interface; photo/vidéo locale attachée, inline exige les quatre coins déjà présents; aucun PDF seul, URL distante, géométrie inventée |
| video360-playback | panorama | video360Autoplay / video360Loop / video360Muted (vidéo 360 locale attachée uniquement) |
| video360-volume | panorama | video360Volume 0..100 %, vidéo non muette existante |
| window-animation | projet complet | windowAnimation et windowAnimationMs 200..2000, deux valeurs explicites, fade/soft/slide/rise (aucun flash ni rebond); styles individuels conservés |
| vr-enabled | projet complet | vrEnabled ; disponibilité WebXR dépend matériel/navigateur |

Les champs sont lus dans storage.ts, PreparationControls.tsx, main.tsx, tour.tsx, planButtonTheme.ts, InteractiveEffectsPanel, mediaDisplay.tsx et video360.ts. Projets/espaces séparés : les modifications de scène partagée sont refusées depuis un espace, les paramètres globaux exigent Projet complet. Les actions de médias n'accèdent à aucun fichier externe et ne modifient pas les URLs/données d'origine.

Différés volontairement :
- Hauteur directe de la barre : vraie hauteur calculée depuis les boutons + marge, l'UI ajuste tous les boutons proportionnellement. Réutiliser withBarSize dans un futur descripteur, pas un patch hauteur trompeur.
- Musique générale : ContinuousMusic privilégie piste audioTracks attachée (volume/boucle appartiennent à cette piste, potentiellement partagée par plusieurs panoramas). Ne pas prétendre modifier un panorama sans affecter l'autre : proposer descripteurs distincts piste globale et audio local historique après choix explicite.
- Langues : changements impactent la disponibilité des traductions et validation. Pas de traduction ni suppression automatique ; prochain lot avec prévisualisation des textes.
- Cadrage d'incrustation absent, WebXR matériel, géométrie caméra, médias distants : pas d'invention ni validation fictive. Les réglages vidéo/sphère restent prioritaires selon les règles actuelles, navigateur peut bloquer autoplay sonore.

Catalogue généré depuis les descripteurs, version SHA-256, aucune modification du workflow n8n pour ajouter ces familles. Schéma strict v2 inchangé, flag v3 absent en live : capacités P3 non disponibles actuellement en langage naturel via n8n. Déploiement P3, test fournisseur réel et intégration Cloud ne sont pas autorisés et n'ont pas été réalisés.
