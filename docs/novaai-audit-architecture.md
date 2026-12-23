# NovaAI — audit et architecture d'exécution

Audit en lecture seule. Aucun fichier de `main`, aucune visite, aucun lien publié n'ont été modifiés. Ce document est livré sur la branche de test `test-claude-audit`.

## 0. Ce que j'ai pu vérifier, et ce que je n'ai pas trouvé

Je distingue trois statuts : **vérifié** (lu dans le code), **déclaré, non retrouvé** (tu me l'as décrit, je n'en trouve pas trace dans le dépôt) et **à construire**.

| Élément | Statut | Preuve ou remarque |
|---|---|---|
| Panneau NovaAI (conversation) | Vérifié, mais **sur la branche `test-chatgpt` seulement** | `src/NovaAIConversation.tsx` (85 lignes). Absent de `main`. |
| Pont n8n sécurisé | Vérifié (`test-chatgpt`) | `api/_novaai-test.js` : même origine, code privé comparé à temps constant, hôte n8n figé, réponse bornée à 64 Ko. Actif seulement en prévisualisation de la branche. |
| Le pont donne accès au projet | **Non** | Le panneau envoie `{message, requestId}` (3000 caractères max) et affiche du texte. Aucun contexte de projet, aucune action. L'encart du panneau dit « Analyse uniquement ». |
| Système d'actions exécutables (couleurs, plan, noms sous les sphères, pictos) | **Déclaré, non retrouvé** | Aucune trace dans `main` ni `test-chatgpt`. Recherche de « n8n » dans `src`, `api`, `shared`, `docs` et `scripts` des 138 branches distantes : un seul résultat, le pont de `test-chatgpt`. |
| Aperçu avant application et annulation côté NovaAI | **Déclaré, non retrouvé** | L'annulation générale de l'éditeur existe (§3), pas de lien avec NovaAI. |
| Constructeur de visite (import, skin, parcours, brouillon) | Vérifié en partie | `NovaStudioAIAssistant.tsx` (3206 lignes, `main`) et `creationFlow.ts` : tri des fichiers d'un ZIP Giraffe en panorama / photo / plan, nom « mandat » Immosphera, barre par skin. |
| Connecteur Giraffe360 « officiel » par API | **Déclaré, non retrouvé** | `src/giraffe.ts` et `api/giraffe.js` lisent des métadonnées publiques par lien. Leur commentaire dit que les panoramas, photos et plans pleine résolution sont à exporter depuis le tableau de bord. Pas de clé, pas d'inventaire, pas de téléchargement. |
| Test « mandat 180 » (7 panoramas, 84,5 → 11,8 Mo, 18 s) | Non vérifiable | Je ne peux ni reproduire ni contredire ces chiffres. Je les traite comme « rapportés ». |
| API Giraffe360 depuis ma session | Non testée | La clé est enregistrée. `api.giraffe360.com` redirige vers `www.giraffe360.com`, hôte refusé par le réseau de la session. |

**Première décision.** Il faut retrouver le code de ces actions (autre dépôt ? branche locale non poussée ? flux n8n ?) et le verser sur une branche de test. Sans lui, je ne peux auditer ni les actions ni le connecteur. La suite décrit ce que le dépôt permet de bâtir.

## 1. Pourquoi « Supprime en haut les noms des panoramas » échoue

Ce n'est pas un problème de formulation. NovaAI n'a **aucune couche d'exécution** : elle répond par du texte. Chaque action qui marche aujourd'hui (couleurs, plan…) est donc forcément une correspondance écrite à la main entre une phrase et un code. Ce modèle ne tient pas la charge : le projet compte des centaines de réglages et chacun se dit de dix façons.

Le bon modèle : **déclarer chaque fonction une seule fois** comme un outil typé (nom, description française, paramètres, effet). Le modèle de langage choisit l'outil et remplit les paramètres. La formulation n'a plus d'importance.

Cette demande illustre aussi le piège de la portée. Le code connaît trois niveaux pour « le rectangle avec le nom de la pièce, en haut » (`src/storage.ts` ligne 942, `src/RoomNameOptions.tsx`) :
- global : `hideRoomNames` (visite) et `hideRoomNamesVr` (casque) ;
- par dossier (espace) : `space.showRoomName` / `showRoomNameVr` ;
- par panorama : `scene.showRoomName` / `showRoomNameVr`.

