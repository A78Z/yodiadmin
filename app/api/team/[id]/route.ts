import { isValidObjectId } from "mongoose";
import { denyUnlessOwner, json } from "@/lib/admin-guard";
import { connectDB } from "@/lib/db/dbase";
import TeamMember from "@/lib/models/teamMember";

// Retire l'accès aussitôt : chaque requête vérifie que la personne existe encore (lib/admin-guard.ts).
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await denyUnlessOwner();
  if (denied) return denied;
  const { id } = await params;
  try {
    await connectDB();
    const removed = isValidObjectId(id) && await TeamMember.findByIdAndDelete(id);
    return removed ? json({ ok: true }) : json({ error: "Cette personne n’a déjà plus accès." }, 404);
  } catch (error) {
    console.error("Utilisateurs :", error instanceof Error ? error.name : "erreur inconnue");
    return json({ error: "Erreur serveur. Réessayez." }, 500);
  }
}
