"use client";

import { useState } from "react";
import { MessageCircle } from "lucide-react";
import { useAdmin } from "@/components/admin-context";
import { ClientDetailsDialog } from "@/components/client-details-dialog";
import { LoadError, Placeholders } from "@/components/notice";
import { Pager } from "@/components/pager";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useApi } from "@/hooks/use-api";
import { useSearch } from "@/hooks/use-search";
import { formatPaid, type Client } from "@/lib/clients";
import { chatHref } from "@/lib/phone";
import { age, plural } from "@/lib/plural";

type Result = { clients: Client[]; pagination: { total: number; page: number; totalPages: number } };

export default function ClientsPage() {
  const { currency, rate } = useAdmin();
  const [page, setPage] = useState(1);
  const [text, setText, search] = useSearch(() => setPage(1));
  const [openKey, setOpenKey] = useState<string | null>(null);
  const { data, error, loading, reload } = useApi<Result>(`/api/clients?${new URLSearchParams({ page: String(page), search })}`);
  const opened = data?.clients.find(({ key }) => key === openKey) ?? null;
  return (
    <>
      <div className="page-tete"><h1>Clients</h1><p>Regroupés par numéro de téléphone, les plus récents d’abord.</p></div>
      <div className="filtres"><Input type="search" aria-label="Rechercher un client" placeholder="Nom, numéro ou e-mail" value={text} onChange={event => setText(event.target.value)} /></div>
      {error && <LoadError message={error} onRetry={reload} />}
      {!data && loading && <Placeholders count={6} height={210} />}
      {data && (data.clients.length === 0
        ? <div className="vide" role="status"><p>{search ? "Aucun client ne correspond à cette recherche." : "Aucun client pour le moment. Ils apparaîtront avec leur première commande."}</p></div>
        : (
          <ul className="grille cascade" data-attente={loading || undefined}>
            {data.clients.map(client => {
              const chat = chatHref(client.key, client.name);
              return (
                <li key={client.key} className="carte client">
                  <div><h2>{client.name || client.phone}</h2>{client.name && <p>{client.phone}</p>}</div>
                  <p className="client-achats">
                    <strong>{client.orders.length ? plural(client.orders.length, "commande") : "Aucune commande"}</strong>
                    {client.paid > 0 && <span>{formatPaid(client, currency, rate?.rate)} payés</span>}
                    {client.lastDate && <span>Dernière commande {age(client.lastDate)}</span>}
                  </p>
                  <div className="client-actions">
                    {chat && <Button asChild variant="secondary" className="bouton-whatsapp"><a href={chat} target="_blank" rel="noopener noreferrer"><MessageCircle aria-hidden="true" />WhatsApp</a></Button>}
                    <Button variant="outline" onClick={() => setOpenKey(client.key)}>{client.orders.length ? "Voir les commandes" : "Voir la fiche"}</Button>
                  </div>
                </li>
              );
            })}
          </ul>
        ))}
      {data && data.pagination.total > 0 && <Pager label={plural(data.pagination.total, "client")} page={data.pagination.page} totalPages={data.pagination.totalPages} onChange={setPage} />}
      <ClientDetailsDialog client={opened} onClose={() => setOpenKey(null)} reload={reload} />
    </>
  );
}