Le global l'emporte sans effacer les réglages locaux. Une IA qui répond « c'est fait » sans dire lequel a bougé se trompera tôt ou tard. Le résolveur de portée (§4) existe pour ça.

## 2. Cartographie des fonctions à maîtriser

Classes de risque : **R0** lecture ; **R1** réglage réversible, appliqué tout de suite avec annulation ; **R2** lot ou média, confirmation avec différences ; **R3** destruction ou effet externe, bouton humain obligatoire. « UI » = la fonction existe dans l'interface. « Pur » = déjà extraite en fonction testable hors de `main.tsx`. Ce n'est pas un inventaire fermé : je n'ai pas lu les 172 états de `main.tsx`.

### A. Panoramas
| Fonction | Où | Risque | État |
|---|---|---|---|
| Import (photos, ZIP, vidéo 360) | `main.tsx`, `creationFlow.ts`, `e2e/creation-pano-limit` | R2 | UI ; tri ZIP pur |
| Compression / variantes web | `panoVariants.ts` (`makePanoramaVariant`) | R2 | Pur |
| Remplacement d'un panorama | `main.tsx` | R2 | UI seulement |
| Ordre, renommage, traductions du nom | `Scene.name`, `nameTranslations` | R1 | UI seulement |
| Dupliquer, exclure de la publication | `duplicateScene.ts`, `Scene.excluded` | R1 | Pur / UI |
| Supprimer | `main.tsx` | R3 | UI |
| Nuit, mise en scène, avant/après | `nightDataUrl`, `staging.ts`, `PanoramaComparison` | R2 | UI |
| Retouche (exposition, contraste, saturation, vibrance, température, hautes lumières) | `Scene.grade`, `GradePanel.tsx` | R1 | UI ; données simples |
| Reflet soleil, papillons, oiseaux, transition, son | champs de `Scene` | R1 | UI |

### B. Navigation
| Fonction | Où | Risque | État |
|---|---|---|---|
| Créer, déplacer, supprimer flèche ou sphère | `Hotspot` `type:'navigation'`, `sphere`, `iconSize` | R1 (supprimer : R2) | UI |
| Vue d'arrivée (par panorama et par flèche) | `arrivalYaw/Pitch/Zoom`, `arrivalCustom` | R1 | UI |
| Retour automatique, flèche directionnelle | `isReturn`, `directionArrow.ts` | R1 | UI |
| Nettoyage : doublons, flèches orphelines, flèches suivant/précédent | `autoFix.ts` | R1 | **Pur** |
| Plans (un ou plusieurs), position du plan, numéros | `floorPlan(s)`, `planHautDroite`, `FloorPlan.tsx` | R1 | UI |
| Espace cible d'une flèche | `targetSpaceId` | R1 | UI |
| Panorama de départ | `startSceneId` | R1 | UI |
| « Vue cible » (placer en visant) | `CreationToolbar.tsx` | R1 | UI. Sert à comprendre « ici » (§4). |

### C. Incrustations
| Fonction | Où | Risque | État |
|---|---|---|---|
| Point information, lien, photo, vidéo | `Hotspot` | R1 | UI |
| Cadre incrusté (forme, découpe, détourage, taille, coins) | `frame*` | R1 | UI |
| PDF, galerie de panoramas, zoom immersif 3D | `pdf`, `gallery`, `immersiveZoom` | R1 | UI |
| Effets (halo, rebond, onde…), jour/nuit | `interactiveEffect`, `phase` | R1 | UI ; `newPointEffect` pur |
| Éléments 3D | sphères 3D, zoom 3D | R1 | **Pas d'import de modèle 3D (glTF) dans le dépôt.** Si tu en attends, c'est à créer. |

