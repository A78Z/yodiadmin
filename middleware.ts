import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { NextRequest } from "next/server";
import { isAdminEmail } from "@/lib/admin-access";

// La même question des deux côtés : sinon un client connecté tournerait en boucle entre "/" et "/dashboard".
export async function middleware(request: NextRequest) {
  const token = await getToken({ req: request });
  const isAdmin = isAdminEmail(token?.email);
  const isAuthPage = request.nextUrl.pathname === "/";

  if (isAuthPage) {
    if (isAdmin) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
    return NextResponse.next();
  }

  if (!isAdmin) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/dashboard/:path*"],
  // Node.js : ADMIN_EMAILS est lue au moment de la requête, comme dans les routes.
  runtime: "nodejs",
};
