import { NextResponse } from "next/server";
import Currency from "@/lib/models/currency";
import { connectDB } from "@/lib/db/dbase";
import { isRate } from "@/lib/money";
import { denyUnlessAdmin } from "@/lib/admin-guard";

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ currencyId: string }> }
) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  try {
    await connectDB();
    const { currencyId } = await params;
    const { rate } = Object(await req.json());
    if (!isRate(rate)) return NextResponse.json({ error: "Indiquez un taux supérieur à 0." }, { status: 400 });

    const currency = await Currency.findByIdAndUpdate(
      currencyId,
      { $set: { rate } },
      { new: true, runValidators: true }
    );
    if (!currency) {
      return NextResponse.json(
        { error: "Devise non trouvée" },
        { status: 404 }
      );
    }
    return NextResponse.json(currency, { status: 200 });
  } catch (error) {
    console.error("Erreur lors de la récupération de la devise:", error);
    return NextResponse.json(
      { error: "Erreur lors de la récupération de la devise" },
      { status: 500 }
    );
  }
}
