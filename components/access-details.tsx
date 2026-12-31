"use client";

import { Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { notify } from "@/lib/notify";

// Identifiants affichés une seule fois, après un ajout ou un changement de mot de passe.
export function AccessDetails({ title, email, password, onClose }: { title: string; email: string; password: string; onClose: () => void }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`Administration Yodi-K : ${window.location.origin}\nE-mail : ${email}\nMot de passe : ${password}`);
      notify.ok("Accès copiés");
    } catch { notify.error("La copie n’a pas marché. Notez le mot de passe à la main."); }
  };
  return (
    <>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>Copiez ces accès maintenant : le mot de passe ne sera plus affiché.</DialogDescription>
      </DialogHeader>
      <dl className="acces"><div><dt>Adresse e-mail</dt><dd>{email}</dd></div><div><dt>Mot de passe</dt><dd>{password}</dd></div></dl>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>Fermer</Button>
        <Button onClick={copy}><Copy aria-hidden="true" />Copier les accès</Button>
      </DialogFooter>
    </>
  );
}
