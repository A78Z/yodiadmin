"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

// Demande confirmation avant une action qui supprime ou annule. La fenêtre reste ouverte si l'action échoue.
export function ConfirmDialog({ open, title, children, action, keep = "Garder", onConfirm, onClose }: {
  open: boolean; title: string; children: React.ReactNode; action: string; keep?: string;
  onConfirm: () => Promise<boolean>; onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const confirm = async () => {
    setBusy(true);
    const done = await onConfirm();
    setBusy(false);
    if (done) onClose();
  };
  return (
    <Dialog open={open} onOpenChange={next => { if (!next && !busy) onClose(); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>{title}</DialogTitle><DialogDescription asChild><div>{children}</div></DialogDescription></DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={busy}>{keep}</Button>
          <Button variant="destructive" onClick={confirm} disabled={busy}>{action}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
