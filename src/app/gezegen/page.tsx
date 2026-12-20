import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Planet } from "@/components/planet";
import { PlanetCustomizer } from "@/components/planet-customizer";
import { Starfield } from "@/components/starfield";
import { DOME_RADIUS, LARGE_FROM_SCORE, MEDIUM_FROM_SCORE, type DomeSize } from "@/lib/dome-rules";
import { getPlanet } from "@/lib/planet";
import { MIN_DOME_MINUTES } from "@/lib/study-rules";
import { requireUser } from "@/lib/session";
import { subjectsForGrade, subjectStyle } from "@/lib/subjects";

export const metadata: Metadata = { title: "Gezegenim | Focus Planet" };

const scoreFormat = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 });

const primaryButton =
  "flex min-h-12 w-full items-center justify-center pf-btn rounded-xl bg-amber-500 px-5 text-base font-semibold text-zinc-950 shadow-lg shadow-amber-500/30 transition-colors hover:bg-amber-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-200 sm:w-auto";

function SizeLegendItem({ size, label, hint }: { size: DomeSize; label: string; hint: string }) {
  // Uydu yarıçaplarıyla orantılı küçük daireler
  const diameter = DOME_RADIUS[size] * 4;
  return (
    <li className="flex items-center gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center" aria-hidden="true">
        <span
          className="rounded-full border border-white/50 bg-gradient-to-br from-white/60 to-amber-400/60"
          style={{ width: diameter, height: diameter }}
        />
      </span>
      <span className="text-sm">
        <span className="font-semibold">{label}</span> <span className="text-zinc-300">{hint}</span>
      </span>
    </li>
  );
}

async function PlanetContent({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const user = await requireUser();
  const [planet, query] = await Promise.all([getPlanet(user.id), searchParams]);

  // ?yeni=<uydu id>: az önce kazanılan uydu animasyonla belirir (sadece kendi uyduların geçerli)
  const requested = query.yeni;
  const newDomeId = typeof requested === "string" && planet.domes.some((d) => d.id === requested) ? requested : undefined;
  const empty = planet.domes.length === 0;
  // Rehberde öğrencinin sınıfındaki dersler + (sınıf değiştiyse) eski uydulardaki dersler görünür
  const legendSubjects = [...new Set<string>([...subjectsForGrade(user.grade), ...planet.domes.map((d) => d.subject)])];

  return (
    <>
      <header className="text-center">
        <p className="text-sm font-medium text-amber-200">{user.name}</p>
        <h1 className="text-3xl font-bold sm:text-4xl">Gezegenim</h1>
        {!empty && (
          <p className="mt-2 text-sm text-zinc-200">
            <span className="font-semibold text-white">{planet.domes.length} uydu</span> ·{" "}
            <span className="font-semibold text-white">{scoreFormat.format(planet.totalScore)} puan</span>
            <span className="mt-1 block text-xs text-zinc-300">
              {planet.bySize.SMALL} küçük · {planet.bySize.MEDIUM} orta · {planet.bySize.LARGE} büyük
            </span>
          </p>
        )}
      </header>

      <div className="mt-6">
        <Planet key={newDomeId ?? "gezegen"} domes={planet.domes} look={planet.look} newDomeId={newDomeId} interactive />
      </div>

      {empty ? (
        <section className="pf-card mx-auto mt-6 max-w-md rounded-2xl border border-white/15 bg-white/5 p-5 text-center backdrop-blur-sm sm:p-6" aria-labelledby="bos-baslik">
          <h2 id="bos-baslik" className="text-xl font-bold">
            Gezegenin henüz boş
          </h2>
          <p className="mt-2 text-sm text-zinc-200">
            Her uydu bir çalışmanın ödülü. İlk uydunu kazanmak için:
          </p>
          <ol className="mx-auto mt-4 max-w-xs space-y-2 text-left text-sm">
            <li className="flex gap-3">
              <span className="font-bold text-amber-300">1.</span> Ders ve konu seç, kronometreyi başlat.
            </li>
            <li className="flex gap-3">
              <span className="font-bold text-amber-300">2.</span> En az {MIN_DOME_MINUTES} dakika çalış.
            </li>
            <li className="flex gap-3">
              <span className="font-bold text-amber-300">3.</span> 10 soruluk testi çöz. Uydun gezegeninin yörüngesine yerleşsin!
            </li>
          </ol>
          <Link href="/panel" className={`${primaryButton} mt-5`}>
            ▶ İlk çalışmamı başlat
          </Link>
        </section>
      ) : (
        <div className="mt-6 flex justify-center">
          <Link href="/panel" className={primaryButton}>
            ▶ Yeni çalışma başlat
          </Link>
        </div>
      )}

      {/* Doku ve halka seçimi (puanla açılır) */}
      <PlanetCustomizer domes={planet.domes} look={planet.look} totalScore={planet.totalScore} />

      {/* Uydu boyutları ve ders renkleri: gezegeni okumak için küçük bir rehber */}
      <section className="pf-card mt-8 grid gap-6 rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm sm:grid-cols-2" aria-label="Rehber">
        <div>
          <h2 className="mb-3 text-sm font-semibold text-zinc-200">Uydu boyutu (puana göre)</h2>
          <ul className="space-y-1">
            <SizeLegendItem size="SMALL" label="Küçük" hint={`${MEDIUM_FROM_SCORE} puandan az`} />
            <SizeLegendItem size="MEDIUM" label="Orta" hint={`${MEDIUM_FROM_SCORE} - ${LARGE_FROM_SCORE} puan`} />
            <SizeLegendItem size="LARGE" label="Büyük" hint={`${LARGE_FROM_SCORE} puan ve üstü`} />
          </ul>
        </div>
        <div>
          <h2 className="mb-3 text-sm font-semibold text-zinc-200">Uydu rengi (derse göre)</h2>
          <ul className="grid grid-cols-1 gap-2 text-sm min-[420px]:grid-cols-2">
            {legendSubjects.map((subject) => {
              const { emoji, color } = subjectStyle(subject);
              return (
                <li key={subject} className="flex items-center gap-2">
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm"
                    style={{ background: `radial-gradient(circle at 35% 30%, #ffffffaa, ${color}dd 45%, ${color}88)` }}
                    aria-hidden="true"
                  >
                    {emoji}
                  </span>
                  {subject}
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </>
  );
}

function PlanetSkeleton() {
  return (
    <div role="status" className="flex flex-col items-center gap-4 py-16 text-center">
      <div className="h-56 w-56 animate-pulse rounded-full bg-gradient-to-br from-zinc-500/40 to-zinc-900/60 motion-reduce:animate-none" aria-hidden="true" />
      <p className="text-sm text-zinc-300">Gezegenin yükleniyor...</p>
    </div>
  );
}

export default function PlanetPage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  return (
    <main className="relative min-h-screen overflow-hidden text-white">
      <Starfield />
      <div className="relative mx-auto w-full max-w-2xl px-4 py-6">
        <nav className="mb-2 flex items-center justify-between gap-3" aria-label="Sayfa gezintisi">
          <Link href="/panel" className="inline-flex min-h-11 items-center text-sm text-zinc-200 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300">
            ← Panele dön
          </Link>
          <Link href="/liderlik" className="inline-flex min-h-11 items-center text-sm text-zinc-200 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300">
            🏆 Liderlik
          </Link>
        </nav>
        <Suspense fallback={<PlanetSkeleton />}>
          <PlanetContent searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
