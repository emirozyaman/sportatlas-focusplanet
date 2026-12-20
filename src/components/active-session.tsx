"use client";

import { useActionState, useEffect, useState } from "react";
import { finishSession, getServerTime } from "@/app/actions/study";
import { MAX_COUNTED_MINUTES, MIN_DOME_MINUTES, type FinishFormState } from "@/lib/study-rules";
import { DemoTimeBooster } from "@/components/demo-time-booster";
import { FormMessage } from "@/components/form-ui";
import { withNetworkGuard } from "@/lib/network-guard";

// İnternet kesilirse hata sayfası yerine mesaj göster. Kronometre çalışmaya devam eder;
// süre sunucudaki başlangıç zamanından hesaplandığı için bağlantı gelince tekrar "Bitir"e basılabilir.
const guardedFinish = withNetworkGuard<FinishFormState, FormData>(finishSession, (message) => ({ message }));

function formatElapsed(ms: number) {
  const totalSeconds = Math.floor(ms / 1000);
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}

function minutesText(minutes: number) {
  return minutes < 1 ? "1 dakikadan az" : `${minutes} dakika`;
}

// Devam eden çalışmayı gösterir: canlı kronometre + "Bitir" düğmesi.
// Süre tarayıcıda SAYILMAZ, sunucudaki başlangıç zamanından hesaplanır:
// sayfa yenilense, sekme kapanıp açılsa, telefon uyusa bile doğru süreyi gösterir.
export function ActiveSession({
  session,
  serverNow,
  demoBonusMinutes,
}: {
  session: { subject: string; topic: string; startedAt: string };
  serverNow: number;
  // Doluysa jüri test butonu gösterilir (sadece DEMO_MODE açıkken sunucu bu değeri gönderir)
  demoBonusMinutes?: number;
}) {
  const [elapsedMs, setElapsedMs] = useState<number | null>(null);
  const [state, finishAction, finishing] = useActionState(guardedFinish, undefined);
  const [dismissed, setDismissed] = useState<typeof state>(undefined);

  useEffect(() => {
    const startMs = new Date(session.startedAt).getTime();
    // Çapa: "sunucu saati şuydu, tarayıcının sayacı (performance.now) şuydu" bilgisi.
    // Geçen süre = (çapadaki sunucu saati - başlangıç) + çapadan beri geçen sayaç süresi.
    // performance.now() cihazın saatinden bağımsızdır: cihaz saati yanlış olsa da,
    // sonradan değişse de (otomatik saat düzeltmesi) kronometre şaşmaz.
    let anchorServerMs = serverNow;
    let anchorPerf = performance.now();
    const tick = () => setElapsedMs(Math.max(0, anchorServerMs - startMs + (performance.now() - anchorPerf)));

    // Sayfa verisi eskimiş olabilir (geri tuşu, uyku modu vb.): sunucuya sorup çapayı yenile
    let cancelled = false;
    const sync = async () => {
      try {
        const p0 = performance.now();
        const server = await getServerTime();
        const p1 = performance.now();
        if (cancelled) return;
        anchorServerMs = server; // sunucu saati, gidiş-dönüşün ortasında okundu
        anchorPerf = (p0 + p1) / 2;
        tick();
      } catch {
        // ağ hatası olursa eski çapayla devam
      }
    };

    const first = setTimeout(tick, 0);
    const ticker = setInterval(tick, 1000);
    void sync();
    const resync = setInterval(sync, 60 * 1000);
    const onVisible = () => {
      if (document.visibilityState === "visible") void sync();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      clearTimeout(first);
      clearInterval(ticker);
      clearInterval(resync);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [session.startedAt, serverNow]);

  const minutes = elapsedMs === null ? null : Math.floor(elapsedMs / 60000);
  const showWarning = !!state?.needsConfirm && dismissed !== state;

  let hint = "";
  if (minutes !== null) {
    if (minutes < MIN_DOME_MINUTES) {
      hint = `Kubbe için en az ${MIN_DOME_MINUTES} dakika çalışmalısın (${MIN_DOME_MINUTES - minutes} dakika kaldı).`;
    } else if (minutes < MAX_COUNTED_MINUTES) {
      hint = "Harika gidiyorsun! Bitirdiğinde test çözüp kubbe kazanabilirsin.";
    } else {
      hint = `${MAX_COUNTED_MINUTES} dakikayı geçtin. Bundan sonrası puana sayılmaz, istersen bitirebilirsin.`;
    }
  }

  return (
    <section className="pf-card rounded-2xl border border-indigo-400/30 bg-indigo-500/10 p-5 text-center sm:p-6">
      <p className="text-sm font-medium text-indigo-200">{session.subject}</p>
      <h2 className="mt-1 break-words text-xl font-semibold">{session.topic}</h2>

      <div
        role="timer"
        aria-label="Geçen çalışma süresi"
        className="my-6 text-5xl font-bold tabular-nums tracking-tight sm:text-6xl"
      >
        {elapsedMs === null ? "--:--:--" : formatElapsed(elapsedMs)}
      </div>

      <p className="min-h-10 text-sm text-slate-300">{hint}</p>

      <div className="mt-4 space-y-3 text-left">
        <FormMessage message={state?.message} />

        {showWarning ? (
          <div role="alertdialog" aria-label="Kısa çalışma uyarısı" className="pf-card-sm rounded-xl border border-amber-400/40 bg-amber-500/10 p-4">
            <p className="text-sm text-amber-100">
              Şu ana kadar <strong>{minutesText(state?.minutes ?? 0)}</strong> çalıştın. {MIN_DOME_MINUTES} dakikadan kısa
              çalışmalarda <strong>kubbe verilmez</strong> ve test çözülmez. Yine de bitirmek istiyor musun?
            </p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() => setDismissed(state)}
                className="min-h-12 flex-1 pf-btn rounded-xl bg-indigo-500 px-4 font-semibold text-white hover:bg-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-300"
              >
                Çalışmaya devam et
              </button>
              <form action={finishAction} className="flex-1">
                <input type="hidden" name="confirm" value="1" />
                <button
                  type="submit"
                  disabled={finishing}
                  className="min-h-12 w-full pf-btn pf-btn-ghost rounded-xl border border-white/25 px-4 font-semibold text-white hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-indigo-300 disabled:opacity-60"
                >
                  {finishing ? "Bitiriliyor..." : "Yine de bitir"}
                </button>
              </form>
            </div>
          </div>
        ) : (
          <form action={finishAction}>
            <button
              type="submit"
              disabled={finishing}
              className="min-h-12 w-full pf-btn pf-btn-emerald rounded-xl bg-emerald-500 px-4 text-base font-semibold text-white transition-colors hover:bg-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-300 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {finishing ? "Bitiriliyor..." : "■ Bitir"}
            </button>
          </form>
        )}
      </div>

      {demoBonusMinutes ? <DemoTimeBooster bonusMinutes={demoBonusMinutes} /> : null}
    </section>
  );
}
