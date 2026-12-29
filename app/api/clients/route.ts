import { connectDB } from "@/lib/db/dbase";
import { denyUnlessAdmin, json } from "@/lib/admin-guard";
import { isAdminEmail } from "@/lib/admin-access";
import { groupClients, searchClients, type RawOldOrder, type RawRequest, type RawUser } from "@/lib/clients";
import Order from "@/lib/models/order";
import User from "@/lib/models/user";
import WhatsAppRequest from "@/lib/models/whatsappRequest";

const PAGE_SIZE = 24;

// Clientes regroupées par numéro de téléphone, avec leurs commandes.
export async function GET(request: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;
  try {
    const params = new URL(request.url).searchParams;
    await connectDB();
    const [requests, oldOrders, users] = await Promise.all([
      WhatsAppRequest.find().select("status phone customerName address deliveryCountry products.title products.quantity productsTotal shippingCost createdAt").lean<RawRequest[]>(),
      Order.find().select("status total selectedCurrency valueCurrency products.title products.quantity shippingInfo createdAt").lean<RawOldOrder[]>(),
      User.find().select("firstname lastname email phone address city zip country createdAt").lean<RawUser[]>(),
    ]);
    const found = searchClients(groupClients(requests, oldOrders, users, isAdminEmail), (params.get("search") || "").slice(0, 60));
    const totalPages = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
    const page = Math.min(Math.max(1, parseInt(params.get("page") || "1") || 1), totalPages);
    return json({ clients: found.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), pagination: { total: found.length, page, totalPages } });
  } catch (error) {
    // Pas de coordonnées dans les journaux.
    console.error("Clientes :", error instanceof Error ? error.name : "erreur inconnue");
    return json({ error: "Erreur serveur. Réessayez." }, 500);
  }
}
