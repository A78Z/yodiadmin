import { connectDB } from "@/lib/db/dbase";
import { denyUnlessAdmin, json } from "@/lib/admin-guard";
import Order from "@/lib/models/order";
import { photoResponse } from "@/lib/photo-response";

// Photo d'une ligne d'ancienne commande (?ligne=0). Une commande passée ne change plus de photo.
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;
  const { id } = await params;
  const line = new URL(request.url).searchParams.get("ligne") ?? "";
  if (!/^[a-f\d]{24}$/i.test(id) || !/^\d{1,3}$/.test(line)) return json({ error: "Photo introuvable" }, 404);
  try {
    await connectDB();
    const order = await Order.findById(id).select("products.imageUrl").lean<{ products?: { imageUrl?: string }[] }>();
    return await photoResponse(order?.products?.[Number(line)]?.imageUrl);
  } catch (error) {
    console.error("Photo de commande :", error instanceof Error ? error.name : "erreur inconnue");
    return json({ error: "Photo illisible" }, 500);
  }
}
