# API agent NovaStudio

API dédiée à l'agent personnel de Syl (Muse), pour contrôler et préparer des
visites immersives sans passer par l'interface : Syl donne le lien ou le client,
l'agent crée la fiche client, récupère logo et charte graphique, prépare intro
et menus, et laisse un brouillon prêt à compléter (panoramas) dans l'éditeur.

Version 1, volontairement limitée : **lecture + préparation de brouillons**.
Aucune suppression, publication, partage ou modification destructive.

## Authentification

Chaque appel exige la clé agent dédiée, au choix :

```
Authorization: Bearer <clé agent>
x-api-key: <clé agent>
```

- La clé vit uniquement côté serveur, dans la variable d'environnement Vercel
  `NOVASTUDIO_AGENT_API_KEY`. Sans cette variable, l'API répond `503`
  (`agent_disabled`) : elle est désactivée par défaut.
- Comparaison à temps constant ; une clé absente ou fausse répond `401`
  (`unauthorized`) sans détail.
- Rotation/révocation : changer la valeur dans Vercel puis redéployer. L'ancienne
  clé cesse aussitôt de fonctionner.
- La clé ne doit jamais transiter par un chat, un e-mail ou le dépôt Git.
  Génération conseillée (32 octets aléatoires) :

  ```bash
  openssl rand -base64 32
  ```

  Poser la valeur dans Vercel (Project → Settings → Environment Variables,
  environnement Production, et Preview si besoin), puis la remettre à Muse
  via le coffre sécurisé de Muse (connecteur personnalisé), qui la stocke
  sans l'afficher.

## Variables d'environnement serveur

| Variable | Rôle |
|---|---|
| `NOVASTUDIO_AGENT_API_KEY` | Clé d'authentification de l'agent (obligatoire, sinon API désactivée). |
| `NOVASTUDIO_SUPABASE_SERVICE_ROLE_KEY` | Clé privilégiée Supabase, **serveur uniquement**, pour lire/créer les projets du propriétaire. Repli accepté : `SUPABASE_SERVICE_ROLE_KEY`. |
| `NOVASTUDIO_AGENT_OWNER_ID` | UUID Supabase du propriétaire (Syl) auquel toutes les requêtes sont bornées. Repli : `NOVAGEN_DIRECTORY_OWNER_ID` (déjà posé pour l'aspirateur). |
| `NEXT_PUBLIC_SUPABASE_URL` | URL du projet Supabase (déjà posée). |

Risque connu et assumé en v1 : la clé `service_role` contourne les politiques
RLS. Elle ne quitte jamais le serveur, n'est jamais renvoyée ni journalisée, et
chaque requête de l'API est filtrée sur `owner_id = NOVASTUDIO_AGENT_OWNER_ID`.
Alternative v2, plus propre : un utilisateur Supabase dédié « agent », membre des
projets concernés, avec les politiques RLS existantes — l'API utiliserait alors
son jeton au lieu de la clé privilégiée.

## Endpoints

Base : `https://novavisio-studio.vercel.app/api/agent`
Toutes les réponses sont en JSON, `Cache-Control: no-store`.
Erreurs : `{ "error": { "code": "...", "message": "..." } }`.

### `GET /health`

État et capacités. Ne révèle aucun secret.

```bash
curl -H "Authorization: Bearer $NOVASTUDIO_AGENT_API_KEY" \
  https://novavisio-studio.vercel.app/api/agent/health
```

### `GET /projects?limit=50&offset=0`

Projets de Syl, métadonnées seulement (nom, client, ville, catégorie, dates,
version de travail, lien public actif ou non). `limit` : 1 à 200.

### `GET /projects/:id`

Résumé d'un projet : structure (panoramas, espaces, menus, langues), fiche
client résumée (présence téléphone/e-mail, sans les exposer), charte et intro.
Le snapshot complet n'est jamais renvoyé.

### `POST /prepare` — préparer une visite depuis le site du client

Le cœur de l'API. Entrée :

```json
{
  "site": "https://www.etablissement.fr",
  "clientName": "Nom forcé (optionnel)",
  "projectName": "Nom de la visite (optionnel)",
  "category": "hotel",
  "visitType": "premium",
  "languages": ["fr", "es"],
  "idempotencyKey": "mas-oliviers-2026-12-12",
  "forceNew": false
}
```

- `site` requis : site public http/https (page Facebook/Instagram acceptée).
  Lecture par l'aspirateur existant, avec sa protection SSRF (adresses privées
  refusées, redirections revérifiées, pages ≤ 1,5 Mo, 6 pages au plus).