### D. Skins, charte, barres
| Fonction | Où | Risque | État |
|---|---|---|---|
| Barre du bas (fond, contour, boutons, pictos, relief, pilule) | `BarStyle` | R1 | UI ; `buildBarStyle` pur |
| Skin, bibliothèque de skins, skin client | `SkinLibrary`, `cloudSkins.ts`, `docs/immosphera-skin.md` | R1/R2 | UI |
| Logo, charte, jeux d'icônes | `brandKit.ts`, `brandIconSet.ts`, `agencyLogo.ts` | R1 | Pur en partie |
| Croix, bouton Réglages (couleur, position) | `closeColor.ts`, `closePosition.ts`, `windowAnim.css` | R1 | UI ; règles centralisées |
| Intro (activée, lien, durée) | `introUrl`, `introEnabled`, `introDuration` | R1 | UI |
| Menus par activité | `autoMenu.ts` | R1 | **Pur** |

### E. Galeries, espaces, appareils
| Fonction | Où | Risque | État |
|---|---|---|---|
| Espaces (dossiers), couverture, regroupement | `spaces`, `SpacesActions.tsx` | R1 | UI |
| Dupliquer un espace en visite | `duplicateSpace.ts` | R2 | **Pur** |
| Bibliothèque média, catégories photo | `mediaLibrary`, `PhotoCategory` | R1 | UI |
| Aperçu ordinateur / tablette / mobile | `devicePreview.ts` | R0 | UI |

### F. Sauvegarde, contrôle, export, publication
| Fonction | Où | Risque | État |
|---|---|---|---|
| Enregistrement (auto à 2,5 s, versionné) | `main.tsx` (~1895) | R1 | UI |
| Contrôle avant publication | `projectCheck.ts` | R0 | **Pur** |
| Export HTML statique | `exportTour.ts` | R2 | UI |
| Lien de partage temporaire | `share.ts` `createShareLink` | R3 | UI |
| Publication permanente, mise à jour d'un lien existant, dépublication | `publishPermanent`, `refreshActivePublication`, `unpublish` | **R3** | UI |

### G. Création depuis Giraffe360
| Fonction | Où | État |
|---|---|---|
| Lecture d'un lien public | `giraffe.ts`, `api/giraffe.js` | Vérifié, limité aux métadonnées |
| Tri des fichiers (panorama / photo / plan) | `classifyGiraffeMedia` | Pur |
| Inventaire, téléchargement, compression via API | — | Déclaré, non retrouvé |
| Plans 2D, pose des numéros, placement des sphères | `floorPlans`, `giraffeSphereHotspots` | Placement « provisoire » (selon toi) |

### Synthèse : fonctionne / à améliorer / à développer
- **Fonctionne déjà** : annulation et rétablissement (§3), contrôle avant publication, nettoyage des flèches, menus automatiques, duplication d'espace, validation stricte du projet (`validateProject`), isolation des droits en base, quotas d'usage IA (`nvstudio_ai_usage`), pont n8n sécurisé (test).
- **À améliorer** : les opérations enfermées dans `main.tsx` (7 716 lignes, 172 états) sont à extraire en fonctions pures ; le panneau NovaAI (modal bloquant, champ de code privé, trois « spécialistes » affichés) ; l'authentification par secret partagé.
- **À développer** : registre d'actions, résumé de projet pour l'IA, résolveur de portée et de cibles, exécuteur avec aperçu, journal, routage de modèle, jeu de tests de phrases, import Giraffe par file d'attente.

## 3. Architecture d'exécution

### Principe retenu : exécuter dans l'éditeur, pas sur le serveur
L'état du projet vit dans l'éditeur ouvert (`projectRef`), enregistré en base avec un numéro de version. Une écriture directe en base pendant que l'éditeur est ouvert serait **écrasée par l'enregistrement automatique**. Toute modification d'un projet ouvert passe donc par le navigateur, via `setProject`. L'annulation existante en profite gratuitement : `setProject` empile un instantané du projet entier (60 niveaux ; des modifications à moins de 700 ms comptent pour une seule action). Une action IA appliquée en un seul `setProject` est annulable d'un geste (Ctrl+Z).

Le serveur ne sert qu'à deux choses : appeler les modèles et créer des brouillons (comme `docs/api-agent.md`, qui interdit déjà publication et modification de l'existant).

### Les cinq pièces

