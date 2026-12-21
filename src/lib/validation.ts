// Form doğrulama kuralları ve Türkçe hata mesajları.
// Bu dosya hem sunucuda hem istemcide import edilebilir (sadece tipleri ve saf fonksiyonlar var).

import { isGrade, MAX_GRADE, MIN_GRADE } from "@/lib/school";

export type FieldErrors = {
  name?: string;
  email?: string;
  password?: string;
  grade?: string;
};

// Formlar, sunucu işleminden bu biçimde cevap alır.
// "values" hata olunca yazılanların silinmemesi için geri gönderilir (şifre HARİÇ).
export type AuthFormState =
  | {
      errors?: FieldErrors;
      message?: string;
      values?: { name?: string; email?: string; grade?: string };
    }
  | undefined;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalizeEmail(raw: unknown): string {
  return String(raw ?? "").trim().toLowerCase();
}

export function validateSignup(input: {
  name: unknown;
  email: unknown;
  password: unknown;
  grade: unknown;
}) {
  const errors: FieldErrors = {};

  const name = String(input.name ?? "").trim().replace(/\s+/g, " ");
  if (name.length < 2) errors.name = "Adın en az 2 karakter olmalı.";
  else if (name.length > 60) errors.name = "Adın en fazla 60 karakter olabilir.";

  const email = normalizeEmail(input.email);
  if (!email) errors.email = "E-posta adresini yazmalısın.";
  else if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
    errors.email = "Geçerli bir e-posta adresi yaz. Örnek: ogrenci@ornek.com";
  }

  const password = String(input.password ?? "");
  if (password.length < 8) errors.password = "Şifren en az 8 karakter olmalı.";
  else if (password.length > 128) errors.password = "Şifren en fazla 128 karakter olabilir.";
  else if (!/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(password) || !/[0-9]/.test(password)) {
    errors.password = "Şifren en az bir harf ve bir rakam içermeli.";
  }

  const gradeRaw = String(input.grade ?? "");
  const grade = Number(gradeRaw);
  if (!gradeRaw) errors.grade = "Sınıf seviyeni seçmelisin.";
  else if (!isGrade(grade)) {
    errors.grade = `Sınıf seviyesi ${MIN_GRADE} ile ${MAX_GRADE} arasında olmalı.`;
  }

  return { errors, hasErrors: Object.keys(errors).length > 0, data: { name, email, password, grade } };
}
