"use client";

import { useEffect, useState, type FormEvent } from "react";
import { MapPin, MessageCircle, Phone, StickyNote } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  CANCELLED, CONFIRMED, MAX_SHIPPING, PAID, PENDING, SHIPPING_EDITABLE, STATUS_LABELS,
  callHref, formatFcfa, isShippingCost, isStatus, orderTotal, whatsappHref,
  type WhatsAppOrder, type WhatsAppStatus,
} from "@/lib/whatsapp-orders/rules";

// Mêmes couleurs que les statuts des commandes du site.
const STATUS_COLORS: Record<WhatsAppStatus, string> = {
  [PENDING]: "bg-yellow-100 text-yellow-700 border-yellow-300",
  [CONFIRMED]: "bg-blue-100 text-blue-700 border-blue-300",
  [PAID]: "bg-green-100 text-green-700 border-green-300",
  [CANCELLED]: "bg-red-100 text-red-700 border-red-300",
};

type Action = { to: WhatsAppStatus; label: string; secondary?: boolean };
const ACTIONS: Record<WhatsAppStatus, Action[]> = {
  [PENDING]: [{ to: CONFIRMED, label: "Confirmer la commande" }, { to: CANCELLED, label: "Annuler", secondary: true }],
  [CONFIRMED]: [{ to: PAID, label: "Livrée et payée" }, { to: PENDING, label: "Remettre à confirmer", secondary: true }, { to: CANCELLED, label: "Annuler", secondary: true }],
  [PAID]: [{ to: CONFIRMED, label: "Revenir à « Confirmée »", secondary: true }],
  [CANCELLED]: [{ to: PENDING, label: "Rouvrir la commande", secondary: true }],
};

const dateTime = (value: string) => new Date(value).toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

export function OrderCard({ order, onUpdate }: {
  order: WhatsAppOrder;
  onUpdate: (id: string, change: Record<string, unknown>, success: string) => Promise<void>;
}) {
  const saved = order.shippingCost === null || order.shippingCost === undefined ? "" : String(order.shippingCost);
  const [shipping, setShipping] = useState(saved);
  const [busy, setBusy] = useState(false);
  useEffect(() => setShipping(saved), [saved]);

  const status = isStatus(order.status) ? order.status : null;
  const editable = status !== null && SHIPPING_EDITABLE.includes(status);
  // Tant que la livraison saisie n'est pas enregistrée, le message et le total seraient faux.
  const unsaved = editable && shipping !== saved;
  const shippingCost = shipping.trim() === "" ? null : Number(shipping);
  const fieldId = `livraison-${order._id}`;

  const run = async (change: Record<string, unknown>, success: string) => {
    setBusy(true);
    await onUpdate(order._id, change, success);
    setBusy(false);
  };
  const saveShipping = (event: FormEvent) => {
    event.preventDefault();
    if (isShippingCost(shippingCost)) run({ shippingCost }, "Frais de livraison enregistrés");
  };

  return (
    <li className="wa-card" aria-label={`Commande de ${order.phone}`}>
      <div className="wa-head">
        <time dateTime={order.createdAt}>{dateTime(order.createdAt)}</time>
        <Badge className={status ? STATUS_COLORS[status] : "bg-gray-100 text-gray-700 border-gray-300"}>{status ? STATUS_LABELS[status] : "Statut inconnu"}</Badge>
      </div>

      <div className="wa-body">
        <div className="wa-client">
          {order.customerName && <p className="wa-name">{order.customerName}</p>}
          <p className="wa-phone">{order.phone}</p>
          <p><MapPin aria-hidden="true" />{[order.address, order.deliveryCountry].filter(Boolean).join(", ")}</p>
          {order.note && <p><StickyNote aria-hidden="true" />{order.note}</p>}
          <div className="wa-contact">
            <Button asChild variant="outline"><a href={callHref(order.phone)}><Phone />Appeler</a></Button>
            {unsaved
              ? <Button variant="outline" disabled><MessageCircle />WhatsApp</Button>
              : <Button asChild variant="outline"><a href={whatsappHref(order)} target="_blank" rel="noopener noreferrer"><MessageCircle />WhatsApp</a></Button>}
          </div>
        </div>

        <div className="wa-amounts">
          <ul>
            {order.products.map(line => <li key={line.productId}><span>{line.quantity} × {line.title}</span><span>{formatFcfa(line.lineTotal)}</span></li>)}
          </ul>
          {editable ? (
            <form className="wa-shipping" onSubmit={saveShipping}>
              <label htmlFor={fieldId}>Livraison (FCFA)</label>
              <Input id={fieldId} type="number" inputMode="numeric" min={0} max={MAX_SHIPPING} step={1} placeholder="À confirmer" value={shipping} onChange={event => setShipping(event.target.value)} />
              <Button type="submit" variant="outline" disabled={busy || !unsaved || !isShippingCost(shippingCost)}>Enregistrer</Button>
            </form>
          ) : <p className="wa-row"><span>Livraison</span><span>{saved ? formatFcfa(order.shippingCost!) : "À confirmer"}</span></p>}
          <p className="wa-row wa-total"><span>{saved ? "Total" : "Total hors livraison"}</span><strong>{formatFcfa(orderTotal(order))}</strong></p>
        </div>
      </div>

      {status && (
        <div className="wa-actions">
          {unsaved && <p role="status">Enregistrez les frais de livraison avant de continuer.</p>}
          {ACTIONS[status].map(({ to, label, secondary }) => (
            <Button key={to} variant={secondary ? "outline" : "default"} disabled={busy || unsaved}
              onClick={() => run({ from: status, to }, `Statut : ${STATUS_LABELS[to]}`)}>{label}</Button>
          ))}
        </div>
      )}
    </li>
  );
}
