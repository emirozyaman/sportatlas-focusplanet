import "server-only";

// Jüri/demo test araçları (ör. "+10 dk ekle" butonu) sadece .env dosyasında
// DEMO_MODE="true" ise çalışır. Gerçek kullanımda "false" yap veya satırı sil.
export function isDemoMode(): boolean {
  return process.env.DEMO_MODE === "true";
}

// Butona her basışta eklenen süre (dakika)
export const DEMO_BONUS_MINUTES = 10;
