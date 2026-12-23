# NovaAI — audit v2 : étendre le registre d'actions existant

Base de lecture : `test-chatgpt` au commit `0918f27` (lecture seule, `main` et `test-chatgpt` non modifiées).
Ce document **remplace la partie « registre » de ma v1** (`docs/novaai-audit-architecture.md`). La v1 proposait un nouveau registre ; le code actuel en contient déjà un, solide. Créer un second système serait une erreur. La cartographie des fonctions de la v1 (§2) reste valable.

## 0. Corrections à ma v1
| Ce que j'avais écrit | Réalité du code |
|---|---|
| « Aucune action exécutable trouvée » | Faux sur 0918f27 : `src/novaAIActions.ts` (113 lignes) contient 5 actions réelles, avec aperçu et une seule étape d'historique. |
| Panneau modal, champ « code privé » dans le chat | Le panneau est maintenant flottant (`aria-modal="false"`). Le code privé n'est demandé qu'en mode « conseil » ; le mode « agir » est entièrement local, sans appel réseau. |
| « Le connecteur Giraffe lit seulement des métadonnées » | Sur `test-chatgpt`, `api/_giraffe-test.js` appelle l'API v2 authentifiée et relaie les fichiers (§5). |
| Statut « déclaré, non retrouvé » | Levé pour les actions, le constructeur et le connecteur. L'action « noms en haut » n'est **pas** encore poussée : je ne l'ai pas lue. |

## 1. État vérifié (0918f27)

