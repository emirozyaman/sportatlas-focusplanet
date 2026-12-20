// Gezegenin görünümü: doku (renk) ve halka. Seçenekler toplam puanla açılır.
// Saf veriler ve fonksiyonlar: veritabanı yok, hem sunucu hem tarayıcı kodu import edebilir.
// Yeni bir doku ya da halka eklemek için listeye bir satır eklemen yeterli (id değiştirilmemeli: veritabanına yazılır).

export type PlanetSkin = {
  id: string;
  label: string;
  unlockAt: number; // bu kadar toplam puana ulaşınca açılır
  stops: [string, string, string, string]; // gezegenin ışıklı yüzünden gölgeli kenarına renkler
  halo: string; // atmosfer parıltısı
  stripe: string; // yüzeydeki bulut şeritleri
  crater: string; // krater gölgesi
  ring: string; // halkanın ana rengi
};

export const SKINS = [
  { id: "altin", label: "Altın", unlockAt: 0, stops: ["#fde68a", "#d97706", "#92400e", "#2b1203"], halo: "#fbbf24", stripe: "#fef3c7", crater: "#2a1603", ring: "#fde68a" },
  { id: "okyanus", label: "Okyanus", unlockAt: 30, stops: ["#a5f3fc", "#0891b2", "#155e75", "#04263a"], halo: "#22d3ee", stripe: "#ecfeff", crater: "#082f49", ring: "#a5f3fc" },
  { id: "orman", label: "Orman", unlockAt: 100, stops: ["#d9f99d", "#16a34a", "#166534", "#052e16"], halo: "#4ade80", stripe: "#f0fdf4", crater: "#052e16", ring: "#bef264" },
  { id: "buz", label: "Buz", unlockAt: 200, stops: ["#ffffff", "#bae6fd", "#3b82f6", "#172554"], halo: "#bfdbfe", stripe: "#ffffff", crater: "#1e3a8a", ring: "#e0f2fe" },
  { id: "lav", label: "Lav", unlockAt: 350, stops: ["#fef08a", "#f97316", "#b91c1c", "#1c0606"], halo: "#f97316", stripe: "#fde047", crater: "#450a0a", ring: "#fdba74" },
  { id: "nebula", label: "Nebula", unlockAt: 600, stops: ["#f5d0fe", "#c026d3", "#6b21a8", "#1a0833"], halo: "#e879f9", stripe: "#fae8ff", crater: "#2e1065", ring: "#f0abfc" },
] as const satisfies readonly PlanetSkin[];

export type PlanetRingStyle = { id: string; label: string; unlockAt: number };

export const RINGS = [
  { id: "yok", label: "Halkasız", unlockAt: 0 },
  { id: "ince", label: "İnce halka", unlockAt: 60 },
  { id: "genis", label: "Geniş halka", unlockAt: 150 },
  { id: "kristal", label: "Kristal halka", unlockAt: 450 },
] as const satisfies readonly PlanetRingStyle[];

export type SkinId = (typeof SKINS)[number]["id"];
export type RingId = (typeof RINGS)[number]["id"];
export type PlanetLook = { skin: SkinId; ring: RingId };
export type LookKind = "doku" | "halka";

export const DEFAULT_LOOK: PlanetLook = { skin: "altin", ring: "yok" };

export function skinOf(id: string): PlanetSkin {
  return SKINS.find((s) => s.id === id) ?? SKINS[0];
}

export function ringOf(id: string): PlanetRingStyle {
  return RINGS.find((r) => r.id === id) ?? RINGS[0];
}

function isSkinId(id: string): id is SkinId {
  return SKINS.some((s) => s.id === id);
}

function isRingId(id: string): id is RingId {
  return RINGS.some((r) => r.id === id);
}

// Veritabanından gelen değer bilinmiyorsa (ör. listeden çıkarılmış bir doku) varsayılana döner
export function normalizeLook(skin: string | null | undefined, ring: string | null | undefined): PlanetLook {
  return {
    skin: skin && isSkinId(skin) ? skin : DEFAULT_LOOK.skin,
    ring: ring && isRingId(ring) ? ring : DEFAULT_LOOK.ring,
  };
}

// "doku:okyanus" gibi bir seçimi çözer; geçersizse null
export function parseLookChoice(raw: unknown): { kind: LookKind; item: PlanetSkin | PlanetRingStyle } | null {
  if (typeof raw !== "string") return null;
  const [kind, id] = raw.split(":");
  if (kind === "doku" && id && isSkinId(id)) return { kind, item: skinOf(id) };
  if (kind === "halka" && id && isRingId(id)) return { kind, item: ringOf(id) };
  return null;
}

export function isUnlocked(item: { unlockAt: number }, totalScore: number): boolean {
  return totalScore >= item.unlockAt;
}

export type Unlockable = { kind: LookKind; id: string; label: string; unlockAt: number };

const ALL_UNLOCKABLES: Unlockable[] = [
  ...SKINS.map((s) => ({ kind: "doku" as const, id: s.id, label: s.label, unlockAt: s.unlockAt })),
  ...RINGS.map((r) => ({ kind: "halka" as const, id: r.id, label: r.label, unlockAt: r.unlockAt })),
]
  .filter((u) => u.unlockAt > 0)
  .sort((a, b) => a.unlockAt - b.unlockAt);

// Toplam puan "before"dan "after"a çıkınca yeni açılanlar (test sonucunda "Yeni doku açıldı!" için)
export function newlyUnlocked(before: number, after: number): Unlockable[] {
  return ALL_UNLOCKABLES.filter((u) => u.unlockAt > before && u.unlockAt <= after);
}

// Henüz açılmamış en yakın seçenek (ilerleme çubuğu için); hepsi açıksa null
export function nextUnlock(totalScore: number): Unlockable | null {
  return ALL_UNLOCKABLES.find((u) => u.unlockAt > totalScore) ?? null;
}
