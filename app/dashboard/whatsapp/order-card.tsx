"use client";

import { frenchDate } from "@/lib/french-date";
import { useEffect, useState, type FormEvent } from "react";
import { MapPin, MessageCircle, Phone, StickyNote } from "lucide-react";
import { useAdmin } from "@/components/admin-context";
import { CancelOrder, clientName } from "@/components/cancel-order";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { changeOf, updateOrder } from "@/hooks/use-order-update";
import { formatPhone, phoneKey } from "@/lib/phone";
import { age } from "@/lib/plural";
import {
  CANCELLED, CONFIRMED, MAX_SHIPPING, PAID, PENDING, SHIPPING_EDITABLE, STATUS_LABELS,
  callHref, isShippingCost, isStatus, orderTotal, whatsappHref,
  type WhatsAppOrder, type WhatsAppStatus,
} from "@/lib/whatsapp-orders/rules";

const TONES: Record<WhatsAppStatus, string> = { [PENDING]: "attente", [CONFIRMED]: "encours", [PAID]: "fini", [CANCELLED]: "annule" };

type Action = { to: WhatsAppStatus; label: string; secondary?: boolean };
const ACTIONS: Record<WhatsAppStatus, Action[]> = {
  [PENDING]: [{ to: CONFIRMED, label: "Confirmer" }, { to: CANCELLED, label: "Annuler", secondary: true }],
  [CONFIRMED]: [{ to: PAID, label: "Livrée et payée" }, { to: PENDING, label: "Remettre à confirmer", secondary: true }, { to: CANCELLED, label: "Annuler", secondary: true }],
  [PAID]: [{ to: CONFIRMED, label: "Revenir à « Confirmée »", secondary: true }],
  [CANCELLED]: [{ to: PENDING, label: "Rouvrir la commande", secondary: true }],
};

const dateTime = (value: string) => frenchDate(value, { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

export function OrderCard({ order, reload }: { order: WhatsAppOrder; reload: () => Promise<void> }) {
  const { money } = useAdmin();
  const saved = order.shippingCost === null || order.shippingCost === undefined ? "" : String(order.shippingCost);
  const [shipping, setShipping] = useState(saved);
  const [busy, setBusy] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  useEffect(() => setShipping(saved), [saved]);

  const status = isStatus(order.status) ? order.status : null;
  const editable = status !== null && SHIPPING_EDITABLE.includes(status);
  // Tant que la livraison saisie n'est pas enregistrée, le message et le total seraient faux.
  const unsaved = editable && shipping !== saved;
  const shippingCost = shipping.trim() === "" ? null : Number(shipping);
  const fieldId = `livraison-${order._id}`;
  const name = clientName(order);

  const run = async (change: Record<string, unknown>, success: string) => {
    setBusy(true);
    const done = await updateOrder(order._id, change, success, reload);
    setBusy(false);
    return done;
  };
  const changeTo = (to: WhatsAppStatus) => {
    const { change, success } = changeOf(status!, to);
    return run(change, success);
  };
  const saveShipping = (event: FormEvent) => {
    event.preventDefault();
    if (isShippingCost(shippingCost)) run({ shippingCost }, "Frais de livraison enregistrés");
  };

  return (
    <li className="carte commande" aria-label={`Commande de ${name}`}>
      <div className="commande-tete">
        <div><h2>{name}</h2><time dateTime={order.createdAt}>{dateTime(order.createdAt)}, {age(order.createdAt)}</time></div>
        <span className="etat" data-ton={status ? TONES[status] : "annule"}>{status ? STATUS_LABELS[status] : "Statut inconnu"}</span>
      </div>

      <div className="commande-client">
        {order.customerName?.trim() && <p><Phone aria-hidden="true" />{formatPhone(phoneKey(order.phone, order.deliveryCountry))}</p>}
        <p><MapPin aria-hidden="true" />{[order.address, order.deliveryCountry].filter(Boolean).join(", ")}</p>
        {order.note && <p><StickyNote aria-hidden="true" />{order.note}</p>}
        <div className="commande-contact">
          {unsaved
            ? <Button variant="secondary" className="bouton-whatsapp" disabled><MessageCircle aria-hidden="true" />WhatsApp</Button>
            : <Button asChild variant="secondary" className="bouton-whatsapp"><a href={whatsappHref(order)} target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden="true" />WhatsApp</a></Button>}
          <Button asChild variant="outline"><a href={callHref(order.phone)}><Phone aria-hidden="true" />Appeler</a></Button>
        </div>
      </div>

      <div className="commande-comptes">
        <ul>{order.products.map(line => <li key={line.productId}><span>{line.quantity} × {line.title}</span><span>{money(line.lineTotal)}</span></li>)}</ul>
        {editable ? (
          <form className="livraison" onSubmit={saveShipping}>
            <label htmlFor={fieldId}>Livraison, en FCFA</label>
            <Input id={fieldId} type="number" inputMode="numeric" min={0} max={MAX_SHIPPING} step={1} placeholder="À définir" value={shipping} onChange={event => setShipping(event.target.value)} />
            <Button type="submit" variant="outline" disabled={busy || !unsaved || !isShippingCost(shippingCost)}>Enregistrer</Button>
          </form>
        ) : <p className="compte-ligne"><span>Livraison</span><span>{saved ? money(order.shippingCost!) : "Non définie"}</span></p>}
        <p className="compte-ligne compte-total"><span>{saved ? "Total" : "Total hors livraison"}</span><strong>{money(orderTotal(order))}</strong></p>
      </div>

      {status && (
        <div className="commande-actions">
          {unsaved && <p role="status">Enregistrez les frais de livraison avant de continuer.</p>}
          {ACTIONS[status].map(({ to, label, secondary }) => (
            <Button key={to} variant={secondary ? "ghost" : "default"} disabled={busy || unsaved} onClick={() => to === CANCELLED ? setCancelling(true) : changeTo(to)}>{label}</Button>
          ))}
        </div>
      )}
      {cancelling && <CancelOrder order={order} onConfirm={() => changeTo(CANCELLED)} onClose={() => setCancelling(false)} />}
    </li>
  );
}
