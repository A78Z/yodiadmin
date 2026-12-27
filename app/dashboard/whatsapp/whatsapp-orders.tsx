"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { WHATSAPP_CHANGED } from "@/hooks/use-whatsapp-summary";
import { STATUS_LABELS, type WhatsAppOrder } from "@/lib/whatsapp-orders/rules";
import { OrderCard } from "./order-card";
import "./whatsapp.css";

type Result = { orders: WhatsAppOrder[]; pagination: { total: number; page: number; totalPages: number } };

export function WhatsAppOrders() {
  const [searchTerm, setSearchTerm] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<Result | null>(null);
  const [failed, setFailed] = useState(false);

  // Attend la fin de la frappe avant d'interroger la base.
  useEffect(() => {
    const timer = setTimeout(() => { setSearch(searchTerm); setPage(1); }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const load = useCallback(async (signal?: AbortSignal) => {
    try {
      const params = new URLSearchParams({ page: String(page), status, search });
      const response = await fetch(`/api/whatsapp-orders?${params}`, { signal });
      if (!response.ok) throw new Error();
      setResult(await response.json());
      setFailed(false);
    } catch {
      if (!signal?.aborted) setFailed(true);
    }
  }, [page, status, search]);

  // Annule la demande précédente : une réponse lente ne peut pas écraser un filtre plus récent.
  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const update = async (id: string, change: Record<string, unknown>, success: string) => {
    try {
      const response = await fetch(`/api/whatsapp-orders/${id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(change),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      toast.success(success, { style: { color: "#10B981" }, position: "top-right" });
    } catch (error) {
      const message = error instanceof Error && !(error instanceof TypeError) && error.message;
      toast.error(message || "Modification non enregistrée. Vérifiez la connexion.", { style: { color: "#EF4444" }, position: "top-right" });
    }
    await load();
    window.dispatchEvent(new Event(WHATSAPP_CHANGED));
  };

  const pagination = result?.pagination;
  return (
    <div className="admin-page">
      <div className="admin-intro">
        <div><p className="admin-eyebrow">Maison Yodi-K · Demandes de la boutique</p><h1>Commandes WhatsApp</h1><p className="admin-subtitle">Appelez, confirmez, livrez. Seules les commandes livrées et payées comptent dans les ventes.</p></div>
      </div>

      <div className="admin-filters">
        <Input type="search" inputMode="tel" aria-label="Rechercher par numéro" placeholder="Numéro du client…" value={searchTerm} onChange={event => setSearchTerm(event.target.value)} className="sm:max-w-xs" />
        <Select value={status} onValueChange={value => { setStatus(value); setPage(1); }}>
          <SelectTrigger className="sm:w-[200px]" aria-label="Filtrer par statut"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les statuts</SelectItem>
            {Object.entries(STATUS_LABELS).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {failed && <div role="alert" className="wa-notice">Impossible de charger les commandes. <Button variant="outline" size="sm" onClick={() => load()}>Réessayer</Button></div>}
      {!result && !failed && <Skeleton className="h-[320px] w-full" />}
      {result && result.orders.length === 0 && <p role="status" className="wa-notice">{search || status !== "all" ? "Aucune commande ne correspond à cette recherche." : "Aucune commande WhatsApp pour le moment. Les prochaines apparaîtront ici."}</p>}
      {result && result.orders.length > 0 && (
        <ul className="wa-list">
          {result.orders.map(order => <OrderCard key={order._id} order={order} onUpdate={update} />)}
        </ul>
      )}

      {pagination && pagination.total > 0 && (
        <div className="admin-pagination flex items-center justify-between">
          <p className="text-sm text-muted-foreground">{pagination.total} commande{pagination.total > 1 ? "s" : ""}</p>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" aria-label="Page précédente" disabled={pagination.page <= 1} onClick={() => setPage(pagination.page - 1)}><ChevronLeft /></Button>
            <span className="text-sm text-muted-foreground">Page {pagination.page} sur {pagination.totalPages}</span>
            <Button variant="outline" size="sm" aria-label="Page suivante" disabled={pagination.page >= pagination.totalPages} onClick={() => setPage(pagination.page + 1)}><ChevronRight /></Button>
          </div>
        </div>
      )}
    </div>
  );
}
