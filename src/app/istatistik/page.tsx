import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { HistoryList } from "@/components/stats/history-list";
import { SubjectBreakdown } from "@/components/stats/subject-breakdown";
import { WeeklyChart } from "@/components/stats/weekly-chart";
import { requireUser } from "@/lib/session";
import { getStats } from "@/lib/stats";
import { formatMinutes } from "@/lib/stats-rules";
import { MIN_DOME_MINUTES } from "@/lib/study-rules";

export const metadata: Metadata = { title: "İstatistiklerim | Focus Planet" };

const scoreFormat = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 });

const navLink =
  "inline-flex min-h-11 items-center text-sm text-slate-300 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300";

function Tile({
  icon,
  label,
  value,
  hint,
  className = "",
}: {
  icon: string;
  label: string;
  value: string;
  hint?: string;
  className?: string;
}) {
  return (
    <div className={`pf-card rounded-2xl border border-white/10 bg-white/5 p-4 ${className}`}>
      <p className="flex items-center gap-2 text-sm text-slate-300">
        <span aria-hidden="true">{icon}</span>
        {label}
      </p>
      <p className="mt-1 text-2xl font-bold tabular-nums sm:text-3xl">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-slate-400">{hint}</p>}
    </div>
  );
}

function StreakCard({ current, longest, studiedToday }: { current: number; longest: number; studiedToday: boolean }) {
  const active = current > 0;
  return (
    <section
      aria-labelledby="seri-baslik"
      className={`pf-card rounded-2xl border p-5 sm:p-6 ${
        active ? "border-orange-400/40 bg-gradient-to-br from-orange-500/20 via-rose-500/10 to-transparent" : "border-white/10 bg-white/5"
      }`}
    >
      <div className="flex items-center gap-4">
        <span className={`text-5xl ${active ? "" : "opacity-40 grayscale"}`} aria-hidden="true">
          🔥
        </span>
        <div className="min-w-0">
          <h2 id="seri-baslik" className="text-sm font-medium text-slate-200">
            Çalışma serin
          </h2>
          <p className="text-3xl font-bold tabular-nums sm:text-4xl">
            {current} <span className="text-xl font-semibold">gün</span>
          </p>
        </div>
      </div>

      <p className="mt-3 text-sm text-slate-100">
        {active
          ? studiedToday
            ? "Bugünkü çalışmanı yaptın, serin devam ediyor. Harika!"
            : "Serin devam ediyor ama bugün henüz çalışmadın. Kaybetmemek için bugün çalış!"
          : "Şu an aktif bir serin yok. Bugün çalışarak yeni bir seri başlat!"}
      </p>
      <p className="mt-2 text-xs text-slate-300">
        En uzun serin: <span className="font-semibold text-white">{longest} gün</span> · Seri için günde en az bir çalışma
        gerekir (en az {MIN_DOME_MINUTES} dk). Günler Türkiye saatine göre sayılır.
      </p>
    </section>
  );
}

async function StatsContent({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const user = await requireUser();
  const query = await searchParams;
  const rawPage = Array.isArray(query.sayfa) ? query.sayfa[0] : query.sayfa;
  const stats = await getStats(user.id, Number(rawPage));
  const { totals, streak, week, subjects, history } = stats;

  if (!stats.hasData) {
    return (
      <section className="pf-card rounded-2xl border border-white/10 bg-white/5 p-8 text-center" aria-labelledby="bos-baslik">
        <div className="text-5xl" aria-hidden="true">
          📊
        </div>
        <h2 id="bos-baslik" className="mt-3 text-xl font-bold">
          Henüz çalışma kaydın yok
        </h2>
        <p className="mx-auto mt-2 max-w-sm text-sm text-slate-300">
          İlk çalışmanı bitirdiğinde süren, serin ve derslere göre dağılımın burada görünecek.
        </p>
        <Link
          href="/panel"
          className="mt-5 inline-flex min-h-12 items-center justify-center pf-btn rounded-xl bg-indigo-500 px-6 text-base font-semibold text-white transition-colors hover:bg-indigo-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
        >
          ▶ İlk çalışmamı başlat
        </Link>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <StreakCard current={streak.current} longest={streak.longest} studiedToday={streak.studiedToday} />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Tile
          icon="⏱️"
          label="Toplam çalışma"
          value={formatMinutes(totals.minutes)}
          hint={`${totals.sessionCount} çalışma`}
          className="col-span-2 sm:col-span-1"
        />
        <Tile
          icon="🪐"
          label="Toplam kubbe"
          value={String(totals.domeCount)}
          hint={totals.domeCount > 0 ? `${scoreFormat.format(totals.totalScore)} puan` : "Henüz kubbe yok"}
        />
        <Tile
          icon="🎯"
          label="Ortalama doğruluk"
          value={totals.avgAccuracy === null ? "—" : `%${Math.round(totals.avgAccuracy * 100)}`}
          hint={totals.quizCount > 0 ? `${totals.quizCount} testten` : "Henüz test çözmedin"}
        />
      </div>

      <WeeklyChart days={week.days} total={week.total} average={week.average} />

      {subjects.length > 0 && <SubjectBreakdown subjects={subjects} />}

      <HistoryList items={history.items} page={history.page} pageCount={history.pageCount} total={history.total} />
    </div>
  );
}

function StatsSkeleton() {
  return (
    <div role="status" className="space-y-4" aria-label="İstatistikler yükleniyor">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-32 animate-pulse rounded-2xl bg-white/5 motion-reduce:animate-none" />
      ))}
    </div>
  );
}

export default function StatsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  return (
    <main className="min-h-screen bg-slate-950 px-4 py-6 text-white">
      <div className="mx-auto w-full max-w-2xl">
        <nav className="mb-2 flex items-center justify-between gap-3" aria-label="Sayfa gezintisi">
          <Link href="/panel" className={navLink}>
            ← Panele dön
          </Link>
          <Link href="/gezegen" className={navLink}>
            🪐 Gezegenim
          </Link>
        </nav>
        <h1 className="mb-5 text-2xl font-bold sm:text-3xl">İstatistiklerim</h1>
        <Suspense fallback={<StatsSkeleton />}>
          <StatsContent searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
