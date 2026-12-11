# NOVA AI — pilote 01

Assistant autonome dans son déploiement, dérivé du modèle NovaStudio, non intégré à l'éditeur de production.

## Audit de NovaStudio (614faebcdafefe676c527db6db502fc3659b0171)

| Zone | Constat | Choix du pilote |
| --- | --- | --- |
| Assistant de création | `NovaStudioAIAssistant.tsx` et `novaStudioAI.ts` coordonnent des aides à la création, pas un service conversationnel externe. | Application et adaptateur séparés. |
| Format projet | `storage.ts` définit StudioProject, valide l'import et produit le JSON en morceaux ; l'ordre des scènes détermine le point de départ. | Même validateur, même format à l'export, opérations limitées sur une copie. |
| Qualité | `projectCheck.ts` contrôle les médias manquants, les liens, la navigation et la barre. | Même contrôle avant/après, aucune nouvelle erreur autorisée. |
| Historique | `main.tsx` gère les modifications et Undo/Redo dans l'éditeur ; le Cloud a des versions et des conflits distincts. | Plan atomique, numéro de révision, enregistrement transactionnel, annulations locales. |
| Cloud | `cloud.ts` distingue version de travail (`nvstudio_save_working`) et révision (`nvstudio_add_revision`). | Aucun appel aux RPC de données ; Auth uniquement, via le Supabase NovaStudio existant. |
| Publication | Partage, stockage des médias et export ne sont pas la même opération. | Aucun accès à publier, supprimer, inviter, partager ni écrire dans un projet officiel. |

## Accès et données du pilote

- Déploiement d'essai : https://nova-ai-pilote.vercel.app/. La page de connexion seule est publique.
- Session signée par le Supabase existant, vérifiée côté serveur : seul le compte vérifié de Sylvain est admis. Pas de service-role, pas de nouveau compte, pas de migration.
- Le mot de passe est transmis directement à Supabase par le navigateur. Le jeton d'accès est remis au serveur du pilote et utilisé via un cookie HttpOnly limité à cette application.
- Sur le projet fictif, le modèle Vercel AI Gateway peut préparer un plan conversationnel. Ce mode dépend de la disponibilité du modèle et du compte Gateway ; l'application bascule au moteur de commandes local si nécessaire. Sur une copie importée, le modèle distant est désactivé : projet, noms, notes et commandes ne sont pas transmis à Gateway.
- Reconnaissance vocale et synthèse via navigateur ; selon le navigateur la reconnaissance peut utiliser le fournisseur de dictée du système. Pas de voix temps réel, ni microphone toujours en écoute.
- La copie de travail, les notes et les annulations sont en IndexedDB, sur l'appareil ; ni stockage cloud ni synchronisation. Les données restent sur l'appareil après déconnexion : utiliser un ordinateur personnel, et vider les données du site si nécessaire.
- Import jusqu'à 40 Mo. L'original ne change pas. Export avec suffixe TEST à ouvrir manuellement dans l'éditeur.
- Confirmation d'une mission d'écriture puis exécution automatique de ses étapes. Pas de tâches en arrière-plan ni d'action sur un projet officiel.

## Essais

1. Renomme Terrasse en Rooftop puis mets Rooftop en premier.
2. Confirme : départ Rooftop, étape visible dans le journal ; annule et retrouve Accueil.
3. Règle le fondu à 700 ms puis ouvre le contrôle.
4. Ajoute une note puis recharge ; elle doit rester.
5. Exporte le fichier test et vérifie que le format passe le validateur NovaStudio.

`npm test` : format, validation, contrôle, mission/undo et identité. Le scénario navigateur couvre le parcours avec identité et dictée simulées. On ne teste pas le mot de passe ni la voix réelle du propriétaire à sa place. Aucun exemple n'utilise ses données professionnelles.

## Suite

Relier le pilote à un **éditeur de test** par un adaptateur de commandes signé. Réutiliser des RPC de travail avec contrôle de version et projet explicitement autorisé ; conserver publication, invitations, données CRM et secrets hors du périmètre. Ajouter mémoire cloud isolée (RLS, rétention, effacement) et évaluer une voix duplex, latence, interruptions, accents et reprise d'erreur. Des adaptateurs NovaCRM et NovaTour pourront réutiliser le contrat de mission sans partager leurs autorisations.
