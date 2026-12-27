import { connectDB } from "@/lib/db/dbase";
import { sameOrigin } from "@/lib/gallery/policy";
import { denyUnlessAdmin, json } from "@/lib/admin-guard";
import { serverError } from "@/lib/whatsapp-orders/access";
import { MAX_SHIPPING, isOrderId, isShippingCost, isStatus } from "@/lib/whatsapp-orders/rules";
import { changeStatus, setShippingCost } from "@/lib/whatsapp-orders/store";

// Une action à la fois : { from, to } pour le statut, ou { shippingCost } pour la livraison.
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;
  if (!sameOrigin(request)) return json({ error: "Origine refusée" }, 403);
  const { id } = await params;
  if (!isOrderId(id)) return json({ error: "Commande introuvable." }, 404);
  let body: Record<string, unknown>;
  try { body = Object(await request.json()); } catch { return json({ error: "Demande invalide" }, 400); }
  try {
    if ("shippingCost" in body) {
      if (!isShippingCost(body.shippingCost)) return json({ error: `Indiquez un montant entier entre 0 et ${MAX_SHIPPING} FCFA.` }, 400);
      await connectDB();
      return reply(await setShippingCost(id, body.shippingCost));
    }
    if (!isStatus(body.from) || !isStatus(body.to)) return json({ error: "Statut invalide" }, 400);
    await connectDB();
    return reply(await changeStatus(id, body.from, body.to));
  } catch (error) { return serverError(error); }
}

function reply(result: Awaited<ReturnType<typeof changeStatus>>) {
  return result.ok ? json({ order: result.order }) : json({ error: result.error }, result.status);
}
