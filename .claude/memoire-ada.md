# Mémoire du projet — Maître Ada

2026-12-27 · dépôt : la production admin.yodi-k.com vient de A78Z/yodiadmin (master), pas de dmx1254/yodiadmin
2026-12-27 · bases : toute preview Vercel utilise `yodi_test` (lib/db/db-name.ts), comme la boutique ; la production garde sa base
2026-12-27 · accès : les comptes sont partagés avec la boutique et sans rôle ; les nouvelles pages exigent `ADMIN_EMAILS`, fermé par défaut
2026-12-27 · stock : vérifié à la confirmation, jamais décompté automatiquement, comme le paiement à la livraison de la boutique
2026-12-27 · ventes WhatsApp : seul `whatsapp_livree_payee` compte ; le total est recalculé, jamais stocké
2026-12-27 · tests : `npm test` (base en mémoire, aucune donnée réelle)
2026-12-27 · accès : TOUTES les pages et API exigent `ADMIN_EMAILS` (lib/admin-guard.ts), contrôlé à chaque requête car les sessions durent 30 jours ; toute nouvelle route commence par `denyUnlessAdmin()`
2026-12-27 · inscription : `auth/register` de l'admin réservée aux administrateurs, car la boutique a ses propres routes
2026-12-27 · tests : `npm run test:e2e` compile et essaie chaque route et page (base en mémoire, faux service SMS)
2026-12-29 · montants : tout calcul se fait en FCFA, la conversion n'arrive qu'à l'affichage (lib/money.ts) ; une ancienne commande garde son propre taux
2026-12-29 · tableau de bord : tous les chiffres viennent des commandes WhatsApp ; « encaissé » compte les commandes livrées et payées, à la date du paiement
2026-12-29 · design : une seule feuille, components/admin-refonte.css (charte Yodi, Fraunces et DM Sans) ; boutons de 44 px au moins, tableaux en cartes sur téléphone
2026-12-29 · suppression : jamais en accès direct, toujours dans le menu « … » avec confirmation
2026-12-29 · photos de produits : servies par /api/products/[id]/image, jamais en base64 dans les listes
2026-12-29 · nettoyage : 35 fichiers de l'ancien design retirés (aucun import) ; lib/models/newsletter.ts gardé, c'est un modèle de données
2026-12-29 · utilisateurs : personnes ajoutées dans `admin_members`, à part des comptes clients ; seuls les comptes de `ADMIN_EMAILS` en ajoutent ou en suppriment (denyUnlessOwner) ; présence vérifiée en base à chaque requête pour couper l'accès aussitôt
2026-12-31 · mots de passe : changés depuis la page Utilisateurs ; pour un compte principal, on redemande celui de la personne connectée ; `passwordChangedAt` ferme les sessions ouvertes (lib/admin-guard.ts)
2026-12-31 · domaine : l'admin est sur admin.yodikstore.com, admin.yodi-k.com y redirige (next.config.ts)
