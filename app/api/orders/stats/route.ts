import { NextResponse } from "next/server";
import Order from "@/lib/models/order";
import { denyUnlessAdmin } from "@/lib/admin-guard";
import { connectDB } from "@/lib/db/dbase";
import { mergeMonthlyStats, monthlySales } from "@/lib/whatsapp-orders/store";

// `total` est dans la devise du client : on le ramène en FCFA avant d'additionner.
const TOTAL_FCFA = { $cond: [{ $eq: ["$selectedCurrency", "USD"] }, { $multiply: ["$total", "$valueCurrency"] }, "$total"] };

export async function GET() {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  try {
    await connectDB();
    // Statistiques des commandes par statut
    const statusStats = await Order.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          totalAmount: { $sum: TOTAL_FCFA }
        }
      }
    ]);

    // Statistiques des commandes par mois (6 derniers mois)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const monthlyStats = await Order.aggregate([
      {
        $match: {
          createdAt: { $gte: sixMonthsAgo }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: "$createdAt" },
            month: { $month: "$createdAt" }
          },
          count: { $sum: 1 },
          totalAmount: { $sum: TOTAL_FCFA }
        }
      },
      {
        $sort: {
          "_id.year": 1,
          "_id.month": 1
        }
      }
    ]);

    // Statistiques des commandes par zone de livraison
    const shippingZoneStats = await Order.aggregate([
      {
        $group: {
          _id: "$shippingInfo.delivery",
          count: { $sum: 1 },
          totalAmount: { $sum: TOTAL_FCFA }
        }
      }
    ]);

    // Normaliser les données pour le frontend
    const normalizedStatusStats = statusStats.reduce((acc, stat) => {
      acc[stat._id] = {
        count: stat.count,
        totalAmount: stat.totalAmount
      };
      return acc;
    }, {});

    const normalizedMonthlyStats = monthlyStats.map(stat => ({
      month: `${stat._id.year}-${String(stat._id.month).padStart(2, '0')}`,
      count: stat.count,
      totalAmount: stat.totalAmount
    }));

    const normalizedShippingZoneStats = shippingZoneStats.map(stat => ({
      zone: stat._id || 'Non spécifiée',
      count: stat.count,
      totalAmount: stat.totalAmount
    }));

    // Les demandes WhatsApp ne comptent qu'une fois livrées et payées.
    const whatsappSales = await monthlySales(sixMonthsAgo);

    return NextResponse.json({
      statusStats: normalizedStatusStats,
      monthlyStats: mergeMonthlyStats(normalizedMonthlyStats, whatsappSales),
      shippingZoneStats: normalizedShippingZoneStats
    });
  } catch (error) {
    console.error("Erreur lors de la récupération des statistiques:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
} 