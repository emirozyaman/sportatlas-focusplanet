import Link from "next/link";

// Bulunamayan sayfa ya da öğrenci için Türkçe 404 ekranı (notFound() çağrılan her yerde görünür)
export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 text-center text-white">
      <div className="text-6xl" aria-hidden="true">
        🛸
      </div>
      <h1 className="mt-4 text-2xl font-bold sm:text-3xl">Burada bir şey bulamadık</h1>
      <p className="mt-2 max-w-sm text-sm text-zinc-300">
        Aradığın sayfa ya da öğrenci yok ya da kaldırılmış olabilir. Adresi kontrol edip tekrar dene.
      </p>
      <div className="mt-6 flex w-full max-w-xs flex-col gap-3">
        <Link
          href="/panel"
          className="flex min-h-12 items-center justify-center pf-btn rounded-xl bg-amber-500 px-5 text-base font-semibold text-zinc-950 transition-colors hover:bg-amber-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
        >
          Panele dön
        </Link>
        <Link
          href="/liderlik"
          className="flex min-h-12 items-center justify-center pf-btn pf-btn-ghost rounded-xl border border-white/20 px-5 text-base font-semibold text-zinc-100 transition-colors hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
        >
          🏆 Liderlik tablosu
        </Link>
      </div>
    </main>
  );
}
