import { Suspense } from "react";
import Link from "next/link";
import { Fredoka } from "next/font/google";
import { getCurrentUser } from "@/lib/session";

// Başlık için yuvarlak hatlı, serifsiz, kalın yazı tipi (sadece bu sayfada yüklenir)
const titleFont = Fredoka({ subsets: ["latin"], weight: "700" });

// Siyah-altın tema: ana düğme altın sarısı, ikinci düğme altın çerçeveli koyu düğme
const primaryLink =
  "inline-flex min-h-12 items-center justify-center pf-btn pf-btn-amber rounded-xl bg-amber-400 px-6 text-base font-bold text-zinc-950 transition-colors hover:bg-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-200";
const secondaryLink =
  "inline-flex min-h-12 items-center justify-center pf-btn pf-btn-ghost rounded-xl border border-amber-400/50 px-6 text-base font-semibold text-amber-100 transition-colors hover:bg-amber-400/10 focus:outline-none focus:ring-2 focus:ring-amber-200";

// Giriş durumuna göre doğru bağlantıları gösterir. Oturum okuduğu için <Suspense> içinde.
async function AuthLinks() {
  const user = await getCurrentUser();

  if (user) {
    return (
      <Link href="/panel" className={primaryLink}>
        Panele git
      </Link>
    );
  }
  return (
    <>
      <Link href="/kayit" className={primaryLink}>
        Kayıt ol
      </Link>
      <Link href="/giris" className={secondaryLink}>
        Giriş yap
      </Link>
    </>
  );
}

export default function Home() {
  return (
    <main className="relative isolate flex min-h-screen flex-col items-center justify-center gap-4 overflow-hidden px-6 text-center text-white">
      <div className="relative px-2">
        {/* Süs yıldızları: başlığın köşelerinde sırayla parlayıp sönen altın yıldızlar (sadece görsel) */}
        <span aria-hidden="true" className="pf-sparkle -left-3 -top-4 text-2xl sm:-left-6 sm:-top-5 sm:text-3xl" />
        <span aria-hidden="true" className="pf-sparkle -right-1 -top-2 text-base [animation-delay:0.8s] sm:-right-4 sm:text-xl" />
        <span aria-hidden="true" className="pf-sparkle right-6 -bottom-1 text-sm [animation-delay:1.6s] sm:right-10 sm:text-lg" />
        <span aria-hidden="true" className="pf-sparkle left-1/3 -top-6 text-xs [animation-delay:2.3s] sm:-top-8 sm:text-sm" />

        {/* "Focus" kelimesindeki "o" yerine dönen 3D dünya (globals.css: .pf-globe). Ekran okuyucular
            "Focus Planet" okur: dünya gizlenir (aria-hidden), görünmeyen bir "o" harfi (sr-only) eklenir. */}
        <h1 className={`${titleFont.className} pf-title-3d pb-2 text-5xl sm:text-7xl`}>
          F
          <span aria-hidden="true" className="pf-globe" />
          <span className="sr-only">o</span>
          cus Planet
        </h1>

        {/* Başlığın altındaki süs çizgisi: iki yanda kaybolan altın çizgiler, ortada yıldız */}
        <div aria-hidden="true" className="mt-2 flex items-center justify-center gap-3">
          <span className="pf-ornament-line h-px w-16 sm:w-28" />
          <span className="pf-ornament-star text-sm sm:text-base">✦</span>
          <span className="pf-ornament-line h-px w-16 rotate-180 sm:w-28" />
        </div>
      </div>
      <div className="mt-4 flex w-full max-w-xs flex-col gap-3 sm:max-w-md sm:flex-row sm:justify-center">
        <Suspense fallback={<div className="min-h-12" aria-hidden="true" />}>
          <AuthLinks />
        </Suspense>
      </div>
    </main>
  );
}
