// Liderlik tablosu kuralları. Saf fonksiyonlar: veritabanı yok, "şimdi" dışarıdan verilir (test edilebilir).
// Hafta, Pazartesi 00:00 (Türkiye saati) ile başlar ve bir sonraki Pazartesi 00:00'a kadar sürer.

import { addDays, dayKey } from "@/lib/stats-rules";

export const LEADERBOARD_SIZE = 20;
export const GRADES = [9, 10, 11, 12] as const;

// ?sinif=10 -> 10, ?sinif=tum / boş / geçersiz -> null (tüm sınıflar)
export function parseGradeFilter(raw: string | string[] | undefined): number | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const n = Number(value);
  return (GRADES as readonly number[]).includes(n) && String(n) === value ? n : null;
}

// ---- Hafta ----

// "2026-12-14" günün Türkiye'deki İLK anı. Saat farkını (±14 saat) 15 dakikalık adımlarla arar;
// böylece sabit "+3" varsayımına bağlı kalmaz.
export function startOfDay(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  const utcMidnight = Date.UTC(y, m - 1, d);
  for (let offset = -14 * 60; offset <= 14 * 60; offset += 15) {
    const t = utcMidnight - offset * 60_000;
    if (dayKey(new Date(t)) === key && dayKey(new Date(t - 1)) !== key) return new Date(t);
  }
  throw new Error(`Günün başlangıcı bulunamadı: ${key}`);
}

const dateFormat = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", timeZone: "UTC" });

export type WeekRange = {
  start: Date; // dahil: Pazartesi 00:00
  end: Date; // hariç: bir sonraki Pazartesi 00:00
  label: string; // "14 Aralık - 20 Aralık"
  daysLeft: number; // bugün dahil, haftanın bitmesine kalan gün (1-7)
};

export function weekRange(now: Date): WeekRange {
  const todayKey = dayKey(now);
  const sundayFirst = new Date(`${todayKey}T00:00:00Z`).getUTCDay(); // 0 = Pazar
  const sinceMonday = (sundayFirst + 6) % 7; // Pazartesi 0 ... Pazar 6
  const startKey = addDays(todayKey, -sinceMonday);
  const endKey = addDays(startKey, 7);
  const noon = (key: string) => new Date(`${key}T12:00:00Z`);
  return {
    start: startOfDay(startKey),
    end: startOfDay(endKey),
    label: `${dateFormat.format(noon(startKey))} - ${dateFormat.format(noon(addDays(startKey, 6)))}`,
    daysLeft: 7 - sinceMonday,
  };
}

// ---- İsim ----

// Liderlik tablosunda ve başkasının gezegeninde tam isim yerine "Ayşe K." görünür.
// Kullanıcılar çoğunlukla reşit olmayan öğrenciler; soyadın tamamını herkese göstermeyiz.
export function publicName(fullName: string): string {
  const words = fullName.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "Öğrenci";
  if (words.length === 1) return words[0];
  const last = Array.from(words[words.length - 1])[0].toLocaleUpperCase("tr");
  return `${words.slice(0, -1).join(" ")} ${last}.`;
}

// ---- Sıralama ----

// 31.5 + 0.1 gibi toplamlar 31.6000000000001 çıkabilir; eşitlik karşılaştırması için 2 basamağa yuvarlanır.
export function roundScore(value: number): number {
  return Math.round(value * 100) / 100;
}

export type RankInput = { userId: string; name: string; score: number; domeCount: number };
export type Ranked<T extends RankInput> = T & { rank: number };

// Puanı 0 olanlar listeye girmez. Sıralama: puan (çoktan aza), eşitse kubbe sayısı, sonra isim.
// Eşit puan AYNI sırayı alır (1, 2, 2, 4 gibi): iki öğrenciden biri haksız yere geride kalmaz.
export function rankEntries<T extends RankInput>(items: T[]): Ranked<T>[] {
  const sorted = items
    .map((item) => ({ ...item, score: roundScore(item.score) }))
    .filter((item) => item.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.domeCount - a.domeCount ||
        a.name.localeCompare(b.name, "tr") ||
        a.userId.localeCompare(b.userId),
    );

  const result: Ranked<T>[] = [];
  sorted.forEach((item, i) => {
    const rank = i > 0 && item.score === sorted[i - 1].score ? result[i - 1].rank : i + 1;
    result.push({ ...item, rank });
  });
  return result;
}

// Bir üst sıraya çıkmak için gereken puan (birinciysen null)
export function pointsToNextRank(ranked: { score: number; rank: number }[], myScore: number): number | null {
  const higher = ranked.filter((e) => e.score > myScore);
  if (higher.length === 0) return null;
  const nearest = Math.min(...higher.map((e) => e.score));
  return roundScore(nearest - myScore);
}
