"use client";

import { useState } from "react";
import { LoadError, Placeholders } from "@/components/notice";
import { Pager } from "@/components/pager";
import { Input } from "@/components/ui/input";
import { useApi } from "@/hooks/use-api";
import { useSearch } from "@/hooks/use-search";
import { plural } from "@/lib/plural";
import { STATUS_LABELS, type WhatsAppOrder, type WhatsAppStatus } from "@/lib/whatsapp-orders/rules";
import { OrderCard } from "./order-card";

type Result = {
  orders: WhatsAppOrder[];
  pagination: { total: number; page: number; totalPages: number };
  tallies: Record<WhatsAppStatus, { count: number }>;
};

export function WhatsAppOrders({ initialStatus }: { initialStatus: WhatsAppStatus | "all" }) {
  const [status, setStatus] = useState<WhatsAppStatus | "all">(initialStatus);
  const [page, setPage] = useState(1);
  const [text, setText, search] = useSearch(() => setPage(1));
  const { data, error, loading, reload } = useApi<Result>(`/api/whatsapp-orders?${new URLSearchParams({ page: String(page), status, search })}`);

  const filters = [["all", "Toutes"], ...Object.entries(STATUS_LABELS)] as [WhatsAppStatus | "all", string][];
  const countOf = (value: WhatsAppStatus | "all") => data && (value === "all" ? Object.values(data.tallies).reduce((sum, { count }) => sum + count, 0) : data.tallies[value].count);
  return (
    <>
      <div className="filtres">
        <Input type="search" aria-label="Rechercher par nom ou par numéro" placeholder="Nom ou numéro" value={text} onChange={event => setText(event.target.value)} />
        <div className="puces" role="group" aria-label="Filtrer par statut">
          {filters.map(([value, label]) => <button key={value} type="button" className="puce" aria-pressed={status === value} onClick={() => { setStatus(value); setPage(1); }}>{label} <span>{countOf(value)}</span></button>)}
        </div>
      </div>
      {error && <LoadError message={error} onRetry={reload} />}
      {!data && loading && <Placeholders count={3} height={420} />}
      {data && (data.orders.length === 0
        ? <div className="vide" role="status"><p>{search || status !== "all" ? "Aucune commande ne correspond à cette recherche." : "Aucune commande WhatsApp pour le moment. Les prochaines apparaîtront ici."}</p></div>
        : <ul className="grille grille-large cascade" data-attente={loading || undefined}>{data.orders.map(order => <OrderCard key={order._id} order={order} reload={reload} />)}</ul>)}
      {data && data.pagination.total > 0 && <Pager label={plural(data.pagination.total, "commande")} page={data.pagination.page} totalPages={data.pagination.totalPages} onChange={setPage} />}
    </>
  );
}
