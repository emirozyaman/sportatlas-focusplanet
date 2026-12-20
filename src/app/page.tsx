import { Suspense } from "react";
import Link from "next/link";
import { Fredoka } from "next/font/google";
import { getCurrentUser } from "@/lib/session";
import { SpaceBackground } from "@/components/space-background";

// Başlık için yuvarlak hatlı, serifsiz, kalın yazı tipi (sadece bu sayfada yüklenir)
const titleFont = Fredoka({ subsets: ["latin"], weight: "700" });

const primaryLink =
  "inline-flex min-h-12 items-center justify-center pf-btn rounded-xl bg-indigo-500 px-6 text-base font-semibold text-white transition-colors hover:bg-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-300";
const secondaryLink =
  "inline-flex min-h-12 items-center justify-center pf-btn pf-btn-ghost rounded-xl border border-white/20 px-6 text-base font-semibold text-white transition-colors hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-indigo-300";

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
    <main className="relative isolate flex min-h-screen flex-col items-center justify-center gap-4 overflow-hidden bg-slate-950 px-6 text-center text-white">
      <SpaceBackground />
      {/* "Focus" kelimesindeki "o" yerine gezegen emojisi. Ekran okuyucular "Focus Planet" okur:
          emoji gizlenir (aria-hidden), görünmeyen bir "o" harfi (sr-only) eklenir. */}
      <h1 className={`${titleFont.className} pf-title-3d pb-2 text-5xl sm:text-7xl`}>
        F
        <span aria-hidden="true" className="pf-title-emoji">
          🌍
        </span>
        <span className="sr-only">o</span>
        cus Planet
      </h1>
      <div className="mt-4 flex w-full max-w-xs flex-col gap-3 sm:max-w-md sm:flex-row sm:justify-center">
        <Suspense fallback={<div className="min-h-12" aria-hidden="true" />}>
          <AuthLinks />
        </Suspense>
      </div>
    </main>
  );
}
