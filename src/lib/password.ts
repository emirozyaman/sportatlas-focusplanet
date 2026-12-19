import "server-only";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

// Şifreleri Node.js'in kendi "scrypt" algoritmasıyla hash'liyoruz (ek paket gerekmez).
// scrypt kasıtlı olarak yavaş ve bellek tüketen bir algoritmadır: çalınmış bir
// veritabanında şifreleri kaba kuvvetle denemeyi çok pahalı hale getirir.
const N = 65536; // maliyet (2'nin kuvveti)
const R = 8;
const P = 1;
const KEY_LENGTH = 64;
const MAX_MEMORY = 256 * 1024 * 1024;

function derive(password: string, salt: Buffer, n: number, r: number, p: number) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, KEY_LENGTH, { N: n, r, p, maxmem: MAX_MEMORY }, (err, key) => {
      if (err) reject(err);
      else resolve(key);
    });
  });
}

// Saklanan biçim: scrypt$N$r$p$tuz$hash  (parametreler hash'in içinde durur,
// böylece ileride maliyeti artırsak eski şifreler yine de doğrulanabilir)
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await derive(password, salt, N, R, P);
  return ["scrypt", N, R, P, salt.toString("base64"), key.toString("base64")].join("$");
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const [, n, r, p, saltB64, keyB64] = parts;
  const expected = Buffer.from(keyB64, "base64");
  const actual = await derive(password, Buffer.from(saltB64, "base64"), Number(n), Number(r), Number(p));
  // Zamanlama saldırılarına karşı sabit sürede karşılaştırma
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

// Kayıtlı olmayan e-posta ile girişte de aynı süreyi harcamak için kullanılan sahte hash.
// Böylece yanıt süresinden "bu e-posta kayıtlı mı?" bilgisi sızmaz.
let dummyHash: Promise<string> | undefined;
export function getDummyHash(): Promise<string> {
  dummyHash ??= hashPassword("sahte-sifre-zamanlama-korumasi");
  return dummyHash;
}
