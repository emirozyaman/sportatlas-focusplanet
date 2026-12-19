import "server-only";
import { prisma } from "@/lib/prisma";
import { isDomeSize, type DomeSize } from "@/lib/dome-rules";
import { QUESTION_COUNT } from "@/lib/quiz-format";

// Tarayıcıya giden kubbe bilgisi. Her şey hazır metin/sayı: tarih sunucuda biçimlendirilir,
// böylece sunucu ve tarayıcının saat dilimi farkı yüzünden tutarsızlık olmaz.
export type PlanetDome = {
  id: string;
  sessionId?: string; // "Sonucu gör" bağlantısı için. Başkasının gezegeninde HİÇ gönderilmez (testi sadece sahibi açabilir).
  size: DomeSize;
  x: number; // 0-100 (yüzde)
  y: number; // 0-100 (yüzde)
  subject: string;
  topic: string;
  score: number;
  minutes: number; // sayılan süre (en fazla 180)
  correctCount: number;
  total: number;
  accuracy: number; // 0-1
  dateLabel: string; // örn. "19 Ara 2026, 15:28"
};

const dateFormat = new Intl.DateTimeFormat("tr-TR", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/Istanbul",
});

// Öğrencinin gezegenindeki tüm kubbeler (eskiden yeniye).
// forOthers: gezegene BAŞKA bir öğrenci bakıyorsa true. Bu durumda oturum kimliği tarayıcıya gönderilmez.
export async function getPlanet(userId: string, { forOthers = false }: { forOthers?: boolean } = {}) {
  const rows = await prisma.dome.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      sessionId: true,
      size: true,
      positionX: true,
      positionY: true,
      subject: true,
      score: true,
      createdAt: true,
      session: {
        select: {
          topic: true,
          durationMinutes: true,
          quiz: { select: { correctCount: true, accuracy: true } },
        },
      },
    },
  });

  const domes: PlanetDome[] = rows
    .filter((d) => isDomeSize(d.size))
    .map((d) => {
      const accuracy = d.session.quiz?.accuracy ?? 0;
      return {
        id: d.id,
        sessionId: forOthers ? undefined : d.sessionId,
        size: d.size as DomeSize,
        x: d.positionX,
        y: d.positionY,
        subject: d.subject,
        topic: d.session.topic,
        score: d.score,
        minutes: d.session.durationMinutes ?? 0,
        correctCount: d.session.quiz?.correctCount ?? 0,
        total: QUESTION_COUNT,
        accuracy,
        dateLabel: dateFormat.format(d.createdAt),
      };
    });

  const totalScore = Math.round(domes.reduce((sum, d) => sum + d.score, 0) * 100) / 100;
  const bySize = {
    SMALL: domes.filter((d) => d.size === "SMALL").length,
    MEDIUM: domes.filter((d) => d.size === "MEDIUM").length,
    LARGE: domes.filter((d) => d.size === "LARGE").length,
  };
  return { domes, totalScore, bySize };
}
