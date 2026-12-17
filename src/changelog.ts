/**
 * Journal des changements de NovaStudio, affiché dans la fenêtre « Nouveautés »
 * (clic sur « Nouvelle version » ou sur « Build … » en bas de l'éditeur).
 * Règle : chaque changement visible par l'utilisateur ajoute une ligne ici
 * (voir CLAUDE.md). Le plus récent en premier ; une entrée par jour.
 */
export type ChangelogEntry = {date:string;items:string[]};

export const CHANGELOG:ChangelogEntry[] = [
  {date:'2026-12-17',items:[
    'Rangée des espaces enfin lisible : les noms des espaces s’affichaient en gris délavé sur fond pétrole — le gris prévu pour les fonds clairs avait été conservé quand les onglets sont passés en fond sombre, et le compteur de panoramas (le petit badge, par exemple « 148 ») gardait lui aussi son gris même sur l’espace actif. Désormais, les noms des espaces inactifs sont en bleu-gris clair bien contrasté, l’espace actif est en blanc franc avec son badge blanc, et les icônes crayon suivent la même lisibilité ; la corbeille garde son rouge atténué. Mêmes onglets, mêmes clics, seules les teintes de texte changent.',
    'Couleurs du haut de l’éditeur harmonisées : dans le sélecteur de mode (Éditer, Outils, Aperçu) et les icônes d’appareil, toutes les icônes partagent maintenant le même bleu — la grille « Outils » n’est plus orange. Dans la rangée des espaces, l’onglet actif n’est plus bleu roi : il reste dans la famille pétrole de ses voisins, avec un liseré turquoise et un texte blanc, et le bouton « Ajouter un espace » adopte le même pétrole. Mêmes boutons, mêmes actions, seules les teintes changent ; la corbeille des onglets garde son rouge atténué et la disquette ses couleurs d’état (verte quand tout est enregistré).',
  ]},
  {date:'2026-12-16',items:[
    'Préparation de la visite : la barre de progression est maintenant visible pendant toute l’attente, dès le premier écran. Avant, pour une visite avec introduction, elle ne pouvait apparaître qu’après l’intro — pendant l’attente la plus longue, seul un rond tournant s’affichait. Désormais : une barre dès l’écran « Votre expérience immersive se prépare… », puis un petit cartouche en bas de l’écran pendant l’introduction, avec le compteur et le pourcentage des médias d’entrée, qui disparaît dès que le premier panorama s’affiche. Quand aucun total n’est encore connu, la barre défile sans inventer de pourcentage.',
    'Visites beaucoup plus rapides à ouvrir : l’entrée ne précharge plus que le premier panorama et ce qui se voit dans la première pièce — les photos des galeries partent après le premier geste du visiteur, donc le choix « Avec le son / Sans le son » répond immédiatement au clic, même à la première visite. Pendant la préparation, une vraie barre de progression avec compteur et pourcentage s’affiche au lieu d’un écran d’attente fixe. Dans les visites exportées (fichier autonome), le premier panorama arrive en version allégée avec la progression en mégaoctets, puis la pleine résolution le remplace en place.',
    'Vignettes légères partout : la grille des panoramas et les petits aperçus des sphères utilisent désormais de vraies vignettes (640 px, quelques dizaines de kilooctets) au lieu des panoramas entiers — la grille se remplit vite, tuiles visibles d’abord. Chaque panorama envoyé sur le Cloud reçoit automatiquement sa vignette, en plus des versions allégées existantes ; les visites déjà en ligne profitent du même allègement grâce aux versions allégées déjà stockées.',
    'Zoom d’arrivée des panoramas : la réglette (0 à 100) fait maintenant reculer ou avancer l’image de façon régulière sur toute sa course. Avant, entre 30, 10 et 5, le cadrage ne changeait presque pas ; désormais chaque cran produit le même effet de zoom, à l’aperçu de l’éditeur comme dans la visite publiée. La valeur par défaut (30) et les extrêmes gardent exactement le cadrage d’avant, et les zooms déjà enregistrés dans les projets gardent un rendu très proche.',
    'Éditeur d’icônes de la barre : la grande prévisualisation de l’« Aperçu en direct » montre enfin le bouton tel que la barre le rendra vraiment. Quand la barre utilise les pictogrammes intégrés aux couleurs actuelles (barre re-thémée à la main), l’aperçu affichait encore l’ancien jeu d’icônes affecté au bouton — par exemple un disque bordeaux et or alors que la barre, elle, était déjà en bleu clair, comme la mini-barre juste en dessous. Désormais l’aperçu suit la même règle que la barre et la visite publiée : pictogramme intégré aux couleurs de la barre quand la barre les dessine, image du jeu d’icônes quand la barre est en mode images. Aucun rendu de visite ne change, seul l’aperçu de l’éditeur est corrigé.',
    'Bibliothèque d’icônes de la barre : nouveau pictogramme « Internet » dans le groupe « Contact et réservation », juste après « Site web » — un globe complet avec méridien central, méridiens courbes, équateur et deux parallèles courbes. Comme les autres pictogrammes intégrés, il prend automatiquement les couleurs et la finition de la barre (normal, survol, pressé).',
    'Écran « Boutons et actions » : les vignettes de la liste des boutons montrent enfin la même chose que la barre elle-même. Quand la barre utilise les pictogrammes intégrés aux couleurs actuelles, la liste affichait encore les anciennes images affectées à chaque bouton — par exemple un disque bordeaux et or sur une barre devenue bleu clair — si bien que les boutons semblaient avoir d’autres icônes que dans la visite. Désormais la liste des boutons, l’en-tête du bouton sélectionné, la liste rapide plein écran et l’aperçu de barre des skins enregistrés suivent exactement le rendu réel de la barre : pictogramme intégré aux couleurs de la barre, ou image du pack pour les boutons passés en image.',
    'Icônes de la barre : appliquer un pictogramme de la bibliothèque générale à un bouton précis (par exemple « Site web » sur le bouton « Carte ») prend maintenant effet immédiatement et partout — rangée « Bouton à personnaliser », aperçu en direct et visite publiée. Avant, quand les couleurs de la barre venaient d’une palette tirée du logo, le pack était bien créé et enregistré sur le bouton, mais rien ne changeait à l’écran : l’ancien pictogramme (la fourchette) restait affiché partout. La palette logo continue de remettre les boutons en pictogrammes recolorés au moment où on l’applique ; un choix explicite fait ensuite pour un bouton s’affiche aussitôt.',
  ]},
  {date:'2026-12-14',items:[
    'Barre d’édition en bas de l’éditeur : chaque outil (Naviguer, Info, Lien, Auto, Photo, Vidéo, Outils) devient un logo rond — l’icône est contenue dans un bouton circulaire avec son fond propre, le libellé reste affiché en dessous, et l’outil sélectionné reste bien visible (bouton en dégradé pétrole, rond en blanc translucide). Mêmes outils, même ordre, mêmes actions ; la barre visiteur des visites ne change pas.',
    'Nom du projet dans la barre du haut : le champ s’équilibre tout seul selon la longueur du nom. Un nom court (« Inaya.b ») n’a plus un grand champ presque vide, un nom long a la place qu’il lui faut, et si le nom est vraiment long, le texte se réduit juste assez pour rester affiché en entier, jamais coupé. Pendant la saisie, le champ s’élargit pour rester confortable à modifier.',
  ]},
  {date:'2026-12-13',items:[
    'Fenêtres de réglages en turquoise : les derniers blocs restés noir ou bleu pétrole passent au bleu turquoise de Novastudio, en mode jour comme en mode nuit — l’annuaire « Agence immobilière » (l’agence et ses agents, enfin lisibles), les lignes de l’annuaire des agences, le bloc « Plus d’options » des points et des médias, les réglages audio d’une scène, la zone de dépôt des photos, le panneau « Appliquer à toute la barre », la liste et les réglages de « Mes projets Cloud », les sections repliables des réglages, les vidéos NovaGen, la carte d’édition de la navigation et les vignettes de la fenêtre des plans. Le rendu des visites et les couleurs des clients ne changent pas.',
    'Noms des panoramas : un suffixe technique entre parenthèses (par exemple « (PAN024) », la référence du fichier source) ne s’affiche plus nulle part — ni sous les sphères, ni en haut de la visite, ni dans les listes, les plans et la galerie du casque, ni dans les infobulles. Seul le nom de la pièce est visible, partout ; le nom enregistré dans le projet n’est pas modifié.',
    'Barre du bas : la case « Remplir les boutons : rogner les marges transparentes des icônes » est désormais décochée par défaut, partout — nouveau projet, assistant de création (skins Immosphera et Restaurant compris) et projets sans valeur enregistrée. Les icônes gardent leurs marges d’origine tant qu’on ne coche pas la case soi-même dans les réglages de la barre ; les projets où elle avait été cochée et enregistrée la conservent cochée.',
    'Libellé sous les sphères : seul le nom de la pièce s’affiche sous chaque sphère, sans la superficie (« Chambre » au lieu de « Chambre 19,9 m² »). Le nom complet du panorama, avec sa superficie, reste affiché comme avant en haut de l’écran, dans les listes d’espaces, sur les plans et dans les infobulles — seul le texte sous les sphères est allégé, dans l’éditeur comme dans la visite.',
    'Éditeur : le panorama prend toute la hauteur. Le grand rectangle pleine largeur qui portait la pilule du bas (Naviguer, Info, Lien, Auto, Photo, Vidéo, Outils) est supprimé ; la pilule blanche flotte maintenant par-dessus le panorama, centrée en bas, exactement comme avant (fond blanc, icônes et libellés inchangés), en mode jour comme en mode nuit. En mode édition, la barre visiteur de la visite se place juste au-dessus de la pilule pour ne pas être recouverte.',
    'Disquette d’enregistrement : la couleur d’état s’applique maintenant à tout le bouton, pas seulement à la pastille du compteur. Le fond blanc de la barre du haut écrasait les couleurs posées par l’état ; la disquette est donc bien verte quand tout est enregistré, rouge dès qu’il reste des modifications à enregistrer, et bleu pétrole pendant l’enregistrement.',
    'Mes projets Cloud : les projets s’affichent dès l’ouverture du panneau. La dernière liste connue réapparaît immédiatement pendant que la liste fraîche se charge, le chargement ne se fait plus en double à l’ouverture, et les compteurs de panoramas et d’espaces — le poste le plus lent côté Cloud — arrivent juste après les cartes au lieu de les retarder. Les visites les plus récemment modifiées restent en premier.',
    'Mode jour enfin clair partout : le fond bleu derrière la pilule du bas de l’éditeur a disparu (fond blanc, pilule et icônes inchangées), les panneaux de gauche (panoramas) et de droite (réglages) s’affichent sur le fond clair blanc/bleu au lieu du bleu nuit, et les fenêtres Nouveautés, Plans, Charte graphique, Points d’intérêt, Résumé du projet, la bibliothèque d’icônes et l’éditeur du menu casque suivent aussi le mode jour ou nuit choisi. Les panoramas 360 et les aperçus d’images gardent leur fond sombre, comme avant.',
    'Mes projets Cloud plus rapide : les informations des visites se chargent en parallèle au lieu d’attendre les unes après les autres, et les cartes s’affichent par paquets, les visites les plus récemment modifiées toujours en premier.',
    'Édition des points et des panoramas : les fonds suivent enfin le mode jour ou nuit de l’éditeur. En mode jour, l’inspecteur de point (nom du point, onglets, boutons) et la fenêtre d’édition d’un panorama s’affichent sur le fond clair blanc/bleu de l’interface au lieu d’un fond bleu nuit ; en mode nuit, ils restent sombres comme avant.',
    'Éditeur plus lisible et plus convivial : la disquette d’enregistrement dit son état d’un coup d’œil — verte quand tout est enregistré, rouge dès qu’il y a des modifications à enregistrer (bleu pétrole pendant l’enregistrement) — et la tuile Enregistrer des Outils suit les mêmes couleurs. Les boutons ronds de l’en-tête gagnent une touche de couleur par fonction (Éditer turquoise, Outils orange, Aperçu bleu, Partager violet, notifications rose, jour/nuit doré), et les textes de l’éditeur sont un peu plus grands et contrastés (nom du projet, noms des panoramas, aides et barre de statut).',
    'Panoramas qui apparaissent plus vite : pendant qu’une visite est ouverte, une copie réduite (2048 px) des panoramas voisins se prépare en arrière-plan ; au changement de pièce, elle s’affiche tout de suite, puis la pleine résolution la remplace en place, sans bouger la vue. Les originaux restent en pleine qualité, rien n’est dégradé ni réenregistré.',
    'Interface création plus claire : la barre Immosphera sort directement à 4 boutons (Photos, Espaces, Appeler, Informations) tous de même grosseur, marges transparentes rognées par défaut. Au récapitulatif, choisir l’agent Immosphera (Christophe, Isabelle, Karine, Laetitia, Pauline) remplit son numéro sur Appeler et sa vitrine sur le bouton « i ». Textes secondaires plus contrastés et champs de traduction repliés par défaut.',
    'Import Giraffe360 plus rapide : les 3 archives .zip (panoramas, photos, plans) se déposent d’un coup au récapitulatif, par bouton ou glisser-déposer, avec tri automatique. La décompression et la conversion se font en parallèle, et re-déposer la même archive ne crée aucun doublon : ce qui est déjà importé est sauté.',
    'Import Giraffe360 : les archives .zip exportées de Giraffe360 (panoramas, photos, plans) se déposent telles quelles au récapitulatif et aux étapes Panoramas / Photos / Plans — plus besoin de les décompresser sur l’ordinateur. La décompression se fait dans le navigateur avec l’avancement affiché, les images sont triées, et pour les plans le fichier combiné tous étages est écarté automatiquement au profit des plans par étage.',
    'Immosphera : le nom du projet est toujours « Mandat » + numéro, extrait du titre Giraffe (« 251 quarante » devient « Mandat 251 40 ») ; sans numéro, « Mandat XXX ». Le nom reste modifiable au récapitulatif avant création.',
    'Création Immosphera Giraffe360 : au panneau 1, l’onglet « Agence immobilière » permet de cliquer Immosphera et de coller le lien public Giraffe360. Muse prépare la visite (skin Immosphera, français + anglais, intro iris) et arrive directement au récapitulatif, où les panoramas, photos et plans exportés de Giraffe360 se déposent ; les sphères jaunes respirantes sont posées automatiquement entre les panoramas, avec le nom de la destination sous chaque sphère.',
  ]},
  {date:'2026-12-12',items:[
    'Vitrines Immosphera (Christophe, Isabelle, Karine, Laetitia, Pauline) mises en ligne sur novavisio-studio.vercel.app, avec un lien par agent.',
    'Design Novastudio : l’interface blanche et bleue de l’assistant de création (fenêtre blanche, en-tête dégradé pétrole, cartes claires, boutons pilule) s’applique partout — création en 8 étapes, Mes projets Cloud, Lien public, Lien privé, Clients, Mes skins, Outils, réglages et fenêtres. Les skins visiteur et l’intro iris gardent leurs couleurs.',
    'Mes projets Cloud : les cartes affichent le logo du client en cercle seul, sans vignette rectangulaire derrière ; sans logo, les initiales sont en cercle seul aussi.',
    'Lien public et Lien privé : les panneaux reprennent l’interface blanche et bleue de l’assistant (fenêtre blanche, en-tête pétrole, cartes claires, croix en haut à droite) ; lien permanent, copie, révision publiée, mise à jour automatique et droits de partage inchangés ; les cases du Lien privé sont alignées à gauche de leur libellé.',
    'Création : la fenêtre « Préparer mon projet » en 12 étapes est supprimée. Tous les départs (nouvelle visite, bien depuis l’annuaire clients, écran vide) mènent au parcours blanc en 8 étapes, bien Immosphera raccroché sans recherche. Les réglages utiles restent accessibles dans l’éditeur : couleurs et dimensions de la barre, boutons, skins, langues, musique, VR, et les icônes des popups photo/vidéo par défaut dans Paramètres de la visite.',
    'Parcours de création uniformisé : « Préparer mon projet » passe à la même interface blanche et bleue que l’assistant (en-tête pétrole, croix centrée, cartes claires, boutons pilule, pied toujours visible), et l’étape Départ de l’assistant permet d’« Ajouter un bien Immosphera » : le bien est raccroché au parcours et on continue directement les étapes, sans analyse ni recherche de site, avec le skin Immosphera déjà choisi.',
    'Correctif logo : un logo importé trop lourd est réduit automatiquement à la création et s’affiche en rond sur la carte Cloud ; un logo invalide est retiré proprement (initiales affichées) au lieu de bloquer avec un message technique.',
    'Correctif : une visite créée avec des panoramas importés dans l’assistant s’ouvre maintenant directement sur le premier panorama dans l’éditeur, au lieu de rester sur l’écran « Importer les panoramas » alors que les panoramas étaient bien là.',
    'Assistant de création : les grands boutons d’ajout (panorama, photos, plan, musique, photo de fond) sont de nouveau lisibles en blanc sur leur fond sombre ou turquoise, au repos comme au survol.',
    'Assistant de création : le pied de la fenêtre (Annuler / Retour / Passer / Suivant / Créer la visite) reste toujours entièrement visible et cliquable, à toutes les étapes et toutes les hauteurs d’écran — seul le contenu central défile.',
    'Panoramas : un bouton « ✎ Renommer » est visible sous chaque vignette de la galerie (et dans l’aperçu au survol) pour donner un vrai nom d’espace au panorama. Tant qu’un panorama garde son nom de fichier technique, la visite affiche un libellé propre (« Retour », « Panorama suivant ») dans les infobulles, les Espaces, le plan et sous les sphères, jamais le nom du fichier.',
    'Éditeur plein écran : le panneau Outils se déploie maintenant jusqu’en bas de l’écran, avec défilement interne pour tout atteindre. Assistant de création : croix du haut fixe et centrée dans le bandeau (Échap ferme aussi), bouton « Réinitialiser la fiche » à l’étape Analyse pour remettre nom, catégorie, type, langues, coordonnées, logo, palette, intro et menus à zéro sans toucher aux médias importés, et catégorie corrigée quand un brouillon repris contredit le site analysé (un steakhouse reste un Restaurant, menus compris), sauf choix manuel.',
    'Création en 8 étapes : l’assistant reprend le graphisme du modèle validé (en-tête bleu pétrole avec l’iris à gauche et la croix centrée, grandes pastilles d’étapes reliées, cartes claires, boutons pilule, pied fixe Retour / Passer / Suivant). Correctif Grill Lounge : le nom du client ne peut plus être l’adresse du site avec ses paramètres de suivi, la catégorie Restaurant est reconnue pour un steakhouse, et le titre d’introduction reste dans sa carte.',
    'Création en 8 étapes : départ avec les langues choisies dès le début, analyse et fiche client, skin et intro iris (3 versions, photo de fond possible, bibliothèque de boutons propre à côté de l’ancienne), panoramas, photos, plans, musique sans droits d’auteur à 50 %, puis récapitulatif — le bouton « Créer la visite » n’arrive qu’en toute dernière étape. Les boutons Ajouter ouvrent le sélecteur de fichier de l’ordinateur.',
    'Mes projets Cloud : les cartes affichent maintenant le logo du client en cercle quand la fiche en a un (posé à la création ou ajouté ensuite), pour se repérer d’un coup d’œil ; sans logo, les initiales restent affichées en cercle.',
    'Création express : l’adresse, la ville et les horaires affichés en texte sur le site du client sont maintenant aspirés aussi, même sans données structurées — plus besoin de les saisir à la main au récapitulatif.',
    'Création express : un logo inaccessible n’est plus présenté comme détecté (message clair pour l’ajouter à la main), la palette bleue générique des constructeurs de sites n’est plus inventée quand les vraies couleurs ne sont pas relevées, et les paramètres de suivi publicitaire sont retirés des liens stockés.',
    'Création express : quand le lien analysé est la page d’un établissement au sein d’un site plus large (ex. un restaurant dans le site de sa maison mère), le nom, le téléphone et l’adresse proposés sont ceux de l’établissement, et le récapitulatif signale si le logo détecté semble être celui de la maison mère.',
    'Éditeur : dans la colonne de navigation du panneau, les libellés longs sur deux lignes (comme « Agence immobilière ») sont maintenant calés à gauche comme les autres.',
    'Correctif : le logo détecté sur le site du client ne bloque plus l’application d’un skin ni la reprise du brouillon (« Logo d’introduction invalide »).',
    'API agent : ton assistant peut maintenant préparer un brouillon de visite depuis le lien du client — fiche client, logo, couleurs, intro et menus rangés au bon endroit, sans rien publier.',
    'Skin Restaurant : dans « Mes skins », le thème Restaurant règle la barre du bas sur Carte, Photos, Espaces au centre, Réserver (ou Appeler sans lien de réservation) et Informations (les contenus déjà saisis sont conservés) ; les couleurs par défaut restent modifiables dans la charte.',
    'Création express : colle le site du client (ou choisis un client existant) et la visite se prépare toute seule — tu ne corriges que ce qui manque, les réglages fins restent repliés dans « Personnaliser », et ton brouillon est repris si tu fermes la fenêtre.',
    'Mes projets Cloud : panneau plus clair — recherche en premier, réglages sensibles repliés dans « Réglages Cloud », projets en cartes avec vignette, bouton Ouvrir toujours au même endroit et autres actions rangées dans un menu « … ».',
  ]},
  {date:'2026-12-11',items:[
    'Photothèque Narbo Via : les deux pages s’affichent côte à côte sur les grands écrans (elle n’affichait qu’une page).',
    'Nouvelle photothèque Narbo Via à feuilleter comme un livre (6 pages, couverture, double pages, flèches, plein écran, adapté au téléphone).',
    'Nouvelle page « L’architecture » Narbo Via (Foster + Partners, mur lapidaire, hall) pour la visite, aux couleurs de la page infos.',
    'Nouvelle intro Immosphera pour Isabelle Gensonnie (badge doré, même animation que les autres agents).',
    'Nouvelle intro Immosphera pour Karine Brebion (badge doré, même animation que Christophe et Laetitia).',
    'Vidéo Inaya.B : le bouton Play est supprimé ; la vidéo se lance seule et, si le navigateur bloque le son, un clic sur la vidéo la lance (un clic ne l’interrompt jamais).',
    'Nouvelle page vidéo d’accueil Inaya.B : fond crème et terracotta de la charte, logo rond, un clic lance la vidéo avec le son (comme Au Bureau).',
    'Vidéo d’accueil Inaya.B recadrée : la personne est plus haute dans l’image, on voit moins le plafond et ses lumières.',
    'Vidéo Inaya.B : personnage centré, et la lecture automatique du studio lance maintenant la vidéo (la page se lance seule, le bouton ne sert que si le navigateur la bloque).',
    'Vidéo Inaya.B : logo à gauche, vidéo plus haute et entièrement visible dans la fenêtre, et 1,5 seconde en moins à la fin.',
    'Nouvelle page photo Inaya.B : l’armoire à boucles d’oreilles sur le fond crème et terracotta de la charte, logo en haut à gauche.',
    'Vidéo Inaya.B : on ne coupe plus qu’une seconde à la fin (au lieu d’une seconde et demie), même cadrage.',
  ]},
  {date:'2026-12-10',items:[
    'Enregistrer dans un espace n’actualise plus que le lien public de cet espace : les autres espaces et le projet complet ne sont plus renvoyés à chaque enregistrement.',
    'Barre du bas : le lien d’un bouton (Galerie, Informations…) est maintenant propre à chaque espace. Le modifier dans un espace ne change plus les autres espaces.',
    'Galerie photo du logement Sérénité (camping Figurotta) refaite dans le style Kota : bandeau bleu, titre, flèches sous l’image.',
    'Nouvelle galerie photo du logement Sérénité du camping Figurotta : 6 photos, zoom plein écran et quatre langues.',
  ]},
  {date:'2026-12-09',items:[
    'Vidéo d’accueil du camping Figurotta : les vidéos allemand, espagnol et anglais sont remises sous le bon drapeau.',
    'Nouvelle page vidéo d’accueil du camping Figurotta : quatre drapeaux (français, allemand, espagnol, anglais), un clic lance la vidéo de la langue choisie.',
  ]},
  {date:'2026-12-08',items:[
    'Visite Gaïa : le son et les langues sont maintenant en haut à droite de la fenêtre Informations ; le bouton Paramètres du bas disparaît.',
    'Galerie Mioza : fond du lecteur photo flouté aux couleurs de la photo affichée, et croix blanche retirée dans la visite (on touche le fond pour revenir).',
    'Galerie Mioza : fond beige rosé aux couleurs du logo.',
    'Visite Mioza : le son et les langues sont maintenant en haut à droite de la fenêtre Informations ; le bouton Paramètres du bas disparaît.',
    'Nouvelle galerie Mioza : 14 photos, aperçu en vignettes et lecteur plein écran.',
    'Visite Inaya.B : haut-parleur et drapeaux en haut à droite d’Info, sans bouton Paramètres séparé.',
    'Assistant NovaStudio AI sur téléphone : la barre des étapes défile maintenant sur elle-même, sans décaler tout le panneau.',
    'Nouvelle icône « localisation » (pin) en 3 états : normal, survol et pressé, aux couleurs de la barre.',
  ]},
  {date:'2026-12-07',items:[
    'Nouvelle galerie Maison Tiphaine : plateaux de fromages et charcuteries, mise en page haut de gamme.',
    'Point information Inaya.B : pastille verte « Ouvert maintenant » (ou « Fermé actuellement ») dans la carte Horaires.',
    'Point information Inaya.B plus design : bandeau sombre avec photo en arche, pastille ouvert/fermé, bande de photos et carte encadrée.',
    'Nouveau point information Inaya.B : adresse, horaires, téléphone, Instagram, Facebook, Google Maps, Waze, Plans et carte.',
    'Nouvelle galerie Inaya.B : mise en page haut de gamme, photos en grand avec compteur et défilement au doigt.',
    'Sphères de navigation : le sélecteur de couleur libre du contour est de nouveau une pastille visible, à côté des couleurs rapides.',
    'Barre du bas : le bouton « Uniformiser » donne maintenant exactement la même taille visuelle à tous les boutons (plus de zoom en double).',
    'Nouvelle intro Inaya.B : iris terracotta aux couleurs du logo et logo rond.',
    'Nouvelle intro Domitia Radio : iris orange aux couleurs du logo et logo rond.',
    'NovaStudio AI : cinq boutons proposés dès l’étape Interface & Menus, avec choix, libellé et ordre personnalisables.',
    'Intro Maison Tiphaine : iris bleu identique à celui de Gaïa, avec un logo rond qui arrive en pivotant légèrement (sans tour complet).',
    'Dans la barre de navigation, le bouton Carte peut afficher une fourchette et un couteau avec ses propres couleurs de fond, de contour et de pictogramme.',
  ]},
  {date:'2026-12-03',items:[
    'Choix du panorama de destination : les noms longs sont raccourcis au milieu (« … ») pour toujours voir le numéro de fin.',
    'Lien public : la galerie du bouton Photos n’est plus vide quand les photos viennent de la bibliothèque Photos & Vidéos.',
    'Nom d’une flèche de navigation : nouveau bouton à droite du champ, avec l’option « Appliquer à tous les points de navigation » du projet.',
    'Flèche retour : elle garde le nom par défaut « Aller vers… » à sa création.',
    'Aperçu d’un panorama : la superficie saisie est maintenant bien enregistrée avec le nom.',
    'Aperçu : la liste des miniatures ne ralentit plus l’éditeur avec de gros panoramas.',
    'Fenêtre de choix du son : couleurs réglables dans la tuile Musique ; « Interface complète » s’ouvre aussi depuis l’Aperçu.',
    'Panoramas : « Dupliquer » crée une copie indépendante, hors de tout espace.',
    'Sphère de navigation : elle passe au-dessus des cadres photo et vidéo au lieu de disparaître dessous.',
    'Cloud : nouveaux essais automatiques des envois de médias après une coupure réseau, avec un message clair.',
    'Flèche : le bouton Tester montre le panorama d’arrivée.',
    'Journal des changements : cette fenêtre, ouverte depuis « Nouvelle version » ou le numéro de build.'
  ]},
  {date:'2026-12-02',items:[
    'Mode « Cloud seulement » : option pour ne plus garder de copie de secours dans le navigateur pour les projets Cloud.',
    'Brouillon local : le message indique la vraie cause d’un échec (stockage plein, projet trop lourd, navigation privée…).',
    'Points : taille d’icône jusqu’à 120 px dans l’éditeur et dans la visite.',
    'Point Information « galerie de panoramas » : ouvre une galerie de panoramas et d’espaces qui mènent directement aux lieux.'
  ]}
];

export function formatChangelogDate(date:string){
  const d=new Date(date+'T12:00:00');
  return Number.isNaN(d.getTime())?date:d.toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'});
}
