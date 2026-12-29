// Une seule règle pour l'argent : tout est compté en FCFA, et converti une seule fois, à l'affichage.
// Le taux dit combien vaut 1 USD en FCFA (ex. 562,33).

export type DisplayCurrency = "XOF" | "USD";
export type OldOrderAmount = { total: number; selectedCurrency?: string; valueCurrency?: number };

const isUsd = (currency?: string) => currency === "USD";
export const isRate = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value > 0 && value <= 100_000;

// Anciennes commandes : `total` est dans la devise choisie par le client, au taux figé ce jour-là.
// Les prix des produits et la livraison, eux, sont toujours en FCFA.
export function oldOrderTotalFcfa(order: OldOrderAmount): number {
  if (!isUsd(order.selectedCurrency)) return order.total;
  if (!isRate(order.valueCurrency)) throw new Error("Commande en USD sans taux");
  return order.total * order.valueCurrency;
}

// Sans taux valable, on affiche des FCFA : jamais un montant faux sous une étiquette USD.
export function formatMoney(fcfa: number, currency: DisplayCurrency = "XOF", rate?: number | null): string {
  if (currency === "USD" && isRate(rate)) {
    return `${new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(fcfa / rate)} USD`;
  }
  return `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(fcfa)} FCFA`;
}

// Une ancienne commande garde son propre taux : payée 64,49 USD, elle affichera toujours 64,49 USD.
export function oldOrderRate(order: OldOrderAmount, currentRate?: number | null): number | null | undefined {
  return isUsd(order.selectedCurrency) ? order.valueCurrency : currentRate;
}

export function formatOldOrderTotal(order: OldOrderAmount, currency: DisplayCurrency, currentRate?: number | null): string {
  if (isUsd(order.selectedCurrency) && !isRate(order.valueCurrency)) return `${formatMoney(order.total, "USD", 1)}`;
  return formatMoney(oldOrderTotalFcfa(order), currency, oldOrderRate(order, currentRate));
}

export function discountedPrice(price: number, discount = 0): number {
  return price * (1 - discount / 100);
}