| Élément | Fichier | Constat |
|---|---|---|
| Actions | `src/novaAIActions.ts` | Union fermée de 5 types : `close-color`, `center-plan`, `sphere-labels`, `point-palette`, `bar-palette`. |
| Validation | `validateNovaAIActionPlan` | Plan strict `{version:1, actions[1..4]}`, clés exactes, couleurs `#rrggbb`, contraste ≥ 3 pour la barre, une seule action par type. |
| Aperçu | `prepareNovaAIProjectActions` | Fonction pure : renvoie `{next, lines[avant/après/avertissement]}`. Vérifie les préconditions (plan présent, sphères reliées, pack d'images…). |
| Application | `main.tsx` `prepareNovaAIAction` / `applyNovaAIAction` | Jeton unique ; refus si le projet, le panorama, l'espace ou l'instantané ont changé ; un seul `setProject` ; `histRef.last=0` → **une action = un Ctrl+Z**. Réservé au brouillon local TEST. |
| Compréhension | `parseNovaAIActionRequest` / `parseClause` | **Expressions régulières ancrées** (`^…$`) : une phrase par forme reconnue. |
| Chemin modèle | `buildNovaAIModelActionRequest`, `modelActionPlan` | Le modèle ne reçoit que le catalogue statique + la demande, jamais le projet ; il renvoie un JSON validé par le même `validate…`. |
| Panneau | `NovaAIConversation.tsx` (96 l.) | Volet flottant, modes « Agir dans l'éditeur » / « Conseil ». |
| Constructeur | `NovaAIVisitBuilder.tsx`, `novaAIVisitDraft.ts` | Import local, ordre, graphe de liens, brouillon local archivé. |
| Giraffe | `api/_giraffe-test.js`, `GiraffeImportPanel.tsx` | API v2, mandat pilote codé en dur, lecture seule, relais des fichiers. |
| Tests | `tests/novaAIActions.test.ts` (6), `novaAIVisitDraft` (2), `novaaiTestBridge` (11), e2e `novaai-actions-visit` (2) | Couverture de la logique de base ; pas de jeu de phrases. |

## 2. À conserver tel quel
1. Catalogue fermé : le modèle propose, il n'exécute jamais de code ni de correctif libre.
2. Aperçu avant/après **avant** toute écriture, et préconditions explicites (« aucune sphère reliée… »).
3. Jeton + garde d'instantané : une proposition périmée est refusée.
4. Une action = une étape d'historique.
5. Le modèle ne voit pas le projet. C'est le bon réflexe ; je propose de le garder (§4).
6. Mode local sans réseau pour les commandes reconnues.
7. Connecteur : projet pilote figé, hôtes S3 filtrés, signature vérifiée, en-têtes sensibles non relayés, quotas, tailles bornées.

## 3. Limites mesurées dans le code

1. **Cinq endroits à modifier par action** : le type union, le `switch` de validation, la regex dans `parseClause`, le `switch` de préparation, le texte du catalogue dans le prompt. À 100 actions : 500 points de modification qui dérivent les uns des autres.
2. **Le blocage est la regex.** `parseClause` couvre 5 actions avec une dizaine de motifs ancrés. « Supprime en haut les noms des panoramas » ne correspond à aucun. Plus grave : le motif `sphere-labels` accepte déjà « supprime les noms des panoramas sous les sphères ». Le français du catalogue contient donc deux actions voisines (nom en haut, nom sous les sphères) qu'une formulation libre confond. Le registre doit porter les **consignes de distinction** (« ne pas confondre avec… »).
3. **Capacité du prompt : environ 13 actions.** Le préfixe du catalogue fait 792 caractères pour 5 actions (≈ 160 par action) et le message total est plafonné à 3000 (`buildNovaAIModelActionRequest` refuse au-delà). Au-delà d'une dizaine d'actions, le catalogue ne tient plus.
4. **Pas de cibles.** Toutes les actions valent « toute la visite ». Le garde-fou « une seule action par type » (`seen`) interdit de viser deux panoramas ou deux espaces différents dans la même demande. Il faut un champ `cible`.
5. **Deux étapes pour utiliser le modèle** : basculer en « Conseil », saisir un code de 32 caractères, cliquer « demander un plan », puis valider. Le chemin naturel devrait être un seul champ : commande locale d'abord, modèle seulement si elle échoue.
6. **Aperçu textuel seulement** : pas de mise en évidence dans la vue, pas de liste des actions NovaAI appliquées avec annulation individuelle.
7. **Constructeur :** les plans et photos Giraffe sont téléchargés comme fichiers (`downloadCategory`) mais **ne sont pas intégrés** au brouillon (`buildNovaAIVisitDraft` ne crée ni `floorPlans` ni médiathèque ; seule la galerie des panoramas est créée).
8. **Sphères provisoires** : `yaw = (i − (n−1)/2) × 0,65`, `pitch = −0,18`. Les positions ne dépendent que de l'ordre d'import, pas de la géométrie. Rien dans le projet ne distingue une sphère « provisoire » d'une sphère validée.
9. **Connecteur limité au pilote** (`PILOT_ID` en dur) : correct pour un test, mais la généralisation pose la question « quelle société, quel mandat » (§5).

## 4. Extension proposée : un descripteur par action, signatures publiques inchangées

### Principe
Remplacer l'union et les quatre `switch` par **une table de descripteurs**, tout en gardant les mêmes fonctions exportées (`validateNovaAIActionPlan`, `prepareNovaAIProjectActions`, `parseNovaAIActionRequest`, `buildNovaAIModelActionRequest`, `modelActionPlan`). `main.tsx` et le panneau ne changent pas. Migration action par action : les 5 existantes passent en descripteurs sans changement de comportement (les tests existants servent de filet).

```ts
// src/novaAIActions.ts — ajout, pas de second fichier de logique
type Cible = {portee:'projet'|'espace'|'panorama'|'point'; ref?:string};   // ref = libellé symbolique ("cuisine"), jamais un identifiant
interface ActionSpec<A> {
  kind:string;
  doc:string;                   // une ligne pour le catalogue du prompt, avec « ne pas confondre avec… »
  synonymes:string[];           // sert à présélectionner, pas à reconnaître une phrase entière
  risque:'R1'|'R2'|'R3';        // R3 : l'IA ne fait que préparer, jamais appliquer
  portees:Cible['portee'][];    // portées permises
  touche:string[];              // chemins du projet autorisés à changer (vérifié par test)
  schema:ParamSchema<A>;        // valide les paramètres (remplace le switch de validate)
  prepare(project:StudioProject,a:A,cible:CibleResolue,ctx):{next:StudioProject;lines:NovaAIPreviewLine[]};
  regex?:RegExp[];              // facultatif : raccourci local sans modèle, conservé pour les 5 existantes
}
```

Le `validate`, le texte du catalogue, la liste de synonymes et l'aperçu sont **dérivés** du descripteur. Ajouter une fonction = ajouter un descripteur.

### Résolution des cibles sans envoyer le projet
Le modèle renvoie une cible **symbolique** (`{"portee":"panorama","ref":"cuisine"}`). Le code local la résout contre le projet ouvert : correspondance sans accents et sans casse parmi les panoramas ou espaces, « ici » = panorama actif, « ce point » = point sélectionné. Zéro ou plusieurs candidats : une question à l'utilisateur, jamais une devinette. **Aucun nom de pièce ne quitte le navigateur** : la règle actuelle (« le modèle ne reçoit jamais le projet ») est conservée.

### Catalogue qui passe l'échelle
Ne plus coller tout le catalogue dans le message. Les descriptions de descripteurs vivent côté serveur (même contenu, généré par le même module) ; une présélection par synonymes retient 8 à 12 actions envoyées au modèle. Le plafond de 3000 caractères ne bloque plus.

### Un seul champ de saisie
1. Commande locale (`regex`) : instantané, gratuit, hors quota.
2. Sinon, appel automatique du modèle en demandant un plan, puis la **même** carte d'aperçu.
3. Sinon, réponse claire « je ne sais pas encore faire ça » + enregistrement de la demande (liste locale exportable), qui devient la liste des descripteurs à écrire.

### Exemple : « Supprime en haut les noms des panoramas »
```json
{"version":1,"actions":[{"kind":"room-names","visible":false,"modes":["visite","casque"],"cible":{"portee":"projet"}}]}
```
Ce plan correspond à l'action que tu viens de valider en tests. Elle devient un descripteur avec `touche:["hideRoomNames","hideRoomNamesVr"]` et la note « ne pas confondre avec `sphere-labels` (noms sous les sphères) ». Pour « seulement dans la cuisine », la même action reçoit `cible:{portee:"panorama",ref:"cuisine"}` et écrit `scenes[cuisine].showRoomName`. Le test « deux espaces distincts » que tu décris devient un test générique (§7).

### Ordre d'extraction des nouveaux descripteurs
Priorité aux réglages simples déjà présents dans `StudioProject` (une ligne de schéma chacun) : nom des pièces, effets des points (`interactiveEffect`, halo), jour/nuit d'un point (`phase`), retouche d'un panorama (`grade`), panorama de départ, exclusion d'un panorama, renommage, ordre, intro activée, couleur du fond de la barre. Les opérations lourdes (import, compression, remplacement, plans) viennent ensuite, avec `risque:'R2'`.

## 5. Connecteur Giraffe360 : constats et conditions de généralisation

**Bien fait** : projet pilote figé, lecture seule, redirections interdites (`redirect:'error'`), seuls les hôtes S3 de Giraffe acceptés, syntaxe de signature vérifiée, preuve HMAC par média (aucune URL fournie par le navigateur), jeton jamais relayé à S3, en-tête `Content-Security-Policy` sur la réponse, en-tête d'octets contrôlé, quotas (5 lectures/h, 15 relais/h, 360 Mo/h), délai de 90 s, une seule lecture simultanée.

**Points d'attention**
1. **Quotas en mémoire d'instance** : ils se remettent à zéro à chaque démarrage à froid. Acceptable pour un pilote, pas comme garde-fou financier ou de volume.
2. **Plafond de durée d'une fonction** : le relais passe par une fonction serverless (90 s de délai interne). Mesure rapportée : 7 panoramas en ~18 s soit ~2,6 s par panorama, extrapolation **non mesurée** : 30 panoramas ≈ 80 s en séquence. À mesurer avant de promettre un nombre de pièces ; solutions : relais par lots de 3 en parallèle, ou téléchargement direct navigateur → S3 si CORS le permet (c'est la raison de ce relais).
3. **Liaisons entre panoramas** : `normalizeProject` ne conserve que les listes de médias (`panoramas`, `still_photos`, `ai_still_photos`, `floor_plans`, `ai_floor_plans`, `floor_plans_3d`) et écarte volontairement le reste, « liens privés » et nuage de points compris. On ne sait donc pas si l'API expose des liaisons. **Proposition de sonde** (à ajouter à `_giraffe-test.js`, lecture seule) : un mode `?giraffe-test=schema` qui renvoie uniquement les **chemins de champs et leurs types** de la réponse du mandat pilote, jamais les valeurs ni les liens. Réponse définitive à ta question, sans exposer de donnée.
   Ma tentative d'appel depuis cette session a renvoyé **401** (la clé n'a pas été acceptée par mon canal) : je n'ai donc aucune information sur ce schéma.
