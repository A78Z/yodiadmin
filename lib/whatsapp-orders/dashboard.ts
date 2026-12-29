// Chiffres du tableau de bord : tous viennent des commandes WhatsApp, en FCFA.
import WhatsAppRequestModel from "../models/whatsappRequest.ts";
import ProductModel from "../models/product.ts";
import { PRODUCT_IMAGE } from "../product-image.ts";
import { CANCELLED, CONFIRMED, PAID, PENDING, type WhatsAppOrder, type WhatsAppStatus } from "./rules.ts";

export const PERIODS = [7, 30, 90] as const;
export type Period = (typeof PERIODS)[number];
export const isPeriod = (value: number): value is Period => (PERIODS as readonly number[]).includes(value);

const DAY = 86_400_000;
const PENDING_SHOWN = 24;
const AMOUNT = { $add: ["$productsTotal", { $ifNull: ["$shippingCost", 0] }] };

export type Point = { start: string; end: string; amount: number; count: number };
export type Tally = { count: number; amount: number };
export type TopProduct = { productId: string; title: string; quantity: number; imageUrl: string | null };
export type DashboardData = {
  pending: { orders: WhatsAppOrder[]; total: number };
  cashed: Tally; confirmed: Tally; paid: Tally; cancelled: Tally;
  period: Period; series: Point[]; topProducts: TopProduct[];
};

// Dakar est à l'heure UTC toute l'année : un jour UTC est un jour de la boutique.
const startOfDay = (date: Date) => Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
export const startOfMonth = (date: Date) => new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));

// 7 et 30 jours : un point par jour. 3 mois : un point par semaine (13 semaines), sinon la courbe est illisible.
export function periodStart(period: Period, now: Date): Date {
  const days = period === 90 ? 91 : period;
  return new Date(startOfDay(now) - (days - 1) * DAY);
}

export function salesSeries(sales: { paidAt: Date; amount: number }[], period: Period, now: Date): Point[] {
  const start = periodStart(period, now).getTime();
  const step = period === 90 ? 7 : 1;
  const points: Point[] = Array.from({ length: period === 90 ? 13 : period }, (_, index) => ({
    start: new Date(start + index * step * DAY).toISOString().slice(0, 10),
    end: new Date(start + ((index + 1) * step - 1) * DAY).toISOString().slice(0, 10),
    amount: 0, count: 0,
  }));
  for (const { paidAt, amount } of sales) {
    const point = points[Math.floor((paidAt.getTime() - start) / (step * DAY))];
    if (point) { point.amount += amount; point.count += 1; }
  }
  return points;
}

export async function statusTallies(): Promise<Record<WhatsAppStatus, Tally>> {
  const rows = await WhatsAppRequestModel.aggregate<{ _id: string } & Tally>([
    { $group: { _id: "$status", count: { $sum: 1 }, amount: { $sum: AMOUNT } } },
  ]);
  const of = (status: WhatsAppStatus): Tally => {
    const row = rows.find(({ _id }) => _id === status);
    return { count: row?.count ?? 0, amount: row?.amount ?? 0 };
  };
  return { [PENDING]: of(PENDING), [CONFIRMED]: of(CONFIRMED), [PAID]: of(PAID), [CANCELLED]: of(CANCELLED) };
}

// Date d'encaissement (`paidAt`, voir store.ts). Les commandes payées avant ce champ ne l'ont pas :
// leur dernière modification est le moment où elles sont passées à « Livrée et payée ».
async function paidSince(since: Date): Promise<{ paidAt: Date; amount: number }[]> {
  return WhatsAppRequestModel.aggregate([
    { $match: { status: PAID, $or: [{ paidAt: { $gte: since } }, { paidAt: null, updatedAt: { $gte: since } }] } },
    { $project: { _id: 0, paidAt: { $ifNull: ["$paidAt", "$updatedAt"] }, amount: AMOUNT } },
  ]);
}

// Ce que les clientes demandent : toutes les commandes de la période, sauf les annulées.
async function topProducts(since: Date): Promise<TopProduct[]> {
  const rows = await WhatsAppRequestModel.aggregate<{ _id: string; title: string; quantity: number }>([
    { $match: { status: { $ne: CANCELLED }, createdAt: { $gte: since } } },
    { $sort: { createdAt: 1 } },
    { $unwind: "$products" },
    { $group: { _id: "$products.productId", title: { $last: "$products.title" }, quantity: { $sum: "$products.quantity" } } },
    { $sort: { quantity: -1, title: 1 } },
    { $limit: 5 },
  ]);
  const ids = rows.map(({ _id }) => _id).filter(id => /^[a-f\d]{24}$/i.test(id));
  const images = await ProductModel.aggregate<{ _id: unknown; imageUrl: string | null }>([
    { $match: { $expr: { $in: [{ $toString: "$_id" }, ids] } } },
    { $project: { imageUrl: PRODUCT_IMAGE } },
  ]);
  const byId = new Map(images.map(({ _id, imageUrl }) => [String(_id), imageUrl]));
  return rows.map(({ _id, title, quantity }) => ({ productId: _id, title, quantity, imageUrl: byId.get(_id) ?? null }));
}

export async function dashboardData(period: Period, now = new Date()): Promise<DashboardData> {
  const month = startOfMonth(now);
  const since = periodStart(period, now);
  const [tallies, orders, sales, top] = await Promise.all([
    statusTallies(),
    // La plus ancienne d'abord : c'est elle qui attend depuis le plus longtemps.
    WhatsAppRequestModel.find({ status: PENDING }).sort({ createdAt: 1, _id: 1 }).limit(PENDING_SHOWN).lean<WhatsAppOrder[]>(),
    paidSince(month < since ? month : since),
    topProducts(since),
  ]);
  const thisMonth = sales.filter(({ paidAt }) => paidAt >= month);
  return {
    pending: { orders, total: tallies[PENDING].count },
    cashed: { count: thisMonth.length, amount: thisMonth.reduce((sum, { amount }) => sum + amount, 0) },
    confirmed: tallies[CONFIRMED], paid: tallies[PAID], cancelled: tallies[CANCELLED],
    period, series: salesSeries(sales, period, now), topProducts: top,
  };
}
