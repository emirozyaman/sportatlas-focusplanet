import { formatMinutes, type SubjectShare } from "@/lib/stats-rules";
import { subjectStyle } from "@/lib/subjects";

// Derslere göre çalışma süresi dağılımı: üstte tek bir renkli şerit, altında her ders için süre ve yüzde.
export function SubjectBreakdown({ subjects }: { subjects: SubjectShare[] }) {
  return (
    <section className="pf-card rounded-2xl border border-white/10 bg-white/5 p-5 sm:p-6" aria-labelledby="ders-baslik">
      <h2 id="ders-baslik" className="text-lg font-semibold">
        Derslere göre dağılım
      </h2>

      {/* Genel görünüm şeridi */}
      <div className="mt-4 flex h-3 w-full overflow-hidden rounded-full bg-white/10" aria-hidden="true">
        {subjects.map((s) => (
          <span
            key={s.subject}
            className="h-full first:rounded-l-full last:rounded-r-full"
            style={{ width: `${s.percent}%`, background: subjectStyle(s.subject).color }}
            title={`${s.subject}: %${s.percent}`}
          />
        ))}
      </div>

      <ul className="mt-5 space-y-4">
        {subjects.map((s) => {
          const { emoji, color } = subjectStyle(s.subject);
          return (
            <li key={s.subject}>
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm"
                    style={{ background: `radial-gradient(circle at 35% 30%, #ffffffaa, ${color}dd 45%, ${color}88)` }}
                    aria-hidden="true"
                  >
                    {emoji}
                  </span>
                  <span className="truncate font-medium">{s.subject}</span>
                </span>
                <span className="shrink-0 tabular-nums text-slate-200">
                  {formatMinutes(s.minutes)} · <span className="font-semibold text-white">%{s.percent}</span>
                </span>
              </div>
              <div
                className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-white/10"
                role="progressbar"
                aria-label={`${s.subject} payı`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={s.percent}
              >
                <div className="h-full rounded-full" style={{ width: `${s.percent}%`, background: color }} />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