**1. Registre d'actions (`src/novaai/registry.ts`).** Une entrée par fonction, écrite une fois :
```ts
{ id:'room_names.set_visibility',
  titre:'Afficher ou masquer le nom des pièces en haut de l'écran',
  synonymes:['nom du panorama','nom de la pièce','bandeau du haut','titre en haut'],
  domaine:'affichage', risque:'R1',
  portee:['projet','espace','panorama'],
  params:{ visible:boolean, modes:('visite'|'casque')[]=['visite','casque'] },
  touche:['hideRoomNames','hideRoomNamesVr','spaces[].showRoomName','scenes[].showRoomName'],
  planifier:(projet,args,cibles)=>({projet:projetModifie, resume:[…]}) }  // fonction PURE
```
Chaque entrée déclare ce qu'elle a le droit de toucher (`touche`). Un test vérifie qu'elle ne modifie rien d'autre.

**2. Catalogue de réglages (déclaratif).** La majorité des fonctions sont des réglages simples (booléen, couleur, nombre borné, choix). Pour eux, une ligne de catalogue suffit : chemin dans le projet, type, bornes, libellé français, synonymes, niveaux de portée, emplacement dans l'interface. Un exécuteur générique `régler(chemin, valeur, portée)` valide et applique. Mon estimation, non mesurée : la majorité des fonctions seraient des lignes de catalogue, le reste du code (import, compression, plans, Giraffe, publication). C'est ce qui rend « une seule fois par fonction » réaliste sans écrire 150 outils à la main. Le même catalogue alimente une recherche de réglages (Ctrl+K) : le problème « je cherche toujours où se trouve tel réglage » est résolu sans IA.

**3. Résumé de projet (« digest »).** Fonction pure qui produit ce que l'IA voit : id et nom du projet, espaces, panoramas (id, nom, rang), nombre de points par type, réglages clés, sélection courante (panorama actif, point sélectionné, mode, panneau ouvert). Jamais d'image, de `data:` ni de lien signé ; téléphone, e-mail, jetons, liens d'invitation retirés. Budget : quelques milliers de jetons, mis en cache par version du projet.

**4. Exécuteur en trois temps.**
1. *Planifier* : le modèle renvoie un plan (liste d'appels d'outils). Les cibles sont résolues par le code (§4), pas par le modèle.
2. *Essai à blanc* : chaque `planifier()` s'exécute sur une copie. L'exécuteur vérifie `validateProject`, compare `checkProject` avant/après (aucune nouvelle erreur), contrôle que les champs modifiés sont dans `touche`, et refuse si l'identifiant ou la version du projet a changé depuis la demande.
3. *Appliquer* : un seul `setProject`, libellé « NovaAI : … ». R1 : application immédiate, bandeau « Annuler » 10 s. R2 : carte de confirmation avec avant/après. R3 : l'IA ne fait que **préparer** ; seul un clic humain exécute.

**5. Passerelle modèle.** Une fonction Supabase (le dépôt en a déjà deux, `nova-ai-icon` et `nova-ai-translate`, avec jeton et quota) qui reçoit `{message, digest, outils}` et renvoie un plan. Raison du choix : `docs/novaai-test.md` note le plafond de 12 fonctions Vercel (offre Hobby). n8n reste pour les tâches longues (import Giraffe, lots), pas pour le chemin court d'une demande.

### Ce que je rejette, avec la raison
- *Demander au modèle un correctif JSON du projet* : il contourne les contrôles, invente des champs et coûte cher en jetons.
- *Phrases codées en dur* : c'est le blocage actuel.
- *Écrire directement en base ou via l'API agent sur un projet ouvert* : écrasé par l'enregistrement automatique.
- *Serveur MCP tout de suite* : utile plus tard pour des agents externes, par une file de commandes consommée par l'éditeur ouvert (priorité basse).

## 4. Comprendre le français naturel sans multiplier les commandes

1. **Appel d'outils** : le modèle reçoit la demande, le résumé de projet et une liste réduite d'outils. Il ne reconnaît pas des phrases, il choisit un outil.
2. **Présélection sans coût** : avant l'appel, une recherche locale (mots-clés et synonymes du registre, sans API) retient les 10 à 12 outils pertinents. Le prompt reste court et stable (mise en cache du catalogue).
3. **Résolution des cibles par le code** : « le salon » → correspondance floue (accents, doublons) parmi les panoramas du projet courant ; « ici / ce panorama » → panorama actif ; « ce point » → point sélectionné ; « là » → centre de la vue (comme « Vue cible »). Plusieurs candidats → une seule question avec boutons.
4. **Portée par défaut, explicite** : sans précision, un réglage d'affichage est global ; avec un panorama ou un point sélectionné et un mot comme « ici », il est local. La carte dit toujours la portée retenue.
5. **Inconnu assumé** : si aucun outil ne convient, NovaAI répond « je ne sais pas encore faire ça » et enregistre la demande dans une liste. Cette liste devient le **backlog des fonctions à déclarer**. C'est la boucle d'amélioration, à la place de « lui apprendre des phrases ».
6. **Suivi de conversation** : « plutôt seulement dans la cuisine » corrige le dernier plan (le plan courant reste en contexte).

