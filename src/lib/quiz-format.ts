// Test sorularının biçimi, yapay zekaya gönderilen JSON şeması ve gelen cevabın doğrulaması.
// Saf fonksiyonlar: veritabanı veya gizli bilgi içermez.

export const QUESTION_COUNT = 10;
export const OPTION_COUNT = 4;

// Veritabanında saklanan tam soru (doğru cevap ve açıklama DAHİL, sadece sunucuda kalır)
export type QuizQuestion = {
  question: string;
  options: string[]; // tam 4 şık
  correctIndex: number; // 0-3
  explanation: string;
};

// Tarayıcıya gönderilen hali: doğru cevap ve açıklama YOK
export type PublicQuestion = {
  question: string;
  options: string[];
};

// Yapay zekadan istediğimiz kesin JSON biçimi (JSON Schema)
// "propertyOrdering": açıklama doğru şıktan ÖNCE yazılsın; model önce gerekçesini düşünüp sonra
// cevabı seçtiği için doğru şık daha tutarlı olur.
export const QUIZ_JSON_SCHEMA = {
  type: "object",
  properties: {
    questions: {
      type: "array",
      minItems: QUESTION_COUNT,
      maxItems: QUESTION_COUNT,
      items: {
        type: "object",
        properties: {
          question: { type: "string", description: "Soru metni" },
          options: {
            type: "array",
            minItems: OPTION_COUNT,
            maxItems: OPTION_COUNT,
            items: { type: "string" },
            description: "Tam 4 şık metni, başına A) B) gibi harf ekleme",
          },
          explanation: { type: "string", description: "Doğru cevabın 1-2 cümlelik kısa açıklaması" },
          correctIndex: { type: "integer", minimum: 0, maximum: OPTION_COUNT - 1, description: "Doğru şıkkın sırası (0-3)" },
        },
        required: ["question", "options", "explanation", "correctIndex"],
        propertyOrdering: ["question", "options", "explanation", "correctIndex"],
      },
    },
  },
  required: ["questions"],
  propertyOrdering: ["questions"],
} as const;

type ParseResult = { ok: true; questions: QuizQuestion[] } | { ok: false; reason: string };

// "A) metin", "b. metin" gibi şık harflerini baştan temizler
function cleanOption(text: string) {
  return text.trim().replace(/^[A-Da-d][\)\.\:\-]\s+/, "").trim();
}

function asString(value: unknown): string | null {
  return typeof value === "string" ? value.trim() : null;
}

// Yapay zekanın döndürdüğü metni kesin kurallara göre doğrular.
// Geçersizse nedenini söyler (ikinci denemede modele bu neden iletilir).
export function parseQuestions(text: string | undefined | null): ParseResult {
  if (!text || !text.trim()) return { ok: false, reason: "cevap boş geldi" };

  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, reason: "cevap geçerli bir JSON değildi" };
  }

  const list = (data as { questions?: unknown } | null)?.questions;
  if (!Array.isArray(list)) return { ok: false, reason: '"questions" dizisi yoktu' };
  if (list.length !== QUESTION_COUNT) {
    return { ok: false, reason: `${QUESTION_COUNT} soru istendi ama ${list.length} soru geldi` };
  }

  const questions: QuizQuestion[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < list.length; i++) {
    const n = i + 1;
    const item = list[i] as Record<string, unknown> | null;
    if (!item || typeof item !== "object") return { ok: false, reason: `${n}. soru geçersiz` };

    const question = asString(item.question);
    if (!question || question.length < 8 || question.length > 800) {
      return { ok: false, reason: `${n}. sorunun metni eksik veya çok uzun` };
    }
    if (seen.has(question.toLowerCase())) return { ok: false, reason: `${n}. soru tekrar ediyor` };
    seen.add(question.toLowerCase());

    if (!Array.isArray(item.options) || item.options.length !== OPTION_COUNT) {
      return { ok: false, reason: `${n}. sorunun şık sayısı ${OPTION_COUNT} değil` };
    }
    const options: string[] = [];
    for (const raw of item.options) {
      const option = typeof raw === "string" ? cleanOption(raw) : "";
      if (!option || option.length > 400) return { ok: false, reason: `${n}. sorunun bir şıkkı boş veya çok uzun` };
      options.push(option);
    }
    if (new Set(options.map((o) => o.toLowerCase())).size !== OPTION_COUNT) {
      return { ok: false, reason: `${n}. sorunun şıkları birbirinin aynısı` };
    }
    // "Hepsi / Hiçbiri / A ve B" gibi diğer şıklara bağlı şıklar karıştırınca anlamsızlaşır
    if (options.some((o) => /^(hepsi|hiçbiri|yukarıdakilerin|a ve b|b ve c|a, b)/i.test(o))) {
      return { ok: false, reason: `${n}. soruda diğer şıklara gönderme yapan bir şık var` };
    }

    const correctIndex = item.correctIndex;
    if (typeof correctIndex !== "number" || !Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex >= OPTION_COUNT) {
      return { ok: false, reason: `${n}. sorunun doğru şık numarası 0-3 arasında değil` };
    }

    const explanation = asString(item.explanation);
    if (!explanation || explanation.length < 5 || explanation.length > 800) {
      return { ok: false, reason: `${n}. sorunun açıklaması eksik` };
    }

    questions.push({ question, options, correctIndex, explanation });
  }

  return { ok: true, questions };
}

