/** Règles métier statiques validées ; ni exemple client ni donnée dynamique. Ne confèrent aucune autorisation. */
export const NOVAAI_DOMAIN_RULES={
  "version": "2026-12-23.2",
  "language": "fr",
  "scopePriority": [
    "sécurité et périmètre autorisé (non négociables)",
    "instruction explicite actuelle dans le périmètre",
    "réglages et décisions validés du projet/espace",
    "préférences générales"
  ],
  "rules": [
    {
      "id": "SEC-01",
      "scope": "global",
      "status": "obligatoire",
      "title": "Périmètre et publication",
      "text": "Modifier le brouillon local demandé, sans jamais republier, actualiser un lien stable, écraser un HTML déjà généré ni supprimer une visite. Toute éventuelle publication exige un parcours séparé explicite ; NovaAI ne possède aucune action de publication.",
      "topics": [],
      "actionKinds": [],
      "modelHint": "Brouillon local seulement ; aucune publication, suppression, actualisation de lien ni écrasement HTML."
    },
    {
      "id": "SEC-02",
      "scope": "global",
      "status": "obligatoire",
      "title": "Isolation",
      "text": "Chaque projet, espace, société et variante de visite conserve ses médias et décisions propres. Si une scène est partagée entre espaces, un changement commun nécessite Projet complet ; ne pas assimiler un espace à une copie autonome. Chaque espace publié a son lien distinct.",
      "topics": [],
      "actionKinds": [],
      "modelHint": "Respecte projet/espace/société ; projet complet requis pour les réglages communs ou une scène partagée."
    },
    {
      "id": "SEC-03",
      "scope": "global",
      "status": "obligatoire",
      "title": "Cible",
      "text": "Résoudre dans l'éditeur ouvert : projet, espace, panorama, point. Ne jamais agir sur un projet ou une version périmés. Si une cible est ambiguë demander une précision avec deux ou trois candidats locaux. Ne jamais inventer un identifiant.",
      "topics": [],
      "actionKinds": [],
      "modelHint": "Cible symbolique explicite, résolue localement ; si ambiguë ou absente, ne devine pas."
    },
    {
      "id": "SEC-04",
      "scope": "global",
      "status": "obligatoire",
      "title": "Confidentialité",
      "text": "Ne transmettre aucun panorama, plan, photo, nom client, coordonnées, données de dossiers, clé, URL signée ou historique brut aux fournisseurs IA. Le modèle reçoit la demande nécessaire et le catalogue/contraintes génériques ; résolution des cibles et historique en local. Pas de secrets en navigateur/URL/console.",
      "topics": [],
      "actionKinds": [],
      "modelHint": "Aucun média, nom client, coordonnées, identifiant, secret ou historique ; demande seule et catalogue statique."
    },
    {
      "id": "SEC-05",
      "scope": "global",
      "status": "obligatoire",
      "title": "Contrôle",
      "text": "Actions typées, validation stricte, aperçu avant/après, annulation atomique ; un plan calculé sur un instantané ne s'applique pas si celui-ci change. Si action non supportée, l'indiquer et l'inscrire à la liste locale des capacités manquantes, jamais simuler une réussite.",
      "topics": [],
      "actionKinds": [],
      "modelHint": "Proposition typée et vérifiée, confirmer puis undo possible ; hors catalogue ou ambigu : aucune action."
    },
    {
      "id": "IA-01",
      "scope": "global",
      "status": "préférence",
      "title": "Orchestration",
      "text": "Nova pilote, centralise les demandes et les décisions. Claude pour audit technique complexe ; Muse pour conception visuelle ou avis UX. Ne pas solliciter les trois à chaque commande ; local d'abord, un modèle adapté si besoin, avis supplémentaires seulement utiles ou demandés.",
      "topics": [
        "assistant",
        "avis",
        "audit",
        "intelligence artificielle",
        "muse",
        "claude"
      ],
      "actionKinds": [],
      "modelHint": "Local d’abord ; Nova propose, Claude/Muse uniquement utiles ou demandés."
    },
    {
      "id": "IA-02",
      "scope": "global",
      "status": "préférence",
      "title": "Mémoire métier",
      "text": "Réutiliser les décisions validées pour la cible concernée. Le journal de session conserve seulement événements, types d’action et portées, sans demande brute, valeurs, noms ni identifiants client. Les réglages de la visite restent dans le brouillon ; ne pas donner une préférence ponctuelle comme règle universelle.",
      "topics": [
        "memoire",
        "historique",
        "regles metier",
        "decision"
      ],
      "actionKinds": [],
      "modelHint": "Décisions récentes dans leur scope ; journal catégoriel local seulement, aucune demande brute."
    },
    {
      "id": "UX-01",
      "scope": "global",
      "status": "préférence",
      "title": "Édition directe",
      "text": "L'utilisateur veut agir directement en aperçu comme en édition : sélection d'un élément = inspecteur contextuel ; clic simple sur sphère en aperçu = navigation, pas mode édition. Pas d'aller-retour ni perte du panorama/cadrage en changeant de mode.",
      "topics": [
        "edition",
        "apercu",
        "inspecteur",
        "clic"
      ],
      "actionKinds": [],
      "modelHint": "Clic sphère en aperçu navigue ; édition et aperçu gardent scène/cadrage, inspecteur contextuel."
    },
    {
      "id": "UX-02",
      "scope": "global",
      "status": "préférence",
      "title": "Interface éditoriale",
      "text": "Barre de commandes en bas, dans une vague blanche à liseré bleu NovaTour sans rectangle extérieur ; ajouter, naviguer, info, photo, vidéo, lien, vue cible, réglages, partager et modes appareils accessibles. Panneau de réglages contextuel, discret. Pas de doublons.",
      "topics": [
        "interface",
        "vague",
        "dock",
        "outil",
        "panneau"
      ],
      "actionKinds": [],
      "modelHint": "Barre d’édition en vague blanche bord bleu, outils en bas ; pas de doublon ni fond extérieur."
    },
    {
      "id": "UX-03",
      "scope": "global",
      "status": "préférence",
      "title": "Parité visuelle",
      "text": "L'aperçu doit correspondre au lecteur public sur ordinateur/mobile/tablette, tout en préservant la continuité d'édition ; modifications des couleurs, effets et logos visibles en direct, sans recharger inutilement.",
      "topics": [
        "apercu",
        "responsive",
        "mobile",
        "tablette",
        "rendu"
      ],
      "actionKinds": [],
      "modelHint": "Édition, aperçu et rendu public cohérents ; vérifier PC/mobile/tablette et effet visible."
    },
    {
      "id": "UX-04",
      "scope": "global",
      "status": "préférence",
      "title": "Graphisme",
      "text": "Charte premium, claire et cohérente, pictogrammes monochromes dans l’éditeur (bleus/turquoise selon charte NovaTour), pas de marron arbitraire. Couleurs des boutons, picto, cadre et survol héritent du thème du projet. Respecter logos et contrastes. Animations douces, sans flash ni rebond violent.",
      "topics": [
        "charte",
        "palette",
        "couleur",
        "design",
        "style",
        "pictogramme",
        "survol",
        "marron"
      ],
      "actionKinds": [
        "bar-palette",
        "bar-presentation",
        "point-palette",
        "plan-color",
        "point-effect-color"
      ],
      "modelHint": "Hérite de la charte du projet, monochrome/contraste, pas de marron arbitraire ni flash."
    },
    {
      "id": "UX-05",
      "scope": "global",
      "status": "préférence",
      "title": "Panneaux",
      "text": "Croix aplatie, nette, centrée en haut par défaut ; position configurable. Couleur de la fermeture homogène partout, contraste suffisant. Les liens et médias en popup interne lorsque possible, plein écran responsive, garde du bouton fermer accessible.",
      "topics": [
        "croix",
        "fermeture",
        "popup",
        "plein ecran"
      ],
      "actionKinds": [
        "close-color",
        "media-display"
      ],
      "modelHint": "Croix centrée/contrastée et popup interne responsive ; position configurable si supportée."
    },
    {
      "id": "UX-06",
      "scope": "global",
      "status": "préférence",
      "title": "Plan",
      "text": "Bouton Plan centré en haut comme préférence générale, couleurs cohérentes avec la barre et réglables. Plan ouvert couvre les autres commandes ; une fenêtre d’information au premier plan recouvre le Plan. Points de plan en forme d’œil cliquable, destination vérifiée.",
      "topics": [
        "plan",
        "oeil",
        "etage"
      ],
      "actionKinds": [
        "center-plan",
        "plan-color",
        "plan-shortcuts"
      ],
      "modelHint": "Plan centré de préférence ; bouton/couleurs propres ; plan couvre commandes, fenêtres au-dessus, œils cliquables."
    },
    {
      "id": "UX-07",
      "scope": "global",
      "status": "préférence",
      "title": "Langues",
      "text": "Un seul drapeau visible, FR par défaut ; autres langues déroulées verticalement au clic, en haut à droite. FR/EN/ES/DE usuelles pour l'accueil ; langues adaptables par projet, pas imposer quatre partout.",
      "topics": [
        "langue",
        "drapeau",
        "traduction"
      ],
      "actionKinds": [],
      "modelHint": "FR par défaut, un drapeau et menu vertical ; langues par projet, traductions relues."
    },
    {
      "id": "PANO-01",
      "scope": "global",
      "status": "préférence",
      "title": "Panoramas et poids",
      "text": "Compresser les panoramas avant intégration sans déformer le 2:1 équirectangulaire, conserver originaux séparément, vignettes basse résolution chargées rapidement et médias lourds à la demande.",
      "topics": [
        "compression",
        "poids",
        "leger",
        "vignette",
        "optimise"
      ],
      "actionKinds": [],
      "modelHint": "Pano équirectangulaire 2:1, compression sans déformation, originaux conservés, vignettes légères."
    },
    {
      "id": "PANO-02",
      "scope": "global",
      "status": "préférence",
      "title": "Gestion des panoramas",
      "text": "Vignettes claires, nom visible dans l'éditeur, prévisualisation 360° et aperçu de destination avant navigation. Remplacement conserve les points et réglages; sélectionner plusieurs fichiers en une fois. Glisser-déposer pour accélérer ordre et placement utile.",
      "topics": [
        "panorama",
        "vignette",
        "glisser",
        "destination",
        "remplacer",
        "import"
      ],
      "actionKinds": [],
      "modelHint": "Aperçu de destination, remplacement conserve points/réglages ; multi-import local et glisser-déposer."
    },
    {
      "id": "PANO-03",
      "scope": "scope",
      "status": "préférence",
      "title": "Accueil",
      "text": "L’accueil est un réglage par espace, distinct de l’ordre des fichiers et de l’entrée des flèches entre espaces. Tester l’orientation enregistrée. Ne pas changer les autres espaces et ne pas republier automatiquement.",
      "topics": [
        "accueil",
        "entree",
        "depart",
        "etoile"
      ],
      "actionKinds": [],
      "modelHint": "Accueil par espace distinct de l’ordre des scènes et des entrées de flèches."
    },
    {
      "id": "PANO-04",
      "scope": "scope",
      "status": "préférence",
      "title": "Cadrage réel",
      "text": "Enregistrement vue cible et vue d'arrivée accessibles depuis aperçu et édition. Cadrages de départs/destinations indépendants, conservés quand on revient, même après sauvegarde. Ne pas confondre vue par défaut d'un panorama avec orientation propre à une flèche.",
      "topics": [
        "vue cible",
        "vue arrivee",
        "vue d arrivee",
        "cadrage",
        "orientation",
        "yaw",
        "pitch"
      ],
      "actionKinds": [
        "arrival-view"
      ],
      "modelHint": "Vue cible du lien distincte de l’arrivée du panorama ; coordonnées réelles ou validation, jamais inventées."
    },
    {
      "id": "PANO-05",
      "scope": "scope",
      "status": "préférence",
      "title": "Noms",
      "text": "Noms en haut = bandeau/rectangle nom de la pièce; noms sous sphère = destination d'un point. Ce sont deux réglages indépendants. Masquer un affichage ne renomme ni ne supprime le panorama.",
      "topics": [
        "bandeau",
        "rectangle",
        "nom",
        "titre",
        "sous",
        "renomme"
      ],
      "actionKinds": [
        "room-names",
        "sphere-labels",
        "scene-name"
      ],
      "modelHint": "Bandeau en haut ≠ noms sous sphères ≠ renommage ≠ affichage casque. Ne supprime aucune scène."
    },
    {
      "id": "PANO-06",
      "scope": "scope",
      "status": "préférence",
      "title": "Avant/après jour/nuit",
      "text": "Avant/après et jour/nuit : sélectionner les deux panoramas déjà intégrés au même projet ; vues et cadrages indépendants. Avant/jour conserve les sphères normales ; après peut masquer les sphères selon le réglage pour une vue sans obstruction. Respecter les choix de la visite et ne jamais ressusciter une sphère supprimée.",
      "topics": [
        "avant apres",
        "avant-apres",
        "jour nuit",
        "jour-nuit",
        "comparaison"
      ],
      "actionKinds": [],
      "modelHint": "Comparer deux panos du projet, vues indépendantes ; sphères d’avant/jour conservées, après selon réglage."
    },
    {
      "id": "MEDIA-01",
      "scope": "scope",
      "status": "préférence",
      "title": "Médiathèque",
      "text": "Médias du projet/space seulement, pas les imports d'un autre projet. Sélection multi-images, vidéo MOV prise en charge (conversion compatible lecteur si nécessaire), sauvegarde durable des références (ne pas perdre vidéos à la réouverture). Aucun déplacement non demandé.",
      "topics": [
        "media",
        "photo",
        "video",
        "mov",
        "bibliotheque",
        "import"
      ],
      "actionKinds": [],
      "modelHint": "Médiathèque isolée, multi-sélection, références durables, MOV compatible ; aucun média d’un autre projet."
    },
    {
      "id": "MEDIA-02",
      "scope": "scope",
      "status": "préférence",
      "title": "Points et style",
      "text": "Choisir l'icône directement dans l'inspecteur, aperçu du bouton et animation (halo, effet, relief) en direct; retouche photo dans zone distincte. Harmoniser picto avec fond de barre, inversion au survol si thème prévoit, ne pas recolorer logo/sphère importés automatiquement.",
      "topics": [
        "halo",
        "effet",
        "picto",
        "icone",
        "retouche",
        "contraste",
        "surbrillance"
      ],
      "actionKinds": [
        "point-effect",
        "point-effect-color",
        "point-effect-duration",
        "point-effect-intensity",
        "scene-grade"
      ],
      "modelHint": "Effet bouton distinct de retouche photo ; préserver logos/sphères et afficher l’effet en aperçu."
    },
    {
      "id": "MEDIA-03",
      "scope": "scope",
      "status": "préférence",
      "title": "Incrustations",
      "text": "Photos/vidéos et liens peuvent s'afficher dans une fenêtre ou en perspective sur un cadre réel ; respecter géométrie et conserver l'orientation. Aucun modèle 3D supplémentaire requis à ce stade. Une suppression de personnes d'un pano vise une retouche locale sans distorsion, vérifier raccord et traces.",
      "topics": [
        "incrustation",
        "cadre",
        "perspective",
        "popup",
        "retouche personne"
      ],
      "actionKinds": [
        "media-display"
      ],
      "modelHint": "Incrustation seulement avec géométrie enregistrée ; popup interne, aucun cadrage ni fichier inventé."
    },
    {
      "id": "SPACE-01",
      "scope": "scope",
      "status": "préférence",
      "title": "Duplication et partage",
      "text": "Un espace a son lien distinct. Une duplication doit rester indépendante pour les réglages différents. Une visite promotionnelle et un livret d’accueil peuvent décrire le même lieu mais avoir un périmètre et des informations différents ; aucune instruction privée dans un accès public.",
      "topics": [
        "espace",
        "livret",
        "duplication",
        "partage",
        "public",
        "lien"
      ],
      "actionKinds": [],
      "modelHint": "Chaque espace a contenu/lien distinct ; promotion et accueil séparés ; aucune information privée en public."
    },
    {
      "id": "SPACE-02",
      "scope": "scope",
      "status": "préférence",
      "title": "Galerie par espace",
      "text": "Cliquer sur un espace affiche uniquement ses panoramas; vignettes centrées; fond et survol conformes à l'identité de CET espace, photos visibles, pas de prix ni boutons inutiles quand demandé.",
      "topics": [
        "galerie",
        "vignette",
        "espace",
        "survol"
      ],
      "actionKinds": [],
      "modelHint": "Galerie filtre strictement l’espace ; vignettes centrées, fond/survol de sa charte."
    },
    {
      "id": "GIR-01",
      "scope": "global",
      "status": "obligatoire",
      "title": "Import Giraffe",
      "text": "API officielle en lecture seule. Ne jamais exposer clé. Séparer sociétés et rattacher projet NovaStudio ↔ mandat Giraffe après validation explicite. Liaisons provisoires à vérifier, pas de pose inventée comme définitive.",
      "topics": [
        "giraffe",
        "import",
        "recupere"
      ],
      "actionKinds": [],
      "modelHint": "Source autorisée lue seule ; clé jamais exposée ; aucune connexion déduite comme certaine."
    },
    {
      "id": "GIR-02",
      "scope": "global",
      "status": "préférence",
      "title": "Performance",
      "text": "Mesurer temps d'inventaire, transfert, compression et import séparément. Préférer des médias déjà traités s'ils sont réellement plus légers et de qualité adéquate. Une photo et un plan ne sont pas un panorama ; intégrer photo à média et plans au plan par étage, sans doublons de format.",
      "topics": [
        "giraffe",
        "poids",
        "plan",
        "photo",
        "compression",
        "transfert"
      ],
      "actionKinds": [],
      "modelHint": "Mesurer inventaire/transfert/compression/import séparément ; photo et plan par étage, pas doublon de format."
    },
    {
      "id": "REL-01",
      "scope": "global",
      "status": "obligatoire",
      "title": "Validation",
      "text": "TEST avant main (sauf demande explicite isolée); contrôler régressions et données, puis publier code uniquement après validation. Les fichiers HTML et visites publiées déjà présents doivent rester intacts.",
      "topics": [
        "deploiement",
        "publie",
        "main",
        "production",
        "html"
      ],
      "actionKinds": [],
      "modelHint": "TEST isolé, code seulement après validation ; jamais écraser ni repasser les visites déjà produites."
    },
    {
      "id": "REL-02",
      "scope": "global",
      "status": "préférence",
      "title": "Tests",
      "text": "Vérifier en vrai navigateur, au minimum PC puis mobile/tablette, aperçu/édition, ouverture des liens, sauvegarde et relecture, isolation de deux espaces, conformité de la charte ; annoncer résultat vérifié, pas une estimation comme un fait.",
      "topics": [
        "test",
        "mobile",
        "controle",
        "verifie",
        "responsive"
      ],
      "actionKinds": [],
      "modelHint": "Vérifie navigateur, modes/appareils, sauvegarde et séparation ; ne prétends pas avoir testé."
    },
    {
      "id": "COST-01",
      "scope": "global",
      "status": "obligatoire",
      "title": "Coût",
      "text": "Pas de dépense supplémentaire ni hausse de plafond sans autorisation. Commande locale sans appel modèle ; appels externes authentifiés et limités. Les limites en mémoire d’instance ne garantissent pas un plafond financier durable ; ne pas annoncer un quota non vérifié.",
      "topics": [
        "quota",
        "prix",
        "cout",
        "credit"
      ],
      "actionKinds": [],
      "modelHint": "Aucune hausse de dépense/plafond sans accord ; limites par instance non garanties durables."
    },
    {
      "id": "NAV-01",
      "scope": "scope",
      "status": "obligatoire",
      "title": "Sphères et réalité spatiale",
      "text": "Créer des sphères pour faciliter toute la visite seulement sur les panoramas visibles du périmètre explicite. Les connexions issues d’un ordre/import sont provisoires tant que la géométrie n’est pas validée. Ne pas présenter une liaison, hauteur ou orientation inventée comme correcte. Préserver les sphères et destinations existantes.",
      "topics": [
        "sphere",
        "navigation",
        "liaison",
        "parcours",
        "connecte"
      ],
      "actionKinds": [
        "navigation-draft"
      ],
      "modelHint": "Sphères : périmètre explicite, visible seulement ; préserver liens existants ; liaisons et cadrages non vérifiés = provisoires."
    },
    {
      "id": "NAV-02",
      "scope": "scope",
      "status": "obligatoire",
      "title": "Qualité du graphe",
      "text": "Éviter doublon, auto-liaison et destination exclue. Vérifier parcours aller/retour, accès et cohérence des espaces ; ne pas créer de raccourci vers une pièce privée. Une sphère provisoire doit être revue avant export.",
      "topics": [
        "sphere",
        "navigation",
        "graphe",
        "liaison",
        "aller retour",
        "parcours"
      ],
      "actionKinds": [
        "navigation-draft"
      ],
      "modelHint": "Contrôler aller/retour, doublons, auto-liaisons, exclusions, espaces. Sphères provisoires à vérifier avant export."
    },
    {
      "id": "NAV-03",
      "scope": "scope",
      "status": "préférence",
      "title": "Style des sphères",
      "text": "Réutiliser le style de la dernière sphère pertinente de la visite, taille, couleur et picto, sans toucher aux autres visites. Ne pas confondre sphères et points information. Prévisualiser destination et conserver position/cadrage réellement enregistrés.",
      "topics": [
        "sphere",
        "point navigation",
        "fleche",
        "hauteur",
        "style sphere"
      ],
      "actionKinds": [
        "navigation-draft",
        "sphere-labels"
      ],
      "modelHint": "Sphère = navigation ; style dernière sphère du projet si disponible, pas point info, ne copie pas de visite sœur."
    },
    {
      "id": "UX-08",
      "scope": "global",
      "status": "préférence",
      "title": "Paramètres visiteur / éditeur",
      "text": "Masquer le bouton Paramètres du visiteur n’efface ni menu technique ni inspecteur d’édition. Ne pas confondre réglages, Plan, partage ou nom du panorama. Si commun à la visite, Projet complet.",
      "topics": [
        "parametre",
        "reglage",
        "bas a droite",
        "bouton visiteur"
      ],
      "actionKinds": [
        "settings-button"
      ],
      "modelHint": "Bouton Paramètres visiteur ≠ réglages éditeur ≠ Plan. Projet complet pour ce réglage global."
    },
    {
      "id": "UX-09",
      "scope": "global",
      "status": "obligatoire",
      "title": "Session propriétaire",
      "text": "Connexion normale du compte NovaStudio en TEST, sans code privé additionnel. Accès propriétaire vérifié, aucune donnée ou clé transmise à un autre modèle. L’absence de compte valide ne doit pas ouvrir une API publique.",
      "topics": [
        "connexion",
        "session",
        "compte",
        "code prive"
      ],
      "actionKinds": [],
      "modelHint": "Session propriétaire vérifiée, aucun code privé additionnel ni accès public aux coûts/API."
    },
    {
      "id": "DES-01",
      "scope": "scope",
      "status": "préférence",
      "title": "Identité graphique",
      "text": "Respecter la charte, proportions et authenticité du logo fourni. Fonds et survols dérivés de la palette propre au projet ; ne pas imposer les couleurs d’un autre lieu. L’éditeur utilise une palette cohérente sans doublon.",
      "topics": [
        "logo",
        "charte",
        "couleur",
        "palette",
        "fond",
        "survol"
      ],
      "actionKinds": [
        "bar-palette",
        "point-palette",
        "plan-color"
      ],
      "modelHint": "Charte de CETTE visite, logo intact, pas de palette copiée depuis un autre projet."
    },
    {
      "id": "DES-02",
      "scope": "scope",
      "status": "préférence",
      "title": "Dimensions et transitions",
      "text": "Barre visiteur distincte de vague éditeur ; largeur responsive, arrondi et relief ajustables. Les boutons restent lisibles. Fondu ou déplacement doux, sans flash, pas de rebond violent. Animation fenêtres distincte de transition panoramas.",
      "topics": [
        "barre",
        "largeur",
        "arrondi",
        "pilule",
        "relief",
        "fenetre",
        "transition",
        "fondu"
      ],
      "actionKinds": [
        "bar-width",
        "bar-roundness",
        "bar-presentation",
        "window-animation",
        "transition"
      ],
      "modelHint": "Vague éditeur ≠ barre visiteur ; dimensions responsive. Animation fenêtre ≠ transition 360 ; douce, sans flash."
    },
    {
      "id": "DES-03",
      "scope": "scope",
      "status": "préférence",
      "title": "Skin réutilisable",
      "text": "Un skin applique une apparence à une visite existante ; boutons, textes, ordre et actions restent personnalisables. L’application doit rester explicite, réversible, sans écraser contenu ou HTML exporté.",
      "topics": [
        "skin",
        "theme",
        "habillage",
        "reutilisable"
      ],
      "actionKinds": [],
      "modelHint": "Skin = habillage réversible, pas contenu, actions ni visite publiée remplacés."
    },
    {
      "id": "MEDIA-04",
      "scope": "scope",
      "status": "préférence",
      "title": "Lecture vidéo et son",
      "text": "Distinguer vidéo 360 immersive et vidéo d’un point. Autoplay sonore dépend du navigateur ; bouton lecture/son doit rester accessible. Musique de bibliothèque peut être partagée entre scènes : aucun changement de volume global présenté comme individuel.",
      "topics": [
        "video",
        "autoplay",
        "boucle",
        "muet",
        "son",
        "volume",
        "musique"
      ],
      "actionKinds": [
        "video360-playback",
        "video360-volume"
      ],
      "modelHint": "Vidéo 360 ≠ vidéo d’un point ; autoplay sonore soumis au navigateur. Musique partagée ≠ volume individuel."
    },
    {
      "id": "MEDIA-05",
      "scope": "scope",
      "status": "préférence",
      "title": "Média et sauvegarde",
      "text": "La vidéo et la photo doivent rester accessibles après fermeture/réouverture. Import uniquement dans le projet choisi, pas de référence temporaire expirante comme URL durable. Prévoir fallback et afficher causes vérifiées, sans remplacer silencieusement les fichiers.",
      "topics": [
        "sauvegarde",
        "media inaccessible",
        "video disparait",
        "expiration",
        "bibliotheque"
      ],
      "actionKinds": [],
      "modelHint": "Référence durable validée, pas de lien temporaire ; aucun remplacement ni import d’un autre projet."
    },
    {
      "id": "SPACE-03",
      "scope": "scope",
      "status": "obligatoire",
      "title": "Statut du partage",
      "text": "Afficher le statut réel du lien existant. En lecture, attente ou refus réseau ne signifie pas que le lien n’existe plus. Réessayer la lecture sans créer un autre lien ni écrire dans le Cloud. Vérifier scope exact et préserver jetons existants.",
      "topics": [
        "partage",
        "lien public",
        "lien permanent",
        "403",
        "actualise"
      ],
      "actionKinds": [],
      "modelHint": "Lire/vérifier lien existant, distinguer attente/erreur/absence ; jamais recréer ou publier au simple clic."
    },
    {
      "id": "INFO-01",
      "scope": "scope",
      "status": "préférence",
      "title": "Points information",
      "text": "Une fiche info peut réunir description, photos, vidéo et liens utiles dans le style du lieu. Ouverture interne et fermeture accessible ; langues selon visite, sans information privée ni texte de client non validé.",
      "topics": [
        "information",
        "point info",
        "fiche",
        "description",
        "site web",
        "lien"
      ],
      "actionKinds": [],
      "modelHint": "Fiche info cohérente au lieu, contenu validé, popup interne et langues choisies ; pas de données privées."
    },
    {
      "id": "GIR-03",
      "scope": "scope",
      "status": "obligatoire",
      "title": "Import et plan fiables",
      "text": "Ne pas assimiler un lien 3D interactif à un plan raster. Les plans restent par étage, choisir un format lisible, aucun PDF ou géométrie fictive. Les fichiers d’origine sont conservés sans duplication inutile.",
      "topics": [
        "giraffe",
        "plan",
        "etage",
        "pdf",
        "3d"
      ],
      "actionKinds": [],
      "modelHint": "Plan par étage, lien 3D interactif ≠ média raster ; pas de coordonnées ou plans fictifs."
    },
    {
      "id": "CAP-01",
      "scope": "global",
      "status": "obligatoire",
      "title": "Capacités effectives",
      "text": "Le registre exécutable et ses préconditions sont la seule liste des modifications disponibles. Une règle de mémoire n’ajoute pas de capacité. Une action inconnue doit être reconnue comme indisponible, jamais remplacée par une action voisine.",
      "topics": [
        "capacite",
        "fonction",
        "action",
        "non reconnu",
        "faire"
      ],
      "actionKinds": [],
      "modelHint": "Règle métier ≠ capacité. Uniquement registre et cible valides ; non supporté = plan vide."
    },
    {
      "id": "CAP-02",
      "scope": "global",
      "status": "obligatoire",
      "title": "Application et sauvegarde",
      "text": "Proposition sans modification, confirmer applique une transaction au brouillon ; annuler restaure cette transaction. Enregistrer via la disquette quand nécessaire ; sauvegarde, export et publication sont des opérations distinctes. Ne jamais prétendre qu’une sauvegarde est publiée.",
      "topics": [
        "enregistre",
        "sauvegarde",
        "annule",
        "undo",
        "export",
        "publication"
      ],
      "actionKinds": [],
      "modelHint": "Confirmation applique au brouillon, une transaction Ctrl+Z ; disquette locale, export et publication distincts."
    }
  ]
} as const;

/** Projection statique, sans journal ni paramètres d’une visite. */
export const NOVAAI_MODEL_MEMORY={version:NOVAAI_DOMAIN_RULES.version,rules:NOVAAI_DOMAIN_RULES.rules.map(({id,scope,status,topics,actionKinds,modelHint})=>({id,scope,status,topics,actionKinds,hint:modelHint}))};
