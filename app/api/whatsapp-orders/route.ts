import { connectDB } from "@/lib/db/dbase";
import { denyUnlessAdmin, json } from "@/lib/admin-guard";
import { serverError } from "@/lib/whatsapp-orders/access";
import { isStatus } from "@/lib/whatsapp-orders/rules";
import { statusTallies } from "@/lib/whatsapp-orders/dashboard";
import { listOrders } from "@/lib/whatsapp-orders/store";

export async function GET(request: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;
  try {
    const params = new URL(request.url).searchParams;
    const status = params.get("status") || "all";
    if (status !== "all" && !isStatus(status)) return json({ error: "Statut invalide" }, 400);
    const page = Number(params.get("page") || 1);
    if (!Number.isSafeInteger(page) || page < 1) return json({ error: "Page invalide" }, 400);
    await connectDB();
    const [list, tallies] = await Promise.all([
      listOrders({
        page, search: (params.get("search") || "").slice(0, 40),
        status: isStatus(status) ? status : undefined,
      }),
      statusTallies(),
    ]);
    return json({ ...list, tallies });
  } catch (error) { return serverError(error); }
}
