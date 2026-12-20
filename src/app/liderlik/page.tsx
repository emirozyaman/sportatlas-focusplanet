import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Starfield } from "@/components/starfield";
import { isDemoMode } from "@/lib/demo";
import { getLeaderboard, type LeaderboardEntry, type MyStanding } from "@/lib/leaderboard";
import { GRADES, LEADERBOARD_SIZE, parseGradeFilter } from "@/lib/leaderboard-rules";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Haftalık Liderlik | Focus Planet" };

const scoreFormat = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 });

const focusRing = "focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300";
const navLink = `inline-flex min-h-11 items-center text-sm text-slate-200 hover:text-white ${focusRing}`;

const MEDALS: Record<number, { icon: string; ring: string }> = {
  1: { icon: "🥇", ring: "border-amber-300/60 bg-amber-300/10" },
  2: { icon: "🥈", ring: "border-slate-200/50 bg-slate-200/10" },
  3: { icon: "🥉", ring: "border-orange-400/50 bg-orange-400/10" },
};

function FilterChips({ active }: { active: number | null }) {
  const items: { label: string; grade: number | null }[] = [
    { label: "Tümü", grade: null },
    ...GRADES.map((g) => ({ label: `${g}. sınıf`, grade: g })),
  ];
  return (
    <nav aria-label="Sınıf filtresi" className="flex flex-wrap gap-2">
      {items.map(({ label, grade }) => {
        const selected = grade === active;
        return (
          <Link
            key={label}
            href={grade === null ? "/liderlik" : `/liderlik?sinif=${grade}`}
            aria-current={selected ? "page" : undefined}
            className={`flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold transition-colors ${focusRing} ${
              selected
                ? "border-indigo-300 bg-indigo-500 text-white shadow-lg shadow-indigo-500/30"
                : "border-white/20 bg-white/5 text-slate-200 hover:bg-white/10"
            }`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

function MyCard({
  me,
  grade,
  viewerGrade,
  participants,
}: {
  me: MyStanding;
  grade: number | null;
  viewerGrade: number;
  participants: number;
}) {
  const scope = grade === null ? "tüm sınıflar içinde" : `${grade}. sınıflar içinde`;
  const box = "pf-card rounded-2xl border p-5 backdrop-blur-sm";

  if (me.status === "other_grade") {
    return (
      <section className={`${box} border-white/15 bg-white/5`} aria-labelledby="sira-baslik">
        <h2 id="sira-baslik" className="text-sm font-medium text-slate-200">
          Senin sıran
        </h2>
        <p className="mt-1 text-sm text-slate-100">
          Sen {viewerGrade}. sınıftasın, bu liste {grade}. sınıfları gösteriyor.
        </p>
        <Link href={`/liderlik?sinif=${viewerGrade}`} className={`mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-indigo-200 underline-offset-4 hover:underline ${focusRing}`}>
          {viewerGrade}. sınıf listesinde sıramı göster →
        </Link>
      </section>
    );
  }

  if (me.status === "no_points") {
    return (
      <section className={`${box} border-white/15 bg-white/5`} aria-labelledby="sira-baslik">
        <h2 id="sira-baslik" className="text-sm font-medium text-slate-200">
          Senin sıran
        </h2>
        <p className="mt-1 text-base font-semibold">Bu hafta henüz puanın yok</p>
        <p className="mt-1 text-sm text-slate-200">Bir çalışmayı bitirip testi çözdüğünde kubben puan getirir ve listeye girersin.</p>
        <Link
          href="/panel"
          className={`mt-4 flex min-h-12 items-center justify-center pf-btn rounded-xl bg-indigo-500 px-5 text-base font-semibold text-white shadow-lg shadow-indigo-500/30 transition-colors hover:bg-indigo-400 sm:inline-flex ${focusRing}`}
        >
          ▶ Çalışmaya başla
        </Link>
      </section>
    );
  }

  const medal = MEDALS[me.rank];
  return (
    <section
      className={`${box} ${medal ? medal.ring : "border-indigo-300/40 bg-indigo-500/15"}`}
      aria-labelledby="sira-baslik"
    >
      <h2 id="sira-baslik" className="text-sm font-medium text-slate-200">
        Senin sıran <span className="text-slate-300">({scope}, {participants} öğrenci)</span>
      </h2>
      <div className="mt-1 flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <p className="text-4xl font-bold tabular-nums">
          {medal && <span aria-hidden="true">{medal.icon} </span>}
          {me.rank}. <span className="text-xl font-semibold">sıra</span>
        </p>
        <p className="text-sm text-slate-100">
          <span className="font-semibold">{scoreFormat.format(me.score)} puan</span> · {me.domeCount} kubbe
        </p>
      </div>
      <p className="mt-2 text-sm text-slate-100">
        {me.pointsToNext === null
          ? "Zirvedesin, tebrikler! 🏆"
          : `Bir üst sıraya çıkmana ${scoreFormat.format(me.pointsToNext)} puan kaldı.`}
      </p>
    </section>
  );
}

function Row({ entry, grade }: { entry: LeaderboardEntry; grade: number | null }) {
  const medal = MEDALS[entry.rank];
  // Kendi satırın kendi gezegenine, diğerleri salt okunur gezegen sayfasına gider
  const href = entry.isMe ? "/gezegen" : `/gezegen/${entry.userId}${grade !== null ? `?sinif=${grade}` : ""}`;

  return (
    <li>
      <Link
        href={href}
        className={`pf-card-sm flex min-h-16 items-center gap-3 rounded-xl border px-3 py-2 transition-colors hover:bg-white/10 ${focusRing} ${
          entry.isMe ? "border-indigo-300/60 bg-indigo-500/20" : (medal?.ring ?? "border-white/10 bg-white/5")
        }`}
      >
        <span className="flex w-10 shrink-0 items-center justify-center text-center font-bold tabular-nums">
          {medal ? (
            <span className="text-2xl" aria-hidden="true">
              {medal.icon}
            </span>
          ) : (
            <span className="text-lg text-slate-200" aria-hidden="true">
              {entry.rank}.
            </span>
          )}
          <span className="sr-only">{entry.rank}. sıra</span>
        </span>

        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="truncate font-semibold">{entry.name}</span>
            {entry.isMe && (
              <span className="shrink-0 rounded-full bg-indigo-400/30 px-2 py-0.5 text-[11px] font-semibold text-indigo-100">Sen</span>
            )}
          </span>
          <span className="block text-xs text-slate-300">
            {entry.grade}. sınıf · {entry.domeCount} kubbe
          </span>
        </span>

        <span className="shrink-0 text-right">
          <span className="block text-lg font-bold tabular-nums">{scoreFormat.format(entry.score)}</span>
          <span className="block text-[11px] text-slate-300">puan</span>
        </span>
        <span className="shrink-0 text-slate-400" aria-hidden="true">
          ›
        </span>
      </Link>
    </li>
  );
}

async function LeaderboardContent({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const user = await requireUser();
  const query = await searchParams;
  const grade = parseGradeFilter(query.sinif);
  const board = await getLeaderboard(user, grade);

  return (
    <>
      <header className="mb-5">
        <h1 className="text-2xl font-bold sm:text-3xl">🏆 Haftalık liderlik</h1>
        <p className="mt-1 text-sm text-slate-200">
          Bu hafta: <span className="font-semibold text-white">{board.week.label}</span> ·{" "}
          {board.week.daysLeft === 1 ? "Son gün! Hafta bu gece 00:00'da biter." : `${board.week.daysLeft} gün kaldı`}
        </p>
      </header>

      <div className="space-y-4">
        <FilterChips active={grade} />
        <MyCard me={board.me} grade={grade} viewerGrade={user.grade} participants={board.participants} />

        {board.entries.length === 0 ? (
          <section className="pf-card rounded-2xl border border-white/15 bg-white/5 p-8 text-center backdrop-blur-sm" aria-labelledby="bos-baslik">
            <div className="text-5xl" aria-hidden="true">
              🪐
            </div>
            <h2 id="bos-baslik" className="mt-3 text-lg font-bold">
              {grade === null ? "Bu hafta henüz kimse puan kazanmadı" : `Bu hafta ${grade}. sınıflardan kimse puan kazanmadı`}
            </h2>
            <p className="mt-1 text-sm text-slate-200">İlk kubbeyi kazanan listenin başına geçer. Bu sıra senin olabilir!</p>
          </section>
        ) : (
          <section aria-labelledby="liste-baslik">
            <h2 id="liste-baslik" className="mb-2 text-sm font-medium text-slate-200">
              {board.participants > LEADERBOARD_SIZE
                ? `İlk ${LEADERBOARD_SIZE} öğrenci (toplam ${board.participants})`
                : `${board.participants} öğrenci`}
            </h2>
            <ol className="space-y-2">
              {board.entries.map((entry) => (
                <Row key={entry.userId} entry={entry} grade={grade} />
              ))}
              {board.myEntry && (
                <>
                  <li aria-hidden="true" className="py-1 text-center text-slate-400">
                    ⋯
                  </li>
                  <Row entry={board.myEntry} grade={grade} />
                </>
              )}
            </ol>
            <p className="mt-3 text-xs text-slate-300">Bir öğrenciye dokun, gezegenini gör.</p>
          </section>
        )}

        <aside className="pf-card-sm space-y-1 rounded-xl border border-white/10 bg-white/5 p-4 text-xs text-slate-300">
          <p>Puan, bu hafta kazandığın kubbelerin puanlarının toplamıdır. Eşit puan, aynı sırayı alır.</p>
          <p>Hafta her Pazartesi 00:00&apos;da (Türkiye saati) sıfırlanır. Listede sadece adın ve soyadının ilk harfi görünür.</p>
          {isDemoMode() && (
            <p className="text-amber-200">🧪 Jüri test modu açık: &quot;+10 dk ekle&quot; aracı puanları yükseltebilir. Gerçek uygulamada bu araç yoktur.</p>
          )}
        </aside>
      </div>
    </>
  );
}

function BoardSkeleton() {
  return (
    <div role="status" className="space-y-3" aria-label="Liderlik tablosu yükleniyor">
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="h-16 animate-pulse rounded-xl bg-white/5 motion-reduce:animate-none" />
      ))}
    </div>
  );
}

export default function LeaderboardPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  return (
    <main className="relative min-h-screen overflow-hidden text-white">
      <Starfield />
      <div className="relative mx-auto w-full max-w-2xl px-4 py-6">
        <nav className="mb-2 flex items-center justify-between gap-3" aria-label="Sayfa gezintisi">
          <Link href="/panel" className={navLink}>
            ← Panele dön
          </Link>
          <Link href="/gezegen" className={navLink}>
            🪐 Gezegenim
          </Link>
        </nav>
        <Suspense fallback={<BoardSkeleton />}>
          <LeaderboardContent searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
