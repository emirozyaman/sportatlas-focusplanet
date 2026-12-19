"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/session";
import { submitQuizAnswers } from "@/lib/quiz-submit";

// Testi gönder: cevapları sunucu kontrol eder, puanı ve kubbeyi sunucu hesaplar.
// Tarayıcı sadece "hangi soruya hangi şıkkı işaretledi" bilgisini yollar.
export async function submitQuiz(sessionId: string, answers: unknown): Promise<{ message?: string } | undefined> {
  const user = await getCurrentUser();
  if (!user) redirect("/giris");

  if (typeof sessionId !== "string" || sessionId.length === 0 || sessionId.length > 64) {
    return { message: "Test bulunamadı." };
  }

  const result = await submitQuizAnswers({ userId: user.id, sessionId, rawAnswers: answers });

  // Başarılıysa da, "zaten gönderilmiş" ise de sayfa yenilenir ve sonuç ekranı görünür
  if (result.ok || result.alreadySubmitted) {
    revalidatePath(`/test/${sessionId}`);
    revalidatePath("/panel");
    revalidatePath("/gezegen"); // yeni kubbe gezegende görünsün
    revalidatePath("/istatistik"); // doğruluk, kubbe sayısı ve geçmiş güncellensin
    revalidatePath("/liderlik"); // haftalık puan ve sıra güncellensin
    revalidatePath("/gezegen/[ogrenciId]", "page"); // başkalarının baktığı gezegen sayfaları
  }
  if (!result.ok) return { message: result.message };
}
