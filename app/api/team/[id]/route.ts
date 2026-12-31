import bcrypt from "bcrypt";
import { isValidObjectId } from "mongoose";
import { denyUnlessOwner, json } from "@/lib/admin-guard";
import { connectDB } from "@/lib/db/dbase";
import TeamMember from "@/lib/models/teamMember";
import { readNewPassword } from "@/lib/team";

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

// Nouveau mot de passe d'une personne ajoutée : ses sessions ouvertes se ferment (lib/admin-guard.ts).
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await denyUnlessOwner();
  if (denied) return denied;
  const { id } = await params;
  const result = readNewPassword(await request.json().catch(() => null));
  if ("error" in result) return json({ error: result.error }, 400);
  try {
    await connectDB();
    const changed = isValidObjectId(id) && await TeamMember.findByIdAndUpdate(id, { $set: { password: await bcrypt.hash(result.password, 12), passwordChangedAt: new Date() } });
    return changed ? json({ ok: true }) : json({ error: "Cette personne n’a plus accès." }, 404);
  } catch (error) {
    console.error("Utilisateurs :", error instanceof Error ? error.name : "erreur inconnue");
    return json({ error: "Erreur serveur. Réessayez." }, 500);
  }
}
