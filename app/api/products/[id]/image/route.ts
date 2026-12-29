import { connectDB } from "@/lib/db/dbase";
import { denyUnlessAdmin, json } from "@/lib/admin-guard";
import Product from "@/lib/models/product";
import { photoResponse } from "@/lib/photo-response";

// L'adresse contient la date de modification (?v=) : la photo peut rester en mémoire dans le navigateur.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;
  const { id } = await params;
  if (!/^[a-f\d]{24}$/i.test(id)) return json({ error: "Photo introuvable" }, 404);
  try {
    await connectDB();
    const product = await Product.findById(id).select("imageUrl").lean<{ imageUrl?: string }>();
    return await photoResponse(product?.imageUrl);
  } catch (error) {
    console.error("Photo produit :", error instanceof Error ? error.name : "erreur inconnue");
    return json({ error: "Photo illisible" }, 500);
  }
}
