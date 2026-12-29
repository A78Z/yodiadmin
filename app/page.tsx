"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// Messages envoyés par le serveur (app/api/auth/[...nextauth]/option.ts), et ce que l'on affiche.
const ERRORS: [string, string][] = [
  ["Adresse E-mail incorrect", "Aucun compte n’existe avec cette adresse e-mail."],
  ["Mot de passe incorrect", "Ce mot de passe est incorrect."],
  ["pas autorisé", "Ce compte n’a pas accès à l’administration."],
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await signIn("credentials", { email: email.trim(), password, redirect: false });
      if (response?.ok && !response.error) { router.replace("/dashboard"); return; }
      setError(ERRORS.find(([text]) => response?.error?.includes(text))?.[1] ?? "Connexion impossible. Réessayez dans un instant.");
    } catch { setError("Pas de connexion. Vérifiez votre réseau, puis réessayez."); }
    setBusy(false);
  };

  return (
    <main className="connexion">
      <div className="connexion-boite">
        <Image src="/logo.png" alt="Yodi-K" width={150} height={149} priority />
        <h1>Bienvenue dans votre boutique</h1>
        <form onSubmit={submit} className="formulaire">
          <div className="champ"><label htmlFor="email">Adresse e-mail</label><Input id="email" type="email" autoComplete="username" inputMode="email" autoCapitalize="none" required value={email} onChange={event => setEmail(event.target.value)} /></div>
          <div className="champ">
            <label htmlFor="mot-de-passe">Mot de passe</label>
            <div className="mot-de-passe">
              <Input id="mot-de-passe" type={visible ? "text" : "password"} autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} />
              <Button type="button" variant="ghost" size="icon" aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"} onClick={() => setVisible(!visible)}>{visible ? <EyeOff /> : <Eye />}</Button>
            </div>
          </div>
          {error && <p role="alert" className="erreur">{error}</p>}
          <Button type="submit" size="lg" disabled={busy}>{busy ? "Connexion…" : "Se connecter"}</Button>
        </form>
      </div>
    </main>
  );
}
