import "server-only";
import { isValidObjectId } from "mongoose";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { options } from "@/app/api/auth/[...nextauth]/option";
import { claimedRole, type Role } from "@/lib/admin-access";
import { connectDB } from "@/lib/db/dbase";
import TeamMember from "@/lib/models/teamMember";
import User from "@/lib/models/user";

export const json = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });

// Relu à chaque requête, car une session dure 30 jours : une personne supprimée, ou dont le
// mot de passe a changé, perd l'accès aussitôt.
async function readAccess(): Promise<{ connected: boolean; role: Role | null }> {
  const session = await getServerSession(options);
  if (!session) return { connected: false, role: null };
  const role = claimedRole(session.user);
  if (!role) return { connected: true, role };
  await connectDB();
  const { id, email, passwordVersion } = session.user;
  // `null` trouve aussi les comptes sans ce champ : leur mot de passe n'a jamais changé.
  const passwordChangedAt = passwordVersion ? new Date(passwordVersion) : null;
  // L'identifiant change si la personne est ajoutée de nouveau : ses anciennes sessions restent fermées.
  const account = { _id: String(id), email: String(email), passwordChangedAt };
  const exists = isValidObjectId(id) && await (role === "member" ? TeamMember.exists(account) : User.exists(account));
  return { connected: true, role: exists ? role : null };
}

export const adminRole = async () => (await readAccess()).role;
export const isAdmin = async () => (await adminRole()) !== null;

// À appeler en premier dans chaque route : renvoie la réponse de refus, ou null si l'accès est permis.
export async function denyUnlessAdmin() {
  const { connected, role } = await readAccess();
  if (!connected) return json({ error: "Non autorisé" }, 401);
  if (!role) return json({ error: "Réservé aux administrateurs" }, 403);
  return null;
}

// Gérer les accès : seulement les comptes principaux. Une personne ajoutée ne peut ni en ajouter ni en supprimer.
export async function denyUnlessOwner() {
  const { connected, role } = await readAccess();
  if (!connected) return json({ error: "Non autorisé" }, 401);
  if (role !== "owner") return json({ error: "Seul le compte principal peut gérer les utilisateurs." }, 403);
  return null;
}
