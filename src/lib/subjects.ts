// Seçilebilecek dersler ve hangi sınıflarda okutuldukları (MEB haftalık ders çizelgesine göre).
// Yeni ders eklemek için SUBJECT_INFO listesine bir satır eklemen yeterli.
// Not: Ders adları veritabanına yazılır; var olan bir adı değiştirirsen eski uydular varsayılan renge döner.

type SubjectInfo = {
  name: string;
  from: number; // bu dersin okutulduğu ilk sınıf
  to: number; // bu dersin okutulduğu son sınıf
  emoji: string; // uydunun üzerindeki simge
  color: string; // uydunun rengi
};

const SUBJECT_INFO = [
  { name: "Türkçe", from: 1, to: 8, emoji: "✏️", color: "#fb7185" },
  { name: "Matematik", from: 1, to: 12, emoji: "🧮", color: "#60a5fa" },
  { name: "Hayat Bilgisi", from: 1, to: 3, emoji: "🏡", color: "#a3e635" },
  { name: "Fen Bilimleri", from: 3, to: 8, emoji: "🔬", color: "#2dd4bf" },
  { name: "Sosyal Bilgiler", from: 4, to: 7, emoji: "🗺️", color: "#fbbf24" },
  { name: "T.C. İnkılap Tarihi ve Atatürkçülük", from: 8, to: 8, emoji: "📜", color: "#f87171" },
  { name: "Fizik", from: 9, to: 12, emoji: "⚛️", color: "#a78bfa" },
  { name: "Kimya", from: 9, to: 12, emoji: "🧪", color: "#fb923c" },
  { name: "Biyoloji", from: 9, to: 12, emoji: "🌿", color: "#4ade80" },
  { name: "Türkçe/Edebiyat", from: 9, to: 12, emoji: "📖", color: "#f472b6" },
  { name: "Tarih", from: 9, to: 12, emoji: "🏛️", color: "#facc15" },
  { name: "Coğrafya", from: 9, to: 12, emoji: "🌍", color: "#22d3ee" },
  { name: "İngilizce", from: 2, to: 12, emoji: "🔤", color: "#818cf8" },
] as const satisfies readonly SubjectInfo[];

export type Subject = (typeof SUBJECT_INFO)[number]["name"];

// Öğrencinin sınıfında okutulan dersler, menüde görünecek sırayla
export function subjectsForGrade(grade: number): Subject[] {
  return SUBJECT_INFO.filter((s) => grade >= s.from && grade <= s.to).map((s) => s.name);
}

const STYLES: Record<string, { emoji: string; color: string }> = Object.fromEntries(
  SUBJECT_INFO.map((s) => [s.name, { emoji: s.emoji, color: s.color }]),
);

// Uydunun gezegendeki görünümü: ders başına bir simge ve renk
export function subjectStyle(subject: string) {
  return STYLES[subject] ?? { emoji: "⭐", color: "#94a3b8" };
}

// Sunucu kontrolü: ders, öğrencinin sınıfında okutuluyor mu?
export function isSubjectForGrade(value: string, grade: number): value is Subject {
  return (subjectsForGrade(grade) as string[]).includes(value);
}
