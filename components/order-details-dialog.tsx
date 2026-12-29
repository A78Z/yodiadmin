"use client";

import { frenchDate } from "@/lib/french-date";
import { MessageCircle } from "lucide-react";
import { useAdmin } from "@/components/admin-context";
import { ProductPhoto } from "@/components/product-photo";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ORDER_STATUS } from "@/lib/constants";
import { discountedPrice, formatOldOrderTotal } from "@/lib/money";
import { chatHref, phoneKey } from "@/lib/phone";

type OldLine = { title: string; quantity: number; price: number; discount?: number; brand?: string; category?: string; etiquette?: string; sku?: string; imageUrl?: string | null };
export type OldOrder = {
  _id: string; status: string; total: number; selectedCurrency?: string; valueCurrency?: number;
  createdAt: string; products: OldLine[]; paymentMethod?: string; shippingCost: number;
  shippingInfo?: { firstname?: string; lastname?: string; email?: string; phone?: string; address?: string; city?: string; postalCode?: string; country?: string; delivery?: string; message?: string };
};

export const orderNumber = (order: OldOrder) => `n° ${order._id.slice(-6).toUpperCase()}`;
export const clientOf = (order: OldOrder) => [order.shippingInfo?.firstname, order.shippingInfo?.lastname].filter(Boolean).join(" ") || "Nom absent";

const TONES: Record<string, string> = { pending: "attente", processing: "encours", delivered: "fini", cancelled: "annule" };
export function OrderState({ status }: { status: string }) {
  return <span className="etat" data-ton={TONES[status] ?? "annule"}>{ORDER_STATUS[status]?.label ?? "Statut inconnu"}</span>;
}

function OrderDetails({ order }: { order: OldOrder }) {
  const { currency, oldOrderMoney, oldLineMoney } = useAdmin();
  const info = order.shippingInfo ?? {};
  const chat = chatHref(phoneKey(info.phone, info.country), info.firstname);
  const facts = [
    ["Paiement", order.paymentMethod === "on-delivery" ? "À la livraison" : order.paymentMethod],
    ["Zone de livraison", info.delivery],
    ["Adresse", [info.address, info.postalCode, info.city, info.country].filter(Boolean).join(", ")],
    ["Téléphone", info.phone],
    ["E-mail", info.email],
    ["Message", info.message],
  ].filter(([, value]) => value);
  return (
    <>
      <DialogHeader>
        <DialogTitle>Commande {orderNumber(order)}</DialogTitle>
        <DialogDescription asChild><p className="detail-tete"><OrderState status={order.status} /> {clientOf(order)}, le {frenchDate(order.createdAt)}</p></DialogDescription>
      </DialogHeader>
      <div className="commande-comptes">
        <ul>
          {order.products.map((line, index) => {
            const more = [line.brand, line.category, line.etiquette, line.sku && `Réf. ${line.sku}`].filter(Boolean).join(", ");
            return <li key={index} className="ligne-photo"><ProductPhoto src={line.imageUrl} /><span>{line.quantity} × {line.title}{more && <span className="petit">{more}</span>}</span><span>{oldLineMoney(order, discountedPrice(line.price, line.discount) * line.quantity)}</span></li>;
          })}
        </ul>
        <p className="compte-ligne"><span>Livraison</span><span>{oldLineMoney(order, order.shippingCost)}</span></p>
        <p className="compte-ligne compte-total"><span>Total</span><strong>{oldOrderMoney(order)}</strong></p>
        {order.selectedCurrency === "USD" && currency !== "USD" && <p className="petit">Commande passée en dollars : {formatOldOrderTotal(order, "USD")}.</p>}
      </div>
      <dl className="fiche">{facts.map(([title, value]) => <div key={title}><dt>{title}</dt><dd>{value}</dd></div>)}</dl>
      {chat && <Button asChild variant="secondary" className="bouton-whatsapp"><a href={chat} target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden="true" />WhatsApp</a></Button>}
    </>
  );
}

export function OrderDetailsDialog({ order, onClose }: { order: OldOrder | null; onClose: () => void }) {
  return <Dialog open={order !== null} onOpenChange={open => { if (!open) onClose(); }}><DialogContent className="fenetre-large">{order && <OrderDetails order={order} />}</DialogContent></Dialog>;
}
