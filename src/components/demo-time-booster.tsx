"use client";

import { useActionState } from "react";
import { addTestMinutes } from "@/app/actions/study";
import { withNetworkGuard } from "@/lib/network-guard";

type BoosterState = { message?: string } | undefined;
const guardedAddMinutes = withNetworkGuard<BoosterState, FormData>(
  // addTestMinutes form verisi almaz; useActionState yine de (önceki durum, form) ile çağırır
  () => addTestMinutes(),
  (message) => ({ message }),
);

// SADECE JÜRİ TESTİ İÇİN. Geniş ekranda sağ altta köşede durur, telefonda kartın altında görünür.
export function DemoTimeBooster({ bonusMinutes }: { bonusMinutes: number }) {
  const [state, action, pending] = useActionState(guardedAddMinutes, undefined);

  return (
    <aside
      aria-label="Jüri test aracı"
      className="pf-card-sm mt-4 rounded-xl border border-dashed border-orange-400/50 bg-orange-500/10 p-3 text-left sm:fixed sm:bottom-4 sm:right-4 sm:z-40 sm:mt-0 sm:w-56 sm:bg-zinc-900/95 sm:shadow-xl"
    >
      <form action={action}>
        <button
          type="submit"
          disabled={pending}
          className="min-h-11 w-full pf-btn pf-btn-orange rounded-lg bg-orange-400 px-3 text-sm font-bold text-zinc-900 transition-colors hover:bg-orange-300 focus:outline-none focus:ring-2 focus:ring-orange-200 disabled:opacity-60"
        >
          {pending ? "Ekleniyor..." : `+${bonusMinutes} dk ekle`}
        </button>
      </form>
      <p className="mt-2 text-xs leading-snug text-orange-100">
        🧪 Sadece jüri testi için. Uygulamanın gerçek halinde bu buton yoktur.
      </p>
      {state?.message && (
        <p role="alert" className="mt-2 text-xs text-red-300">
          {state.message}
        </p>
      )}
    </aside>
  );
}
