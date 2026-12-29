// Clientes regroupées par numéro : commandes WhatsApp, anciennes commandes du site et anciens comptes.
import { formatMoney, oldOrderRate, oldOrderTotalFcfa, type DisplayCurrency } from "./money.ts";
import { formatPhone, phoneKey } from "./phone.ts";
import { PAID, orderTotal } from "./whatsapp-orders/rules.ts";

type Line = { title?: string; quantity?: number };
export type RawRequest = { _id: string; status: string; phone: string; customerName?: string; address?: string; deliveryCountry?: string; products: Line[]; productsTotal: number; shippingCost: number | null; createdAt: Date | string };
export type RawOldOrder = { _id: unknown; status?: string; total: number; selectedCurrency?: string; valueCurrency?: number; products?: Line[]; createdAt: Date | string; shippingInfo?: { phone?: string; firstname?: string; lastname?: string; address?: string; city?: string; country?: string } };
export type RawUser = { _id: unknown; firstname?: string; lastname?: string; email?: string; phone?: string; address?: string; city?: string; zip?: string; country?: string; createdAt?: Date | string };

export type ClientOrder = { id: string; source: "whatsapp" | "site"; status: string; date: string; summary: string; amount: number; old?: { total: number; selectedCurrency?: string; valueCurrency?: number } };
export type ClientAccount = { id: string; name: string; email: string; address: string; since: string | null; protected: boolean };
export type Client = { key: string; phone: string; name: string; address: string; orders: ClientOrder[]; paid: number; lastDate: string | null; accounts: ClientAccount[] };

const iso = (date: Date | string) => new Date(date).toISOString();
const join = (...parts: (string | undefined)[]) => parts.map(part => part?.trim()).filter(Boolean).join(", ");
const fullName = (first?: string, last?: string) => [first, last].map(part => part?.trim()).filter(Boolean).join(" ");
const summary = (lines: Line[] = []) => lines.map(line => `${line.quantity ?? 1} × ${line.title ?? "Produit"}`).join(", ");

export function groupClients(requests: RawRequest[], oldOrders: RawOldOrder[], users: RawUser[], isProtected: (email?: string) => boolean = () => false): Client[] {
  const clients = new Map<string, Client>();
  const client = (phone: unknown, country: string | undefined, fallback: string) => {
    const digits = phoneKey(phone, country);
    // Sans numéro, on ne mélange pas des personnes différentes.
    const key = digits || fallback;
    let found = clients.get(key);
    if (!found) clients.set(key, found = { key, phone: formatPhone(digits), name: "", address: "", orders: [], paid: 0, lastDate: null, accounts: [] });
    return found;
  };
  const add = (target: Client, order: ClientOrder, name: string, address: string, counts: boolean) => {
    target.orders.push(order);
    if (counts) target.paid += order.amount;
    // Le nom et l'adresse affichés sont les plus récents.
    if (!target.lastDate || order.date >= target.lastDate) {
      target.lastDate = order.date;
      target.name = name || target.name;
      target.address = address || target.address;
    } else { target.name ||= name; target.address ||= address; }
  };
  for (const request of requests) {
    add(client(request.phone, request.deliveryCountry, request._id),
      { id: request._id, source: "whatsapp", status: request.status, date: iso(request.createdAt), summary: summary(request.products), amount: orderTotal(request) },
      request.customerName?.trim() ?? "", join(request.address, request.deliveryCountry), request.status === PAID);
  }
  for (const order of oldOrders) {
    const info = order.shippingInfo ?? {};
    let amount = 0;
    try { amount = oldOrderTotalFcfa(order); } catch { /* sans taux : visible dans la liste, absente du total */ }
    add(client(info.phone, info.country, String(order._id)),
      { id: String(order._id), source: "site", status: order.status || "pending", date: iso(order.createdAt), summary: summary(order.products), amount, old: { total: order.total, selectedCurrency: order.selectedCurrency, valueCurrency: order.valueCurrency } },
      fullName(info.firstname, info.lastname), join(info.address, info.city, info.country), order.status === "delivered");
  }
  for (const user of users) {
    const target = client(user.phone, user.country, String(user._id));
    const name = fullName(user.firstname, user.lastname);
    const address = join(user.address, user.zip, user.city, user.country);
    target.name ||= name; target.address ||= address;
    target.accounts.push({ id: String(user._id), name, email: user.email ?? "", address, since: user.createdAt ? iso(user.createdAt) : null, protected: isProtected(user.email) });
  }
  for (const { orders } of clients.values()) orders.sort((a, b) => b.date.localeCompare(a.date));
  return [...clients.values()].sort((a, b) => (b.lastDate ?? "").localeCompare(a.lastDate ?? "") || a.name.localeCompare(b.name, "fr"));
}

const isPaid = ({ source, status }: ClientOrder) => status === (source === "whatsapp" ? PAID : "delivered");

// En USD, chaque ancienne commande garde son taux : le total payé est la somme exacte des montants affichés.
export function formatPaid(client: Client, currency: DisplayCurrency, currentRate?: number | null): string {
  if (currency !== "USD") return formatMoney(client.paid);
  const usd = client.orders.filter(isPaid).reduce((sum, order) => {
    const rate = order.old ? oldOrderRate(order.old, currentRate) : currentRate;
    return rate ? sum + order.amount / rate : sum;
  }, 0);
  return formatMoney(usd, "USD", 1);
}

const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function searchClients(clients: Client[], search: string): Client[] {
  const text = plain(search.trim());
  if (!text) return clients;
  const digits = /^[\d\s+().-]+$/.test(text) ? text.replace(/\D/g, "").replace(/^00/, "") : "";
  if (digits) return clients.filter(client => client.key.includes(digits));
  return clients.filter(client => plain([client.name, ...client.accounts.flatMap(({ name, email }) => [name, email])].join(" ")).includes(text));
}
