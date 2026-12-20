"use client";

import { useEffect } from "react";
import Link from "next/link";

// Beklenmeyen bir hata olursa beyaz ekran yerine bu sayfa gösterilir.
// (Hata ayrıntısı öğrenciye gösterilmez; sunucu günlüğünde "digest" koduyla bulunur.)
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-950 px-6 text-center text-white">
      <div className="text-6xl" aria-hidden="true">
        🛰️
      </div>
      <h1 className="text-2xl font-bold sm:text-3xl">Bir sorun çıktı</h1>
      <p className="max-w-md text-slate-300">
        Beklenmedik bir hata oluştu. İnternet bağlantını kontrol edip tekrar deneyebilirsin. Çalışmaların kaybolmadı.
      </p>
      <div className="mt-2 flex w-full max-w-xs flex-col gap-3 sm:max-w-md sm:flex-row sm:justify-center">
        <button
          type="button"
          onClick={() => retry()}
          className="inline-flex min-h-12 items-center justify-center pf-btn rounded-xl bg-indigo-500 px-6 text-base font-semibold text-white transition-colors hover:bg-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-300"
        >
          Tekrar dene
        </button>
        <Link
          href="/panel"
          className="inline-flex min-h-12 items-center justify-center pf-btn pf-btn-ghost rounded-xl border border-white/20 px-6 text-base font-semibold text-white transition-colors hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-indigo-300"
        >
          Panele dön
        </Link>
      </div>
    </main>
  );
}