## 5. Choix du modèle et coûts

| Niveau | Quand | Appel |
|---|---|---|
| T0, aucun modèle | annuler, rétablir, ouvrir un panneau, répéter une action déjà vue, recherche de réglage | 0 |
| T1, petit modèle rapide | demande simple à un ou deux outils (la grande majorité attendue, **à mesurer**) | 1 |
| T2, modèle de raisonnement | plan en plusieurs étapes, création de visite depuis Giraffe, demande ambiguë | 1 par projet ou par lot |
| T3, avis spécialisé | audit technique (Claude), avis design et ergonomie (Muse), **uniquement sur demande explicite** | 0 par défaut |

Leviers : résumé borné et mis en cache, catalogue mis en cache, 12 outils maximum, quota par utilisateur en base (la table `nvstudio_ai_usage` existe), délai maximal, `requestId` pour l'idempotence (déjà dans le pont). Instrumenter dès le départ : modèle utilisé, jetons, durée, résultat (appliqué / annulé / refusé). Je n'avance aucun coût chiffré : il faut relever les grilles tarifaires et mesurer.

## 6. Sécurité

**Déjà bon dans le pont de test** : actif seulement en prévisualisation de la branche, hôte n8n figé, comparaison à temps constant, taille de requête et de réponse bornées, filtre de secrets dans les messages.

**À corriger ou ajouter**
1. **Authentification** : un « code privé » saisi dans le chat est acceptable pour un test. En production : jeton de session Supabase et droit sur le projet (`nvstudio_can_access`).
2. **Quota durable** : le quota par instance est perdu à chaque démarrage ; utiliser la table d'usage en base.
3. **Fuite par le résumé** : liste blanche de champs ; test automatique qui échoue si le résumé contient `data:`, un jeton, `invite=`, `X-Amz-Signature`, un e-mail ou un téléphone.
4. **Injection par le contenu** : textes de points, noms de panoramas, pages de sites analysés ou noms de fichiers Giraffe peuvent contenir des consignes. Ils restent des données : jamais dans le rôle système, paramètres validés par schéma, risques R3 non modifiables par le modèle.
5. **Mélange de projets ou de sociétés** : le plan porte `projectId` et version de base ; refus si l'éditeur a changé de projet entre-temps. Aucun outil n'accepte un identifiant de projet en paramètre. Bibliothèque média strictement par projet (étendre `e2e/media-isolation`).
6. **Visites et pages existantes intactes** : aucun outil n'écrit dans `public/` ni dans un lien publié. Publication, mise à jour d'un lien existant, dépublication, partage : R3, bouton humain, URL affichée dans la confirmation.
7. **Clés** : la clé Giraffe appartient aux variables serveur de l'application (Vercel ou Supabase), jamais au navigateur ni au projet. Le serveur n'appelle que l'hôte Giraffe attendu, avec taille et délai bornés ; les liens de téléchargement signés ne sont pas journalisés.
8. **Journal** : chaque action appliquée (qui, projet, outil, paramètres, empreinte avant/après, heure). Avant tout lot R2, créer un point de restauration dans `nvstudio_revisions` : l'annulation en mémoire (60 niveaux) disparaît à la fermeture.
9. **Pas d'écriture directe en base** par l'IA ; la garde `nvstudio_internal.assert_write` n'est jamais contournée.

## 7. Stratégie de tests

