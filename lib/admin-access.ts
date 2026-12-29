// Qui est administrateur ? L'admin et la boutique partagent les mêmes comptes, sans rôle :
// être connecté ne suffit donc pas. ADMIN_EMAILS (serveur) liste les comptes autorisés, séparés par des virgules.
// Liste absente = accès fermé. Comparaison exacte, car la boutique distingue majuscules et minuscules.

// Compte fictif (scripts/db/seed-test-whatsapp.mjs). Une preview ne lit que la base de test : voir lib/db/db-name.ts.
export const TEST_ADMIN = "admin@yodi-demo.test";

export function adminAllowlist(env: Record<string, string | undefined> = process.env): string {
  return env.VERCEL_ENV === "preview" ? TEST_ADMIN : env.ADMIN_EMAILS ?? "";
}

export const ownerEmails = (allowlist = adminAllowlist()): string[] =>
  allowlist.split(",").map(value => value.trim()).filter(Boolean);

export function isAdminEmail(email: unknown, allowlist = adminAllowlist()): boolean {
  return typeof email === "string" && ownerEmails(allowlist).includes(email);
}

// Deux sortes d'accès : le compte principal (ADMIN_EMAILS) et la personne ajoutée depuis la page Utilisateurs.
// Cette fonction ne lit que le jeton signé : pour une personne ajoutée, il reste à vérifier
// en base qu'elle n'a pas été supprimée depuis (lib/admin-guard.ts).
export type Role = "owner" | "member";
export function claimedRole(token: { email?: unknown; member?: unknown } | null | undefined, allowlist = adminAllowlist()): Role | null {
  if (!token || ownerEmails(allowlist).length === 0) return null;
  if (token.member === true) return "member";
  return isAdminEmail(token.email, allowlist) ? "owner" : null;
}
