import "server-only";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { options } from "@/app/api/auth/[...nextauth]/option";
import { isAdminEmail } from "@/lib/admin-access";

export const json = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });

export async function isAdmin(): Promise<boolean> {
  const session = await getServerSession(options);
  return isAdminEmail(session?.user?.email);
}

// À appeler en premier dans chaque route : renvoie la réponse de refus, ou null si l'accès est permis.
// La liste est relue à chaque requête, car une session dure 30 jours.
export async function denyUnlessAdmin() {
  const session = await getServerSession(options);
  if (!session) return json({ error: "Non autorisé" }, 401);
  if (!isAdminEmail(session.user?.email)) return json({ error: "Réservé aux administrateurs" }, 403);
  return null;
}