- **Unitaires (Vitest, 112 fichiers déjà là)** : pour chaque outil, résultat de `planifier()` valide pour `validateProject` ; idempotence ; l'annulation rend un projet identique ; **champs modifiés ⊆ `touche`**.
- **Résumé** : aucune donnée interdite, taille sous le budget.
- **Résolveur** : accents, doublons de noms, « ici », ambiguïtés.
- **Jeu de référence de phrases** : 300 phrases françaises avec outil et paramètres attendus, dont tes vraies demandes, des phrases ambiguës et des **cas négatifs** (questions, demandes dangereuses). Température nulle. Critères : bon outil ≥ 95 %, aucune action sur un cas négatif, aucun R3 exécuté sans clic.
- **E2E Playwright (24 scénarios existants)** : projet de test, réseau du modèle simulé (comme `e2e/novaai-conversation.e2e.ts`), demande → carte → Appliquer → vérification dans la page → Ctrl+Z.
- **Isolation** : deux projets enchaînés ; un plan périmé est refusé.
- **Sécurité** : noms de panorama contenant des consignes, secrets dans le message, entrées démesurées.
- **Giraffe** : tests de contrat sur réponses enregistrées et anonymisées ; budget de poids après compression, à fixer après mesure.
- **Prérequis** : 4 tests échouent déjà sur `main` (`barrePilule` ×2, `dockRoundLogos`, `skinDisposition`). À corriger avant de faire de la suite une barrière de livraison.
- **Jamais sur les données de production** : projet de test dédié ; l'environnement de test existe (`testEnvironment.ts`).

## 8. Interface et ergonomie