4. **Généralisation** : la clé donne accès au compte, pas au seul mandat 180. Avant d'ouvrir d'autres mandats : table de rattachement `projet NovaStudio ↔ mandat Giraffe` côté serveur, choisie explicitement par l'utilisateur, jamais un identifiant libre venu du navigateur. C'est la protection contre le mélange de sociétés.
5. **Type `plan-3d`** : l'extension `.glb/.gltf` est acceptée dans le filtre. Tu as précisé que la 3D visée est celle des sphères et incrustations en perspective : garder `plan-3d` hors de la visite tant que ce n'est pas décidé.

## 6. Constructeur de visite : étapes pour passer de « brouillon » à « visite »
1. **Plans** : créer `floorPlans` à partir des fichiers plan téléchargés (format image seulement), un par étage (`floor`/`building` sont déjà lus). Pose des numéros : manuelle au départ.
2. **Photos** : les ranger dans la médiathèque du projet (catégorie « Giraffe »), pas dans les panoramas.
3. **Sphères provisoires marquées comme telles** : ajouter un indicateur de validation (par exemple liste d'identifiants « à vérifier » dans le projet) pour que le contrôle avant publication les signale. Ce champ s'ajoute à `StudioProject` et à `validateProject` : changement de données, à traiter comme tel (migration, test de non-régression).
4. **Placement réel** : si l'API fournit les liaisons (§5.3), s'en servir ; sinon, proposition à valider avec « Vue cible », jamais présentée comme définitive. Une aide par vision (repérer portes et ouvertures dans l'image équirectangulaire) est possible mais coûteuse et non indispensable : à décider **après** mesure du temps de placement manuel.
5. **Ordre du parcours** : l'ordre actuel est celui de l'import. Proposer l'ordre des noms Giraffe, modifiable, sans appel au modèle.

## 7. Tests à ajouter (sur l'existant)
- **Propriété générique par descripteur** : appliquer l'action, vérifier `validateProject`, comparer les chemins modifiés à `touche`, annuler (état précédent rétabli), appliquer deux fois (idempotence). Un seul test paramétré couvre toutes les actions présentes et futures.
- **Isolation de cible** : deux espaces / deux panoramas, l'action ne touche que la cible ; cas « nom en haut » vs « nom sous les sphères » croisés dans les deux sens.
- **Jeu de phrases** : commencer par 40 phrases réelles (les tiennes) avec cas négatifs ; mesurer le taux de bon descripteur, **0 action sur un cas négatif**. Pas de gabarit de 300 phrases avant d'avoir des données d'usage.
- **Catalogue** : le texte envoyé au modèle ne dépasse pas la limite et ne contient aucune donnée de projet.
- **Constructeur** : un test garantit qu'un plan Giraffe devient un `floorPlan` valide et qu'aucune sphère « à vérifier » n'est exportée sans mention.
- **Connecteur** : tests de contrat sur réponses enregistrées et anonymisées, y compris cas d'URL refusées (déjà amorcé par `novaaiTestBridge.test.ts`).
- **À corriger d'abord** : 4 tests échouent déjà sur `main` (`barrePilule` ×2, `dockRoundLogos`, `skinDisposition`) ; vérifier s'ils échouent aussi sur `test-chatgpt` avant de s'en servir comme barrière.

## 8. Phase pilote : 50 à 100 demandes par jour, sans dépense supplémentaire
- **Ce qui compte comme « demande »** : seulement les appels au modèle (mode conseil, plans demandés). Les commandes locales sont gratuites et hors compteur.
- **Plafond dur à deux niveaux** : (1) côté fournisseurs, un plafond mensuel déjà existant sur le compte ou le projet API (à fixer à la valeur que **tu** acceptes, sans l'augmenter) ; (2) côté NovaStudio, un compteur journalier en base : alerte à 40, arrêt à 100 (la table `nvstudio_ai_usage` existe déjà). Le compteur en mémoire actuel ne suffit pas, il se remet à zéro.
- **Mesure à enregistrer par demande** : date, outil choisi, modèle utilisé, jetons entrée/sortie, durée, résultat (appliqué / annulé / refusé / demande inconnue). **Aucune donnée client ni contenu du message.**
- **Dimensionnement** : après 2 semaines, calculer le coût réel par demande depuis les relevés fournisseurs et la part de demandes résolues localement ; ne pas chiffrer avant. Je n'ai pas de grille tarifaire vérifiée ; je n'avance aucun montant.
- **Réduire le volume** : plus la table d'actions s'étend, plus la part locale augmente (§4) ; les demandes inconnues alimentent la liste des descripteurs à écrire.

## 9. Étapes et critères d'acceptation

**P0 (sans toucher au comportement existant)**
1. Transformer `novaAIActions.ts` en table de descripteurs pour les 5 actions. Critère : les 6 tests existants passent sans modification ; mêmes aperçus, mêmes messages d'erreur.
2. Ajouter le champ `cible` et le résolveur local. Critère : tests d'isolation sur deux espaces ; ambiguïté = question.
3. Verser l'action « noms en haut » (celle que tu viens de valider) comme premier nouveau descripteur. Critère : elle ne modifie pas `sphereLabels`.

**P1**
4. Un seul champ de saisie (local puis modèle) et catalogue présélectionné côté serveur.
5. Sonde de schéma Giraffe, puis décision sur les liaisons.
6. Plans et photos Giraffe intégrés au brouillon ; sphères marquées « à vérifier ».
7. Compteur journalier en base et plafonds fournisseurs.

**P2**
8. 15 à 20 descripteurs de réglages (§4, liste d'extraction) ; mise en évidence des éléments visés dans la vue ; liste des actions NovaAI avec annulation individuelle.
9. Généralisation du connecteur avec table de rattachement projet ↔ mandat.

**P3**
10. Opérations lourdes `R2` (compression, remplacement, ordre des panoramas) ; publication assistée en préparation seulement, bouton humain, aucun lien existant modifié par l'IA.

## 10. Ce qui reste à valider auprès de toi
1. Pousser l'action « noms en haut » sur `test-chatgpt` pour que je la lise et la migre en descripteur.
2. Autoriser une sonde de schéma Giraffe (noms de champs seulement).
3. Où placer le compteur journalier : table `nvstudio_ai_usage` existante, ou compteur propre à NovaAI.
