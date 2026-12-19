"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getDummyHash, hashPassword, verifyPassword } from "@/lib/password";
import { createSession, destroySession } from "@/lib/session";
import {
  checkLoginLimit,
  clearLoginFailures,
  getClientIp,
  hitLimit,
  LIMITS,
  recordLoginFailure,
} from "@/lib/rate-limit";
import { normalizeEmail, validateSignup, type AuthFormState } from "@/lib/validation";

const EMAIL_TAKEN = "Bu e-posta adresiyle zaten bir hesap var. Giriş yapmayı dene.";

// Kayıt ol
export async function signup(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const { errors, hasErrors, data } = validateSignup({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    grade: formData.get("grade"),
  });
  // Hata olunca yazılanlar geri gönderilir (şifre hariç), form boşalmasın diye
  const values = { name: data.name, email: data.email, grade: String(formData.get("grade") ?? "") };

  if (hasErrors) return { errors, values };

  // Kayıt seli (hesap spamı) ve şifre hash'lemenin (CPU/bellek) kötüye kullanımına karşı sınır
  const ip = await getClientIp();
  const limit = ip ? hitLimit("signup", ip, LIMITS.signup.max, LIMITS.signup.windowMs) : { allowed: true as const };
  if (!limit.allowed) {
    return {
      message: `Bu bağlantıdan çok fazla kayıt denemesi yapıldı. ${limit.retryAfterMinutes} dakika sonra tekrar dene.`,
      values,
    };
  }

  const existing = await prisma.user.findUnique({ where: { email: data.email }, select: { id: true } });
  if (existing) return { errors: { email: EMAIL_TAKEN }, values };

  let userId: string;
  try {
    const user = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        passwordHash: await hashPassword(data.password),
        grade: data.grade,
      },
      select: { id: true },
    });
    userId = user.id;
  } catch (error) {
    // İki kişi aynı anda aynı e-postayla kayıt olursa veritabanı "benzersiz değil" hatası verir (P2002)
    if ((error as { code?: string }).code === "P2002") {
      return { errors: { email: EMAIL_TAKEN }, values };
    }
    console.error("Kayıt hatası:", error);
    return { message: "Hesap oluşturulurken bir sorun çıktı. Lütfen biraz sonra tekrar dene.", values };
  }

  await createSession(userId);
  redirect("/panel"); // redirect try/catch dışında olmalı
}

// Giriş yap
export async function login(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const email = normalizeEmail(formData.get("email"));
  const password = String(formData.get("password") ?? "");
  const values = { email };

  if (!email || !password) {
    return {
      errors: {
        ...(email ? {} : { email: "E-posta adresini yazmalısın." }),
        ...(password ? {} : { password: "Şifreni yazmalısın." }),
      },
      values,
    };
  }

  const waitMinutes = checkLoginLimit(email);
  if (waitMinutes !== null) {
    return {
      message: `Çok fazla hatalı deneme yaptın. Güvenliğin için ${waitMinutes} dakika sonra tekrar dene.`,
      values,
    };
  }

  // E-posta başına sınıra ek olarak IP başına sınır: farklı e-postalarla toplu şifre denemelerini yavaşlatır
  const loginIp = await getClientIp();
  const ipLimit = loginIp ? hitLimit("login", loginIp, LIMITS.login.max, LIMITS.login.windowMs) : { allowed: true as const };
  if (!ipLimit.allowed) {
    return {
      message: `Bu bağlantıdan çok fazla giriş denemesi yapıldı. ${ipLimit.retryAfterMinutes} dakika sonra tekrar dene.`,
      values,
    };
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, passwordHash: true },
  });

  // Kullanıcı yoksa da bir hash doğrulaması yaparız: yanıt süresi aynı kalsın
  const passwordOk = await verifyPassword(password, user?.passwordHash ?? (await getDummyHash()));

  if (!user || !passwordOk) {
    recordLoginFailure(email);
    // Hangisinin yanlış olduğunu söylemiyoruz: e-posta kayıtlı mı bilgisi sızmasın
    return { message: "E-posta veya şifre hatalı. Lütfen kontrol edip tekrar dene.", values };
  }

  clearLoginFailures(email);
  await createSession(user.id);
  redirect("/panel");
}

// Çıkış yap
export async function logout() {
  await destroySession();
  redirect("/");
}
