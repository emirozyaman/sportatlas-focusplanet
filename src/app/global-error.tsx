"use client";

// Ana düzenin (layout) kendisi bozulursa son çare sayfası. Kendi <html> ve <body> etiketlerini taşımak zorundadır
// ve uygulamanın CSS dosyası burada yüklenmez; bu yüzden stiller satır içi yazıldı.
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="tr">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "16px",
          padding: "24px",
          textAlign: "center",
          background: "linear-gradient(160deg, #231a06 0%, #0d0b05 45%, #000000 100%)",
          color: "#fff",
          // Bu sayfa ana düzenin (layout) dışında çalışır; yuvarlak sistem yazı tipi kullanılır
          fontFamily: 'ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif',
        }}
      >
        <title>Bir sorun çıktı | Focus Planet</title>
        <div style={{ fontSize: 56 }} aria-hidden="true">
          🛰️
        </div>
        <h1 style={{ margin: 0, fontSize: 26 }}>Bir sorun çıktı</h1>
        <p style={{ margin: 0, maxWidth: 420, color: "#d4d4d8" }}>
          Beklenmedik bir hata oluştu. Sayfayı yenilemeyi dene. Çalışmaların kaybolmadı.
        </p>
        <button
          type="button"
          onClick={() => retry()}
          style={{
            minHeight: 48,
            padding: "0 24px",
            border: 0,
            borderRadius: 12,
            background: "#fbbf24",
            color: "#09090b",
            fontSize: 16,
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          Tekrar dene
        </button>
      </body>
    </html>
  );
}
