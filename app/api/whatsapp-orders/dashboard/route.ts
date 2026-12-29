import { connectDB } from "@/lib/db/dbase";
import { denyUnlessAdmin, json } from "@/lib/admin-guard";
import { serverError } from "@/lib/whatsapp-orders/access";
import { dashboardData, isPeriod } from "@/lib/whatsapp-orders/dashboard";

export async function GET(request: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;
  try {
    const period = Number(new URL(request.url).searchParams.get("period") || 30);
    if (!isPeriod(period)) return json({ error: "Période invalide" }, 400);
    await connectDB();
    return json(await dashboardData(period));
  } catch (error) { return serverError(error); }
}
