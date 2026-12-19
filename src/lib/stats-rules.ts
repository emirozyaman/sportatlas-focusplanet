// İstatistik hesapları. Saf fonksiyonlar: veritabanı yok, "şimdi" dışarıdan verilir (test edilebilir).
// "Gün" hep Türkiye saatine (Europe/Istanbul) göre sayılır: gece yarısından sonra biten çalışma
// yeni günün çalışmasıdır, sunucu hangi saat diliminde olursa olsun.

export const STATS_TIMEZONE = "Europe/Istanbul";
const DAY_MS = 86_400_000;

const dayFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: STATS_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

// Bir anın Türkiye'deki takvim günü: "2026-12-19"
export function dayKey(date: Date): string {
  const parts = Object.fromEntries(dayFormatter.formatToParts(date).map((p) => [p.type, p.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

// "2026-12-19" -> gün numarası (art arda gelen günler 1 fark eder; yaz/kış saati karışmaz)
function dayNumber(key: string): number {
  const [y, m, d] = key.split("-").map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / DAY_MS);
}

function keyFromDayNumber(n: number): string {
  return new Date(n * DAY_MS).toISOString().slice(0, 10);
}

export function addDays(key: string, delta: number): string {
  return keyFromDayNumber(dayNumber(key) + delta);
}

// 45 -> "45 dk", 60 -> "1 sa", 125 -> "2 sa 5 dk"
export function formatMinutes(total: number): string {
  const minutes = Math.max(0, Math.round(total));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} dk`;
  return m === 0 ? `${h} sa` : `${h} sa ${m} dk`;
}

// ---- Seri (art arda çalışılan gün sayısı) ----
// current: bugünden (bugün henüz çalışılmadıysa dünden) geriye doğru kesintisiz gün sayısı.
//          Bugün çalışmadıysan seri, gün bitene kadar "canlı" kalır; yarın da çalışmazsan sıfırlanır.
// longest: şimdiye kadarki en uzun kesintisiz seri.
export function computeStreak(studyDays: Iterable<string>, todayKey: string) {
  const days = [...new Set(studyDays)].map(dayNumber).sort((a, b) => a - b);
  const set = new Set(days);
  const today = dayNumber(todayKey);

  let longest = 0;
  let run = 0;
  for (let i = 0; i < days.length; i++) {
    run = i > 0 && days[i] === days[i - 1] + 1 ? run + 1 : 1;
    if (run > longest) longest = run;
  }

  const studiedToday = set.has(today);
  let cursor = studiedToday ? today : today - 1;
  let current = 0;
  while (set.has(cursor)) {
    current++;
    cursor--;
  }
  return { current, longest, studiedToday };
}

// ---- Son N günün çalışma süresi ----
export type DayStat = {
  key: string; // "2026-12-19"
  weekday: string; // "Cmt"
  dateLabel: string; // "19 Ara"
  minutes: number;
  isToday: boolean;
};

const weekdayFormat = new Intl.DateTimeFormat("tr-TR", { weekday: "short", timeZone: "UTC" });
const dateFormat = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", timeZone: "UTC" });

// Bugün dahil son `count` gün, eskiden yeniye
export function lastDays(todayKey: string, minutesByDay: Map<string, number>, count = 7): DayStat[] {
  const today = dayNumber(todayKey);
  return Array.from({ length: count }, (_, i) => {
    const n = today - (count - 1 - i);
    const key = keyFromDayNumber(n);
    const noon = new Date(n * DAY_MS + DAY_MS / 2); // öğlen: saat dilimi kaymasından etkilenmez
    return {
      key,
      weekday: weekdayFormat.format(noon),
      dateLabel: dateFormat.format(noon),
      minutes: minutesByDay.get(key) ?? 0,
      isToday: i === count - 1,
    };
  });
}

// ---- Derslere göre dağılım ----
export type SubjectShare = { subject: string; minutes: number; percent: number };

// Yüzdeler "en büyük kalan" yöntemiyle yuvarlanır: toplam her zaman tam 100 eder
export function subjectBreakdown(rows: { subject: string; minutes: number }[]): SubjectShare[] {
  const totals = new Map<string, number>();
  for (const r of rows) totals.set(r.subject, (totals.get(r.subject) ?? 0) + r.minutes);

  const items = [...totals.entries()].filter(([, minutes]) => minutes > 0);
  const sum = items.reduce((s, [, minutes]) => s + minutes, 0);
  if (sum === 0) return [];

  const exact = items.map(([subject, minutes]) => ({ subject, minutes, raw: (minutes / sum) * 100 }));
  const result = exact.map((e) => ({ ...e, percent: Math.floor(e.raw) }));
  let left = 100 - result.reduce((s, e) => s + e.percent, 0);
  [...result]
    // En büyük kalandan başla; eşitlikte daha çok çalışılan, o da eşitse ders adı sırası (her zaman aynı sonuç)
    .sort(
      (a, b) =>
        b.raw - Math.floor(b.raw) - (a.raw - Math.floor(a.raw)) ||
        b.minutes - a.minutes ||
        a.subject.localeCompare(b.subject, "tr"),
    )
    .slice(0, left)
    .forEach((e) => {
      e.percent += 1;
      left--;
    });

  return result
    .map(({ subject, minutes, percent }) => ({ subject, minutes, percent }))
    .sort((a, b) => b.minutes - a.minutes || a.subject.localeCompare(b.subject, "tr"));
}
