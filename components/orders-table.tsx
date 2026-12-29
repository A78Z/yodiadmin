"use client";

import { frenchDate } from "@/lib/french-date";
import { useState } from "react";
import { MoreHorizontal, Trash2 } from "lucide-react";
import { useAdmin } from "@/components/admin-context";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { LoadError, Placeholders } from "@/components/notice";
import { OrderDetailsDialog, OrderState, clientOf, orderNumber, type OldOrder } from "@/components/order-details-dialog";
import { Pager } from "@/components/pager";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { useApi } from "@/hooks/use-api";
import { useSearch } from "@/hooks/use-search";
import { ORDER_STATUS } from "@/lib/constants";
import { api, messageOf, notify } from "@/lib/notify";
import { plural } from "@/lib/plural";

type Result = { orders: OldOrder[]; pagination: { total: number; page: number; totalPages: number } };

// Commandes passées avec un compte, avant WhatsApp. Un seul tableau : sur téléphone, le CSS en fait des cartes.
export function OldOrders() {
  const { oldOrderMoney } = useAdmin();
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [text, setText, search] = useSearch(() => setPage(1));
  const [viewed, setViewed] = useState<OldOrder | null>(null);
  const [removed, setRemoved] = useState<OldOrder | null>(null);
  const { data, error, loading, reload } = useApi<Result>(`/api/orders?${new URLSearchParams({ page: String(page), limit: "20", status, search })}`);

  const changeStatus = async (order: OldOrder, next: string) => {
    if (next === order.status) return;
    try {
      await api(`/api/orders/${order._id}`, { method: "PATCH", body: { status: next } });
      notify.ok(`Commande ${orderNumber(order)} : ${ORDER_STATUS[next].label.toLowerCase()}`);
    } catch (error) { notify.error(messageOf(error)); }
    await reload();
  };
  const remove = async () => {
    try {
      await api(`/api/orders/${removed!._id}`, { method: "DELETE" });
      notify.ok("Commande supprimée");
      await reload();
      return true;
    } catch (error) { notify.error(messageOf(error)); return false; }
  };

  return (
    <>
      <p className="aide">Commandes passées avec un compte, avant WhatsApp. Elles ne comptent pas dans les chiffres du tableau de bord.</p>
      <div className="filtres">
        <Input type="search" aria-label="Rechercher une ancienne commande" placeholder="Nom, numéro ou n° de commande" value={text} onChange={event => setText(event.target.value)} />
        <div className="puces" role="group" aria-label="Filtrer par statut">
          {[["all", "Toutes"], ...Object.entries(ORDER_STATUS).map(([value, { label }]) => [value, label])].map(([value, label]) => <button key={value} type="button" className="puce" aria-pressed={status === value} onClick={() => { setStatus(value); setPage(1); }}>{label}</button>)}
        </div>
      </div>
      {error && <LoadError message={error} onRetry={reload} />}
      {!data && loading && <Placeholders count={1} height={260} />}
      {data && (data.orders.length === 0
        ? <div className="vide" role="status"><p>{search || status !== "all" ? "Aucune commande ne correspond à cette recherche." : "Aucune ancienne commande."}</p></div>
        : (
          <div className="carte carte-tableau" data-attente={loading || undefined}>
            <table className="tableau tableau-cartes">
              <thead><tr><th scope="col">Commande</th><th scope="col">Client</th><th scope="col">Date</th><th scope="col">Statut</th><th scope="col" className="nombre">Total</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {data.orders.map(order => (
                  <tr key={order._id}>
                    <td data-titre="Commande"><button type="button" className="lien" onClick={() => setViewed(order)}>{orderNumber(order)}</button></td>
                    <td data-titre="Client">{clientOf(order)}</td>
                    <td data-titre="Date">{frenchDate(order.createdAt)}</td>
                    <td data-titre="Statut"><OrderState status={order.status} /></td>
                    <td data-titre="Total" className="nombre"><strong>{oldOrderMoney(order)}</strong></td>
                    <td className="tableau-menu">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label={`Actions de la commande ${orderNumber(order)}`}><MoreHorizontal /></Button></DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="menu">
                          <DropdownMenuItem onSelect={() => setViewed(order)}>Voir le détail</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuLabel className="petit">Statut</DropdownMenuLabel>
                          <DropdownMenuRadioGroup value={order.status} onValueChange={next => changeStatus(order, next)}>
                            {Object.entries(ORDER_STATUS).map(([value, { label }]) => <DropdownMenuRadioItem key={value} value={value}>{label}</DropdownMenuRadioItem>)}
                          </DropdownMenuRadioGroup>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem variant="destructive" onSelect={() => setRemoved(order)}><Trash2 aria-hidden="true" />Supprimer la commande</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      {data && data.pagination.total > 0 && <Pager label={plural(data.pagination.total, "commande")} page={data.pagination.page} totalPages={data.pagination.totalPages} onChange={setPage} />}
      <OrderDetailsDialog order={viewed} onClose={() => setViewed(null)} />
      {removed && (
        <ConfirmDialog open title={`Supprimer la commande ${orderNumber(removed)} ?`} action="Supprimer définitivement" onConfirm={remove} onClose={() => setRemoved(null)}>
          <p>Commande de {clientOf(removed)}, {oldOrderMoney(removed)}. Elle disparaîtra de l’historique et vous ne pourrez pas la récupérer.</p>
        </ConfirmDialog>
      )}
    </>
  );
}
