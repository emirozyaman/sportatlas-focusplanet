"use client";

import { useEffect, useState, useTransition } from "react";
import { submitQuiz } from "@/app/actions/quiz";
import type { PublicQuestion } from "@/lib/quiz-format";

const OPTION_LABELS = ["A", "B", "C", "D"];

type Answers = (number | null)[];

// Cevaplar tarayıcıda (localStorage) yedeklenir: sayfa yenilense, sekme kapansa ya da internet kesilip
// sayfa yeniden açılsa bile işaretlenenler kaybolmaz. Sadece şık numaraları saklanır (doğru cevap bilinmez).
const storageKey = (sessionId: string) => `pf-quiz-${sessionId}`;

function loadAnswers(sessionId: string, questions: PublicQuestion[]): Answers | null {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(storageKey(sessionId)) ?? "null");
    if (!Array.isArray(parsed) || parsed.length !== questions.length) return null;
    // Bozuk/elle değiştirilmiş veriye karşı: her eleman boş ya da geçerli bir şık numarası olmalı
    const valid = parsed.every(
      (a, i) => a === null || (Number.isInteger(a) && a >= 0 && a < questions[i].options.length),
    );
    return valid ? (parsed as Answers) : null;
  } catch {
    return null; // depolama kapalı veya bozuk: yedeksiz devam et
  }
}

function saveAnswers(sessionId: string, answers: Answers) {
  try {
    localStorage.setItem(storageKey(sessionId), JSON.stringify(answers));
  } catch {
    // depolama dolu/kapalıysa sessizce geç; cevaplar yine ekranda durur
  }
}

function clearAnswers(sessionId: string) {
  try {
    localStorage.removeItem(storageKey(sessionId));
  } catch {
    // önemli değil
  }
}

