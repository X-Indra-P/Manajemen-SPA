import { NextResponse, type NextRequest } from "next/server";

// Pemeriksaan optimistis: sesi sebenarnya divalidasi di layout & setiap halaman.
export function proxy(req: NextRequest) {
  const hasSession = req.cookies.has("spa_session");
  if (!hasSession && req.nextUrl.pathname !== "/login") {
    return NextResponse.redirect(new URL("/login", req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