// ---- Cevapları kontrol etme (sadece sunucuda kullanılır) ----

// Öğrencinin cevap listesi: her soru için 0-3 arası şık numarası ya da boş bırakıldıysa null
export type Answers = (number | null)[];

// Tarayıcıdan gelen cevaba ASLA güvenilmez: uzunluk ve değerler burada kontrol edilir.
export function parseAnswers(raw: unknown, questionCount: number): Answers | null {
  if (!Array.isArray(raw) || raw.length !== questionCount) return null;
  const answers: Answers = [];
  for (const value of raw) {
    if (value === null) answers.push(null);
    else if (typeof value === "number" && Number.isInteger(value) && value >= 0 && value < OPTION_COUNT) answers.push(value);
    else return null;
  }
  return answers;
}

// Cevapları doğru şıklarla karşılaştırır. Boş bırakılan soru yanlış sayılır.
export function gradeAnswers(questions: QuizQuestion[], answers: Answers) {
  const correctCount = questions.filter((q, i) => answers[i] === q.correctIndex).length;
  return { correctCount, total: questions.length, accuracy: questions.length ? correctCount / questions.length : 0 };
}

// Veritabanındaki Json alanını tam soru listesine çevirir (bozuk kayıt varsa null)
export function readStoredQuestions(stored: unknown): QuizQuestion[] | null {
  if (!Array.isArray(stored) || stored.length === 0) return null;
  const out: QuizQuestion[] = [];
  for (const raw of stored) {
    const q = raw as Partial<QuizQuestion> | null;
    if (
      !q ||
      typeof q.question !== "string" ||
      !Array.isArray(q.options) ||
      q.options.length !== OPTION_COUNT ||
      typeof q.correctIndex !== "number" ||
      typeof q.explanation !== "string"
    ) {
      return null;
    }
    out.push({ question: q.question, options: q.options.map(String), correctIndex: q.correctIndex, explanation: q.explanation });
  }
  return out;
}

// Veritabanından okunan soruları tarayıcıya gidecek hale getirir:
// SADECE soru ve şıklar alınır; doğru cevap ve açıklama bilerek dışarıda bırakılır.
export function toPublicQuestions(stored: unknown): PublicQuestion[] {
  if (!Array.isArray(stored)) return [];
  return stored.map((q) => {
    const item = q as { question?: unknown; options?: unknown };
    return {
      question: String(item.question ?? ""),
      options: Array.isArray(item.options) ? item.options.map((o) => String(o)) : [],
    };
  });
}
