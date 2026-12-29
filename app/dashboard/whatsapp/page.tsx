import Link from "next/link";
import { OldOrders } from "@/components/orders-table";
import { isAdmin } from "@/lib/admin-guard";
import { isStatus } from "@/lib/whatsapp-orders/rules";
import { WhatsAppOrders } from "./whatsapp-orders";

export const dynamic = "force-dynamic";

export default async function OrdersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!(await isAdmin())) return <div className="page-tete"><h1>Commandes</h1><p>Cette page est réservée aux administrateurs.</p></div>;
  const { onglet, statut } = await searchParams;
  const history = onglet === "historique";
  const status = isStatus(statut) ? statut : "all";
  return (
    <>
      <div className="page-tete">
        <h1>Commandes</h1>
        <nav className="segment" aria-label="Type de commandes">
          <Link href="/dashboard/whatsapp" aria-current={history ? undefined : "page"}>WhatsApp</Link>
          <Link href="/dashboard/whatsapp?onglet=historique" aria-current={history ? "page" : undefined}>Historique</Link>
        </nav>
      </div>
      {/* La clé remet la liste à zéro quand on arrive par un autre lien du tableau de bord. */}
      {history ? <OldOrders /> : <WhatsAppOrders key={status} initialStatus={status} />}
    </>
  );
}
