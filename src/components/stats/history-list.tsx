import Link from "next/link";
import { DOME_RADIUS, DOME_SIZE_LABELS } from "@/lib/dome-rules";
import type { HistoryItem } from "@/lib/stats";
import { MIN_DOME_MINUTES } from "@/lib/study-rules";
import { subjectStyle } from "@/lib/subjects";

const scoreFormat = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 });

function AccuracyCell({ item }: { item: HistoryItem }) {
  if (item.accuracy !== null && item.correctCount !== null) {
    return (
      <>
        <span className="font-semibold">%{Math.round(item.accuracy * 100)}</span>{" "}
        <span className="text-slate-300">
          ({item.correctCount}/{item.total})
        </span>
      </>
    );
  }
  if (item.status === "AWAITING_QUIZ") return <span className="text-amber-200">Test bekliyor</span>;
  return <span className="text-slate-400">—</span>;
}

function DomeCell({ item }: { item: HistoryItem }) {
  if (item.dome) {
    const { color } = subjectStyle(item.subject);
    // Gezegendeki kubbe boyutuyla orantılı küçük bir daire
    const size = 8 + DOME_RADIUS[item.dome.size];
    return (
      <span className="flex items-center gap-2">
        <span
          className="inline-block shrink-0 rounded-full border"
          style={{
            width: size,
            height: size,
            borderColor: color,
            background: `radial-gradient(circle at 35% 30%, #ffffffbb, ${color} 55%, ${color}88)`,
          }}
          aria-hidden="true"
        />
        <span>
          <span className="font-semibold">{DOME_SIZE_LABELS[item.dome.size]}</span>{" "}
          <span className="text-slate-300">· {scoreFormat.format(item.dome.score)} puan</span>
        </span>
      </span>
    );
  }
  if (item.status === "TOO_SHORT") return <span className="text-slate-400">Yok ({MIN_DOME_MINUTES} dk&apos;dan kısa)</span>;
  if (item.status === "AWAITING_QUIZ") return <span className="text-slate-300">Testi çözünce</span>;
  return <span className="text-slate-400">—</span>;
}

export function HistoryList({
  items,
  page,
  pageCount,
  total,
}: {
  items: HistoryItem[];
  page: number;
  pageCount: number;
  total: number;
}) {
  const href = (p: number) => `/istatistik?sayfa=${p}#gecmis`;
  const linkClass =
    "flex min-h-11 items-center pf-btn pf-btn-ghost rounded-xl border border-white/20 px-4 text-sm font-medium text-slate-100 transition-colors hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300";
  const disabledClass = "flex min-h-11 items-center rounded-xl border border-white/10 px-4 text-sm text-slate-500";

  return (
    <section id="gecmis" className="scroll-mt-4" aria-labelledby="gecmis-baslik">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 id="gecmis-baslik" className="text-lg font-semibold">
          Geçmiş çalışmalar
        </h2>
        <p className="text-sm text-slate-400">{total} çalışma</p>
      </div>

      <ul className="space-y-3">
        {items.map((item) => {
          const { emoji, color } = subjectStyle(item.subject);
          return (
            <li key={item.id} className="pf-card-sm rounded-xl border border-white/10 bg-white/5 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-slate-400">{item.dateLabel}</p>
                  <p className="break-words font-medium">{item.topic}</p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-sm text-slate-200">
                    <span aria-hidden="true">{emoji}</span>
                    <span style={{ color }}>{item.subject}</span>
                  </p>
                </div>
                <p className="shrink-0 text-right text-lg font-semibold tabular-nums">{item.minutes} dk</p>
              </div>

              <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-white/10 pt-3 text-sm">
                <div>
                  <dt className="text-xs text-slate-400">Doğruluk</dt>
                  <dd>
                    <AccuracyCell item={item} />
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-400">Kazanılan kubbe</dt>
                  <dd>
                    <DomeCell item={item} />
                  </dd>
                </div>
              </dl>

              {(item.status === "COMPLETED" || item.status === "AWAITING_QUIZ") && (
                <Link
                  href={`/test/${item.id}`}
                  className="mt-3 inline-flex min-h-11 items-center text-sm font-medium text-indigo-200 underline-offset-4 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
                >
                  {item.status === "COMPLETED" ? "Sonucu gör →" : "Soruları aç →"}
                </Link>
              )}
            </li>
          );
        })}
      </ul>

      {pageCount > 1 && (
        <nav aria-label="Sayfalar" className="mt-4 flex items-center justify-between gap-3">
          {page > 1 ? (
            <Link href={href(page - 1)} className={linkClass}>
              ← Önceki
            </Link>
          ) : (
            <span className={disabledClass} aria-hidden="true">
              ← Önceki
            </span>
          )}
          <span className="text-sm text-slate-300" aria-current="page">
            Sayfa {page} / {pageCount}
          </span>
          {page < pageCount ? (
            <Link href={href(page + 1)} className={linkClass}>
              Sonraki →
            </Link>
          ) : (
            <span className={disabledClass} aria-hidden="true">
              Sonraki →
            </span>
          )}
        </nav>
      )}
    </section>
  );
}
