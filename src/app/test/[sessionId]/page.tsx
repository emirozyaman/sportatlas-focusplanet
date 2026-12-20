import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { GeneratingQuiz } from "@/components/generating-quiz";
import { QuizForm } from "@/components/quiz-form";
import { QuizResultView } from "@/components/quiz-result";
import { RetryButton } from "@/components/retry-button";
import { getQuizPageData } from "@/lib/quiz";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Test | Focus Planet" };

// Soruları hazırlar veya veritabanından getirir. Yavaş (yapay zeka çağrısı) olabileceği için
// <Suspense> içinde: bu sırada "Sorular hazırlanıyor..." animasyonu görünür.
async function QuizContent({ params }: { params: Promise<{ sessionId: string }> }) {
  const user = await requireUser();
  const { sessionId } = await params;
  const data = await getQuizPageData({ userId: user.id, grade: user.grade, sessionId });

  if (data.kind === "not_found") notFound();
  if (data.kind === "not_ready") redirect("/panel");

  if (data.kind === "error") {
    return (
      <section className="pf-card rounded-2xl border border-red-400/30 bg-red-500/10 p-6 text-center">
        <div className="text-4xl" aria-hidden="true">
          😕
        </div>
        <h2 className="mt-3 text-xl font-bold">Bir sorun çıktı</h2>
        <p role="alert" className="mt-2 text-sm text-red-100">
          {data.message}
        </p>
        <div className="mt-5">
          <RetryButton />
        </div>
      </section>
    );
  }

  // Test gönderilmiş: sonuçlar, doğru cevaplar ve kazanılan kubbe
  if (data.kind === "result") return <QuizResultView result={data} />;

  return (
    <>
      <header className="mb-6">
        <p className="text-sm font-medium text-indigo-300">{data.subject}</p>
        <h1 className="break-words text-2xl font-bold sm:text-3xl">{data.topic}</h1>
        <p className="mt-2 text-sm text-slate-300">
          {data.questions.length} soruyu cevapla, sonra en alttaki &quot;Gönder&quot; düğmesine bas. Testi yalnızca bir kez
          gönderebilirsin.
        </p>
      </header>
      <QuizForm sessionId={sessionId} questions={data.questions} />
    </>
  );
}

export default function TestPage({ params }: { params: Promise<{ sessionId: string }> }) {
  return (
    <main className="min-h-screen bg-slate-950 px-4 py-6 text-white">
      <div className="mx-auto w-full max-w-2xl">
        <Link href="/panel" className="mb-4 inline-flex min-h-11 items-center text-sm text-slate-300 hover:text-white">
          ← Panele dön
        </Link>
        <Suspense fallback={<GeneratingQuiz />}>
          <QuizContent params={params} />
        </Suspense>
      </div>
    </main>
  );
}
