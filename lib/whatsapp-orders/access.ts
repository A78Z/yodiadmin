import "server-only";
import { json } from "@/lib/admin-guard";

// Pas de coordonnées client dans les journaux.
export function serverError(error: unknown) {
  console.error("Commandes WhatsApp :", error instanceof Error ? error.name : "erreur inconnue");
  return json({ error: "Erreur serveur. Réessayez." }, 500);
}
