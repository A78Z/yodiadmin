import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db/dbase";
import Product from "@/lib/models/product";
import { denyUnlessAdmin } from "@/lib/admin-guard";
import { DUPLICATE_SKU, isDuplicate } from "@/lib/db/duplicate";
import { productInput } from "@/lib/product-input";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  try {
    await connectDB();
    const { id } = await params;
    const product = await Product.findById(id);

    if (!product) {
      return NextResponse.json(
        { error: "Produit non trouvé" },
        { status: 404 }
      );
    }

    return NextResponse.json(product);
  } catch (error) {
    console.error("Erreur lors de la récupération du produit:", error);
    return NextResponse.json(
      { error: "Erreur lors de la récupération du produit" },
      { status: 500 }
    );
  }
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  try {
    await connectDB();
    const { id } = await params;
    const input = productInput(await req.json(), false);
    if ("error" in input) return NextResponse.json(input, { status: 400 });

    const product = await Product.findByIdAndUpdate(
      id,
      { $set: input.set, $unset: input.unset },
      { new: true, runValidators: true }
    ).select("-imageUrl"); // inutile de renvoyer la photo

    if (!product) {
      return NextResponse.json(
        { error: "Produit non trouvé" },
        { status: 404 }
      );
    }

    return NextResponse.json(product);
  } catch (error) {
    if (isDuplicate(error)) return NextResponse.json({ error: DUPLICATE_SKU }, { status: 409 });
    console.error("Erreur lors de la modification du produit:", error);
    return NextResponse.json(
      { error: "Le produit n’a pas été enregistré. Réessayez." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  try {
    await connectDB();
    const { id } = await params;
    const product = await Product.findByIdAndDelete(id);

    if (!product) {
      return NextResponse.json(
        { error: "Produit non trouvé" },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: "Produit supprimé avec succès" });
  } catch (error) {
    console.error("Erreur lors de la suppression du produit:", error);
    return NextResponse.json(
      { error: "Erreur lors de la suppression du produit" },
      { status: 500 }
    );
  }
}
