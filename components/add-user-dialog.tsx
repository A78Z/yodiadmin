"use client";

import { useState, type FormEvent } from "react";
import { Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { api, messageOf, notify } from "@/lib/notify";
import { MIN_PASSWORD, normalizeEmail, readNewMember, suggestPassword, type NewMember } from "@/lib/team";

function Access({ member, onClose }: { member: NewMember; onClose: () => void }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`Administration Yodi-K : ${window.location.origin}\nE-mail : ${member.email}\nMot de passe : ${member.password}`);
      notify.ok("Accès copiés");
    } catch { notify.error("La copie n’a pas marché. Notez le mot de passe à la main."); }
  };
  return (
    <>
      <DialogHeader>
        <DialogTitle>{member.firstname} peut se connecter</DialogTitle>
        <DialogDescription>Transmettez-lui ces accès maintenant : le mot de passe ne sera plus affiché.</DialogDescription>
      </DialogHeader>
      <dl className="acces"><div><dt>Adresse e-mail</dt><dd>{member.email}</dd></div><div><dt>Mot de passe</dt><dd>{member.password}</dd></div></dl>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>Fermer</Button>
        <Button onClick={copy}><Copy aria-hidden="true" />Copier les accès</Button>
      </DialogFooter>
    </>
  );
}

export function AddUserDialog({ onClose, onAdded }: { onClose: () => void; onAdded: () => Promise<void> }) {
  const [form, setForm] = useState<NewMember>(() => ({ firstname: "", lastname: "", email: "", password: suggestPassword() }));
  const [created, setCreated] = useState<NewMember | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const field = (name: keyof NewMember) => ({ id: `utilisateur-${name}`, value: form[name], onChange: (event: { target: { value: string } }) => { setForm({ ...form, [name]: event.target.value }); setError(""); } });

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const result = readNewMember(form);
    if ("error" in result) { setError(result.error); return; }
    setBusy(true);
    setError("");
    try {
      await api("/api/team", { method: "POST", body: result.member });
      setCreated({ ...result.member, email: normalizeEmail(form.email) });
      await onAdded();
    } catch (error) { setError(messageOf(error)); }
    setBusy(false);
  };

  return (
    // Ni un clic à côté ni Échap ne font perdre le mot de passe affiché.
    <Dialog open onOpenChange={open => { if (!open && !busy) onClose(); }}>
      <DialogContent onInteractOutside={event => event.preventDefault()} onEscapeKeyDown={event => { if (created) event.preventDefault(); }}>
        {created ? <Access member={created} onClose={onClose} /> : (
          <>
            <DialogHeader>
              <DialogTitle>Ajouter un utilisateur</DialogTitle>
              <DialogDescription>Cette personne pourra gérer les commandes, les produits et les clients. Elle ne pourra pas ajouter ni supprimer d’utilisateurs.</DialogDescription>
            </DialogHeader>
            <form onSubmit={save} className="formulaire" noValidate>
              <div className="champs">
                <div className="champ"><label htmlFor="utilisateur-firstname">Prénom</label><Input {...field("firstname")} autoComplete="off" maxLength={60} required /></div>
                <div className="champ"><label htmlFor="utilisateur-lastname">Nom (facultatif)</label><Input {...field("lastname")} autoComplete="off" maxLength={60} /></div>
                <div className="champ champ-plein"><label htmlFor="utilisateur-email">Adresse e-mail</label><Input {...field("email")} type="email" inputMode="email" autoComplete="off" autoCapitalize="none" required /></div>
                <div className="champ champ-plein">
                  <label htmlFor="utilisateur-password">Mot de passe</label>
                  <Input {...field("password")} autoComplete="off" autoCapitalize="none" spellCheck={false} required aria-describedby="utilisateur-aide" />
                  <p id="utilisateur-aide" className="petit">Proposé au hasard. Vous pouvez le remplacer, avec au moins {MIN_PASSWORD} caractères.</p>
                </div>
              </div>
              {error && <p role="alert" className="erreur">{error}</p>}
              <DialogFooter>
                <Button type="button" variant="outline" onClick={onClose} disabled={busy}>Annuler</Button>
                <Button type="submit" disabled={busy}>{busy ? "Ajout…" : "Ajouter"}</Button>
              </DialogFooter>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
