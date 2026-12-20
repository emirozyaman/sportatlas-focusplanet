import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { Planet } from "@/components/planet";
import { Starfield } from "@/components/starfield";
import { getPublicPlanet } from "@/lib/leaderboard";
import { parseGradeFilter } from "@/lib/leaderboard-rules";
import { requireUser } from "@/lib/session";

// Sayfa başlığına öğrencinin adı konmaz: başlık sabit kalır
export const metadata: Metadata = { title: "Öğrencinin Gezegeni | Focus Planet" };

const scoreFormat = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 });
const focusRing = "focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300";
const navLink = `inline-flex min-h-11 items-center text-sm text-slate-200 hover:text-white ${focusRing}`;

type Params = Promise<{ ogrenciId: string }>;
type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

async function OtherPlanetContent({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const viewer = await requireUser();
  const [{ ogrenciId }, query] = await Promise.all([params, searchParams]);

  // Kendi kimliğinle gelirsen salt okunur değil, kendi (tam yetkili) gezegenine gidersin
  if (ogrenciId === viewer.id) redirect("/gezegen");

  const data = await getPublicPlanet(ogrenciId);
  if (!data) notFound();

  const { planet, week } = data;
  const empty = planet.domes.length === 0;
  const grade = parseGradeFilter(query.sinif);
  const backHref = grade !== null ? `/liderlik?sinif=${grade}` : "/liderlik";

  return (
    <>
      <Link href={backHref} className={`mb-2 ${navLink}`}>
        ← Liderliğe dön
      </Link>

      <header className="text-center">
        <p className="mx-auto inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-3 py-1 text-xs font-medium text-slate-200">
          <span aria-hidden="true">👀</span> Salt okunur: sadece bakabilirsin
        </p>
        <h1 className="mt-3 break-words text-3xl font-bold sm:text-4xl">{data.name}</h1>
        <p className="mt-1 text-sm text-indigo-200">{data.grade}. sınıf</p>

        {!empty && (
          <p className="mt-3 text-sm text-slate-200">
            <span className="font-semibold text-white">{planet.domes.length} kubbe</span> ·{" "}
            <span className="font-semibold text-white">{scoreFormat.format(planet.totalScore)} puan</span>
            <span className="mt-1 block text-xs text-slate-300">
              {planet.bySize.SMALL} küçük · {planet.bySize.MEDIUM} orta · {planet.bySize.LARGE} büyük
            </span>
          </p>
        )}

        <p className="pf-card-sm mx-auto mt-3 max-w-sm rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-100">
          {week.rank !== null ? (
            <>
              Bu hafta ({week.label}): <span className="font-semibold text-white">{week.rank}. sıra</span> ·{" "}
              <span className="font-semibold text-white">{scoreFormat.format(week.score)} puan</span>
            </>
          ) : (
            <>Bu hafta ({week.label}) henüz puan kazanmadı.</>
          )}
        </p>
      </header>

      <div className="mt-6">
        <Planet domes={planet.domes} interactive />
      </div>

      {empty && (
        <p className="pf-card mx-auto mt-6 max-w-sm rounded-2xl border border-white/15 bg-white/5 p-5 text-center text-sm text-slate-200">
          Bu öğrencinin gezegeni henüz boş.
        </p>
      )}

      <div className="mt-8 flex flex-col items-stretch gap-3 sm:flex-row sm:justify-center">
        <Link
          href={backHref}
          className={`flex min-h-12 items-center justify-center pf-btn rounded-xl bg-indigo-500 px-5 text-base font-semibold text-white shadow-lg shadow-indigo-500/30 transition-colors hover:bg-indigo-400 ${focusRing}`}
        >
          🏆 Liderlik tablosuna dön
        </Link>
        <Link
          href="/gezegen"
          className={`flex min-h-12 items-center justify-center pf-btn pf-btn-ghost rounded-xl border border-white/20 px-5 text-base font-semibold text-slate-100 transition-colors hover:bg-white/10 ${focusRing}`}
        >
          🪐 Kendi gezegenim
        </Link>
      </div>
    </>
  );
}

function PlanetSkeleton() {
  return (
    <div role="status" className="flex flex-col items-center gap-4 py-16 text-center">
      <div className="h-56 w-56 animate-pulse rounded-full bg-gradient-to-br from-slate-500/40 to-slate-900/60 motion-reduce:animate-none" aria-hidden="true" />
      <p className="text-sm text-slate-300">Gezegen yükleniyor...</p>
    </div>
  );
}

export default function OtherPlanetPage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  return (
    <main className="relative min-h-screen overflow-hidden text-white">
      <Starfield />
      <div className="relative mx-auto w-full max-w-2xl px-4 py-6">
        <Suspense fallback={<PlanetSkeleton />}>
          <OtherPlanetContent params={params} searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
