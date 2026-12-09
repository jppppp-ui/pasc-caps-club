import { NextResponse, type NextRequest } from "next/server";

// Filtro rápido: sin cookie de sesión no se entra a /app ni a /admin.
// La verificación real (sesión válida, rol, cuenta activa) se hace en el servidor en cada página y acción.
export function proxy(req: NextRequest) {
  if (!req.cookies.get("pcc_session")) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(req.nextUrl.pathname)}`;
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/app/:path*", "/admin/:path*"] };
