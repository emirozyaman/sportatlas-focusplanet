// Puan, kubbe boyutu ve gezegen üzerindeki konum kuralları.
// Saf fonksiyonlar: veritabanı yok, hem sunucu hem tarayıcı kodu import edebilir.
import { MAX_COUNTED_MINUTES } from "@/lib/study-rules";

export type DomeSize = "SMALL" | "MEDIUM" | "LARGE";

export const DOME_SIZE_LABELS: Record<DomeSize, string> = {
  SMALL: "Küçük",
  MEDIUM: "Orta",
  LARGE: "Büyük",
};

// Boyut sınırları: puan < 20 küçük, 20 <= puan < 60 orta, puan >= 60 büyük
export const MEDIUM_FROM_SCORE = 20;
export const LARGE_FROM_SCORE = 60;

export function isDomeSize(value: string): value is DomeSize {
  return value === "SMALL" || value === "MEDIUM" || value === "LARGE";
}

// Puan = min(dakika, 180) x doğruluk oranı
// Sınır kontrolü ondalık sayıyla değil TAM SAYIYLA yapılır (dakika x doğru sayısı),
// böylece 20 veya 60 puana tam ulaşan biri yanlışlıkla bir alt boyutta kalmaz.
export function computeScore(input: { minutes: number; correctCount: number; total: number }) {
  const { correctCount, total } = input;
  const counted = Math.max(0, Math.min(Math.floor(input.minutes), MAX_COUNTED_MINUTES));
  const accuracy = total > 0 ? correctCount / total : 0;
  const weighted = counted * correctCount; // puan x total (tam sayı)
  const score = total > 0 ? Math.round((weighted / total) * 100) / 100 : 0;
  const size: DomeSize =
    weighted < MEDIUM_FROM_SCORE * total ? "SMALL" : weighted < LARGE_FROM_SCORE * total ? "MEDIUM" : "LARGE";
  return { countedMinutes: counted, accuracy, score, size };
}

// ---- Gezegen üzerindeki konum ----
// Gezegen, 0-100 arası yüzdelik bir kare içine çizilen bir dairedir (merkez 50,50, yarıçap 50).
// Kubbe yarıçapları da aynı yüzdelik ölçekte.
export const DOME_RADIUS: Record<DomeSize, number> = { SMALL: 4.5, MEDIUM: 6.5, LARGE: 9 };

const PLANET_RADIUS = 50;
const EDGE_MARGIN = 2.5; // kubbe gezegenin kenarına taşmasın
const DOME_GAP = 1.2; // kubbeler arası en az boşluk
const ATTEMPTS = 400;

export type PlacedDome = { x: number; y: number; size: DomeSize };

// Bir noktanın mevcut kubbelere olan boşluğu (negatifse üst üste biniyor demektir)
function clearance(x: number, y: number, size: DomeSize, existing: PlacedDome[]) {
  let min = Infinity;
  for (const d of existing) {
    const gap = Math.hypot(x - d.x, y - d.y) - DOME_RADIUS[size] - DOME_RADIUS[d.size];
    if (gap < min) min = gap;
  }
  return min;
}

// Gezegende boş bir konum seçer: rastgele denemeler yapar, hiçbir kubbeyle çakışmayan ilkini alır.
// Gezegen tamamen dolmuşsa en az çakışan (en geniş boşluklu) konumu verir; kubbe yine de eklenir.
export function pickDomePosition(
  existing: PlacedDome[],
  size: DomeSize,
  random: () => number = Math.random,
): { x: number; y: number; crowded: boolean } {
  const maxDistance = PLANET_RADIUS - DOME_RADIUS[size] - EDGE_MARGIN;
  let best = { x: 50, y: 50, gap: -Infinity };

  for (let i = 0; i < ATTEMPTS; i++) {
    // sqrt: noktalar daire içinde eşit yoğunlukta dağılsın (merkeze yığılmasın)
    const angle = random() * Math.PI * 2;
    const distance = Math.sqrt(random()) * maxDistance;
    const x = Math.round((50 + Math.cos(angle) * distance) * 10) / 10;
    const y = Math.round((50 + Math.sin(angle) * distance) * 10) / 10;

    const gap = existing.length === 0 ? Infinity : clearance(x, y, size, existing);
    if (gap >= DOME_GAP) return { x, y, crowded: false };
    if (gap > best.gap) best = { x, y, gap };
  }
  return { x: best.x, y: best.y, crowded: true };
}
