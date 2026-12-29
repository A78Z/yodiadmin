"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useAdmin } from "@/components/admin-context";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { formatMoney, isRate } from "@/lib/money";
import { api, messageOf, notify } from "@/lib/notify";

export function CurrencyEditDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { rate, reloadRate } = useAdmin();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) setText(rate ? String(rate.rate).replace(".", ",") : ""); }, [open, rate]);
  // Le premier chargement a pu échouer (réseau) : on réessaie à l'ouverture.
  useEffect(() => { if (open && !rate) reloadRate(); }, [open, rate, reloadRate]);
  const value = Number(text.trim().replace(",", "."));
  const valid = text.trim() !== "" && isRate(value);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (!valid) return;
    setBusy(true);
    try {
      if (rate) await api(`/api/currency/${rate._id}`, { method: "PUT", body: { rate: value } });
      else await api("/api/currency", { method: "POST", body: { name: "dollar", rate: value } });
      await reloadRate();
      notify.ok("Taux enregistré");
      onOpenChange(false);
    } catch (error) { notify.error(messageOf(error)); }
    setBusy(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Taux du dollar</DialogTitle>
          <DialogDescription>La boutique utilise ce même taux pour afficher ses prix en USD. Les anciennes commandes gardent le leur.</DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="formulaire">
          <div className="champ">
            <label htmlFor="taux">1 USD vaut, en FCFA</label>
            <Input id="taux" inputMode="decimal" autoComplete="off" value={text} onChange={event => setText(event.target.value)} aria-describedby="taux-aide" />
            <p id="taux-aide" className="petit">{valid ? `10 000 FCFA s’afficheront ${formatMoney(10_000, "USD", value)}.` : "Indiquez un nombre supérieur à 0."}</p>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Annuler</Button>
            <Button type="submit" disabled={busy || !valid || value === rate?.rate}>Enregistrer le taux</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
