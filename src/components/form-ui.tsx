import type { ReactNode } from "react";

// Form parçaları (sunucu kodu içermez, tarayıcıdaki formlar da kullanabilir)

// Etiket + alan + hata mesajı. Metin alanları 16px olduğu için iPhone'da yakınlaşma olmaz.
export function Field({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-zinc-200">
        {label}
      </label>
      {children}
      {hint && !error && <p className="mt-1.5 text-xs text-zinc-400">{hint}</p>}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}

// Giriş alanı (siyah-altın tema): nötr koyu gri zemin, altın odak halkası
export const inputClass =
  "pf-input block min-h-12 w-full rounded-xl border border-white/15 bg-zinc-900 px-4 text-base text-white placeholder:text-zinc-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/40 aria-[invalid=true]:border-red-400";

// Gönder düğmesi (siyah-altın tema): altın sarısı zemin, koyu yazı
export const buttonClass =
  "min-h-12 w-full pf-btn rounded-xl bg-amber-400 px-4 text-base font-bold text-zinc-950 transition-colors hover:bg-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-200 disabled:cursor-not-allowed disabled:opacity-60";

export function FormMessage({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="pf-card-sm rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
      {message}
    </p>
  );
}
