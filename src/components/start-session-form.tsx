"use client";

import { useActionState } from "react";
import { startSession } from "@/app/actions/study";
import { buttonClass, Field, FormMessage, inputClass } from "@/components/form-ui";
import { textField, withNetworkGuard } from "@/lib/network-guard";
import { MIN_DOME_MINUTES, type StartFormState } from "@/lib/study-rules";
import { SUBJECTS } from "@/lib/subjects";

// İnternet kesilirse hata sayfası yerine formda mesaj göster (ders ve konu korunur)
const guardedStart = withNetworkGuard<StartFormState, FormData>(startSession, (message, data) => ({
  message,
  values: { subject: textField(data, "subject"), topic: textField(data, "topic") },
}));

export function StartSessionForm() {
  const [state, action, pending] = useActionState(guardedStart, undefined);
  const errors = state?.errors ?? {};
  const values = state?.values ?? {};

  return (
    <section className="pf-card rounded-2xl border border-white/10 bg-white/5 p-5 sm:p-6">
      <h2 className="text-lg font-semibold">Yeni çalışma başlat</h2>
      <p className="mt-1 text-sm text-slate-300">
        Dersini ve konunu seç, kronometreyi başlat. Kubbe için en az {MIN_DOME_MINUTES} dakika çalışmalısın.
      </p>

      <form action={action} noValidate className="mt-5 space-y-4">
        <FormMessage message={state?.message} />

        <Field id="subject" label="Ders" error={errors.subject}>
          <select
            // key: form sıfırlanınca seçim kaybolmasın diye (kayıt formundaki gibi)
            key={values.subject ?? ""}
            id="subject"
            name="subject"
            defaultValue={values.subject ?? ""}
            aria-invalid={!!errors.subject}
            aria-describedby={errors.subject ? "subject-error" : undefined}
            className={inputClass}
          >
            <option value="" disabled>
              Ders seç...
            </option>
            {SUBJECTS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </Field>

        <Field id="topic" label="Konu" error={errors.topic} hint="Serbest yaz. Örnek: Üslü Sayılar, Newton'un Hareket Yasaları">
          <input
            id="topic"
            name="topic"
            type="text"
            maxLength={100}
            autoComplete="off"
            defaultValue={values.topic}
            aria-invalid={!!errors.topic}
            aria-describedby={errors.topic ? "topic-error" : undefined}
            className={inputClass}
          />
        </Field>

        <button type="submit" disabled={pending} className={buttonClass}>
          {pending ? "Başlatılıyor..." : "▶ Başlat"}
        </button>
      </form>
    </section>
  );
}
