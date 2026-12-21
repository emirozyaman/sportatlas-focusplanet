"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import { DEMO_BONUS_MINUTES, isDemoMode } from "@/lib/demo";
import { hitLimit, LIMITS } from "@/lib/rate-limit";
import { isSubjectForGrade } from "@/lib/subjects";
import { computeMinutes, type FinishFormState, type StartFormState } from "@/lib/study-rules";

const ALREADY_RUNNING = "Zaten devam eden bir çalışman var. Önce onu bitirmelisin.";

// Çalışmayı başlat: başlangıç zamanı SUNUCU saatiyle kaydedilir
export async function startSession(_prev: StartFormState, formData: FormData): Promise<StartFormState> {
  // Her işlem kimliği kendisi doğrular (arayüzde gizlemek güvenlik sağlamaz)
  const user = await getCurrentUser();
  if (!user) redirect("/giris");

  const subject = String(formData.get("subject") ?? "");
  const topic = String(formData.get("topic") ?? "").trim().replace(/\s+/g, " ");
  const values = { subject, topic };

  const errors: { subject?: string; topic?: string } = {};
  // Ders, öğrencinin sınıfında okutulan derslerden biri olmalı (menüde gizlemek güvenlik sağlamaz)
  if (!isSubjectForGrade(subject, user.grade)) errors.subject = "Lütfen listeden bir ders seç.";
  if (topic.length < 2) errors.topic = "Konu en az 2 karakter olmalı. Örnek: Üslü Sayılar";
  else if (topic.length > 100) errors.topic = "Konu en fazla 100 karakter olabilir.";
  if (errors.subject || errors.topic) return { errors, values };

  const running = await prisma.studySession.findFirst({
    where: { userId: user.id, status: "RUNNING" },
    select: { id: true },
  });
  if (running) {
    revalidatePath("/panel"); // sayfa devam eden oturumu göstersin
    return { message: ALREADY_RUNNING, values };
  }

  // Art arda sürekli başlatıp bitirerek sistemi yormayı (ve her biri için soru üretimini) sınırlar
  const limit = hitLimit("start-session", user.id, LIMITS.startSession.max, LIMITS.startSession.windowMs);
  if (!limit.allowed) {
    return { message: `Çok sık çalışma başlattın. ${limit.retryAfterMinutes} dakika sonra tekrar dene.`, values };
  }

  try {
    await prisma.studySession.create({
      data: { userId: user.id, subject, topic, startedAt: new Date(), status: "RUNNING" },
    });
  } catch (error) {
    // İki sekmeden aynı anda başlatılırsa veritabanındaki "tek aktif oturum" kuralı devreye girer
    if ((error as { code?: string }).code === "P2002") {
      revalidatePath("/panel");
      return { message: ALREADY_RUNNING, values };
    }
    console.error("Oturum başlatma hatası:", error);
    return { message: "Çalışma başlatılamadı. Lütfen tekrar dene.", values };
  }

  revalidatePath("/panel");
}

// Çalışmayı bitir: süreyi SUNUCU hesaplar, tarayıcının söylediği süreye güvenilmez
export async function finishSession(_prev: FinishFormState, formData: FormData): Promise<FinishFormState> {
  const user = await getCurrentUser();
  if (!user) redirect("/giris");

  const confirmShort = formData.get("confirm") === "1";

  const session = await prisma.studySession.findFirst({
    where: { userId: user.id, status: "RUNNING" },
    select: { id: true, startedAt: true },
  });
  if (!session) {
    revalidatePath("/panel");
    return { message: "Devam eden bir çalışma bulunamadı." };
  }

  const endedAt = new Date();
  const { rawMinutes, countedMinutes, tooShort } = computeMinutes(session.startedAt, endedAt);

  // 10 dakikadan kısaysa önce öğrenciye uyarı göster, onay gelirse bitir
  if (tooShort && !confirmShort) {
    return { needsConfirm: true, minutes: rawMinutes };
  }

  // "status: RUNNING" şartı: aynı anda iki kez "Bitir"e basılırsa sadece biri işlenir
  const result = await prisma.studySession.updateMany({
    where: { id: session.id, userId: user.id, status: "RUNNING" },
    data: {
      endedAt,
      durationMinutes: countedMinutes,
      status: tooShort ? "TOO_SHORT" : "AWAITING_QUIZ",
    },
  });

  revalidatePath("/panel");
  revalidatePath("/istatistik"); // biten çalışma süreye, seriye ve geçmişe eklensin
  if (result.count === 0) return { message: "Bu çalışma zaten bitirilmiş." };

  // En az 10 dk çalışıldıysa öğrenciyi teste götür (sorular o sayfada hazırlanır).
  // redirect() bir hata fırlatarak çalışır, bu yüzden try/catch dışında ve en sonda çağrılır.
  if (!tooShort) redirect(`/test/${session.id}`);
}

// Tarayıcının kronometresini sunucu saatine göre ayarlaması için
export async function getServerTime(): Promise<number> {
  return Date.now();
}

// SADECE JÜRİ TESTİ İÇİN: devam eden çalışmanın başlangıcını 10 dakika geriye alır,
// yani çalışılmış süreye 10 dakika ekler. Sınır yoktur: her basışta +10 dk.
// Süre hesabı yine sunucuda yapılır; 10 dk alt sınırı ve 180 dk üst sınırı aynen geçerlidir.
// DEMO_MODE kapalıysa bu işlem hiçbir şey yapmaz (arayüzdeki düğme gizlenmesi güvenlik sağlamaz,
// bu yüzden kontrol sunucuda da yapılır).
export async function addTestMinutes(): Promise<{ message?: string } | undefined> {
  if (!isDemoMode()) return { message: "Test aracı kapalı." };

  const user = await getCurrentUser();
  if (!user) redirect("/giris");

  const session = await prisma.studySession.findFirst({
    where: { userId: user.id, status: "RUNNING" },
    select: { id: true, startedAt: true },
  });
  if (!session) {
    revalidatePath("/panel");
    return { message: "Devam eden bir çalışma bulunamadı." };
  }

  await prisma.studySession.updateMany({
    where: { id: session.id, userId: user.id, status: "RUNNING" },
    data: { startedAt: new Date(session.startedAt.getTime() - DEMO_BONUS_MINUTES * 60000) },
  });

  revalidatePath("/panel");
}
