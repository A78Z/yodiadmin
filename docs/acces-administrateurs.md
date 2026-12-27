# Accès réservé aux administrateurs

La boutique et l'admin partagent les mêmes comptes, sans rôle. Être connecté ne suffit donc pas : l'adresse doit figurer dans `ADMIN_EMAILS` (variable serveur, adresses séparées par des virgules, majuscules respectées). Liste absente = tout est fermé.

## Où c'est contrôlé

- **Connexion** : `app/api/auth/[...nextauth]/option.ts`, après le mot de passe.
- **Pages** : `middleware.ts`, puis `app/dashboard/layout.tsx`. Un compte refusé revient à la page de connexion.
- **API** : `denyUnlessAdmin()` (`lib/admin-guard.ts`), première ligne de chaque route. Anonyme : 401. Client : 403.

La liste est relue à chaque requête : une session ouverte avant ce changement (elles durent 30 jours) ne donne aucun accès à un client.

**Nouvelle route :** commencer par `denyUnlessAdmin()`. `npm test` échoue si elle est oubliée.

## Cas particuliers

- `auth/register` et `auth/register/verify` : réservées aux administrateurs. La boutique utilise ses propres routes d'inscription.
- Galerie : il faut être administrateur **et** figurer dans `GALLERY_ADMIN_EMAILS`. Sur la Preview `refonte`, le seul administrateur est le compte fictif `admin@yodi-demo.test` : l'ajouter à `GALLERY_ADMIN_EMAILS` pour utiliser la galerie.

## Avant la mise en production

1. Régler `ADMIN_EMAILS`, portée **Production**, sur Vercel, avec l'adresse exacte d'un compte **qui existe déjà**. Une adresse sans compte pourrait être créée par quelqu'un d'autre.
2. Déployer seulement ensuite : une variable ajoutée après coup n'est lue qu'au déploiement suivant.
3. Se connecter, ouvrir Produits et Clients. En cas de blocage : Vercel, Deployments, version précédente, « Instant Rollback ».

## Vérifier

- `npm test` : règles et présence du contrôle dans chaque route.
- `npm run test:e2e` : compile et démarre l'admin sur une base en mémoire, puis essaie chaque route et page comme anonyme, client et administrateur. Aucune donnée réelle, aucun SMS.
