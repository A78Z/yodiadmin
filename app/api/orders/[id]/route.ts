import { NextResponse } from "next/server";
import Order from "@/lib/models/order";
import { denyUnlessAdmin } from "@/lib/admin-guard";
import { connectDB } from "@/lib/db/dbase";
import { ORDER_STATUS } from "@/lib/constants";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  const { id: orderId } = await params;

  try {
    await connectDB();
    const { status } = await request.json();

    if (!status || !Object.keys(ORDER_STATUS).includes(status)) {
      return NextResponse.json({ error: "Statut invalide" }, { status: 400 });
    }

    const order = await Order.findByIdAndUpdate(
      orderId,
      { status: status },
      { new: true }
    ).select("-products.imageUrl -products.description -products.usage");

    if (!order) {
      return NextResponse.json(
        { error: "Commande non trouvée" },
        { status: 404 }
      );
    }

    // if (order.status === "delivered") {
    //   const message = `Bonjour ${order.shippingInfo.firstname} ${order.shippingInfo.lastname}, Merci d'avoir passé commande chez yodi.`;
    //   await fetch("https://api.axiomtext.com/api/sms/message", {
    //     method: "POST",
    //     headers: {
    //       "Content-Type": "application/json",
    //       Authorization: `Bearer ${process.env.AXIOMTEXT_API_KEY!}`,
    //     },
    //     body: JSON.stringify({
    //       to: order.shippingInfo.phone,
    //       message: message,
    //       signature: "yodi",
    //     }),
    //   });
    // }

    return NextResponse.json(order, { status: 200 });
  } catch (error) {
    console.error("Erreur lors de la mise à jour de la commande:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  const { id } = await params;

  try {
    await connectDB();
    const order = await Order.findByIdAndDelete(id);
    if (!order) {
      return NextResponse.json(
        { error: "Commande non trouvée" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { message: "Commande supprimée avec succès" },
      { status: 200 }
    );
  } catch (error) {
    console.error("Erreur lors de la suppression de la commande:", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
