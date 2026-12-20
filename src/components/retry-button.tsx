"use client";

import { useState } from "react";

// Sayfayı baştan yükler: yükleme animasyonu tekrar görünür ve sorular yeniden denenir.
export function RetryButton() {
  const [busy, setBusy] = useState(false);

  return (
    <button
      type="button"
      disabled={busy}
      onClick={() => {
        setBusy(true);
        window.location.reload();
      }}
      className="min-h-12 w-full pf-btn rounded-xl bg-amber-500 px-4 text-base font-semibold text-zinc-950 transition-colors hover:bg-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-300 disabled:opacity-60"
    >
      {busy ? "Deneniyor..." : "Tekrar dene"}
    </button>
  );
}
