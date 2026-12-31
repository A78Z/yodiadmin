import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { NextRequest } from "next/server";
import { claimedRole } from "@/lib/admin-access";

// Premier filtre, sans base de données. Une personne supprimée, ou dont le mot de passe a changé, garde
// son jeton : c'est app/dashboard/layout.tsx qui l'arrête. Depuis "/", on ne la renvoie donc pas ici vers
// "/dashboard" (elle tournerait en boucle) : app/page.tsx le fait, après avoir vérifié en base.
export async function middleware(request: NextRequest) {
  const token = await getToken({ req: request });
  const role = claimedRole(token);
  const isAuthPage = request.nextUrl.pathname === "/";

  if (isAuthPage) return NextResponse.next();

  if (!role) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/dashboard/:path*"],
  // Node.js : ADMIN_EMAILS est lue au moment de la requête, comme dans les routes.
  runtime: "nodejs",
};
