// Çalışma süresi kuralları ve formların cevap tipleri.
// Hem sunucu hem tarayıcı kodu import edebilir (veritabanı gibi şeyler yok).

// Bu süreden kısa çalışmalarda kubbe verilmez (ve test çözülmez)
export const MIN_DOME_MINUTES = 10;
// Bundan uzun çalışmalar bu değerde sayılır
export const MAX_COUNTED_MINUTES = 180;

// Süreyi SUNUCU hesaplar: iki tarihin farkı, tam dakikaya aşağı yuvarlanır
// (9 dk 59 sn = 9 dk, yani 10 dakikaya "yaklaşarak" kubbe alınamaz).
export function computeMinutes(startedAt: Date, endedAt: Date) {
  const elapsedMs = Math.max(0, endedAt.getTime() - startedAt.getTime());
  const rawMinutes = Math.floor(elapsedMs / 60000);
  return {
    rawMinutes, // gerçek geçen süre
    countedMinutes: Math.min(rawMinutes, MAX_COUNTED_MINUTES), // sayılan süre
    tooShort: rawMinutes < MIN_DOME_MINUTES,
  };
}

// Başlatma formunun cevabı
export type StartFormState =
  | {
      errors?: { subject?: string; topic?: string };
      message?: string;
      values?: { subject?: string; topic?: string };
    }
  | undefined;

// Bitirme işleminin cevabı
export type FinishFormState =
  | {
      // true: 10 dakikadan kısa, öğrenciden onay iste
      needsConfirm?: boolean;
      minutes?: number;
      message?: string;
    }
  | undefined;
