import type { ReactNode } from "react";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { getCurrentUser } from "@/lib/session";
// Statik import: Next.js resmin boyutunu bilir ve yüklenirken bulanık önizleme gösterir
import authBackground from "../../public/auth-bg.jpg";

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
    // "isolate": arka plan katmanları (-z-10) bu kutunun içinde kalsın, sayfanın arkasına kaçmasın
    <main className="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-slate-950 px-4 py-10 text-white">
      {/* Arka plan resmi: ekranı tamamen kaplar, taşan kısmı kırpılır (mobilde ortası görünür) */}
      <Image
        src={authBackground}
        alt=""
        fill
        sizes="100vw"
        placeholder="blur"
        loading="eager"
        fetchPriority="high"
        className="-z-10 object-cover"
      />
      {/* Resmin üstünde hafif koyu katman: yazılar her ekranda okunabilir kalsın */}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-slate-950/40" />
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>
      <div className="w-full max-w-md">
        <Link href="/" className="mb-4 flex min-h-11 items-center justify-center gap-2 text-lg font-semibold text-slate-100 drop-shadow">
          <span aria-hidden="true">🪐</span> Çalışma Gezegeni
        </Link>
        <div className="rounded-2xl border border-white/15 bg-slate-950/60 p-6 shadow-xl backdrop-blur-md sm:p-8">
          <h1 className="text-2xl font-bold">{title}</h1>
          <p className="mt-1 text-sm text-slate-300">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </div>
        {/* flex + gap: alttaki bağlantı parmakla kolay dokunulacak büyüklükte (en az 44 px) olsun */}
        <p className="mt-4 flex flex-wrap items-center justify-center gap-x-1.5 text-center text-sm text-slate-300">
          {footer}
        </p>
      </div>
    </main>
  );
}
