"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAdmin } from "@/components/admin-context";
import { SalesChart } from "@/components/chart-area-interactive";
import { LoadError, Placeholders } from "@/components/notice";
import { PendingOrders } from "@/components/pending-orders";
import { ProductPhoto } from "@/components/product-photo";
import { useApi } from "@/hooks/use-api";
import { useCountUp } from "@/hooks/use-count-up";
import { plural } from "@/lib/plural";
import type { DashboardData, Period, Tally } from "@/lib/whatsapp-orders/dashboard";
import { CANCELLED, CONFIRMED, PAID } from "@/lib/whatsapp-orders/rules";

const PERIODS: { value: Period; label: string }[] = [{ value: 7, label: "7 j" }, { value: 30, label: "30 j" }, { value: 90, label: "3 mois" }];

function Figure({ title, tally, href, amount = false }: { title: string; tally: Tally; href: string; amount?: boolean }) {
  const { money } = useAdmin();
  const value = useCountUp(amount ? tally.amount : tally.count);
  return (
    <Link href={href} className={amount ? "chiffre chiffre-principal" : "chiffre"}>
      <span className="chiffre-titre">{title}</span>
      <strong>{amount ? money(value) : Math.round(value)}</strong>
      <span className="chiffre-detail">{amount ? plural(tally.count, "commande payée", "commandes payées") : money(tally.amount)}</span>
    </Link>
  );
}

export default function DashboardPage() {
  const [period, setPeriod] = useState<Period>(30);
  const { data, error, loading, reload } = useApi<DashboardData>(`/api/whatsapp-orders/dashboard?period=${period}`);
  const orders = (status: string) => `/dashboard/whatsapp?statut=${status}`;

  // De retour sur l'onglet, par exemple après avoir écrit sur WhatsApp : on affiche les nouvelles commandes.
  useEffect(() => {
    const refresh = () => { reload(); };
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [reload]);

  const most = Math.max(1, ...(data?.topProducts.map(({ quantity }) => quantity) ?? []));
  return (
    <>
      <div className="page-tete"><h1>Tableau de bord</h1></div>
      {error && <LoadError message={error} onRetry={reload} />}
      {!data && loading && <Placeholders count={3} height={250} />}
      {data && <>
        <PendingOrders orders={data.pending.orders} total={data.pending.total} reload={reload} />

        <section aria-label="Ventes WhatsApp" className="chiffres cascade">
          <Figure title="Encaissé ce mois" tally={data.cashed} href={orders(PAID)} amount />
          <Figure title="À livrer" tally={data.confirmed} href={orders(CONFIRMED)} />
          <Figure title="Livrées et payées" tally={data.paid} href={orders(PAID)} />
          <Figure title="Annulées" tally={data.cancelled} href={orders(CANCELLED)} />
        </section>

        <div className="section-tete periode">
          <h2>Ventes et demandes</h2>
          <div className="segment" role="group" aria-label="Période">
            {PERIODS.map(({ value, label }) => <button key={value} type="button" aria-pressed={period === value} onClick={() => setPeriod(value)}>{label}</button>)}
          </div>
        </div>
        <div className="duo" data-attente={loading || undefined}>
          <section className="carte" aria-labelledby="ventes"><h3 id="ventes">Ventes encaissées</h3><SalesChart series={data.series} period={data.period} /></section>
          <section className="carte" aria-labelledby="demandes">
            <h3 id="demandes">Produits les plus demandés</h3>
            {data.topProducts.length === 0 ? <div className="vide"><p>Aucune commande sur cette période.</p></div> : (
              <ol className="classement">
                {data.topProducts.map(product => (
                  <li key={product.productId}>
                    <ProductPhoto src={product.imageUrl} />
                    <div><p><span>{product.title}</span><strong>{plural(product.quantity, "article")}</strong></p><span className="barre" aria-hidden="true"><span style={{ width: `${(product.quantity / most) * 100}%` }} /></span></div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
        <Link className="lien" href="/dashboard/whatsapp?onglet=historique">Voir l’historique des anciennes commandes</Link>
      </>}
    </>
  );
}
