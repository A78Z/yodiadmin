import { NextResponse } from "next/server";
import Currency from "@/lib/models/currency";
import { connectDB } from "@/lib/db/dbase";
import { isRate } from "@/lib/money";
import { denyUnlessAdmin } from "@/lib/admin-guard";

export async function POST(req: Request) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  const { name, rate } = Object(await req.json());
  if (typeof name !== "string" || !name.trim() || !isRate(rate)) return NextResponse.json({ error: "Indiquez un taux supérieur à 0." }, { status: 400 });

  try {
    await connectDB();
    // Un seul taux existe : la boutique lit le premier. En créer un second n'aurait aucun effet.
    const currency = await Currency.findOneAndUpdate({}, { $set: { rate }, $setOnInsert: { name } }, { upsert: true, new: true });
    return NextResponse.json(currency, { status: 201 });
  } catch (error) {
    console.error("Erreur lors de la création de la devise:", error);
    return NextResponse.json(
      { error: "Erreur lors de la création de la devise" },
      { status: 500 }
    );
  }
}

export async function GET() {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  try {
    await connectDB();
    const currency = await Currency.findOne().select("_id name rate");
    return NextResponse.json(currency, { status: 200 });
  } catch (error) {
    console.error("Erreur lors de la récupération de la devise:", error);
    return NextResponse.json(
      { error: "Erreur lors de la récupération de la devise" },
      { status: 500 }
    );
  }
}