- `category` optionnelle : `restaurant`, `hotel`, `camping`, `immobilier`,
  `airbnb`, `gite`, `commerce`, `spa`, `musee`, `tourisme`, `autre`.
  Déduite du site si absente.
- `visitType` : `classic`, `premium` (défaut), `vr`, `hybrid`.
- `languages` : **requis dès le départ**, aucun défaut silencieux. Les langues de la
  visite se demandent avant de créer, par exemple `["fr", "es"]` pour français +
  espagnol (cas Le Palais du Vin). Langues supportées par le modèle de données :
  `fr`, `en`, `es`, `de`, `nl`, `it`. Si le champ est absent, l'API répond `400`
  en listant les langues supportées et en demandant le choix.
- Champs inconnus refusés (`400`).

Effet : analyse du site (identité, coordonnées, horaires, services, logo,
photos, couleurs et polices de la charte), puis création d'un **brouillon non
publié, sans lien public**, appartenant à Syl, avec tout au bon endroit dans le
modèle existant : `clientProfile`, `brandKit`, `introDesign`, menus de la barre
du bas, `mediaLibrary`. Aucun panorama : c'est l'étape suivante dans l'éditeur.

Réponse `201` : projet créé, fiche client résumée, charte, intro, menus,
médias détectés, et `missing` — les champs à compléter (`phone`, `email`,
`address`, `city`, `logo`, `bookingUrl`, `panoramas`…).

Idempotence : si un brouillon a déjà été préparé avec la même
`idempotencyKey` ou depuis le même `site`, il est renvoyé tel quel (`200`,
`deduplicated: true`) sans nouvelle analyse ni doublon. `forceNew: true`
force une nouvelle préparation (deuxième visite pour le même client).

### `POST /drafts` — brouillon simple sans site

```json
{
  "clientName": "Atelier du Canal",
  "category": "commerce",
  "languages": ["fr"],
  "city": "Arles",
  "phone": "04 90 00 00 00"
}
```

Même création de brouillon, à partir des informations fournies
(`address`, `city`, `phone`, `email`, `website` optionnels).

## Limites v1

- Pas de publication, partage, suppression ni modification d'un projet existant :
  Syl valide et publie depuis l'éditeur.
- Pas d'import de panoramas ni de génération d'icônes PNG côté serveur :
  les menus utilisent les pictogrammes intégrés, le logo détecté est rangé
  dans `clientProfile.logoUrl` (l'intro native n'accepte qu'une image intégrée,
  à appliquer dans l'éditeur).
- La charte vient des couleurs relevées sur le site ; à défaut, palette de la
  catégorie. L'extraction des couleurs dominantes du logo reste côté éditeur.
- Un seul propriétaire (Syl) ; pas de multi-comptes.

## Feuille de route v2

1. Utilisateur agent dédié + RLS à la place de la clé privilégiée.
2. Préparation enrichie : import de panoramas fournis par Syl, espaces et
   points proposés, application du logo à l'intro.
3. Publication après validation explicite de Syl, avec garde-fous.
4. Serveur MCP NovaStudio exposant ces mêmes actions comme outils, pour Muse
   et les autres agents.

## Mise en service (Syl)

1. Générer la clé : `openssl rand -base64 32`.
2. Dans Vercel, poser `NOVASTUDIO_AGENT_API_KEY`,
   `NOVASTUDIO_SUPABASE_SERVICE_ROLE_KEY` (Supabase → Settings → API →
   `service_role`, à ne jamais partager ailleurs) et vérifier
   `NOVASTUDIO_AGENT_OWNER_ID` (ou le repli déjà posé).
3. Déployer, puis remettre la clé agent à Muse via le coffre sécurisé.
4. Tester d'abord `GET /health`, puis `GET /projects`, puis une préparation
   depuis un vrai lien client et ouvrir le brouillon dans l'éditeur.