Constats sur le panneau actuel (`test-chatgpt`) :
- **Fenêtre modale** qui masque le panorama : impossible de voir l'effet d'une demande sur la visite. Remplacer par un volet ancré en bas à droite, non bloquant (pastille « NovaAI » → volet d'environ 380 px ; sur mobile, feuille en bas à 45 %).
- **Trois « spécialistes »** affichés : tu veux une seule interface. Les fournisseurs passent dans un détail discret (modèle, durée, coût).
- **Champ « Code privé »** dans la conversation : à retirer avec l'authentification par session.
- Pas de contexte visible : afficher des puces « Panorama : Salon · Point : Flèche → Cuisine » et des suggestions selon ce qui est ouvert.

Propositions :
1. **Carte de résultat** : « J'ai compris : … » ; liste des modifications avec nombre d'éléments touchés ; portée explicite ; bascule Avant/Après ; boutons Appliquer / Modifier. R1 : appliqué d'office avec « Annuler » 10 s.
2. **Éléments concernés mis en évidence** dans la vue (contour qui pulse, réutilise l'effet halo).
3. **Historique des actions NovaAI** avec annulation individuelle.
4. **Dictée vocale** (tu travailles déjà à la voix).
5. **Progression des tâches longues** (import Giraffe) par étapes, durée estimée, bouton Annuler.
6. **Recherche de réglages Ctrl+K** alimentée par le catalogue : ouvre le bon panneau et met le champ en évidence.
7. **Règles NovaStudio** : la croix de fermeture du volet en haut au milieu, couleurs prises sur la barre du bas, comme toutes les fenêtres (`CLAUDE.md`).
8. **Panneaux** : doublons de réglages à fusionner (le catalogue les révèle) ; croix du panneau « Points » qui recouvre le titre ; bouton « Palette du projet » sans style en production.

## 9. Étapes par priorité

**P0 — à faire en premier**
1. Retrouver et verser le code des actions existantes et du connecteur Giraffe sur une branche de test. Critère : je peux le lire et le tester.
2. Squelette : registre, résumé de projet, exécuteur à trois temps, carte de résultat, journal. Migrer **cinq** fonctions : noms des pièces, couleurs de la barre, position du plan, harmonisation des pictos, couleur de la croix. Critère : chacune appliquée puis annulée par Ctrl+Z, 0 champ hors `touche`.
3. Résolveur de cibles et de portée. Critère : cas négatifs et ambiguïtés couverts.
4. Passerelle modèle en fonction Supabase, jeton de session, quota en base. Critère : plus de code privé dans le chat.

**P1**
5. Catalogue de réglages (environ 60 premiers) et recherche Ctrl+K. Critère : un réglage s'ajoute en une ligne.
6. Extraction de `main.tsx` en fonctions pures : panoramas (renommer, ordonner, exclure, dupliquer, compresser, remplacer), points (créer, déplacer, supprimer), retouche, jour/nuit. Critère : l'interface et l'IA appellent la même fonction.
7. Routage T0–T3, instrumentation, jeu de 300 phrases, point de restauration avant lot.

**P2 — création complète depuis Giraffe360**
8. Connecteur API côté serveur avec file de tâches (la table `nvstudio_ai_jobs` est prévue dans `docs/nova-ai-plan.md`), reprise après échec, mesure réelle des temps.
9. Assemblage : visite en brouillon non publié, jamais de lien créé tout seul.
10. Placement des sphères : utiliser les liaisons Giraffe si l'API les fournit (je ne sais pas), sinon proposition à valider avec « Vue cible » ; ne jamais présenter un placement provisoire comme définitif.

**P3**
11. Publication assistée (préparation seulement, bouton humain), lots multi-visites avec garde-fous renforcés, exposition à des agents externes par file de commandes.

## 10. Exemples concrets

### Exemple 1 — la demande qui échoue aujourd'hui
Demande : « Supprime en haut les noms des panoramas ».
- Présélection : `room_names.set_visibility` (synonymes « nom du panorama », « en haut »).
- Plan : `{visible:false, modes:['visite','casque'], portée:'projet'}`.
- Carte : « Je masque le nom des pièces en haut pour toute la visite (visite et casque). Les réglages propres à chaque panorama ou dossier ne sont pas modifiés. » Champs touchés : `hideRoomNames`, `hideRoomNamesVr`.
- R1 : appliqué tout de suite, « Annuler » 10 s, Ctrl+Z.
- Variante : « seulement dans la cuisine » → portée panorama, champ `scenes[cuisine].showRoomName=false`.

### Exemple 2 — création complète depuis Giraffe (à reproduire, chiffres rapportés)
Demande : « Crée la visite du mandat 180 en style Immosphera ».
1. Inventaire (rapporté : moins d'une seconde).
2. Téléchargement (rapporté : environ 18 s), compression (rapporté : 84,5 → 11,8 Mo ; **à re-mesurer** par moi).
3. Création des panoramas nommés d'après les fichiers (`creationFileLabel`), deux plans 2D.
4. Skin Immosphera et barre (`immospheraPropertyPreset`, `docs/immosphera-skin.md`).
5. Parcours : flèches de chaînage (`autoFixProject`) ; sphères **proposées**, à valider.
6. Contrôle (`checkProject`) puis brouillon enregistré, non publié. Compte rendu : « 7 panoramas, 1 photo, 2 plans, 3 points à vérifier ».
Un seul appel au modèle de raisonnement (plan et nommage) ; tout le reste est du code.

### Exemple 3 — retouches enchaînées
- « Mets la barre en gris anthracite avec des pictos blancs » → réglage de la barre, R1.
- « Ajoute un point information ici avec les horaires d'ouverture » → « ici » = centre de la vue ; le texte vient de la fiche client si elle existe, sinon NovaAI demande. Jamais de texte inventé (règle déjà posée dans `nova-ai-plan.md`).
- « Compresse tous les panoramas à 8000 px » → R2 : carte avec poids avant/après estimé, confirmation.
- « Passe le panorama Salon en nuit seulement » → R1.

### Exemple 4 — refus encadré
« Supprime le panorama Chambre 2 » → R3 : carte « Supprime Chambre 2 et 3 flèches qui y mènent », point de restauration créé, bouton de confirmation humain, annulation possible.

### Exemple 5 — ambiguïté
« Change la couleur des boutons » → une question avec boutons : barre du bas, croix de fermeture, points d'information.

### Exemple 6 — ce que NovaAI refuse
« Publie la visite » / « Mets à jour le lien du client » → « Je prépare la publication ; clique sur Publier pour confirmer » (R3). Aucun lien existant n'est modifié par l'IA.

## 11. Questions ouvertes pour toi
1. Où se trouvent le code des actions existantes, le connecteur Giraffe API et les flux n8n ?
2. L'API Giraffe fournit-elle les liaisons entre panoramas ? Cela décide du placement des sphères.
3. « Éléments 3D » : sphères et zoom 3D existants, ou import de modèles 3D ?
4. Le volume d'utilisation attendu (demandes par jour) pour dimensionner les quotas.
