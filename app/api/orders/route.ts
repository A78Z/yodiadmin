import { NextResponse } from "next/server";
import Order from "@/lib/models/order";
import { denyUnlessAdmin } from "@/lib/admin-guard";
import { connectDB } from "@/lib/db/dbase";
import { ORDER_PRODUCTS } from "@/lib/product-image";
import { escapeRegex } from "@/lib/regex";

export async function GET(req: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const asked = Math.max(1, parseInt(searchParams.get("page") || "1") || 1);
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get("limit") || "10") || 10));
    const search = (searchParams.get("search") || "").trim().slice(0, 60);
    const status = searchParams.get("status") || "";

    // Construire le filtre
    const filter: Record<string, unknown> = {};
    if (search) {
      // Le numéro affiché (#357B16) est la fin de l'identifiant ; le client est dans l'adresse de livraison.
      // Chaque mot doit se trouver quelque part : « Awa Diop » cherche dans le prénom et le nom.
      const words = search.split(/\s+/).map(word => ({ $regex: escapeRegex(word), $options: "i" }));
      const digits = /^[\d\s+().-]+$/.test(search) ? search.replace(/\D/g, "") : "";
      const number = search.replace(/^#/, "");
      filter.$or = [
        { $and: words.map(word => ({ $or: ["firstname", "lastname", "email", "phone"].map(field => ({ [`shippingInfo.${field}`]: word })) })) },
        ...(digits ? [{ "shippingInfo.phone": { $regex: digits.split("").join("\\D*") } }] : []), // avec ou sans espaces
        ...(/^[a-f\d]{3,24}$/i.test(number) ? [{ $expr: { $regexMatch: { input: { $toString: "$_id" }, regex: `${number.toLowerCase()}$` } } }] : []),
      ];
    }
    if (status && status !== "all") {
      filter.status = status;
    }

    // Récupérer le nombre total de commandes
    const total = await Order.countDocuments(filter);
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const page = Math.min(asked, totalPages);

    // Récupérer les commandes avec pagination
    const orders = await Order.aggregate([
      { $match: filter },
      { $sort: { createdAt: -1, _id: 1 } },
      { $skip: (page - 1) * limit },
      { $limit: limit },
      { $unset: ["products.description", "products.usage"] },
      { $set: { products: ORDER_PRODUCTS } }, // photos en base : plusieurs Mo par commande, remplacées par leur adresse
    ]);

    // Ensure all orders have a status field
    const normalizedOrders = orders.map(order => ({
      ...order,
      status: order.status || "pending"
    }));

    return NextResponse.json({
      orders: normalizedOrders,
      pagination: {
        total,
        page,
        limit,
        totalPages,
      },
    }, { status: 200 });
  } catch (error) {
    console.error("Erreur lors de la récupération des commandes:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
} 