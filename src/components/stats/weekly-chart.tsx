import { formatMinutes, type DayStat } from "@/lib/stats-rules";

// Çubuk üstündeki kısa süre yazısı: 45 -> "45 dk", 65 -> "1 sa" ve altında "5 dk"
function BarLabel({ minutes }: { minutes: number }) {
  if (minutes <= 0) return null;
  if (minutes < 60) return <>{minutes} dk</>;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return (
    <>
      {h} sa{m > 0 && <br />}
      {m > 0 && <>{m} dk</>}
    </>
  );
}

// Son 7 günün çalışma süresi. Sadece HTML/CSS: JavaScript gerektirmez, ekran okuyucu için gizli bir tablo içerir.
export function WeeklyChart({ days, total, average }: { days: DayStat[]; total: number; average: number }) {
  // Ölçek: en az 60 dk. Böylece tek kısa bir çalışma grafiği doldurup yanıltmaz.
  const max = Math.max(60, ...days.map((d) => d.minutes));

  return (
    <section className="pf-card rounded-2xl border border-white/10 bg-white/5 p-5 sm:p-6" aria-labelledby="hafta-baslik">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="hafta-baslik" className="text-lg font-semibold">
          Son 7 gün
        </h2>
        <p className="text-sm text-zinc-300">
          Toplam <span className="font-semibold text-white">{formatMinutes(total)}</span> · günde ortalama{" "}
          <span className="font-semibold text-white">{formatMinutes(average)}</span>
        </p>
      </div>

      {/* Ekran okuyucular için aynı veri tablo olarak */}
      <table className="sr-only">
        <caption>Son 7 günün günlük çalışma süresi</caption>
        <thead>
          <tr>
            <th scope="col">Gün</th>
            <th scope="col">Süre</th>
          </tr>
        </thead>
        <tbody>
          {days.map((d) => (
            <tr key={d.key}>
              <th scope="row">
                {d.dateLabel} {d.weekday}
                {d.isToday ? " (bugün)" : ""}
              </th>
              <td>{formatMinutes(d.minutes)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div aria-hidden="true" className="mt-4">
        {/* Çubuk alanı: üstte değer yazıları için boşluk bırakılır */}
        <div className="relative mt-10 h-44">
          <div className="absolute inset-x-0 bottom-0 border-t border-white/20" />
          <div className="absolute inset-x-0 bottom-1/2 border-t border-dashed border-white/10" />
          <div className="absolute inset-x-0 bottom-full border-t border-dashed border-white/10" />

          <ol className="absolute inset-0 flex gap-1.5 sm:gap-3">
            {days.map((d, i) => {
              const pct = (d.minutes / max) * 100;
              return (
                <li key={d.key} className="relative flex-1" title={`${d.dateLabel} ${d.weekday}: ${formatMinutes(d.minutes)}`}>
                  <div
                    className={`pf-grow absolute inset-x-[14%] bottom-0 rounded-t-lg ${
                      d.minutes === 0
                        ? "bg-white/10"
                        : d.isToday
                          ? "bg-gradient-to-t from-amber-500 to-yellow-300"
                          : "bg-gradient-to-t from-amber-600 to-amber-400"
                    }`}
                    style={{ height: d.minutes === 0 ? "3px" : `${pct}%`, animationDelay: `${i * 70}ms` }}
                  />
                  <span
                    className="absolute inset-x-0 text-center text-[11px] font-medium leading-tight text-zinc-100"
                    style={{ bottom: `calc(${d.minutes === 0 ? 0 : pct}% + 6px)` }}
                  >
                    <BarLabel minutes={d.minutes} />
                  </span>
                </li>
              );
            })}
          </ol>
        </div>

        {/* Gün etiketleri */}
        <ol className="mt-2 flex gap-1.5 sm:gap-3">
          {days.map((d) => (
            <li key={d.key} className="flex-1 text-center leading-tight">
              <span className={`block text-xs font-semibold ${d.isToday ? "text-yellow-300" : "text-zinc-200"}`}>
                {d.isToday ? "Bugün" : d.weekday}
              </span>
              <span className="block text-[10px] text-zinc-400">{d.dateLabel}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
