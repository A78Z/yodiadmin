// Règles des personnes ajoutées à l'admin, sans base de données : partagées par le formulaire, l'API et les tests.
export const MIN_PASSWORD = 10;
// bcrypt ignore tout ce qui dépasse 72 octets.
const MAX_PASSWORD_BYTES = 72;
// 32 signes, sans « l » ni « o » que l'on confond avec 1 et 0.
const SIGNS = "abcdefghijkmnpqrstuvwxyz23456789";

export type NewMember = { firstname: string; lastname: string; email: string; password: string };
export type Team = {
  owners: { email: string; name: string }[];
  members: { id: string; name: string; email: string; since: string }[];
};

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

const passwordProblem = (password: string): string | null =>
  password.length < MIN_PASSWORD ? `Le mot de passe doit avoir au moins ${MIN_PASSWORD} caractères.`
    : new TextEncoder().encode(password).length > MAX_PASSWORD_BYTES ? "Ce mot de passe est trop long." : null;

export function readNewPassword(body: unknown): { password: string } | { error: string } {
  const value = typeof body === "object" && body !== null ? (body as Record<string, unknown>).password : null;
  const password = typeof value === "string" ? value : "";
  const error = passwordProblem(password);
  return error ? { error } : { password };
}

export function readNewMember(body: unknown): { member: NewMember } | { error: string } {
  const data = (typeof body === "object" && body !== null ? body : {}) as Record<string, unknown>;
  const text = (key: string) => typeof data[key] === "string" ? (data[key] as string).trim() : "";
  const firstname = text("firstname"), lastname = text("lastname"), email = normalizeEmail(text("email"));
  const password = typeof data.password === "string" ? data.password : "";
  if (!firstname) return { error: "Indiquez le prénom." };
  if (firstname.length > 60 || lastname.length > 60) return { error: "Ce nom est trop long." };
  if (email.length > 200 || !/^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/.test(email)) return { error: "Cette adresse e-mail n’est pas valide." };
  const problem = passwordProblem(password);
  if (problem) return { error: problem };
  return { member: { firstname, lastname, email, password } };
}

export function suggestPassword(): string {
  const signs = Array.from(crypto.getRandomValues(new Uint8Array(16)), value => SIGNS[value % SIGNS.length]).join("");
  return signs.match(/.{4}/g)!.join("-");
}
