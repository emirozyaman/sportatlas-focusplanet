import Link from "next/link";
import { Planet } from "@/components/planet";
import { Starfield } from "@/components/starfield";
import { DOME_SIZE_LABELS } from "@/lib/dome-rules";
import type { QuizResult } from "@/lib/quiz";
import { MAX_COUNTED_MINUTES } from "@/lib/study-rules";
import { subjectStyle } from "@/lib/subjects";

const OPTION_LABELS = ["A", "B", "C", "D"];
const number = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 });

function headline(accuracy: number) {
  if (accuracy >= 0.8) return { emoji: "🎉", text: "Harika iş çıkardın!" };
  if (accuracy >= 0.5) return { emoji: "👏", text: "İyi iş!" };
  return { emoji: "💪", text: "Bir dahaki sefere daha iyi olacak!" };
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="pf-card-sm rounded-xl bg-white/5 px-3 py-3 text-center">
      <p className="text-xl font-bold tabular-nums sm:text-2xl">{value}</p>
      <p className="mt-0.5 text-xs text-zinc-300">{label}</p>
    </div>
  );
}

export function QuizResultView({ result }: { result: QuizResult }) {
  const percent = Math.round(result.accuracy * 100);
  const { emoji, color } = subjectStyle(result.subject);
  const sizeLabel = DOME_SIZE_LABELS[result.size];
  const top = headline(result.accuracy);
  const capped = result.minutes >= MAX_COUNTED_MINUTES;

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-medium text-amber-300">{result.subject}</p>
        <h1 className="break-words text-2xl font-bold sm:text-3xl">{result.topic}</h1>
      </header>

      {/* Puan ve uydu */}
      <section className="pf-card rounded-2xl border border-white/10 bg-white/5 p-5 text-center sm:p-6" aria-labelledby="sonuc-baslik">
        <div className="text-5xl" aria-hidden="true">
          {top.emoji}
        </div>
        <h2 id="sonuc-baslik" className="mt-2 text-xl font-bold">
          {top.text}
        </h2>
        <p className="mt-1 text-sm text-zinc-300">
          {result.total} sorudan {result.correctCount} tanesini doğru yaptın.
        </p>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Doğru" value={`${result.correctCount}/${result.total}`} />
          <Stat label="Doğruluk" value={`%${percent}`} />
          <Stat label="Sayılan süre" value={`${result.minutes} dk`} />
          <Stat label="Kazanılan puan" value={number.format(result.score)} />
        </div>

        <p className="mt-3 text-xs text-zinc-400">
          Puan = {result.minutes} dk × %{percent} doğruluk = {number.format(result.score)}
          {capped ? ` (en fazla ${MAX_COUNTED_MINUTES} dakika sayılır)` : ""}
        </p>

        <div
          className="pf-card-sm mt-6 flex items-center justify-center gap-3 rounded-2xl border px-4 py-4"
          style={{ borderColor: `${color}66`, background: `${color}14` }}
        >
          <span className="text-4xl" aria-hidden="true">
            {emoji}
          </span>
          <div className="text-left">
            <p className="text-sm text-zinc-300">Gezegenine yeni bir uydu eklendi</p>
            <p className="text-lg font-bold">
              {sizeLabel} {result.subject} uydusu
            </p>
          </div>
        </div>
      </section>

      {/* Gezegen: yeni uydu parlıyor */}
      <section className="pf-card rounded-2xl border border-white/10 bg-white/5 p-5 sm:p-6" aria-labelledby="gezegen-baslik">
        <h2 id="gezegen-baslik" className="mb-4 text-center text-lg font-semibold">
          Gezegenin
        </h2>
        <div className="relative overflow-hidden rounded-2xl py-5">
          <Starfield />
          <div className="relative mx-auto w-full max-w-xs">
            <Planet domes={result.planet} look={result.look} newDomeId={result.domeId} />
          </div>
        </div>
        <p className="mt-4 text-center text-sm text-zinc-300">
          Toplam {result.planet.length} uydu. Yeni uydun gezegeninin yörüngesine yerleşti!
        </p>
        {/* Bu testin puanıyla yeni bir doku ya da halka açıldıysa haber ver */}
        {result.unlocked.length > 0 && (
          <div role="status" className="pf-card-sm mt-4 rounded-xl border border-amber-300/50 bg-amber-400/10 p-4 text-center">
            <p className="text-base font-bold text-amber-100">🔓 Yeni kilit açıldı!</p>
            <p className="mt-1 text-sm text-zinc-100">
              {result.unlocked.map((u) => (u.kind === "doku" ? `${u.label} dokusu` : u.label)).join(", ")} artık senin.
            </p>
            <Link
              href="/gezegen#kisisellestir"
              className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-amber-200 underline-offset-4 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            >
              🎨 Gezegenimi kişiselleştir →
            </Link>
          </div>
        )}
        <Link
          href={`/gezegen?yeni=${result.domeId}`}
          className="mt-4 flex min-h-12 items-center justify-center pf-btn pf-btn-ghost rounded-xl border border-amber-300/40 px-4 text-base font-semibold text-amber-100 transition-colors hover:bg-amber-500/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
        >
          🪐 Gezegenimi tam ekranda gör
        </Link>
      </section>

      {/* Soru soru inceleme */}
      <section aria-labelledby="inceleme-baslik">
        <h2 id="inceleme-baslik" className="mb-3 text-lg font-semibold">
          Soruların incelemesi
        </h2>
        <ol className="space-y-4">
          {result.items.map((item, i) => {
            const isCorrect = item.answer === item.correctIndex;
            const isEmpty = item.answer === null;
            const state = isCorrect
              ? { text: "✓ Doğru", className: "bg-emerald-500/15 text-emerald-200", border: "border-emerald-400/30" }
              : isEmpty
                ? { text: "– Boş bıraktın", className: "bg-zinc-500/20 text-zinc-200", border: "border-white/10" }
                : { text: "✗ Yanlış", className: "bg-red-500/15 text-red-200", border: "border-red-400/30" };
            return (
              <li key={i} className={`pf-card rounded-2xl border bg-white/5 p-4 sm:p-5 ${state.border}`}>
                <div className="flex items-start justify-between gap-3">
                  <p className="font-semibold">
                    <span className="mr-2 text-amber-300">{i + 1}.</span>
                    {item.question}
                  </p>
                  <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${state.className}`}>{state.text}</span>
                </div>

                <ul className="mt-3 space-y-2">
                  {item.options.map((option, k) => {
                    const isRight = k === item.correctIndex;
                    const isPicked = k === item.answer;
                    const style = isRight
                      ? "border-emerald-400/60 bg-emerald-500/15"
                      : isPicked
                        ? "border-red-400/60 bg-red-500/15"
                        : "border-white/10 bg-zinc-900/60";
                    return (
                      <li key={k} className={`pf-card-sm flex gap-3 rounded-xl border px-3 py-2.5 text-sm ${style}`}>
                        <span className="font-bold text-amber-300">{OPTION_LABELS[k]})</span>
                        <span className="min-w-0 flex-1 break-words">{option}</span>
                        {isRight && <span className="shrink-0 text-xs font-semibold text-emerald-200">✓ Doğru cevap</span>}
                        {isPicked && !isRight && <span className="shrink-0 text-xs font-semibold text-red-200">✗ Senin cevabın</span>}
                      </li>
                    );
                  })}
                </ul>

                <p className="mt-3 rounded-xl bg-amber-500/10 px-3 py-2 text-sm text-amber-100">
                  <span className="font-semibold">Açıklama: </span>
                  {item.explanation}
                </p>
              </li>
            );
          })}
        </ol>
      </section>

      <Link
        href="/panel"
        className="flex min-h-12 w-full items-center justify-center pf-btn rounded-xl bg-amber-500 px-4 text-base font-semibold text-zinc-950 transition-colors hover:bg-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-300"
      >
        Panele dön
      </Link>
    </div>
  );
}
