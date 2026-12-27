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
