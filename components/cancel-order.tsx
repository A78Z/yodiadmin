"use client";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { formatPhone, phoneKey } from "@/lib/phone";
import type { WhatsAppOrder } from "@/lib/whatsapp-orders/rules";

export const clientName = (order: WhatsAppOrder) => order.customerName?.trim() || formatPhone(phoneKey(order.phone, order.deliveryCountry));

export function CancelOrder({ order, onConfirm, onClose }: { order: WhatsAppOrder; onConfirm: () => Promise<boolean>; onClose: () => void }) {
  return (
    <ConfirmDialog open title="Annuler cette commande ?" action="Annuler la commande" keep="Garder la commande" onConfirm={onConfirm} onClose={onClose}>
      <p>La commande de {clientName(order)} ne sera pas supprimée : vous pourrez la rouvrir dans les commandes annulées.</p>
    </ConfirmDialog>
  );
}
