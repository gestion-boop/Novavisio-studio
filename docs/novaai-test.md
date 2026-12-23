# NovaAI — expérimentation TEST

Dans le build `test-chatgpt`, le bouton flottant NovaAI reste accessible en Édition et en Aperçu, sans bloquer la visite. Deux modes distincts : **Agir dans l’éditeur** interprète un petit catalogue de commandes locales déterministes sans appel modèle ; **Consulter les IA** envoie uniquement le texte expressément choisi à n8n pour analyse. Les réponses des modèles sont du texte, jamais du HTML ni du code exécuté. Le code privé reste uniquement en mémoire tant que le panneau est ouvert. Aucun projet, média, photo, historique ou identifiant n’est joint à une demande.

## Pont serveur Vercel

Route `GET/POST /api/agent/health?novaai-test=1` (dispatch explicite depuis la fonction Health existante ; code dans `api/_novaai-test.js`, aucun nouvel endpoint serverless pour respecter le plafond Hobby de 12 fonctions). L’ancienne route `/api/agent/health` sans ce sélecteur reste inchangée. Le pont est désactivé sauf `VERCEL_ENV=preview` et `VERCEL_GIT_COMMIT_REF=test-chatgpt`. Sur la branche test uniquement, configurer les variables suivantes côté serveur (pas de préfixe public, pas d’inclusion dans un build ni de copie en production) :

- `NOVAAI_N8N_WEBHOOK` : URL `https://novastudio-ai-test.app.n8n.cloud/webhook/<chemin>` sans identifiant dans l’URL, sans redirection.
- `NOVAAI_N8N_SECRET` : clé aléatoire haute entropie pour le Webhook, distincte du code privé. L’en-tête envoyé à n8n est `X-NovaAI-Key`.
- `NOVAAI_ACCESS_SECRET` : code privé haute entropie (au moins 32 caractères ASCII imprimables, max 512), seulement connu de l’utilisateur autorisé et du serveur. L’en-tête propriétaire n’est jamais transmis à n8n.
- `NOVAAI_MUSE_READY=1` seulement si le vrai fournisseur Muse est connecté et testé ; sinon omettre.

Le GET fournit uniquement l’état de configuration, pas une preuve d’exécution du modèle. Le POST exige même origine HTTPS et le code propriétaire, transmis dans Authorization: Bearer. Il n’accepte que `{message,requestId}` avec 3 000 caractères au plus, refuse les formats de secrets/URL privées courants, limite taille et délai, ne suit pas les redirections et ne retransmet pas les erreurs API brutes. Les cinq demandes par heure et l’exécution unique simultanée sont **une défense par instance chaude, pas un quota global** : prévoir une limite persistante côté n8n et des limites financières chez les fournisseurs.

Le workflow n8n doit être authentifié, sans accès NovaStudio Cloud, GitHub en écriture ni publication. Il reçoit `{message,requestId}` et doit retourner un JSON :

```json
{"answer":"Bilan en français", "providers":[{"id":"openai","status":"complete","text":"Analyse"},{"id":"claude","status":"skipped"},{"id":"muse","status":"skipped"}]}
```

Les seuls IDs sont `openai`, `claude`, `muse`. Les statuts sont `complete`, `skipped`, `error`. Une réponse incomplète ou un Muse prétendument complet alors que non configuré est refusé. Ne jamais présenter une simulation comme un résultat du véritable Muse. La limite de traitement du webhook doit rester sous 95 secondes. Aucun échec ne provoque une relance automatique.

## Vérification

`npm test -- tests/novaaiTestBridge.test.ts` contrôle les gardes et contrat réseau. `VITE_NV_TEST_CHATGPT=1` avec un build/serveur de test isolé permet d'exécuter `e2e/novaai-conversation.e2e.ts`, réseau n8n simulé uniquement pour ce test de l'interface. Le test réel de bout en bout doit être réalisé avec le propriétaire, via l'aperçu Vercel protégé, une demande non confidentielle et les crédits autorisés. Aucun passage sur main dans cette expérimentation.

## Actions et création locales (sans appel modèle)

Le catalogue d'actions typées, `src/novaAIActions.ts`, reconnaît les couleurs de croix (la position n’est pas implémentée dans ce build), le centrage du bouton Plan si un plan existe, les noms sous les sphères, les couleurs des pictos générés et la palette des boutons intégrés lorsque le pack n’est pas menacé. La proposition affiche les valeurs avant/après, bloque les actions non supportées ou ambiguës et conserve le projet/scène/espace d’origine jusqu’à validation. L’application est une vraie modification de l’état du projet par l’historique de l’éditeur (annulable). Aucun déploiement, publication, ni écriture Cloud. Un JSON strict `{"version":1,"actions":[{"kind":"center-plan","enabled":true}]}` peut être vérifié comme proposition ; les champs inconnus, commandes arbitraires et opérations destructives sont refusés. Dans le mode connecté, « Proposer des actions via NovaAI » ajoute le catalogue statique au seul texte volontairement saisi (maximum combiné 3 000 caractères). Seul le JSON entier de la contribution `providers.openai.text` complète est interprété ; « Vérifier et préparer les actions » utilise le même registre local et ne modifie rien avant confirmation. Toute réponse non conforme reste un avis ; aucune action n’est proposée.

**Créer une visite** importe localement les panoramas JPG/PNG/WebP 2:1, utilise la compression de l’éditeur, permet de renseigner le nom, les langues, la palette et l’ordre des scènes, puis propose un graphe bidirectionnel déterministe. Chaque scène, point et bouton a un nouvel identifiant. Les vraies sphères 3D, galerie et retour au départ sont construits dans un `StudioProject` validé. Les coordonnées restent provisoires à aligner sur la géométrie réelle. Un plan JSON strict `{"version":1,"order":["P1","P2"],"links":[{"from":"P1","to":"P2"}],"skin":"novatour"}` ne contient que des identifiants abstraits ; graphe connexe, sans doublons ou liens externes. Le parcours automatique local fonctionne même sans IA. La création finale est une transaction IndexedDB qui archive l'ancien projet (et la version enregistrée s’il y avait des modifications) avant de sauvegarder le nouveau pointeur, annulée entièrement si conflit ou quota. Archives exportables via le constructeur. Le classique wizard reste accessible depuis le constructeur et Fichier → Nouveau projet. Aucun faux logo, lien, plan d’étage, adresse ou information client ajouté. Import Giraffe direct, position géométrique des points à partir des plans et orchestration générale distante restent à développer.
