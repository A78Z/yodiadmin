# Commandes WhatsApp

Page `/dashboard/whatsapp`, onglet « WhatsApp ». L'onglet « Historique » garde les anciennes commandes passées avec un compte (collection `orders`) ; elles ne comptent pas dans le tableau de bord. Les demandes viennent de la boutique (collection `whatsapp_requests`), qui n'écrit que le statut `whatsapp_a_confirmer`.

## Règles

- Statuts : À confirmer → Confirmée → Livrée et payée, ou Annulée. Retours en arrière possibles pour corriger une erreur.
- Total = `productsTotal` + `shippingCost`, recalculé à chaque lecture. Montants en FCFA.
- Tableau de bord (`lib/whatsapp-orders/dashboard.ts`) : tous les chiffres viennent des commandes WhatsApp. « Encaissé » et la courbe ne comptent que `whatsapp_livree_payee`, à la date du paiement.
- Devise : FCFA ou USD, simple affichage. Le taux se règle dans le menu du compte ; la boutique utilise le même. Une ancienne commande garde le taux enregistré avec elle (`lib/money.ts`).
- Clients : regroupés par numéro de téléphone (`lib/clients.ts`).
- Les frais de livraison doivent être indiqués (0 si offerts) avant « Livrée et payée ».
- Stock : même règle que le paiement à la livraison de la boutique (`lib/checkout-products.ts`). Le stock est vérifié à la confirmation et n'est jamais décompté automatiquement ; il se met à jour à la main dans « Produits ».

## Accès

Les comptes sont partagés avec la boutique et n'ont pas de rôle. Tout l'admin exige donc une adresse présente dans `ADMIN_EMAILS` (variable serveur, séparée par des virgules, majuscules respectées). Sans cette variable, l'accès est fermé. Voir `docs/acces-administrateurs.md`.

**À régler avant la mise en production :** `ADMIN_EMAILS`, portée Production.

## Previews et données de test

Toute preview lit et écrit dans `yodi_test`, jamais dans la vraie base (`lib/db/db-name.ts`). Compte : `admin@yodi-demo.test`, mot de passe dans `.env.test.local` (hors git).

    node --env-file=<.env de la base> --env-file=.env.test.local scripts/db/seed-test-whatsapp.mjs

## Revenir en arrière

1. **Le site** : Vercel, Deployments, version précédente, « Instant Rollback ». Aucune migration : l'ancien admin refonctionne tel quel.
2. **La base**, seulement si des données ont été abîmées. Sauvegarder d'abord (lecture seule) :

       node --env-file=<.env> scripts/db/backup.mjs --dossier=/chemin/prive

   Simuler le retour arrière (n'écrit rien), puis ajouter `--confirmer=yodi` pour écrire :

       node --env-file=<.env> scripts/db/restore.mjs --dossier=<sauvegarde> --base=yodi

   Le script ne supprime jamais rien : les documents plus récents que la sauvegarde sont conservés.

Les sauvegardes contiennent des données personnelles : jamais dans git.

## Vérifier

`npm test` (base en mémoire, aucune donnée réelle), puis `npm run build`.
