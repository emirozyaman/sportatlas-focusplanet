import { Suspense } from "react";
import Link from "next/link";
import { getCurrentUser } from "@/lib/session";

const primaryLink =
  "inline-flex min-h-12 items-center justify-center rounded-xl bg-indigo-500 px-6 text-base font-semibold text-white transition-colors hover:bg-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-300";
const secondaryLink =
  "inline-flex min-h-12 items-center justify-center rounded-xl border border-white/20 px-6 text-base font-semibold text-white transition-colors hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-indigo-300";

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
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-950 px-6 text-center text-white">
      <div className="text-6xl" aria-hidden="true">
        🪐
      </div>
      <h1 className="text-3xl font-bold sm:text-5xl">Çalışma Gezegeni</h1>
      <p className="max-w-md text-slate-300">
        Ders çalış, testi çöz, kubbe kazan ve gezegenini büyüt!
      </p>
      <div className="mt-4 flex w-full max-w-xs flex-col gap-3 sm:max-w-md sm:flex-row sm:justify-center">
        <Suspense fallback={<div className="min-h-12" aria-hidden="true" />}>
          <AuthLinks />
        </Suspense>
      </div>
    </main>
  );
}
