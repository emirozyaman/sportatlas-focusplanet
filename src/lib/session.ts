import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { createHash, randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { decideSecureCookie, SESSION_COOKIE, SESSION_DAYS } from "@/lib/auth-constants";

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  grade: number;
};

// Veritabanında anahtarın kendisini değil SHA-256 özetini saklıyoruz.
function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

// Kural auth-constants.ts içindeki decideSecureCookie'de (testli); burada sadece gerçek değerleri okuyup veriyoruz.
async function shouldUseSecureCookie(): Promise<boolean> {
  return decideSecureCookie({
    forced: process.env.COOKIE_SECURE,
    nodeEnv: process.env.NODE_ENV,
    forwardedProto: (await headers()).get("x-forwarded-proto"),
  });
}

// Giriş/kayıt başarılı olunca çağrılır: yeni rastgele anahtar üretir,
// özetini veritabanına yazar, anahtarı httpOnly çerez olarak tarayıcıya verir.
export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);

  await prisma.authSession.create({
    data: { userId, tokenHash: hashToken(token), expiresAt },
  });

  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true, // JavaScript çereze erişemez (XSS'e karşı)
    secure: await shouldUseSecureCookie(), // HTTPS ile yayınlanıyorsa sadece HTTPS üzerinden gider
    sameSite: "lax", // başka sitelerden gelen isteklerde çerez gönderilmez
    path: "/",
    expires: expiresAt,
  });
}

// Çerezdeki anahtara karşılık gelen, süresi dolmamış oturumun kullanıcısını döndürür.
// Giriş yoksa null. React cache() sayesinde aynı istekte veritabanına bir kez gider.
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await prisma.authSession.findUnique({
    where: { tokenHash: hashToken(token) },
    select: {
      expiresAt: true,
      user: { select: { id: true, name: true, email: true, grade: true } },
    },
  });

  if (!session) return null;

  // "Şu an" saatini okumadan önce io() çağırıyoruz: Next.js'e bu kodun sayfa
  // önceden hazırlanırken değil, gerçek istek anında çalışması gerektiğini söyler.
  await io();
  if (session.expiresAt.getTime() <= Date.now()) return null;
  return session.user;
});

// Korumalı sayfaların ve işlemlerin başında çağrılır: giriş yoksa /giris'e atar.
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/giris");
  return user;
}

// Çıkış: oturumu veritabanından siler ve çerezi temizler.
export async function destroySession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    await prisma.authSession.deleteMany({ where: { tokenHash: hashToken(token) } });
  }
  cookieStore.delete(SESSION_COOKIE);
}
