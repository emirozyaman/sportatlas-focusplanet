// Hem proxy.ts hem de sunucu kodu bu değerleri kullanır.
// Bu dosyaya veritabanı gibi ağır şeyler import edilmemeli.

export const SESSION_COOKIE = "planet_session";
export const SESSION_DAYS = 7;

// Oturum çerezi "secure" (yalnızca HTTPS ile gönderilen) olmalı mı?
//  - COOKIE_SECURE=true / false → .env ile elle zorlanır.
//  - Ayarlanmamışsa: sadece canlı modda ve istek HTTPS ile geldiyse (Nginx "X-Forwarded-Proto: https" gönderir).
// Neden otomatik? Sabit "canlıda hep secure" kuralı, siteyi HTTPS olmadan (http://...) yayınlayınca tarayıcının
// çerezi reddetmesine ve girişin SESSİZCE çalışmamasına yol açar. (Saf fonksiyon: kolayca test edilir.)
export function decideSecureCookie(input: {
  forced?: string | null;
  nodeEnv?: string | null;
  forwardedProto?: string | null;
}): boolean {
  const forced = input.forced?.trim().toLowerCase();
  if (forced === "true") return true;
  if (forced === "false") return false;
  if (input.nodeEnv !== "production") return false;
  const proto = input.forwardedProto?.split(",")[0]?.trim().toLowerCase();
  return proto === "https";
}
