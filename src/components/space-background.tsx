import Image from "next/image";
// Statik import: Next.js resmin boyutunu bilir ve yüklenirken bulanık önizleme gösterir.
// Resmi değiştirmek için public/auth-bg.jpg dosyasını değiştirmek yeterli.
import background from "../../public/auth-bg.jpg";

// Ana sayfa, giriş ve kayıt ekranlarının ortak arka planı.
// Kullanıldığı kutu "relative isolate overflow-hidden" sınıflarına sahip olmalı:
// "isolate" sayesinde -z-10 katmanları kutunun içinde kalır, sayfanın arkasına kaçmaz.
export function SpaceBackground() {
  return (
    <>
      {/* Resim ekranı tamamen kaplar, taşan kısmı kırpılır (mobilde ortası görünür) */}
      <Image
        src={background}
        alt=""
        fill
        sizes="100vw"
        placeholder="blur"
        loading="eager"
        fetchPriority="high"
        className="-z-10 object-cover"
      />
      {/* Resmin üstünde hafif koyu katman: yazılar her ekranda okunabilir kalsın */}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-slate-950/40" />
    </>
  );
}
