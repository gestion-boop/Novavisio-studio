/** Règles métier validées. Aucun exemple client, aucune conversation brute, aucune action automatique. */
export const NOVAAI_DOMAIN_RULES={
  "version": "2026-12-23.1",
  "language": "fr",
  "scopePriority": [
    "instruction explicite actuelle",
    "réglages et décisions validés du projet/espace",
    "règles générales"
  ],
  "rules": [
    {
      "id": "SEC-01",
      "scope": "global",
      "status": "obligatoire",
      "title": "Périmètre et publication",
      "text": "Modifier un brouillon uniquement. Ne jamais republier, actualiser un lien stable, écraser un HTML déjà généré ni supprimer une visite sans décision explicite et séparée de l'utilisateur. Conserver les fichiers antérieurs et leurs révisions."
    },
    {
      "id": "SEC-02",
      "scope": "global",
      "status": "obligatoire",
      "title": "Isolation",
      "text": "Chaque projet, espace, société et variante de visite possède ses propres médias, données, points, couleurs, historique et lien public. Les mêmes panoramas peuvent être réutilisés mais leurs réglages locaux restent isolés ; ne pas transformer une visite sœur."
    },
    {
      "id": "SEC-03",
      "scope": "global",
      "status": "obligatoire",
      "title": "Cible",
      "text": "Résoudre dans l'éditeur ouvert : projet, espace, panorama, point. Ne jamais agir sur un projet ou une version périmés. Si une cible est ambiguë demander une précision avec deux ou trois candidats locaux. Ne jamais inventer un identifiant."
    },
    {
      "id": "SEC-04",
      "scope": "global",
      "status": "obligatoire",
      "title": "Confidentialité",
      "text": "Ne transmettre aucun panorama, plan, photo, nom client, coordonnées, données de dossiers, clé, URL signée ou historique brut aux fournisseurs IA. Le modèle reçoit la demande nécessaire et le catalogue/contraintes génériques ; résolution des cibles et historique en local. Pas de secrets en navigateur/URL/console."
    },
    {
      "id": "SEC-05",
      "scope": "global",
      "status": "obligatoire",
      "title": "Contrôle",
      "text": "Actions typées, validation stricte, aperçu avant/après, annulation atomique ; un plan calculé sur un instantané ne s'applique pas si celui-ci change. Si action non supportée, l'indiquer et l'inscrire à la liste locale des capacités manquantes, jamais simuler une réussite."
    },
    {
      "id": "IA-01",
      "scope": "global",
      "status": "préférence",
      "title": "Orchestration",
      "text": "Nova pilote, centralise les demandes et les décisions. Claude pour audit technique complexe ; Muse pour conception visuelle ou avis UX. Ne pas solliciter les trois à chaque commande ; local d'abord, un modèle adapté si besoin, avis supplémentaires seulement utiles ou demandés."
    },
    {
      "id": "IA-02",
      "scope": "global",
      "status": "préférence",
      "title": "Mémoire métier",
      "text": "Réutiliser les décisions validées et préférer le plus récent pour la cible concernée. Conserver un journal local des actions avant/après, statut et corrections ; distinguer règles générales, réglages par projet et demandes ponctuelles. Ne pas transformer une préférence d'une visite en défaut global."
    },
    {
      "id": "UX-01",
      "scope": "global",
      "status": "préférence",
      "title": "Édition directe",
      "text": "L'utilisateur veut agir directement en aperçu comme en édition : sélection d'un élément = inspecteur contextuel ; clic simple sur sphère en aperçu = navigation, pas mode édition. Pas d'aller-retour ni perte du panorama/cadrage en changeant de mode."
    },
    {
      "id": "UX-02",
      "scope": "global",
      "status": "préférence",
      "title": "Interface éditoriale",
      "text": "Barre de commandes en bas, dans une vague blanche à liseré bleu NovaTour sans rectangle extérieur ; ajouter, naviguer, info, photo, vidéo, lien, vue cible, réglages, partager et modes appareils accessibles. Panneau de réglages contextuel, discret. Pas de doublons."
    },
    {
      "id": "UX-03",
      "scope": "global",
      "status": "préférence",
      "title": "Parité visuelle",
      "text": "L'aperçu doit correspondre au lecteur public sur ordinateur/mobile/tablette, tout en préservant la continuité d'édition ; modifications des couleurs, effets et logos visibles en direct, sans recharger inutilement."
    },
    {
      "id": "UX-04",
      "scope": "global",
      "status": "préférence",
      "title": "Graphisme",
      "text": "Charte premium, claire et cohérente, pictogrammes monochromes dans l'éditeur (bleus/turquoise selon charte NovaTour), pas de marron arbitraire. Couleurs des boutons, picto, cadre et survol héritent du thème du projet, et sont modifiables. Animations douces, sans flash ni rebond violent."
    },
    {
      "id": "UX-05",
      "scope": "global",
      "status": "préférence",
      "title": "Panneaux",
      "text": "Croix aplatie, nette, centrée en haut par défaut ; position configurable. Couleur de la fermeture homogène partout, contraste suffisant. Les liens et médias en popup interne lorsque possible, plein écran responsive, garde du bouton fermer accessible."
    },
    {
      "id": "UX-06",
      "scope": "global",
      "status": "préférence",
      "title": "Plan",
      "text": "Bouton Plan centré en haut par défaut, couleurs du projet/barre du bas ; quand le plan s'ouvre il couvre les autres boutons. Si une fenêtre d'information passe devant, elle recouvre le Plan. Points de plan en forme d'œil cliquable, non simple numérotation."
    },
    {
      "id": "UX-07",
      "scope": "global",
      "status": "préférence",
      "title": "Langues",
      "text": "Un seul drapeau visible, FR par défaut ; autres langues déroulées verticalement au clic, en haut à droite. FR/EN/ES/DE usuelles pour l'accueil ; langues adaptables par projet, pas imposer quatre partout."
    },
    {
      "id": "PANO-01",
      "scope": "global",
      "status": "préférence",
      "title": "Panoramas et poids",
      "text": "Compresser les panoramas avant intégration sans déformer le 2:1 équirectangulaire, conserver originaux séparément, vignettes basse résolution chargées rapidement et médias lourds à la demande."
    },
    {
      "id": "PANO-02",
      "scope": "global",
      "status": "préférence",
      "title": "Gestion des panoramas",
      "text": "Vignettes claires, nom visible dans l'éditeur, prévisualisation 360° et aperçu de destination avant navigation. Remplacement conserve les points et réglages; sélectionner plusieurs fichiers en une fois. Glisser-déposer pour accélérer ordre et placement utile."
    },
    {
      "id": "PANO-03",
      "scope": "scope",
      "status": "préférence",
      "title": "Accueil",
      "text": "Étoile Définir comme accueil sur vignette par espace, distincte de l'ordre des fichiers et de l'entrée des flèches entre espaces. Tester l'accueil à l'orientation enregistrée. Ne pas changer les autres espaces et ne pas republier automatiquement."
    },
    {
      "id": "PANO-04",
      "scope": "scope",
      "status": "préférence",
      "title": "Cadrage réel",
      "text": "Enregistrement vue cible et vue d'arrivée accessibles depuis aperçu et édition. Cadrages de départs/destinations indépendants, conservés quand on revient, même après sauvegarde. Ne pas confondre vue par défaut d'un panorama avec orientation propre à une flèche."
    },
    {
      "id": "PANO-05",
      "scope": "scope",
      "status": "préférence",
      "title": "Noms",
      "text": "Noms en haut = bandeau/rectangle nom de la pièce; noms sous sphère = destination d'un point. Ce sont deux réglages indépendants. Masquer un affichage ne renomme ni ne supprime le panorama."
    },
    {
      "id": "PANO-06",
      "scope": "scope",
      "status": "préférence",
      "title": "Avant/après jour/nuit",
      "text": "Choisir deux panoramas déjà intégrés dans le même projet (gauche avant/jour, droite après/nuit), aperçu des deux et cadrages indépendants. En avant/jour afficher les sphères normales; en après masquer les sphères pour voir complètement, ne jamais faire réapparaitre une sphère supprimée. Bouton simple et paramètres de couleur/contour à portée de clic."
    },
    {
      "id": "MEDIA-01",
      "scope": "scope",
      "status": "préférence",
      "title": "Médiathèque",
      "text": "Médias du projet/space seulement, pas les imports d'un autre projet. Sélection multi-images, vidéo MOV prise en charge (conversion compatible lecteur si nécessaire), sauvegarde durable des références (ne pas perdre vidéos à la réouverture). Aucun déplacement non demandé."
    },
    {
      "id": "MEDIA-02",
      "scope": "scope",
      "status": "préférence",
      "title": "Points et style",
      "text": "Choisir l'icône directement dans l'inspecteur, aperçu du bouton et animation (halo, effet, relief) en direct; retouche photo dans zone distincte. Harmoniser picto avec fond de barre, inversion au survol si thème prévoit, ne pas recolorer logo/sphère importés automatiquement."
    },
    {
      "id": "MEDIA-03",
      "scope": "scope",
      "status": "préférence",
      "title": "Incrustations",
      "text": "Photos/vidéos et liens peuvent s'afficher dans une fenêtre ou en perspective sur un cadre réel ; respecter géométrie et conserver l'orientation. Aucun modèle 3D supplémentaire requis à ce stade. Une suppression de personnes d'un pano vise une retouche locale sans distorsion, vérifier raccord et traces."
    },
    {
      "id": "SPACE-01",
      "scope": "scope",
      "status": "préférence",
      "title": "Duplication et partage",
      "text": "Un espace = son lien distinct et contenu autonome, sans changer nom ni réutiliser token du voisin. Dupliquer en copie locale indépendante; visite publique d'un logement limitée à l'intérieur si voulu, livret d'accueil complet et privé distinct, sans afficher instructions privées dans visite promotionnelle."
    },
    {
      "id": "SPACE-02",
      "scope": "scope",
      "status": "préférence",
      "title": "Galérie",
      "text": "Cliquer sur un espace affiche uniquement ses panoramas; vignettes centrées; fond et survol conformes à l'identité de CET espace, photos visibles, pas de prix ni boutons inutiles quand demandé."
    },
    {
      "id": "GIR-01",
      "scope": "global",
      "status": "obligatoire",
      "title": "Import Giraffe",
      "text": "API officielle en lecture seule. Ne jamais exposer clé. Séparer sociétés et rattacher projet NovaStudio ↔ mandat Giraffe après validation explicite. Liaisons provisoires à vérifier, pas de pose inventée comme définitive."
    },
    {
      "id": "GIR-02",
      "scope": "global",
      "status": "préférence",
      "title": "Performance",
      "text": "Mesurer temps d'inventaire, transfert, compression et import séparément. Préférer des médias déjà traités s'ils sont réellement plus légers et de qualité adéquate. Une photo et un plan ne sont pas un panorama ; intégrer photo à média et plans au plan par étage, sans doublons de format."
    },
    {
      "id": "REL-01",
      "scope": "global",
      "status": "obligatoire",
      "title": "Validation",
      "text": "TEST avant main (sauf demande explicite isolée); contrôler régressions et données, puis publier code uniquement après validation. Les fichiers HTML et visites publiées déjà présents doivent rester intacts."
    },
    {
      "id": "REL-02",
      "scope": "global",
      "status": "préférence",
      "title": "Tests",
      "text": "Vérifier en vrai navigateur, au minimum PC puis mobile/tablette, aperçu/édition, ouverture des liens, sauvegarde et relecture, isolation de deux espaces, conformité de la charte ; annoncer résultat vérifié, pas une estimation comme un fait."
    },
    {
      "id": "COST-01",
      "scope": "global",
      "status": "obligatoire",
      "title": "Coût",
      "text": "Pas de dépense supplémentaire ni hausse de plafond sans autorisation. Local = gratuit; compteur journalier serveur authentifié et plafonds fournisseurs existants; proposition d'alerte à 40/arrêt à 100 appels modèle/jour pour pilote, à vérifier avec plafonds réels. Pas de quotas en RAM présentés comme une garantie."
    }
  ]
} as const;
