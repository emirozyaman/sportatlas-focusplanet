import "server-only";
import { io } from "next/cache";
import { prisma } from "@/lib/prisma";
import { generateQuestions, QuizGenerationError } from "@/lib/openrouter";
import { isDomeSize, type DomeSize } from "@/lib/dome-rules";
import { getPlanet, type PlanetDome } from "@/lib/planet";
import { newlyUnlocked, type PlanetLook, type Unlockable } from "@/lib/planet-look";
import { hitLimit, LIMITS } from "@/lib/rate-limit";
import { readStoredQuestions, toPublicQuestions, type Answers, type PublicQuestion } from "@/lib/quiz-format";

// Sonuç ekranındaki tek soru: SADECE test gönderildikten sonra doğru cevap ve açıklama içerir
export type ResultItem = {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  answer: number | null; // öğrencinin işaretlediği şık, boşsa null
};

export type QuizResult = {
  subject: string;
  topic: string;
  minutes: number; // sayılan dakika (en fazla 180)
  correctCount: number;
  total: number;
  accuracy: number;
  score: number;
  size: DomeSize;
  domeId: string;
  items: ResultItem[];
  planet: PlanetDome[];
  look: PlanetLook; // gezegenin seçili dokusu ve halkası
  unlocked: Unlockable[]; // bu testin puanıyla yeni açılan dokular/halkalar
};

export type QuizPageData =
  | { kind: "not_found" } // oturum yok veya bu öğrenciye ait değil
  | { kind: "not_ready" } // oturum test aşamasında değil (örn. hâlâ çalışıyor ya da çok kısa)
  | { kind: "ready"; subject: string; topic: string; questions: PublicQuestion[] }
  | ({ kind: "result" } & QuizResult) // test gönderilmiş: sonuçlar gösterilir
  | { kind: "error"; subject: string; topic: string; message: string };

type GenerationOutcome = { ok: true } | { ok: false; message: string };

// Aynı oturum için aynı anda gelen birden fazla istek (örn. sayfa iki kez açıldı) tek bir
// yapay zeka çağrısını paylaşır. Böylece gereksiz API harcaması ve çift soru seti oluşmaz.
const globalForQuiz = globalThis as unknown as { quizInflight?: Map<string, Promise<GenerationOutcome>> };
const inflight = (globalForQuiz.quizInflight ??= new Map<string, Promise<GenerationOutcome>>());

async function generateAndStore(input: {
  sessionId: string;
  subject: string;
  topic: string;
  grade: number;
}): Promise<GenerationOutcome> {
  let questions;
  try {
    questions = await generateQuestions(input);
  } catch (error) {
    if (error instanceof QuizGenerationError) {
      console.error(`[Quiz] Soru üretilemedi (${error.code}): ${error.message}`);
      return { ok: false, message: error.userMessage };
    }
    console.error("[Quiz] Beklenmeyen hata:", error);
    return { ok: false, message: "Sorular şu an hazırlanamadı. Lütfen tekrar dene. Çalışman kaybolmadı." };
  }

  try {
    // Tam sorular (doğru cevap ve açıklama dahil) veritabanına yazılır; sadece sunucuda kalır
    await prisma.quiz.create({ data: { sessionId: input.sessionId, questions } });
  } catch (error) {
    // Başka bir istek az önce kaydetmişse (P2002) sorun yok, onun sorularını kullanırız
    if ((error as { code?: string }).code !== "P2002") {
      console.error("[Quiz] Veritabanına kaydedilemedi:", error);
      return { ok: false, message: "Sorular kaydedilirken bir sorun çıktı. Lütfen tekrar dene." };
    }
  }
  return { ok: true };
}

// Test sayfasının verisi: soru yoksa üretir, varsa veritabanından getirir.
// Dönen veride SADECE soru ve şıklar vardır; doğru cevaplar bu fonksiyondan çıkmaz.
export async function getQuizPageData(input: { userId: string; grade: number; sessionId: string }): Promise<QuizPageData> {
  // io(): bu satırdan sonrası sayfa önceden hazırlanırken (prerender/prefetch) ÇALIŞMAZ,
  // sadece gerçek bir istekte çalışır. Aksi halde istemeden yapay zeka çağrılabilirdi.
  await io();

  const session = await prisma.studySession.findFirst({
    where: { id: input.sessionId, userId: input.userId },
    select: {
      subject: true,
      topic: true,
      status: true,
      durationMinutes: true,
      dome: { select: { id: true, size: true, score: true } },
      quiz: { select: { questions: true, answers: true, submittedAt: true, correctCount: true, accuracy: true } },
    },
  });
  if (!session) return { kind: "not_found" };

  const { subject, topic } = session;

  if (session.quiz) {
    // Test GÖNDERİLMİŞSE: doğru cevaplar ve açıklamalar artık gösterilebilir
    if (session.quiz.submittedAt) {
      const full = readStoredQuestions(session.quiz.questions);
      const answers = session.quiz.answers as Answers | null;
      const dome = session.dome;
      if (!full || !Array.isArray(answers) || !dome || !isDomeSize(dome.size)) {
        return { kind: "error", subject, topic, message: "Sonuçlar okunamadı. Lütfen sayfayı yenile." };
      }
      const planet = await getPlanet(input.userId);
      return {
        kind: "result",
        subject,
        topic,
        minutes: session.durationMinutes ?? 0,
        correctCount: session.quiz.correctCount ?? 0,
        total: full.length,
        accuracy: session.quiz.accuracy ?? 0,
        score: dome.score,
        size: dome.size,
        domeId: dome.id,
        items: full.map((q, i) => ({ ...q, answer: answers[i] ?? null })),
        planet: planet.domes,
        look: planet.look,
        // Bu uydudan önceki toplam ile şimdiki toplam arasında kalan kilitler açılmıştır
        unlocked: newlyUnlocked(Math.round((planet.totalScore - dome.score) * 100) / 100, planet.totalScore),
      };
    }
    // Gönderilmemişse: SADECE soru ve şıklar (doğru cevap yok)
    return { kind: "ready", subject, topic, questions: toPublicQuestions(session.quiz.questions) };
  }
  if (session.status !== "AWAITING_QUIZ") return { kind: "not_ready" };

  let pending = inflight.get(input.sessionId);
  if (!pending) {
    // Her soru üretimi yapay zeka'ye (ücretli/kotalı) gider: sürekli yenileyerek kotayı tüketmeyi sınırla
    const limit = hitLimit("quiz-generation", input.userId, LIMITS.quizGeneration.max, LIMITS.quizGeneration.windowMs);
    if (!limit.allowed) {
      return {
        kind: "error",
        subject,
        topic,
        message: `Çok sık soru hazırlatıldı. ${limit.retryAfterMinutes} dakika sonra tekrar dene. Çalışman kaybolmadı.`,
      };
    }
    pending = generateAndStore({ sessionId: input.sessionId, subject, topic, grade: input.grade }).finally(() => {
      inflight.delete(input.sessionId);
    });
    inflight.set(input.sessionId, pending);
  }
  const outcome = await pending;
  if (!outcome.ok) return { kind: "error", subject, topic, message: outcome.message };

  const stored = await prisma.quiz.findUnique({ where: { sessionId: input.sessionId }, select: { questions: true } });
  if (!stored) return { kind: "error", subject, topic, message: "Sorular bulunamadı. Lütfen tekrar dene." };
  return { kind: "ready", subject, topic, questions: toPublicQuestions(stored.questions) };
}
