"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useWhatsAppSummary } from "@/hooks/use-whatsapp-summary";
import { formatMoney, formatOldOrderTotal, isRate, oldOrderRate, type DisplayCurrency, type OldOrderAmount } from "@/lib/money";
import { api } from "@/lib/notify";

type Rate = { _id: string; name: string; rate: number };
type Admin = {
  currency: DisplayCurrency;
  setCurrency: (currency: DisplayCurrency) => void;
  rate: Rate | null;
  reloadRate: () => Promise<void>;
  money: (fcfa: number) => string;
  oldOrderMoney: (order: OldOrderAmount) => string;
  // Prix d'un produit ou livraison d'une ancienne commande : en FCFA, convertis au taux de cette commande.
  oldLineMoney: (order: OldOrderAmount, fcfa: number) => string;
  pending: number;
};

const Context = createContext<Admin | null>(null);
const STORAGE = "yodi-admin-devise";

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const [chosen, setChosen] = useState<DisplayCurrency>("XOF");
  const [rate, setRate] = useState<Rate | null>(null);
  const summary = useWhatsAppSummary();

  const reloadRate = useCallback(async () => {
    try { setRate(await api<Rate | null>("/api/currency")); } catch { /* sans taux, tout reste en FCFA */ }
  }, []);
  useEffect(() => {
    try { if (localStorage.getItem(STORAGE) === "USD") setChosen("USD"); } catch { /* stockage bloqué */ }
    reloadRate();
  }, [reloadRate]);

  const value = useMemo<Admin>(() => {
    const currency = isRate(rate?.rate) ? chosen : "XOF";
    return {
      currency, rate, reloadRate, pending: summary?.pending ?? 0,
      setCurrency: next => {
        setChosen(next);
        try { localStorage.setItem(STORAGE, next); } catch { /* le choix vaut pour cette visite */ }
      },
      money: fcfa => formatMoney(fcfa, currency, rate?.rate),
      oldOrderMoney: order => formatOldOrderTotal(order, currency, rate?.rate),
      oldLineMoney: (order, fcfa) => formatMoney(fcfa, currency, oldOrderRate(order, rate?.rate)),
    };
  }, [chosen, rate, reloadRate, summary]);

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useAdmin(): Admin {
  const value = useContext(Context);
  if (!value) throw new Error("useAdmin doit être utilisé dans AdminProvider");
  return value;
}
