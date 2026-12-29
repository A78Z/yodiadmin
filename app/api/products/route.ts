import { NextResponse } from "next/server";
import Product from "@/lib/models/product";
import { connectDB } from "@/lib/db/dbase";
import { denyUnlessAdmin } from "@/lib/admin-guard";
import { DUPLICATE_SKU, isDuplicate } from "@/lib/db/duplicate";
import { PRODUCT_IMAGE } from "@/lib/product-image";
import { productInput } from "@/lib/product-input";
import { escapeRegex } from "@/lib/regex";

export async function GET(req: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const asked = Math.max(1, parseInt(searchParams.get("page") || "1") || 1);
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "10") || 10));
    const search = (searchParams.get("search") || "").trim().slice(0, 80);
    const category = searchParams.get("category") || "";

    // Construire le filtre
    const filter: Record<string, unknown> = {};
    if (search) {
      const text = { $regex: escapeRegex(search), $options: "i" };
      filter.$or = [
        { title: text },
        { description: text },
        { brand: text },
        { sku: text },
      ];
    }
    if (category && category !== "all") {
      filter.category = category;
    }

    // Récupérer le nombre total de produits
    const total = await Product.countDocuments(filter);
    // Le dernier produit d'une page vient d'être supprimé : on montre la page précédente.
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const page = Math.min(asked, totalPages);

    // Récupérer les produits avec pagination
    const [products, categories] = await Promise.all([
      Product.aggregate([
        { $match: filter },
        { $sort: { updatedAt: -1, _id: 1 } },
        { $skip: (page - 1) * limit },
        { $limit: limit },
        { $set: { imageUrl: PRODUCT_IMAGE } },
      ]),
      Product.distinct("category"),
    ]);

    return NextResponse.json({
      products,
      categories,
      pagination: {
        total,
        page,
        limit,
        totalPages,
      },
    });
  } catch (error: unknown) {
    console.error("Erreur lors de la récupération des produits:", error);
    return NextResponse.json(
      { message: "Erreur lors de la récupération des produits" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  try {
    await connectDB();
    const input = productInput(await req.json(), true);
    if ("error" in input) return NextResponse.json(input, { status: 400 });
    const product = await Product.create(input.set);
    return NextResponse.json({ _id: product._id, title: product.title }, { status: 201 });
  } catch (error: unknown) {
    if (isDuplicate(error)) return NextResponse.json({ error: DUPLICATE_SKU }, { status: 409 });
    console.error("Erreur lors de la création du produit:", error);
    return NextResponse.json(
      { error: "Le produit n’a pas été enregistré. Réessayez." },
      { status: 500 }
    );
  }
} 