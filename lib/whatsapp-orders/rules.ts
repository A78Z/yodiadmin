// Règles des commandes WhatsApp : statuts, totaux, recherche, message client.
// Aucun accès à la base ici : tout est testable seul, et utilisable côté navigateur.

export const PENDING = "whatsapp_a_confirmer"; // seul statut écrit par la boutique
export const CONFIRMED = "whatsapp_confirmee";
export const PAID = "whatsapp_livree_payee"; // seul statut qui compte comme une vente
export const CANCELLED = "whatsapp_annulee";

export type WhatsAppStatus = typeof PENDING | typeof CONFIRMED | typeof PAID | typeof CANCELLED;

export const STATUS_LABELS: Record<WhatsAppStatus, string> = {
  [PENDING]: "À confirmer",
  [CONFIRMED]: "Confirmée",
  [PAID]: "Livrée et payée",
  [CANCELLED]: "Annulée",
};

// Chemin normal, plus les retours en arrière pour corriger une erreur de clic.
const TRANSITIONS: Record<WhatsAppStatus, WhatsAppStatus[]> = {
  [PENDING]: [CONFIRMED, CANCELLED],
  [CONFIRMED]: [PAID, CANCELLED, PENDING],
  [PAID]: [CONFIRMED],
  [CANCELLED]: [PENDING],
};

// Une commande payée ou annulée est figée : il faut d'abord revenir en arrière.
export const SHIPPING_EDITABLE: WhatsAppStatus[] = [PENDING, CONFIRMED];
export const MAX_SHIPPING = 1_000_000;

export type WhatsAppOrderLine = {
  productId: string; title: string; quantity: number;
  price: number; discount?: number; unitPrice: number; lineTotal: number;
};
export type WhatsAppOrder = {
  _id: string; status: string; products: WhatsAppOrderLine[]; productsTotal: number;
  shippingCost: number | null; currency?: string; phone: string; address: string;
  deliveryCountry?: string; customerName?: string; note?: string; createdAt: string; updatedAt?: string; paidAt?: string | Date;
};

export function isStatus(value: unknown): value is WhatsAppStatus {
  return typeof value === "string" && Object.hasOwn(STATUS_LABELS, value);
}

export function canChangeStatus(from: WhatsAppStatus, to: WhatsAppStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function isOrderId(value: string): boolean {
  return /^[a-f\d]{8}(-[a-f\d]{4}){3}-[a-f\d]{12}$/.test(value);
}

export function isShippingCost(value: unknown): value is number {
  return Number.isSafeInteger(value) && (value as number) >= 0 && (value as number) <= MAX_SHIPPING;
}

// Toujours recalculé, jamais stocké : le total ne peut pas se décaler des frais de livraison.
export function orderTotal(order: { productsTotal: number; shippingCost?: number | null }): number {
  return order.productsTotal + (order.shippingCost ?? 0);
}

// « 77 123 45 67 », « +221 77… » et « 0022177… » trouvent le même client.
// Renvoie null quand la recherche ne contient aucun chiffre.
export function phoneSearchDigits(search: string): string | null {
  const digits = search.replace(/\D/g, "").replace(/^00/, "").slice(0, 20);
  return digits || null;
}

export function formatFcfa(amount: number): string {
  return `${new Intl.NumberFormat("fr-FR").format(Math.round(amount))} FCFA`;
}

export function callHref(phone: string): string {
  return `tel:+${phone.replace(/\D/g, "")}`;
}

export function confirmationMessage(order: WhatsAppOrder): string {
  const name = order.customerName?.trim();
  const shippingKnown = order.shippingCost !== null && order.shippingCost !== undefined;
  return [
    `Bonjour${name ? ` ${name}` : ""}, ici Yodi-K.`,
    "Merci pour votre commande. Voici le récapitulatif :",
    "",
    ...order.products.map(line => `• ${line.quantity} × ${line.title} : ${formatFcfa(line.lineTotal)}`),
    "",
    `Produits : ${formatFcfa(order.productsTotal)}`,
    `Livraison : ${shippingKnown ? formatFcfa(order.shippingCost!) : "à confirmer"}`,
    shippingKnown ? `Total à payer à la livraison : ${formatFcfa(orderTotal(order))}` : `Total hors livraison : ${formatFcfa(order.productsTotal)}`,
    "",
    `Adresse de livraison : ${[order.address, order.deliveryCountry].filter(Boolean).join(", ")}`,
    "",
    "Pouvez-vous nous confirmer cette commande ? Merci.",
  ].join("\n");
}

export function whatsappHref(order: WhatsAppOrder): string {
  return `https://wa.me/${order.phone.replace(/\D/g, "")}?text=${encodeURIComponent(confirmationMessage(order))}`;
}
