import type { ReactNode } from "react";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/session";

// Bu dosya SUNUCU tarafında çalışır (oturum okur). Tarayıcıdaki formlar
// buradan import etmemeli; ortak form parçaları form-ui.tsx içinde.

// Giriş yapmış kullanıcı /giris veya /kayit sayfasına gelirse panele yönlendirilir.
// Oturum okuma isteğe bağlı olduğu için <Suspense> içinde kullanılır.
async function RedirectIfSignedIn() {
  if (await getCurrentUser()) redirect("/panel");
  return null;
}

// Kayıt ve giriş sayfalarının ortak çerçevesi (mobilde tam genişlik, masaüstünde ortalı kart)
export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    // Arka plan (siyah-altın) globals.css içinde, sitenin tamamı için body üzerinde tanımlı
    <main className="relative isolate flex min-h-screen items-center justify-center overflow-hidden px-4 py-10 text-white">
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>
      <div className="w-full max-w-md">
        <Link href="/" className="mb-4 flex min-h-11 items-center justify-center gap-2 text-lg font-bold text-amber-200">
          <span aria-hidden="true">🪐</span> Focus Planet
        </Link>
        {/* Koyu kart, ince altın çerçeve; pf-card alt kenarı kahve-altın */}
        <div className="pf-card rounded-2xl border border-amber-400/25 bg-zinc-950/85 p-6 backdrop-blur-sm sm:p-8">
          <h1 className="text-2xl font-bold">{title}</h1>
          <p className="mt-1 text-sm text-zinc-300">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </div>
        {/* flex + gap: alttaki bağlantı parmakla kolay dokunulacak büyüklükte (en az 44 px) olsun */}
        <p className="mt-4 flex flex-wrap items-center justify-center gap-x-1.5 text-center text-sm text-zinc-300">
          {footer}
        </p>
      </div>
    </main>
  );
}
