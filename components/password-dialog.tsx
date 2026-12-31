"use client";

import { useState, type FormEvent } from "react";
import { AccessDetails } from "@/components/access-details";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { api, messageOf } from "@/lib/notify";
import { MIN_PASSWORD, readNewPassword, suggestPassword } from "@/lib/team";

// `id` : personne ajoutée. Sans `id` : compte principal, protégé par le mot de passe de la personne connectée.
export type PasswordTarget = { id?: string; name: string; email: string; self?: boolean };

export function PasswordDialog({ target, onClose }: { target: PasswordTarget; onClose: (changed: boolean) => void }) {
  const [password, setPassword] = useState(suggestPassword);
  const [currentPassword, setCurrentPassword] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const result = readNewPassword({ password });
    if ("error" in result) { setError(result.error); return; }
    if (!target.id && !currentPassword) { setError("Indiquez votre mot de passe actuel."); return; }
    setBusy(true);
    setError("");
    try {
      if (target.id) await api(`/api/team/${target.id}`, { method: "PATCH", body: { password } });
      else await api("/api/team", { method: "PATCH", body: { email: target.email, password, currentPassword } });
      setDone(true);
    } catch (error) { setError(messageOf(error)); }
    setBusy(false);
  };

  return (
    // Ni un clic à côté ni Échap ne font perdre le mot de passe affiché.
    <Dialog open onOpenChange={open => { if (!open && !busy) onClose(done); }}>
      <DialogContent onInteractOutside={event => event.preventDefault()} onEscapeKeyDown={event => { if (done) event.preventDefault(); }}>
        {done ? <AccessDetails title="Mot de passe changé" email={target.email} password={password} onClose={() => onClose(true)} /> : (
          <>
            <DialogHeader>
              <DialogTitle>Changer le mot de passe</DialogTitle>
              <DialogDescription>{target.self ? "Vous devrez vous reconnecter avec le nouveau mot de passe, sur tous vos appareils." : `${target.name} devra se reconnecter avec le nouveau mot de passe, sur tous ses appareils.`}</DialogDescription>
            </DialogHeader>
            <form onSubmit={save} className="formulaire" noValidate>
              <div className="champs">
                {!target.id && (
                  <div className="champ champ-plein">
                    <label htmlFor="mot-de-passe-actuel">Votre mot de passe actuel</label>
                    <Input id="mot-de-passe-actuel" type="password" value={currentPassword} onChange={event => { setCurrentPassword(event.target.value); setError(""); }} autoComplete="current-password" required aria-describedby="mot-de-passe-actuel-aide" />
                    <p id="mot-de-passe-actuel-aide" className="petit">Celui avec lequel vous êtes connecté en ce moment.</p>
                  </div>
                )}
                <div className="champ champ-plein">
                  <label htmlFor="mot-de-passe-nouveau">Nouveau mot de passe</label>
                  <Input id="mot-de-passe-nouveau" value={password} onChange={event => { setPassword(event.target.value); setError(""); }} autoComplete="off" autoCapitalize="none" spellCheck={false} required aria-describedby="mot-de-passe-nouveau-aide" />
                  <p id="mot-de-passe-nouveau-aide" className="petit">Proposé au hasard. Vous pouvez le remplacer, avec au moins {MIN_PASSWORD} caractères.</p>
                </div>
              </div>
              {error && <p role="alert" className="erreur">{error}</p>}
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => onClose(false)} disabled={busy}>Annuler</Button>
                <Button type="submit" disabled={busy}>{busy ? "Changement…" : "Changer le mot de passe"}</Button>
              </DialogFooter>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
