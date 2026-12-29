"use client";

import { frenchDate } from "@/lib/french-date";
import { useState } from "react";
import { MessageCircle, MoreHorizontal, Trash2 } from "lucide-react";
import { useAdmin } from "@/components/admin-context";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { OrderState } from "@/components/order-details-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { Client, ClientAccount, ClientOrder } from "@/lib/clients";
import { api, messageOf, notify } from "@/lib/notify";
import { chatHref } from "@/lib/phone";
import { CANCELLED, CONFIRMED, PAID, STATUS_LABELS, isStatus } from "@/lib/whatsapp-orders/rules";

const day = (value: string) => frenchDate(value);

function State({ order }: { order: ClientOrder }) {
  if (order.source === "site" || !isStatus(order.status)) return <OrderState status={order.status} />;
  const tone = { [PAID]: "fini", [CONFIRMED]: "encours", [CANCELLED]: "annule" }[order.status as string] ?? "attente";
  return <span className="etat" data-ton={tone}>{STATUS_LABELS[order.status]}</span>;
}

function ClientDetails({ client, onRemove }: { client: Client; onRemove: (account: ClientAccount) => void }) {
  const { money, oldOrderMoney } = useAdmin();
  const chat = chatHref(client.key, client.name);
  return (
    <>
      <DialogHeader>
        <DialogTitle>{client.name || client.phone}</DialogTitle>
        <DialogDescription>{[client.name && client.phone, client.address].filter(Boolean).join(", ") || "Aucune adresse enregistrée"}</DialogDescription>
      </DialogHeader>
      {chat && <Button asChild variant="secondary" className="bouton-whatsapp"><a href={chat} target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden="true" />Écrire sur WhatsApp</a></Button>}
      <section>
        <h3>Commandes</h3>
        {client.orders.length === 0 ? <p className="petit">Aucune commande avec ce numéro.</p> : (
          <ul className="historique">
            {client.orders.map(order => (
              <li key={order.id}>
                <div><strong>{order.old ? oldOrderMoney(order.old) : money(order.amount)}</strong><State order={order} /></div>
                <p>{order.summary || "Détail absent"}</p>
                <p className="petit">{day(order.date)}, {order.source === "whatsapp" ? "WhatsApp" : "ancien site"}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
      {client.accounts.length > 0 && (
        <section>
          <h3>{client.accounts.length > 1 ? "Comptes de l’ancien site" : "Compte de l’ancien site"}</h3>
          <ul className="historique">
            {client.accounts.map(account => (
              <li key={account.id} className="compte-ancien">
                <div>
                  <p><strong>{account.name || "Nom absent"}</strong></p>
                  <p>{account.email}</p>
                  {account.address && <p className="petit">{account.address}</p>}
                  <p className="petit">{account.protected ? "Ce compte ouvre l’administration." : account.since ? `Créé le ${day(account.since)}` : ""}</p>
                </div>
                {!account.protected && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label={`Actions du compte de ${account.name}`}><MoreHorizontal /></Button></DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="menu"><DropdownMenuItem variant="destructive" onSelect={() => onRemove(account)}><Trash2 aria-hidden="true" />Supprimer le compte</DropdownMenuItem></DropdownMenuContent>
                  </DropdownMenu>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

export function ClientDetailsDialog({ client, onClose, reload }: { client: Client | null; onClose: () => void; reload: () => Promise<void> }) {
  const [removed, setRemoved] = useState<ClientAccount | null>(null);
  const remove = async () => {
    try {
      await api(`/api/users/${removed!.id}`, { method: "DELETE" });
      notify.ok("Compte supprimé");
      await reload();
      return true;
    } catch (error) { notify.error(messageOf(error)); return false; }
  };
  return (
    <>
      <Dialog open={client !== null} onOpenChange={open => { if (!open) onClose(); }}><DialogContent className="fenetre-large">{client && <ClientDetails client={client} onRemove={setRemoved} />}</DialogContent></Dialog>
      {removed && (
        <ConfirmDialog open title="Supprimer ce compte ?" action="Supprimer définitivement" onConfirm={remove} onClose={() => setRemoved(null)}>
          <p>Le compte de {removed.name || removed.email} sera effacé et vous ne pourrez pas le récupérer. Ses commandes resteront dans l’historique.</p>
        </ConfirmDialog>
      )}
    </>
  );
}
