// Sınıf seviyeleri ve okul düzeyleri (Türkiye 4+4+4 sistemi).
// Saf fonksiyonlar: veritabanı yok, hem sunucu hem tarayıcı kodu import edebilir.

export const MIN_GRADE = 1;
export const MAX_GRADE = 12;

export type SchoolLevel = "ilkokul" | "ortaokul" | "lise";

export const SCHOOL_LEVELS: readonly { id: SchoolLevel; label: string; grades: readonly number[] }[] = [
  { id: "ilkokul", label: "İlkokul", grades: [1, 2, 3, 4] },
  { id: "ortaokul", label: "Ortaokul", grades: [5, 6, 7, 8] },
  { id: "lise", label: "Lise", grades: [9, 10, 11, 12] },
];

export function isGrade(value: number): boolean {
  return Number.isInteger(value) && value >= MIN_GRADE && value <= MAX_GRADE;
}

// 1-4 ilkokul, 5-8 ortaokul, 9-12 lise
export function schoolLevelOf(grade: number): SchoolLevel {
  if (grade <= 4) return "ilkokul";
  if (grade <= 8) return "ortaokul";
  return "lise";
}

export function levelInfo(level: SchoolLevel) {
  return SCHOOL_LEVELS.find((l) => l.id === level)!;
}

// ?seviye=lise -> "lise"; boş / geçersiz -> null (tüm öğrenciler)
export function parseLevelFilter(raw: string | string[] | undefined): SchoolLevel | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  return SCHOOL_LEVELS.some((l) => l.id === value) ? (value as SchoolLevel) : null;
}
