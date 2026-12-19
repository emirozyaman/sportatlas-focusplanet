import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/auth-constants";

// Herkese açık sayfalar. Bunların dışındaki her sayfa giriş ister.
const PUBLIC_PATHS = ["/", "/giris", "/kayit"];

// Birinci savunma hattı: çerez hiç yoksa sayfayı hiç göstermeden /giris'e yönlendirir.
// Çerezin GEÇERLİ olup olmadığını burada kontrol etmiyoruz (veritabanı gerekir);
// bunu her korumalı sayfa kendi içinde requireUser() ile yapar (ikinci savunma hattı).
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (PUBLIC_PATHS.includes(pathname)) return NextResponse.next();

  if (!request.cookies.has(SESSION_COOKIE)) {
    return NextResponse.redirect(new URL("/giris", request.url));
  }
  return NextResponse.next();
}

export const config = {
  // Next.js'in iç dosyalarını ve görselleri hariç tut
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
