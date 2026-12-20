"use client";

import { useActionState } from "react";
import { signup } from "@/app/actions/auth";
import { buttonClass, Field, FormMessage, inputClass } from "@/components/form-ui";
import { textField, withNetworkGuard } from "@/lib/network-guard";
import { SCHOOL_LEVELS } from "@/lib/school";
import type { AuthFormState } from "@/lib/validation";

// İnternet kesilirse hata sayfası yerine formda mesaj göster (yazılanlar korunur, şifre hariç)
const guardedSignup = withNetworkGuard<AuthFormState, FormData>(signup, (message, data) => ({
  message,
  values: { name: textField(data, "name"), email: textField(data, "email"), grade: textField(data, "grade") },
}));

export function SignupForm() {
  const [state, action, pending] = useActionState(guardedSignup, undefined);
  const errors = state?.errors ?? {};
  const values = state?.values ?? {};

  return (
    // noValidate: tarayıcının İngilizce uyarıları yerine kendi Türkçe mesajlarımızı gösteriyoruz
    <form action={action} noValidate className="space-y-4">
      <FormMessage message={state?.message} />

      <Field id="name" label="Ad Soyad" error={errors.name}>
        <input
          id="name"
          name="name"
          type="text"
          autoComplete="name"
          defaultValue={values.name}
          aria-invalid={!!errors.name}
          aria-describedby={errors.name ? "name-error" : undefined}
          className={inputClass}
        />
      </Field>

      <Field id="email" label="E-posta" error={errors.email}>
        <input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          defaultValue={values.email}
          aria-invalid={!!errors.email}
          aria-describedby={errors.email ? "email-error" : undefined}
          className={inputClass}
        />
      </Field>

      <Field id="grade" label="Sınıf seviyesi" error={errors.grade}>
        <select
          // key: React formu sıfırlayınca <select> seçimi kaybolmasın diye,
          // sunucudan gelen değer değişince kutu yeniden oluşturulur
          key={values.grade ?? ""}
          id="grade"
          name="grade"
          defaultValue={values.grade ?? ""}
          aria-invalid={!!errors.grade}
          aria-describedby={errors.grade ? "grade-error" : undefined}
          className={inputClass}
        >
          <option value="" disabled>
            Seç...
          </option>
          {/* Sınıflar okul düzeyine göre gruplanır: İlkokul (1-4), Ortaokul (5-8), Lise (9-12) */}
          {SCHOOL_LEVELS.map((level) => (
            <optgroup key={level.id} label={level.label}>
              {level.grades.map((g) => (
                <option key={g} value={g}>
                  {g}. sınıf
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </Field>

      <Field id="password" label="Şifre" error={errors.password} hint="En az 8 karakter; en az bir harf ve bir rakam.">
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          aria-invalid={!!errors.password}
          aria-describedby={errors.password ? "password-error" : undefined}
          className={inputClass}
        />
      </Field>

      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? "Hesap oluşturuluyor..." : "Hesap oluştur"}
      </button>
    </form>
  );
}
