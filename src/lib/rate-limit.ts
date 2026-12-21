import "server-only";
import { headers } from "next/headers";

// Bellekte çalışan basit hız sınırlayıcılar. Sunucu yeniden başlarsa sıfırlanır
// ve her sunucu sürecinin kendi sayacı vardır (tek sunuculu kurulum için yeterli).

// ---- 1) Hatalı giriş sınırlayıcı (aynı e-posta için şifre tahminlerini yavaşlatır) ----
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 10 * 60 * 1000;

type Entry = { count: number; resetAt: number };
const globalForLimiter = globalThis as unknown as {
  loginAttempts?: Map<string, Entry>;
  rateBuckets?: Map<string, Entry>;
};
const attempts = (globalForLimiter.loginAttempts ??= new Map<string, Entry>());

// Engelliyse kalan bekleme süresini (dakika) döndürür, değilse null.
export function checkLoginLimit(key: string): number | null {
  const entry = attempts.get(key);
  if (!entry) return null;
  if (entry.resetAt <= Date.now()) {
    attempts.delete(key);
    return null;
  }
  if (entry.count >= MAX_ATTEMPTS) {
    return Math.max(1, Math.ceil((entry.resetAt - Date.now()) / 60000));
  }
  return null;
}

export function recordLoginFailure(key: string) {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.resetAt <= now) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

export function clearLoginFailures(key: string) {
  attempts.delete(key);
}

// ---- 2) Genel amaçlı sınırlayıcı ----
// Kötüye kullanımı sınırlar: kayıt seli, soru üretimi (yapay zeka maliyeti), art arda oturum başlatma.
const buckets = (globalForLimiter.rateBuckets ??= new Map<string, Entry>());

export type LimitResult = { allowed: true } | { allowed: false; retryAfterMinutes: number };

// `name` + `key` için `windowMs` içinde en fazla `max` istek. Aşılırsa allowed:false döner.
export function hitLimit(name: string, key: string, max: number, windowMs: number): LimitResult {
  const now = Date.now();
  // Bellek şişmesin: tablo büyüyünce süresi dolanlar temizlenir
  if (buckets.size > 10_000) {
    for (const [k, v] of buckets) if (v.resetAt <= now) buckets.delete(k);
  }

  const id = `${name}:${key}`;
  const entry = buckets.get(id);
  if (!entry || entry.resetAt <= now) {
    buckets.set(id, { count: 1, resetAt: now + windowMs });
    return { allowed: true };
  }
  if (entry.count >= max) {
    return { allowed: false, retryAfterMinutes: Math.max(1, Math.ceil((entry.resetAt - now) / 60000)) };
  }
  entry.count += 1;
  return { allowed: true };
}

// İsteği yapanın IP adresi. Nginx arkasında "X-Real-IP" (Nginx'in kendi gördüğü adres) esas alınır;
// yoksa "X-Forwarded-For" zincirinin SON girdisi (en yakın proxy'nin eklediği). İlk girdi istemci
// tarafından sahte yazılabileceği için kullanılmaz.
// Bu başlıklar yoksa (uygulama vekil olmadan doğrudan açıksa) IP bilinemez ve null döner:
// o zaman IP sınırı uygulanmaz. Aksi halde herkes tek bir ortak kovaya düşer ve gerçek kullanıcılar
// birbirini engellerdi. (E-posta başına giriş sınırı ve kullanıcı başına sınırlar yine çalışır.)
export async function getClientIp(): Promise<string | null> {
  const h = await headers();
  const real = h.get("x-real-ip")?.trim();
  if (real) return real;
  const forwarded = h.get("x-forwarded-for")?.split(",").map((s) => s.trim()).filter(Boolean);
  return forwarded?.at(-1) ?? null;
}

// Sınırlar tek yerde dursun, değiştirmek kolay olsun.
// IP sınırları cömert tutuldu: yarışma salonu gibi tek Wi-Fi'yi (tek IP) paylaşan kalabalıkları engellemesin;
// amaç sadece toplu/otomatik kötüye kullanımı (hesap seli, şifre hash'leme yükü) durdurmaktır.
export const LIMITS = {
  signup: { max: 60, windowMs: 10 * 60 * 1000 }, // aynı IP'den 10 dakikada 60 kayıt
  login: { max: 300, windowMs: 10 * 60 * 1000 }, // aynı IP'den 10 dakikada 300 giriş denemesi
  startSession: { max: 30, windowMs: 60 * 60 * 1000 }, // kullanıcı başına saatte 30 çalışma başlatma
  quizGeneration: { max: 20, windowMs: 60 * 60 * 1000 }, // kullanıcı başına saatte 20 soru üretimi
} as const;
