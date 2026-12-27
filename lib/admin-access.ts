// Qui est administrateur ? L'admin et la boutique partagent les mêmes comptes, sans rôle :
// être connecté ne suffit donc pas. ADMIN_EMAILS (serveur) liste les comptes autorisés, séparés par des virgules.
// Liste absente = accès fermé. Comparaison exacte, car la boutique distingue majuscules et minuscules.

// Compte fictif (scripts/db/seed-test-whatsapp.mjs). Une preview ne lit que la base de test : voir lib/db/db-name.ts.
export const TEST_ADMIN = "admin@yodi-demo.test";

export function adminAllowlist(env: Record<string, string | undefined> = process.env): string {
  return env.VERCEL_ENV === "preview" ? TEST_ADMIN : env.ADMIN_EMAILS ?? "";
}

export function isAdminEmail(email: unknown, allowlist = adminAllowlist()): boolean {
  return typeof email === "string" && email !== ""
    && allowlist.split(",").map(value => value.trim()).includes(email);
}
