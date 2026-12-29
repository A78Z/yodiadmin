// Lecture et modification des commandes WhatsApp en base.
import mongoose from "mongoose";
import WhatsAppRequestModel from "../models/whatsappRequest.ts";
import ProductModel from "../models/product.ts";
import { escapeRegex } from "../regex.ts";
import {
  CONFIRMED, PAID, PENDING, SHIPPING_EDITABLE, canChangeStatus, phoneSearchDigits,
  type WhatsAppOrder, type WhatsAppStatus,
} from "./rules.ts";

export const PAGE_SIZE = 20;

export type ChangeResult = { ok: true; order: WhatsAppOrder } | { ok: false; status: 404 | 409; error: string };
const refuse = (status: 404 | 409, error: string): ChangeResult => ({ ok: false, status, error });
const CHANGED = "Cette commande vient d’être modifiée ailleurs. La liste a été actualisée.";

const findOrder = (id: string) => WhatsAppRequestModel.findById(id).lean<WhatsAppOrder>();

export async function listOrders({ page = 1, status, search = "" }: { page?: number; status?: WhatsAppStatus; search?: string }) {
  const filter: Record<string, unknown> = status ? { status } : {};
  if (search.trim()) {
    const digits = phoneSearchDigits(search);
    if (digits) filter.phone = { $regex: digits }; // uniquement des chiffres : rien à échapper
    else filter.customerName = { $regex: escapeRegex(search.trim()), $options: "i" };
  }
  const total = await WhatsAppRequestModel.countDocuments(filter);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const current = Math.min(Math.max(1, page), totalPages);
  const orders = await WhatsAppRequestModel.find(filter)
    .sort({ createdAt: -1, _id: 1 }).skip((current - 1) * PAGE_SIZE).limit(PAGE_SIZE).lean<WhatsAppOrder[]>();
  return { orders, pagination: { total, page: current, totalPages } };
}

// Règle du paiement à la livraison (boutique, lib/checkout-products.ts) : on VÉRIFIE que le stock suffit
// au moment de valider la commande, mais aucun stock n'est décompté automatiquement. Il se met à jour
// à la main dans « Produits ». Rien n'étant décompté, rien ne peut l'être deux fois.
async function unavailableProduct(order: WhatsAppOrder): Promise<string | null> {
  const ids = order.products.map(line => line.productId).filter(id => mongoose.isValidObjectId(id));
  const products = await ProductModel.find({ _id: { $in: ids } })
    .select("stock disponible").lean<{ _id: unknown; stock: number; disponible?: boolean }[]>();
  const known = new Map(products.map(product => [String(product._id), product]));
  for (const line of order.products) {
    const product = known.get(line.productId);
    if (!product) return `« ${line.title} » n’existe plus dans le catalogue.`;
    if (product.disponible === false) return `« ${line.title} » est marqué indisponible.`;
    if (product.stock < line.quantity) return `Stock insuffisant pour « ${line.title} » : ${product.stock} en stock, ${line.quantity} demandé(s).`;
  }
  return null;
}

// Date d'encaissement. Payée → Confirmée → Payée corrige une erreur : la vente garde sa date d'origine.
// Un retour plus loin (à confirmer, annulée) veut dire que l'argent n'a pas été reçu : la date s'efface.
function paymentDate(order: WhatsAppOrder, from: WhatsAppStatus, to: WhatsAppStatus) {
  if (to === PAID) return { $set: { status: to, paidAt: order.paidAt ?? new Date() } };
  if (from === PAID && to === CONFIRMED) return { $set: { status: to, paidAt: order.paidAt ?? order.updatedAt } };
  return { $set: { status: to }, $unset: { paidAt: 1 } };
}

export async function changeStatus(id: string, from: WhatsAppStatus, to: WhatsAppStatus): Promise<ChangeResult> {
  if (!canChangeStatus(from, to)) return refuse(409, "Ce changement de statut n’est pas possible.");
  const current = await findOrder(id);
  if (!current) return refuse(404, "Commande introuvable.");
  if (current.status === to) return { ok: true, order: current }; // double clic : déjà fait
  if (current.status !== from) return refuse(409, CHANGED);
  if (from === PENDING && to === CONFIRMED) {
    const problem = await unavailableProduct(current);
    if (problem) return refuse(409, problem);
  }
  // Le filtre sur l'ancien statut rend le changement atomique : une seule requête simultanée peut réussir.
  const filter: Record<string, unknown> = { _id: id, status: from };
  if (to === PAID) filter.shippingCost = { $type: "number" };
  const updated = await WhatsAppRequestModel
    .findOneAndUpdate(filter, paymentDate(current, from, to), { new: true }).lean<WhatsAppOrder>();
  if (updated) return { ok: true, order: updated };
  const latest = await findOrder(id);
  if (latest?.status === to) return { ok: true, order: latest };
  if (latest?.status === from) return refuse(409, "Indiquez d’abord les frais de livraison (0 si la livraison est offerte).");
  return latest ? refuse(409, CHANGED) : refuse(404, "Commande introuvable.");
}

export async function setShippingCost(id: string, shippingCost: number): Promise<ChangeResult> {
  const updated = await WhatsAppRequestModel
    .findOneAndUpdate({ _id: id, status: { $in: SHIPPING_EDITABLE } }, { $set: { shippingCost } }, { new: true }).lean<WhatsAppOrder>();
  if (updated) return { ok: true, order: updated };
  return await findOrder(id)
    ? refuse(409, "Les frais de livraison ne sont modifiables que pour une commande à confirmer ou confirmée.")
    : refuse(404, "Commande introuvable.");
}

const AMOUNT = { $add: ["$productsTotal", { $ifNull: ["$shippingCost", 0] }] };

export async function ordersSummary() {
  const [pending, sales] = await Promise.all([
    WhatsAppRequestModel.countDocuments({ status: PENDING }),
    WhatsAppRequestModel.aggregate<{ count: number; totalAmount: number }>([
      { $match: { status: PAID } },
      { $group: { _id: null, count: { $sum: 1 }, totalAmount: { $sum: AMOUNT } } },
    ]),
  ]);
  return { pending, sales: { count: sales[0]?.count ?? 0, totalAmount: sales[0]?.totalAmount ?? 0 } };
}

export type MonthlyStat = { month: string; count: number; totalAmount: number };

// Ventes par mois, au même format et selon la même date (création) que les statistiques de `orders`.
export async function monthlySales(since: Date): Promise<MonthlyStat[]> {
  return WhatsAppRequestModel.aggregate<MonthlyStat>([
    { $match: { status: PAID, createdAt: { $gte: since } } },
    { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } }, count: { $sum: 1 }, totalAmount: { $sum: AMOUNT } } },
    { $project: { _id: 0, month: "$_id", count: 1, totalAmount: 1 } },
  ]);
}

export function mergeMonthlyStats(...lists: MonthlyStat[][]): MonthlyStat[] {
  const months = new Map<string, MonthlyStat>();
  for (const { month, count, totalAmount } of lists.flat()) {
    const sum = months.get(month) ?? { month, count: 0, totalAmount: 0 };
    months.set(month, { month, count: sum.count + count, totalAmount: sum.totalAmount + totalAmount });
  }
  return [...months.values()].sort((a, b) => a.month.localeCompare(b.month));
}
