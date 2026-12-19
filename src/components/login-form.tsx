"use client";

import { useActionState } from "react";
import { login } from "@/app/actions/auth";
import { buttonClass, Field, FormMessage, inputClass } from "@/components/form-ui";
import { textField, withNetworkGuard } from "@/lib/network-guard";
import type { AuthFormState } from "@/lib/validation";

// İnternet kesilirse hata sayfası yerine formda mesaj göster (e-posta korunur, şifre hiç saklanmaz)
const guardedLogin = withNetworkGuard<AuthFormState, FormData>(login, (message, data) => ({
  message,
  values: { email: textField(data, "email") },
}));

export function LoginForm() {
  const [state, action, pending] = useActionState(guardedLogin, undefined);
  const errors = state?.errors ?? {};
  const values = state?.values ?? {};

  return (
    <form action={action} noValidate className="space-y-4">
      <FormMessage message={state?.message} />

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

      <Field id="password" label="Şifre" error={errors.password}>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          aria-invalid={!!errors.password}
          aria-describedby={errors.password ? "password-error" : undefined}
          className={inputClass}
        />
      </Field>

      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? "Giriş yapılıyor..." : "Giriş yap"}
      </button>
    </form>
  );
}
