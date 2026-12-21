import "server-only";
import { prisma } from "@/lib/prisma";
import { computeScore, isDomeSize, pickDomePosition, type PlacedDome } from "@/lib/dome-rules";
import { gradeAnswers, parseAnswers, readStoredQuestions } from "@/lib/quiz-format";

export type SubmitResult = { ok: true } | { ok: false; message: string; alreadySubmitted?: boolean };

// İşlemi geri almak için kullanılır: fırlatılınca veritabanı değişikliklerinin hepsi iptal olur
class Rollback extends Error {
  constructor(
    public result: Extract<SubmitResult, { ok: false }>,
  ) {
    super(result.message);
  }
}

const ALREADY_SUBMITTED = "Bu test zaten gönderilmiş. Sonucun aşağıda.";

// Öğrencinin cevaplarını kontrol eder, puanı hesaplar ve uyduyu oluşturur.
// Hepsi TEK veritabanı işleminde yapılır: ya hepsi olur ya hiçbiri (yarım kalan kayıt olmaz).
export async function submitQuizAnswers(input: {
  userId: string;
  sessionId: string;
  rawAnswers: unknown;
}): Promise<SubmitResult> {
  try {
    await prisma.$transaction(async (tx) => {
      // Test, SADECE bu kullanıcının oturumuna aitse bulunur (başkasının testi gönderilemez)
      const quiz = await tx.quiz.findFirst({
        where: { sessionId: input.sessionId, session: { userId: input.userId } },
        select: {
          id: true,
          questions: true,
          submittedAt: true,
          session: { select: { status: true, durationMinutes: true, subject: true } },
        },
      });
      if (!quiz) throw new Rollback({ ok: false, message: "Test bulunamadı." });
      if (quiz.submittedAt) throw new Rollback({ ok: false, message: ALREADY_SUBMITTED, alreadySubmitted: true });
      if (quiz.session.status !== "AWAITING_QUIZ" || quiz.session.durationMinutes === null) {
        throw new Rollback({ ok: false, message: "Bu çalışma için test çözülemez." });
      }

      const questions = readStoredQuestions(quiz.questions);
      if (!questions) throw new Rollback({ ok: false, message: "Test verisi bozuk görünüyor. Lütfen tekrar dene." });

      const answers = parseAnswers(input.rawAnswers, questions.length);
      if (!answers) throw new Rollback({ ok: false, message: "Cevapların okunamadı. Sayfayı yenileyip tekrar dene." });

      const { correctCount, total, accuracy } = gradeAnswers(questions, answers);
      // Süre, bitirme anında SUNUCUNUN hesaplayıp kaydettiği değerdir (en fazla 180)
      const { score, size } = computeScore({ minutes: quiz.session.durationMinutes, correctCount, total });

      // "Bir kez gönderilir" kilidi: sadece henüz gönderilmemiş testi günceller.
      // Aynı anda iki istek gelse bile yalnızca biri count: 1 alır, diğeri reddedilir.
      const claimed = await tx.quiz.updateMany({
        where: { id: quiz.id, submittedAt: null },
        data: { answers, correctCount, accuracy, submittedAt: new Date() },
      });
      if (claimed.count === 0) throw new Rollback({ ok: false, message: ALREADY_SUBMITTED, alreadySubmitted: true });

      // Eski yüzey yerleşimi için konum (artık kullanılmıyor: uydular yörüngede, planet.tsx dizer; sütun veritabanında zorunlu)
      const existing: PlacedDome[] = (
        await tx.dome.findMany({ where: { userId: input.userId }, select: { positionX: true, positionY: true, size: true } })
      )
        .filter((d) => isDomeSize(d.size))
        .map((d) => ({ x: d.positionX, y: d.positionY, size: d.size as PlacedDome["size"] }));
      const position = pickDomePosition(existing, size);

      // Dome.sessionId benzersiz: aynı oturum için ikinci uydu veritabanı seviyesinde de engellenir
      await tx.dome.create({
        data: {
          userId: input.userId,
          sessionId: input.sessionId,
          size,
          score,
          positionX: position.x,
          positionY: position.y,
          subject: quiz.session.subject,
        },
      });

      const completed = await tx.studySession.updateMany({
        where: { id: input.sessionId, userId: input.userId, status: "AWAITING_QUIZ" },
        data: { status: "COMPLETED" },
      });
      if (completed.count === 0) throw new Rollback({ ok: false, message: "Bu çalışma için test çözülemez." });
    });
    return { ok: true };
  } catch (error) {
    if (error instanceof Rollback) return error.result;
    // İkinci bir uydu oluşturmaya çalışılırsa (nadir yarış durumu) bu da "zaten gönderilmiş" demektir
    if ((error as { code?: string }).code === "P2002") {
      return { ok: false, message: ALREADY_SUBMITTED, alreadySubmitted: true };
    }
    console.error("[Quiz] Cevaplar kaydedilemedi:", error);
    return { ok: false, message: "Cevapların kaydedilirken bir sorun çıktı. Lütfen tekrar dene." };
  }
}
