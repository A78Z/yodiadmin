import bcrypt from "bcrypt";
import { getServerSession } from "next-auth";
import { options } from "@/app/api/auth/[...nextauth]/option";
import { isAdminEmail, ownerEmails } from "@/lib/admin-access";
import { denyUnlessOwner, json } from "@/lib/admin-guard";
import { connectDB } from "@/lib/db/dbase";
import { isDuplicate } from "@/lib/db/duplicate";
import TeamMember from "@/lib/models/teamMember";
import User from "@/lib/models/user";
import { normalizeEmail, readNewMember, readNewPassword, type Team } from "@/lib/team";

const ALREADY = "Cette adresse e-mail a déjà accès à l’administration.";
const fullName = (person?: { firstname?: string; lastname?: string }) => [person?.firstname, person?.lastname].filter(Boolean).join(" ");

// Pas de coordonnées dans les journaux.
function serverError(error: unknown) {
  console.error("Utilisateurs :", error instanceof Error ? error.name : "erreur inconnue");
  return json({ error: "Erreur serveur. Réessayez." }, 500);
}

export async function GET() {
  const denied = await denyUnlessOwner();
  if (denied) return denied;
  try {
    await connectDB();
    const emails = ownerEmails();
    const [accounts, members] = await Promise.all([
      User.find({ email: { $in: emails } }).select("firstname lastname email").lean<{ firstname: string; lastname: string; email: string }[]>(),
      TeamMember.find().select("firstname lastname email createdAt").sort({ createdAt: -1 }).lean<{ _id: unknown; firstname: string; lastname: string; email: string; createdAt: Date }[]>(),
    ]);
    const team: Team = {
      owners: emails.map(email => ({ email, name: fullName(accounts.find(account => account.email === email)) })),
      members: members.map(member => ({ id: String(member._id), name: fullName(member), email: member.email, since: member.createdAt.toISOString() })),
    };
    return json(team);
  } catch (error) { return serverError(error); }
}

export async function POST(request: Request) {
  const denied = await denyUnlessOwner();
  if (denied) return denied;
  const result = readNewMember(await request.json().catch(() => null));
  if ("error" in result) return json({ error: result.error }, 400);
  const { member } = result;
  if (ownerEmails().some(email => normalizeEmail(email) === member.email)) return json({ error: ALREADY }, 409);
  try {
    await connectDB();
    // L'index unique doit exister avant la première personne : c'est lui qui refuse les doublons.
    await TeamMember.init();
    const created = await TeamMember.create({ ...member, password: await bcrypt.hash(member.password, 12) });
    return json({ id: created._id.toString() }, 201);
  } catch (error) { return isDuplicate(error) ? json({ error: ALREADY }, 409) : serverError(error); }
}

// Nouveau mot de passe d'un compte principal. On redemande celui de la personne connectée :
// une page laissée ouverte ne doit pas suffire pour prendre un compte principal.
export async function PATCH(request: Request) {
  const denied = await denyUnlessOwner();
  if (denied) return denied;
  const body = await request.json().catch(() => null);
  const result = readNewPassword(body);
  if ("error" in result) return json({ error: result.error }, 400);
  const { email, currentPassword } = body as Record<string, unknown>;
  if (!isAdminEmail(email)) return json({ error: "Ce compte principal n’existe pas." }, 404);
  try {
    await connectDB();
    const session = await getServerSession(options);
    const me = await User.findOne({ email: session!.user.email }).select("password");
    if (typeof currentPassword !== "string" || !me || !(await bcrypt.compare(currentPassword, me.password))) return json({ error: "Votre mot de passe actuel est incorrect." }, 400);
    const { matchedCount } = await User.updateOne({ email: String(email) }, { $set: { password: await bcrypt.hash(result.password, 12), passwordChangedAt: new Date() } });
    return matchedCount ? json({ ok: true }) : json({ error: "Ce compte principal n’existe pas." }, 404);
  } catch (error) { return serverError(error); }
}
