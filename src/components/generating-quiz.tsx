// "Sorular hazırlanıyor..." yükleme ekranı: dönen bir gezegen ve nabız gibi atan yazı.
// Sadece CSS animasyonu kullanır (JavaScript gerekmez). "Hareketi azalt" ayarı açık olan
// kullanıcılarda dönme animasyonu kapanır.
export function GeneratingQuiz() {
  return (
    <div role="status" aria-live="polite" className="flex flex-col items-center gap-6 px-4 py-20 text-center">
      <div className="relative h-28 w-28" aria-hidden="true">
        <span className="absolute inset-0 rounded-full border-2 border-dashed border-amber-400/40" />
        <span className="absolute inset-0 animate-spin [animation-duration:2.5s] motion-reduce:animate-none">
          <span className="absolute -top-1.5 left-1/2 h-3.5 w-3.5 -tranzinc-x-1/2 rounded-full bg-amber-300 shadow-[0_0_12px_rgba(252,211,77,0.9)]" />
        </span>
        <span className="absolute inset-0 flex items-center justify-center text-5xl">🪐</span>
      </div>

      <div>
        <h2 className="animate-pulse text-2xl font-bold motion-reduce:animate-none">Sorular hazırlanıyor...</h2>
        <p className="mx-auto mt-2 max-w-sm text-sm text-zinc-300">
          Konuna ve sınıf seviyene uygun 10 soru hazırlanıyor. Yoğun saatlerde birkaç dakika sürebilir, sayfayı kapatma.
        </p>
      </div>
    </div>
  );
}
