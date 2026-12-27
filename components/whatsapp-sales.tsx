"use client";

import Link from "next/link";
import { useWhatsAppSummary } from "@/hooks/use-whatsapp-summary";
import { formatFcfa } from "@/lib/whatsapp-orders/rules";

// Ventes WhatsApp du tableau de bord : uniquement les commandes livrées et payées.
export function WhatsAppSales() {
  const summary = useWhatsAppSummary();
  if (!summary) return null;
  const { count, totalAmount } = summary.sales;
  return (
    <Link href="/dashboard/whatsapp" className="admin-whatsapp-sales">
      <span>Ventes WhatsApp livrées et payées</span>
      <strong>{count} vente{count > 1 ? "s" : ""} · {formatFcfa(totalAmount)}</strong>
    </Link>
  );
}
