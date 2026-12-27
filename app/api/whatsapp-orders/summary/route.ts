import { connectDB } from "@/lib/db/dbase";
import { denyUnlessAdmin, json } from "@/lib/admin-guard";
import { serverError } from "@/lib/whatsapp-orders/access";
import { ordersSummary } from "@/lib/whatsapp-orders/store";

// Compteur du menu et ventes WhatsApp livrées et payées.
export async function GET() {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;
  try {
    await connectDB();
    return json(await ordersSummary());
  } catch (error) { return serverError(error); }
}
