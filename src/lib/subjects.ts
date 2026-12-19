// Seçilebilecek dersler. Yeni ders eklemek için buraya yazman yeterli.
export const SUBJECTS = [
  "Matematik",
  "Fizik",
  "Kimya",
  "Biyoloji",
  "Türkçe/Edebiyat",
  "Tarih",
  "Coğrafya",
] as const;

export type Subject = (typeof SUBJECTS)[number];

// Kubbenin gezegendeki görünümü: ders başına bir simge ve renk
export const SUBJECT_STYLES: Record<string, { emoji: string; color: string }> = {
  Matematik: { emoji: "🧮", color: "#60a5fa" },
  Fizik: { emoji: "⚛️", color: "#a78bfa" },
  Kimya: { emoji: "🧪", color: "#fb923c" },
  Biyoloji: { emoji: "🌿", color: "#4ade80" },
  "Türkçe/Edebiyat": { emoji: "📖", color: "#f472b6" },
  Tarih: { emoji: "🏛️", color: "#facc15" },
  Coğrafya: { emoji: "🌍", color: "#22d3ee" },
};

export function subjectStyle(subject: string) {
  return SUBJECT_STYLES[subject] ?? { emoji: "⭐", color: "#94a3b8" };
}

export function isSubject(value: string): value is Subject {
  return (SUBJECTS as readonly string[]).includes(value);
}
