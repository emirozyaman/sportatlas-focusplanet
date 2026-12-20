import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { logout } from "@/app/actions/auth";
import { ActiveSession } from "@/components/active-session";
import { Planet } from "@/components/planet";
import { Starfield } from "@/components/starfield";
import { StartSessionForm } from "@/components/start-session-form";
import { DEMO_BONUS_MINUTES, isDemoMode } from "@/lib/demo";
import { DOME_SIZE_LABELS, isDomeSize } from "@/lib/dome-rules";
import { getPlanet } from "@/lib/planet";
import { requireUser } from "@/lib/session";
import { getStudyData, type RecentSession } from "@/lib/study";
import { MAX_COUNTED_MINUTES, MIN_DOME_MINUTES } from "@/lib/study-rules";

export const metadata: Metadata = { title: "Panelim | Focus Planet" };

const dateFormat = new Intl.DateTimeFormat("tr-TR", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/Istanbul",
});

const scoreFormat = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 });

const STATUS_LABELS: Record<string, { text: string; className: string }> = {
  AWAITING_QUIZ: { text: "Test bekliyor", className: "bg-amber-500/15 text-amber-200" },
  TOO_SHORT: { text: `${MIN_DOME_MINUTES} dk'dan kısa, kubbe yok`, className: "bg-slate-500/20 text-slate-300" },
  COMPLETED: { text: "Tamamlandı", className: "bg-emerald-500/15 text-emerald-200" },
  CANCELLED: { text: "İptal", className: "bg-slate-500/20 text-slate-300" },
};

