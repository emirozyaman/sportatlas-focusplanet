"use client";

import { useSyncExternalStore } from "react";

// İnternet kesilince ekranın üstünde uyarı gösterir; bağlantı gelince kendiliğinden kaybolur.
function subscribe(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

export function OfflineBanner() {
  // Sunucuda (ilk çizimde) "çevrimiçi" varsayılır, böylece sayfa uyumsuzluğu oluşmaz
  const online = useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );

  if (online) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-0 top-0 z-50 bg-amber-400 px-4 py-2 text-center text-sm font-semibold text-slate-900"
    >
      İnternet bağlantın kesildi. Bağlantı gelene kadar işlem yapamazsın; yazdıkların silinmez.
    </div>
  );
}
