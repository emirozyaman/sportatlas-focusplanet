import "server-only";
import { io } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getPlanet } from "@/lib/planet";
import { levelInfo, schoolLevelOf, type SchoolLevel } from "@/lib/school";
import {
  LEADERBOARD_SIZE,
  pointsToNextRank,
  publicName,
  rankEntries,
  weekRange,
  type WeekRange,
} from "@/lib/leaderboard-rules";

// Tarayıcıya giden satır. E-posta, tam soyad ve şifre bilgisi YOKTUR: sadece kısa isim, sınıf ve puan.
export type LeaderboardEntry = {
  userId: string; // gezegen bağlantısı için (rastgele, tahmin edilemeyen kimlik)
  rank: number;
  name: string; // "Ayşe K."
  grade: number;
  score: number;
  domeCount: number;
  isMe: boolean;
};

// Bu haftaki puanı olan tüm öğrenciler, sıralı. level verilirse sadece o okul düzeyi (ör. lise: 9-12).
// Puan = bu hafta (Pazartesi 00:00'dan beri) kazanılan uyduların puan toplamı.
async function getWeeklyRanking(level: SchoolLevel | null) {
  // io(): "şu an" bilgisi istek anında okunmalı (Next.js kuralı)
  await io();
  const week = weekRange(new Date());
  const thisWeek = { gte: week.start, lt: week.end };

  const users = await prisma.user.findMany({
    where: {
      ...(level !== null ? { grade: { in: [...levelInfo(level).grades] } } : {}),
      domes: { some: { createdAt: thisWeek } },
    },
    // Sadece gereken alanlar seçilir: e-posta ve şifre özeti bu sorguya hiç girmez
    select: { id: true, name: true, grade: true, domes: { where: { createdAt: thisWeek }, select: { score: true } } },
  });

  const ranked = rankEntries(
    users.map((u) => ({
      userId: u.id,
      name: u.name,
      grade: u.grade,
      score: u.domes.reduce((sum, d) => sum + d.score, 0),
      domeCount: u.domes.length,
    })),
  );
  return { week, ranked };
}

export type MyStanding =
  | { status: "ranked"; rank: number; score: number; domeCount: number; pointsToNext: number | null; inList: boolean }
  | { status: "no_points" } // bu hafta henüz uydu/puan yok
  | { status: "other_level" }; // filtre başka bir okul düzeyini gösteriyor

export async function getLeaderboard(viewer: { id: string; grade: number }, level: SchoolLevel | null) {
  const { week, ranked } = await getWeeklyRanking(level);

  const toEntry = (e: (typeof ranked)[number]): LeaderboardEntry => ({
    userId: e.userId,
    rank: e.rank,
    name: publicName(e.name),
    grade: e.grade,
    score: e.score,
    domeCount: e.domeCount,
    isMe: e.userId === viewer.id,
  });

  const entries = ranked.slice(0, LEADERBOARD_SIZE).map(toEntry);

  let me: MyStanding;
  let myEntry: LeaderboardEntry | null = null; // listede yoksa en altta ayrıca gösterilir
  if (level !== null && schoolLevelOf(viewer.grade) !== level) {
    me = { status: "other_level" };
  } else {
    const index = ranked.findIndex((e) => e.userId === viewer.id);
    if (index === -1) {
      me = { status: "no_points" };
    } else {
      const mine = ranked[index];
      const inList = index < LEADERBOARD_SIZE;
      if (!inList) myEntry = toEntry(mine);
      me = {
        status: "ranked",
        rank: mine.rank,
        score: mine.score,
        domeCount: mine.domeCount,
        pointsToNext: pointsToNextRank(ranked, mine.score),
        inList,
      };
    }
  }

  return { week: weekLabel(week), entries, myEntry, me, participants: ranked.length };
}

function weekLabel(week: WeekRange) {
  return { label: week.label, daysLeft: week.daysLeft };
}

// Başka bir öğrencinin gezegeni (salt okunur). Yalnızca herkese açık bilgiler döner:
// kısa isim, sınıf, uydular ve bu haftaki sıra. E-posta gibi hiçbir kişisel bilgi sorguya girmez.
export async function getPublicPlanet(targetId: string) {
  const user = await prisma.user.findUnique({
    where: { id: targetId },
    select: { id: true, name: true, grade: true }, // e-posta bilerek seçilmiyor
  });
  if (!user) return null;

  const [planet, { week, ranked }] = await Promise.all([getPlanet(user.id, { forOthers: true }), getWeeklyRanking(null)]);
  const standing = ranked.find((e) => e.userId === user.id);

  return {
    name: publicName(user.name),
    grade: user.grade,
    planet,
    week: {
      label: week.label,
      rank: standing?.rank ?? null,
      score: standing?.score ?? 0,
      participants: ranked.length,
    },
  };
}
