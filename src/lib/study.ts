import "server-only";
import { io } from "next/cache";
import { prisma } from "@/lib/prisma";

export type ActiveSession = {
  id: string;
  subject: string;
  topic: string;
  startedAt: string; // ISO biçimi, sunucu saatiyle kaydedilmiş
};

export type RecentSession = {
  id: string;
  subject: string;
  topic: string;
  startedAt: Date;
  endedAt: Date | null;
  durationMinutes: number | null;
  status: string;
  dome: { size: string; score: number } | null; // test çözüldüyse kazanılan kubbe
};

// Panelin ihtiyaç duyduğu çalışma verileri
export async function getStudyData(userId: string) {
  const [active, recent] = await Promise.all([
    prisma.studySession.findFirst({
      where: { userId, status: "RUNNING" },
      select: { id: true, subject: true, topic: true, startedAt: true },
    }),
    prisma.studySession.findMany({
      where: { userId, status: { not: "RUNNING" } },
      orderBy: { startedAt: "desc" },
      take: 5,
      select: {
        id: true,
        subject: true,
        topic: true,
        startedAt: true,
        endedAt: true,
        durationMinutes: true,
        status: true,
        dome: { select: { size: true, score: true } },
      },
    }),
  ]);

  // Sunucunun "şu anki" saati: tarayıcı kronometreyi buna göre ayarlar.
  // io(): Next.js'e bu satırın istek anında çalışması gerektiğini söyler.
  await io();
  const serverNow = Date.now();

  return {
    active: active
      ? ({ ...active, startedAt: active.startedAt.toISOString() } satisfies ActiveSession)
      : null,
    serverNow,
    recent: recent satisfies RecentSession[],
  };
}
