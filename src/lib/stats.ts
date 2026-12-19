import "server-only";
import { io } from "next/cache";
import { prisma } from "@/lib/prisma";
import { isDomeSize, type DomeSize } from "@/lib/dome-rules";
import { QUESTION_COUNT } from "@/lib/quiz-format";
import { STATS_TIMEZONE, computeStreak, dayKey, lastDays, subjectBreakdown } from "@/lib/stats-rules";

export const HISTORY_PAGE_SIZE = 10;

// Seri için bir gün, en az bir "geçerli" çalışma içermelidir: 10 dakikayı geçen (kubbe hakkı doğan) oturum.
// 10 dakikadan kısa bitirilenler toplam süreye eklenir ama seriyi sürdürmez.
const STREAK_STATUSES = new Set(["AWAITING_QUIZ", "COMPLETED"]);

export type HistoryItem = {
  id: string;
  subject: string;
  topic: string;
  dateLabel: string; // örn. "19 Ara 2026 15:28"
  minutes: number; // sayılan süre (en fazla 180)
  status: string;
  correctCount: number | null; // test çözüldüyse
  total: number;
  accuracy: number | null; // 0-1, test çözüldüyse
  dome: { size: DomeSize; score: number } | null;
};

const dateFormat = new Intl.DateTimeFormat("tr-TR", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: STATS_TIMEZONE,
});

// Öğrencinin tüm istatistikleri. Biten çalışmaların hepsi tek sorguyla (sadece gereken alanlar) okunur;
// bir öğrencinin yüzlerce oturumu olsa bile hızlıdır. Hesaplar saf fonksiyonlarda (stats-rules.ts).
export async function getStats(userId: string, requestedPage: number) {
  const sessions = await prisma.studySession.findMany({
    // Devam eden (RUNNING) ve iptal edilen oturumlar istatistiğe girmez
    where: { userId, status: { notIn: ["RUNNING", "CANCELLED"] } },
    orderBy: [{ endedAt: "desc" }, { startedAt: "desc" }],
    select: {
      id: true,
      subject: true,
      topic: true,
      startedAt: true,
      endedAt: true,
      durationMinutes: true,
      status: true,
      quiz: { select: { accuracy: true, correctCount: true, submittedAt: true } },
      dome: { select: { size: true, score: true } },
    },
  });

  // io(): bugünün tarihi istek anında hesaplanmalı (Next.js kuralı)
  await io();
  const todayKey = dayKey(new Date());

  // Bir çalışmanın günü, BİTTİĞİ gündür (başlangıç saati değil): gece yarısını aşan çalışma bitiş gününe yazılır.
  const minutesByDay = new Map<string, number>();
  const streakDays: string[] = [];
  const accuracies: number[] = [];
  let totalMinutes = 0;
  let domeCount = 0;
  let totalScore = 0;

  for (const s of sessions) {
    const minutes = s.durationMinutes ?? 0;
    const key = dayKey(s.endedAt ?? s.startedAt);
    totalMinutes += minutes;
    minutesByDay.set(key, (minutesByDay.get(key) ?? 0) + minutes);
    if (STREAK_STATUSES.has(s.status)) streakDays.push(key);
    if (s.quiz?.submittedAt && s.quiz.accuracy !== null) accuracies.push(s.quiz.accuracy);
    if (s.dome) {
      domeCount++;
      totalScore += s.dome.score;
    }
  }

  const week = lastDays(todayKey, minutesByDay, 7);
  const weekTotal = week.reduce((sum, d) => sum + d.minutes, 0);

  // Geçmiş listesi (sayfalı)
  const pageCount = Math.max(1, Math.ceil(sessions.length / HISTORY_PAGE_SIZE));
  const page = Math.min(Math.max(1, Math.floor(requestedPage) || 1), pageCount);
  const history: HistoryItem[] = sessions.slice((page - 1) * HISTORY_PAGE_SIZE, page * HISTORY_PAGE_SIZE).map((s) => {
    const submitted = !!s.quiz?.submittedAt;
    return {
      id: s.id,
      subject: s.subject,
      topic: s.topic,
      dateLabel: dateFormat.format(s.endedAt ?? s.startedAt),
      minutes: s.durationMinutes ?? 0,
      status: s.status,
      correctCount: submitted ? (s.quiz?.correctCount ?? 0) : null,
      total: QUESTION_COUNT,
      accuracy: submitted ? (s.quiz?.accuracy ?? 0) : null,
      dome: s.dome && isDomeSize(s.dome.size) ? { size: s.dome.size, score: s.dome.score } : null,
    };
  });

  return {
    hasData: sessions.length > 0,
    totals: {
      minutes: totalMinutes,
      sessionCount: sessions.length,
      domeCount,
      totalScore: Math.round(totalScore * 100) / 100,
      quizCount: accuracies.length,
      // Ortalama doğruluk: çözülen testlerin doğruluk oranlarının ortalaması (test yoksa null)
      avgAccuracy: accuracies.length ? accuracies.reduce((a, b) => a + b, 0) / accuracies.length : null,
    },
    streak: computeStreak(streakDays, todayKey),
    week: { days: week, total: weekTotal, average: Math.round(weekTotal / week.length) },
    subjects: subjectBreakdown(sessions.map((s) => ({ subject: s.subject, minutes: s.durationMinutes ?? 0 }))),
    history: { items: history, page, pageCount, total: sessions.length },
  };
}
