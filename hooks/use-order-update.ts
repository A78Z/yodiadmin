import { WHATSAPP_CHANGED } from "@/hooks/use-whatsapp-summary";
import { api, messageOf, notify } from "@/lib/notify";
import { STATUS_LABELS, type WhatsAppStatus } from "@/lib/whatsapp-orders/rules";

// Modifie une commande WhatsApp, prévient, puis recharge. Renvoie true si c'est enregistré.
export async function updateOrder(id: string, change: Record<string, unknown>, success: string, reload: () => Promise<void>): Promise<boolean> {
  let done = false;
  try {
    await api(`/api/whatsapp-orders/${id}`, { method: "PATCH", body: change });
    notify.ok(success);
    done = true;
  } catch (error) { notify.error(messageOf(error)); }
  await reload();
  window.dispatchEvent(new Event(WHATSAPP_CHANGED)); // met à jour le compteur du menu
  return done;
}

// `from` évite d'écraser la décision d'une autre personne : le serveur refuse si le statut a changé entre-temps.
export const changeOf = (from: WhatsAppStatus, to: WhatsAppStatus) => ({ change: { from, to }, success: `Commande : ${STATUS_LABELS[to].toLowerCase()}` });