// 10 soru tek sayfada. Seçimler bu bileşenin hafızasında tutulur; "Gönder"e basınca
// sadece şık numaraları sunucuya gider. Puanı ve doğru cevapları sunucu belirler.
export function QuizForm({ sessionId, questions }: { sessionId: string; questions: PublicQuestion[] }) {
  const [answers, setAnswers] = useState<Answers>(() => questions.map(() => null));
  const [error, setError] = useState<string>();
  const [confirmEmpty, setConfirmEmpty] = useState(false);
  const [restored, setRestored] = useState(false);
  const [pending, startTransition] = useTransition();

  // Sayfa açılınca daha önce işaretlenenleri geri getir. (Sunucuda localStorage yok; bu yüzden ilk çizimden SONRA yapılır.)
  useEffect(() => {
    const saved = loadAnswers(sessionId, questions);
    if (saved) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- tarayıcı depolaması ancak çizimden sonra okunabilir
      setAnswers(saved);
      setRestored(saved.some((a) => a !== null));
    }
  }, [sessionId, questions]);

  const answered = answers.filter((a) => a !== null).length;
  const empty = questions.length - answered;
  const firstEmpty = answers.findIndex((a) => a === null);

  function choose(questionIndex: number, optionIndex: number) {
    const next = answers.map((a, i) => (i === questionIndex ? optionIndex : a));
    setAnswers(next);
    saveAnswers(sessionId, next);
    setConfirmEmpty(false);
    setError(undefined);
  }

  function send() {
    setError(undefined);
    // Bağlantı yokken göndermeyi hiç deneme: cevaplar ekranda ve yedekte kalır
    if (navigator.onLine === false) {
      setError("İnternet bağlantın yok gibi görünüyor. Cevapların silinmedi; bağlanınca tekrar gönder.");
      return;
    }
    startTransition(async () => {
      try {
        const result = await submitQuiz(sessionId, answers);
        // Başarılıysa sunucu sayfayı yeniler ve sonuç ekranı görünür
        if (result?.message) setError(result.message);
        else clearAnswers(sessionId);
      } catch {
        setError("Gönderilemedi. İnternet bağlantını kontrol edip tekrar dene. Cevapların silinmedi.");
      }
    });
  }

  function onSubmit() {
    if (empty > 0 && !confirmEmpty) {
      setConfirmEmpty(true); // boş soru varsa önce sor
      return;
    }
    send();
  }

  return (
    <div>
      {restored && (
        <p className="pf-card-sm mb-4 rounded-xl border border-indigo-400/30 bg-indigo-500/10 px-4 py-3 text-sm text-indigo-100">
          Daha önce işaretlediğin cevaplar geri getirildi.
        </p>
      )}
      <ol className="space-y-4">
        {questions.map((q, i) => (
          <li key={i}>
            <fieldset
              id={`soru-${i}`}
              disabled={pending}
              className="pf-card scroll-mt-4 rounded-2xl border border-white/10 bg-white/5 p-4 sm:p-5"
            >
              <legend className="sr-only">{i + 1}. soru</legend>
              <p className="font-semibold">
                <span className="mr-2 text-indigo-300">{i + 1}.</span>
                {q.question}
              </p>
              <div className="mt-3 space-y-2">
                {q.options.map((option, k) => (
                  <label
                    key={k}
                    className="pf-card-sm flex min-h-12 cursor-pointer items-start gap-3 rounded-xl border border-white/10 bg-slate-900/60 px-3 py-3 text-sm transition-colors hover:border-white/30 has-[:checked]:border-indigo-400 has-[:checked]:bg-indigo-500/20 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-indigo-300"
                  >
                    <input
                      type="radio"
                      name={`soru-${i}`}
                      value={k}
                      checked={answers[i] === k}
                      onChange={() => choose(i, k)}
                      className="sr-only"
                    />
                    <span className="font-bold text-indigo-300">{OPTION_LABELS[k]})</span>
                    <span className="min-w-0 break-words">{option}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </li>
        ))}
      </ol>

      {/* Altta sabit gönderme çubuğu: telefonda da hep ulaşılabilir */}
      <div className="sticky bottom-0 -mx-4 mt-6 border-t border-white/10 bg-slate-950/95 px-4 pb-4 pt-3 backdrop-blur">
        <div className="mb-2 flex items-center justify-between text-sm">
          <span className="text-slate-300" aria-live="polite">
            {answered}/{questions.length} soru cevaplandı
          </span>
          <span className="h-2 w-32 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
            <span
              className="block h-full rounded-full bg-indigo-400 transition-all"
              style={{ width: `${(answered / questions.length) * 100}%` }}
            />
          </span>
        </div>

        {confirmEmpty && (
          <div role="alert" className="pf-card-sm mb-3 rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-sm text-amber-100">
            <p>
              {empty} soruyu boş bıraktın. Boş sorular yanlış sayılır ve gönderdikten sonra değiştiremezsin.
            </p>
            <div className="mt-3 flex gap-2">
              <a
                href={`#soru-${firstEmpty}`}
                onClick={() => setConfirmEmpty(false)}
                className="flex min-h-11 flex-1 items-center justify-center pf-btn pf-btn-ghost rounded-xl border border-white/20 px-3 font-medium hover:bg-white/10"
              >
                Sorulara dön
              </a>
              <button
                type="button"
                onClick={send}
                disabled={pending}
                className="min-h-11 flex-1 pf-btn pf-btn-amber rounded-xl bg-amber-500 px-3 font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-60"
              >
                Yine de gönder
              </button>
            </div>
          </div>
        )}

        {error && (
          <p role="alert" className="pf-card-sm mb-3 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
            {error}
          </p>
        )}

        <button
          type="button"
          onClick={onSubmit}
          disabled={pending}
          className="min-h-12 w-full pf-btn pf-btn-emerald rounded-xl bg-emerald-500 px-4 text-base font-semibold text-slate-950 transition-colors hover:bg-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-200 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? "Kontrol ediliyor..." : "Gönder"}
        </button>
      </div>
    </div>
  );
}