function SessionRow({ s }: { s: RecentSession }) {
  const status = STATUS_LABELS[s.status] ?? { text: s.status, className: "bg-slate-500/20 text-slate-300" };
  const rawMinutes = s.endedAt ? Math.floor((s.endedAt.getTime() - s.startedAt.getTime()) / 60000) : null;
  const wasCapped = rawMinutes !== null && rawMinutes > MAX_COUNTED_MINUTES;

  return (
    <li className="pf-card-sm rounded-xl border border-white/10 bg-white/5 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-medium">{s.topic}</p>
          <p className="text-sm text-slate-400">
            {s.subject} · {dateFormat.format(s.startedAt)}
          </p>
        </div>
        <p className="shrink-0 text-right text-lg font-semibold tabular-nums">{s.durationMinutes ?? 0} dk</p>
      </div>
      <p className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-medium ${status.className}`}>{status.text}</p>
      {wasCapped && (
        <p className="mt-2 text-xs text-slate-400">
          {rawMinutes} dakika çalıştın ama en fazla {MAX_COUNTED_MINUTES} dakika sayılır.
        </p>
      )}
      {s.status === "AWAITING_QUIZ" && (
        <Link
          href={`/test/${s.id}`}
          className="mt-3 flex min-h-11 items-center justify-center pf-btn rounded-xl bg-indigo-500 px-4 text-sm font-semibold text-white transition-colors hover:bg-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-300"
        >
          Soruları aç →
        </Link>
      )}
      {s.status === "COMPLETED" && (
        <div className="mt-3 flex items-center justify-between gap-3">
          <p className="text-sm text-slate-200">
            {s.dome ? (
              <>
                <span className="font-semibold">{scoreFormat.format(s.dome.score)} puan</span>
                {isDomeSize(s.dome.size) && <> · {DOME_SIZE_LABELS[s.dome.size]} kubbe</>}
              </>
            ) : null}
          </p>
          <Link
            href={`/test/${s.id}`}
            className="flex min-h-11 items-center pf-btn pf-btn-ghost rounded-xl border border-white/20 px-4 text-sm font-medium text-slate-200 hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-indigo-300"
          >
            Sonucu gör
          </Link>
        </div>
      )}
    </li>
  );
}

// Oturumu okuyan kısım <Suspense> içinde olmalı (Next.js kuralı)
async function Dashboard() {
  // Giriş yoksa (veya oturum süresi dolduysa) /giris'e yönlendirir
  const user = await requireUser();
  const [{ active, serverNow, recent }, planet] = await Promise.all([getStudyData(user.id), getPlanet(user.id)]);

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <header className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm text-slate-400">{user.grade}. sınıf</p>
          <h1 className="truncate text-2xl font-bold sm:text-3xl">Merhaba, {user.name} 👋</h1>
        </div>
        <form action={logout}>
          <button
            type="submit"
            className="min-h-11 shrink-0 pf-btn pf-btn-ghost rounded-xl border border-white/20 px-4 text-sm font-medium text-slate-200 transition-colors hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-indigo-300"
          >
            Çıkış yap
          </button>
        </form>
      </header>

      {/* Telefonda üç düğme yan yana sığsın diye emoji üstte, yazı altta; geniş ekranda yan yana */}
      <nav aria-label="Sayfalar" className="grid grid-cols-3 gap-2 sm:gap-3">
        {[
          { href: "/gezegen", icon: "🪐", label: "Gezegenim" },
          { href: "/istatistik", icon: "📊", label: "İstatistik" },
          { href: "/liderlik", icon: "🏆", label: "Liderlik" },
        ].map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="flex min-h-14 flex-col items-center justify-center gap-0.5 pf-btn pf-btn-ghost rounded-xl border border-white/15 bg-white/5 px-2 text-sm font-semibold transition-colors hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 sm:min-h-12 sm:flex-row sm:gap-2"
          >
            <span aria-hidden="true">{item.icon}</span> {item.label}
          </Link>
        ))}
      </nav>

      {active ? (
        <ActiveSession
          session={active}
          serverNow={serverNow}
          demoBonusMinutes={isDemoMode() ? DEMO_BONUS_MINUTES : undefined}
        />
      ) : (
        <StartSessionForm />
      )}

      {recent.length > 0 && (
        <section>
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <h2 className="text-lg font-semibold">Son çalışmaların</h2>
            <Link
              href="/istatistik#gecmis"
              // min-h-11 / px-2 / -mx-2: parmakla kolay dokunulsun (en az 44 px), görünüm aynı kalsın
              className="-mx-2 inline-flex min-h-11 items-center px-2 text-sm text-indigo-200 underline-offset-4 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
            >
              Tümünü gör →
            </Link>
          </div>
          <ul className="space-y-3">
            {recent.map((s) => (
              <SessionRow key={s.id} s={s} />
            ))}
          </ul>
        </section>
      )}

      <section className="pf-card rounded-2xl border border-white/10 bg-white/5 p-5 sm:p-6" aria-labelledby="gezegen-baslik">
        <h2 id="gezegen-baslik" className="text-center text-lg font-semibold">
          Gezegenim
        </h2>
        {/* Küçük önizleme: tıklayınca tam ekran gezegene gider */}
        <Link
          href="/gezegen"
          aria-label="Gezegenimi tam ekranda aç"
          className="relative mt-4 block overflow-hidden rounded-2xl py-5 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
        >
          <Starfield />
          <div className="relative mx-auto w-full max-w-xs">
            <Planet domes={planet.domes} />
          </div>
        </Link>
        {planet.domes.length === 0 ? (
          <p className="mt-4 text-center text-sm text-slate-300">
            Gezegenin henüz boş. En az {MIN_DOME_MINUTES} dakika çalış ve testi çöz, ilk kubbeni kazan!
          </p>
        ) : (
          <p className="mt-4 text-center text-sm text-slate-300">
            <span className="font-semibold text-white">{planet.domes.length} kubbe</span> ·{" "}
            <span className="font-semibold text-white">{scoreFormat.format(planet.totalScore)} puan</span>
          </p>
        )}
        <Link
          href="/gezegen"
          className="mt-4 flex min-h-12 items-center justify-center pf-btn rounded-xl bg-indigo-500 px-4 text-base font-semibold text-white transition-colors hover:bg-indigo-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
        >
          {planet.domes.length === 0 ? "🪐 Gezegenime bak" : "🪐 Gezegenimi aç"}
        </Link>
      </section>
    </div>
  );
}

export default function PanelPage() {
  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-white">
      <Suspense fallback={<p className="text-center text-slate-300">Yükleniyor...</p>}>
        <Dashboard />
      </Suspense>
    </main>
  );
}
