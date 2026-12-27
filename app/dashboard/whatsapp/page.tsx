import { isAdmin } from "@/lib/whatsapp-orders/access";
import { WhatsAppOrders } from "./whatsapp-orders";

export const dynamic = "force-dynamic";

export default async function WhatsAppOrdersPage() {
  if (await isAdmin()) return <WhatsAppOrders />;
  return (
    <div className="admin-page">
      <div className="admin-intro"><div>
        <h1>Commandes WhatsApp</h1>
        <p className="admin-subtitle">Cette page est réservée aux administrateurs. Votre compte ne figure pas dans la liste autorisée (réglage serveur ADMIN_EMAILS).</p>
      </div></div>
    </div>
  );
}
