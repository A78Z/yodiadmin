"use client";

import { useState } from "react";
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { useAdmin } from "@/components/admin-context";
import { CancelOrder, clientName } from "@/components/cancel-order";
import { Button } from "@/components/ui/button";
import { changeOf, updateOrder } from "@/hooks/use-order-update";
import { age } from "@/lib/plural";
import { CANCELLED, CONFIRMED, PENDING, orderTotal, whatsappHref, type WhatsAppOrder, type WhatsAppStatus } from "@/lib/whatsapp-orders/rules";

function PendingCard({ order, reload }: { order: WhatsAppOrder; reload: () => Promise<void> }) {
  const { money } = useAdmin();
  const [busy, setBusy] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const name = clientName(order);
  const change = async (to: WhatsAppStatus) => {
    setBusy(true);
    const { change, success } = changeOf(PENDING, to);
    const done = await updateOrder(order._id, change, success, reload);
    setBusy(false);
    return done;
  };
  return (
    <li className="carte attente" aria-label={`Commande de ${name}`}>
      <div className="attente-tete"><h3>{name}</h3><time dateTime={order.createdAt}>{age(order.createdAt)}</time></div>
      <ul className="lignes">{order.products.map(line => <li key={line.productId}>{line.quantity} × {line.title}</li>)}</ul>
      <p className="attente-montant"><strong>{money(orderTotal(order))}</strong><span>{order.shippingCost === null || order.shippingCost === undefined ? "hors livraison" : "livraison comprise"}</span></p>
      <div className="attente-actions">
        <Button asChild variant="secondary" className="bouton-whatsapp"><a href={whatsappHref(order)} target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden="true" />WhatsApp</a></Button>
        <Button disabled={busy} onClick={() => change(CONFIRMED)}>Confirmer</Button>
        <Button variant="ghost" disabled={busy} onClick={() => setCancelling(true)}>Annuler</Button>
      </div>
      {cancelling && <CancelOrder order={order} onConfirm={() => change(CANCELLED)} onClose={() => setCancelling(false)} />}
    </li>
  );
}

export function PendingOrders({ orders, total, reload }: { orders: WhatsAppOrder[]; total: number; reload: () => Promise<void> }) {
  return (
    <section aria-labelledby="a-confirmer">
      <div className="section-tete">
        <h2 id="a-confirmer">À confirmer {total > 0 && <span className="compteur">{total}</span>}</h2>
        {total > 0 && <Link className="lien" href={`/dashboard/whatsapp?statut=${PENDING}`}>{total > orders.length ? `Voir les ${total} commandes` : "Voir le détail"}</Link>}
      </div>
      {orders.length === 0
        ? <div className="vide"><p>Tout est confirmé. Les prochaines commandes WhatsApp apparaîtront ici.</p></div>
        : <ul className="grille grille-pleine cascade">{orders.map(order => <PendingCard key={order._id} order={order} reload={reload} />)}</ul>}
    </section>
  );
}
