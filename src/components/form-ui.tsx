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
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-200">
        {label}
      </label>
      {children}
      {hint && !error && <p className="mt-1.5 text-xs text-slate-400">{hint}</p>}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}

export const inputClass =
  "pf-input block min-h-12 w-full rounded-xl border border-white/15 bg-slate-900 px-4 text-base text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/40 aria-[invalid=true]:border-red-400";

export const buttonClass =
  "min-h-12 w-full pf-btn rounded-xl bg-indigo-500 px-4 text-base font-semibold text-white transition-colors hover:bg-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-300 disabled:cursor-not-allowed disabled:opacity-60";

export function FormMessage({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="pf-card-sm rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
      {message}
    </p>
  );
}
