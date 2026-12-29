import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db/dbase";
import { denyUnlessAdmin } from "@/lib/admin-guard";
import { isAdminEmail } from "@/lib/admin-access";
import UserModel from "@/lib/models/user";

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const denied = await denyUnlessAdmin();
  if (denied) return denied;

  try {
    await connectDB();
    const { id } = await params;
    // Supprimer un compte administrateur fermerait l'admin à cette personne.
    const target = await UserModel.findById(id).select("email");
    if (target && isAdminEmail(target.email)) {
      return NextResponse.json(
        { error: "Ce compte ouvre l’administration : il ne peut pas être supprimé ici." },
        { status: 409 }
      );
    }
    const user = await UserModel.findByIdAndDelete(id);

    if (!user) {
      return NextResponse.json(
        { error: "Utilisateur non trouvé" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { message: "Utilisateur supprimé avec succès" },
      { status: 200 }
    );
  } catch (error) {
    console.error("Erreur lors de la suppression de l'utilisateur:", error);
    return NextResponse.json(
      { error: "Erreur lors de la suppression de l'utilisateur" },
      { status: 500 }
    );
  }
}
