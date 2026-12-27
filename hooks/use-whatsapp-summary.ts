import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

export type WhatsAppSummary = { pending: number; sales: { count: number; totalAmount: number } };

// Envoyé par la page « Commandes WhatsApp » après chaque modification.
export const WHATSAPP_CHANGED = "whatsappOrdersChanged";

// Se met à jour à chaque changement de page, retour sur l'onglet ou modification. null = pas encore connu ou accès refusé.
export function useWhatsAppSummary() {
  const pathname = usePathname();
  const [summary, setSummary] = useState<WhatsAppSummary | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const refresh = async () => {
      try {
        const response = await fetch("/api/whatsapp-orders/summary", { signal: controller.signal });
        setSummary(response.ok ? await response.json() : null);
      } catch { /* réseau coupé : on garde le dernier compteur connu */ }
    };
    refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener(WHATSAPP_CHANGED, refresh);
    return () => {
      controller.abort();
      window.removeEventListener("focus", refresh);
      window.removeEventListener(WHATSAPP_CHANGED, refresh);
    };
  }, [pathname]);

  return summary;
}
