// Base réservée aux previews et aux essais : uniquement des données fictives.
export const TEST_DATABASE = "yodi_test";

// Même règle que la boutique : une preview Vercel n'utilise JAMAIS la base réelle,
// même si une variable est mal réglée. En production, la base reste celle de l'adresse de connexion.
export function databaseName(vercelEnv = process.env.VERCEL_ENV): string | undefined {
  return vercelEnv === "preview" ? TEST_DATABASE : undefined;
}
