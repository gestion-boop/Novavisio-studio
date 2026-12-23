# NovaAI — expérimentation TEST

Menu → NovaStudio AI ouvre le coordinateur dans le build `test-chatgpt`. L’assistant de création précédent reste accessible depuis cet écran et via Fichier → Nouveau projet. Aucun projet, média, photo, historique ou identifiant n’est joint à une demande : seul le texte explicitement envoyé et un identifiant aléatoire passent au pont. Les réponses sont du texte, jamais du HTML ni des commandes. Le code privé n’est pas enregistré dans le navigateur, et disparaît à la fermeture de l’écran.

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
