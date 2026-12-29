import { redirect } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { isAdmin } from "@/lib/admin-guard";

export default async function LoginPage() {
  // Base injoignable : on affiche le formulaire plutôt qu’une page d’erreur.
  const connected = await isAdmin().catch(() => false);
  if (connected) redirect("/dashboard");
  return <LoginForm />;
}
