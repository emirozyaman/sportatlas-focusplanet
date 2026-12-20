"use client";

import Link from "next/link";
import { useId, useState, type CSSProperties, type KeyboardEvent, type MouseEvent } from "react";
import { DOME_RADIUS, DOME_SIZE_LABELS } from "@/lib/dome-rules";
import type { PlanetDome } from "@/lib/planet";
import { subjectStyle } from "@/lib/subjects";

const scoreFormat = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 });

// Gezegen yüzeyindeki kraterler (sabit, süs amaçlı)
const CRATERS = [
  { x: 27, y: 66, r: 5 },
  { x: 71, y: 27, r: 4 },
  { x: 17, y: 41, r: 3 },
  { x: 81, y: 70, r: 6 },
  { x: 58, y: 87, r: 3 },
  { x: 41, y: 16, r: 3.5 },
  { x: 86, y: 46, r: 2.5 },
];

// Boş gezegende "kubbe yerleri": ortadaki yanıp söner, diğerleri sönük
const GHOST_MAIN = { x: 50, y: 50, r: 9 };
const GHOSTS = [
  { x: 27, y: 36, r: 6.5 },
  { x: 73, y: 36, r: 4.5 },
  { x: 70, y: 70, r: 6.5 },
  { x: 31, y: 70, r: 4.5 },
  { x: 50, y: 20, r: 4.5 },
];

// Yeni kubbeden saçılan parıltıların yönleri
const SPARKS = Array.from({ length: 8 }, (_, i) => (i / 8) * Math.PI * 2 + Math.PI / 8);

type Props = {
  domes: PlanetDome[];
  newDomeId?: string; // yeni kazanılan kubbe: pop animasyonu ve parıltılarla belirir
  interactive?: boolean; // true: kubbeler üzerine gelince/tıklayınca detay kartı çıkar
};

export function Planet({ domes, newDomeId, interactive = false }: Props) {
  const uid = useId().replace(/:/g, "");
  const [selectedId, setSelectedId] = useState<string | null>(
    newDomeId && domes.some((d) => d.id === newDomeId) ? newDomeId : null,
  );
  const [hoverId, setHoverId] = useState<string | null>(null);

  const empty = domes.length === 0;
  const activeId = hoverId ?? selectedId;
  const active = domes.find((d) => d.id === activeId) ?? null;
  const colors = [...new Set(domes.map((d) => subjectStyle(d.subject).color))];
  // Aşağıdaki kubbeler üstte çizilir (hafif derinlik hissi)
  const ordered = [...domes].sort((a, b) => a.y - b.y);

  const label = empty ? "Boş gezegen" : `Gezegenin, ${domes.length} kubbe var`;
  const id = (name: string) => `${uid}-${name}`;

  function toggle(domeId: string) {
    setSelectedId((current) => (current === domeId ? null : domeId));
  }

  function onDomeKey(e: KeyboardEvent<SVGGElement>, domeId: string) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      toggle(domeId);
    }
  }

  return (
    <div onKeyDown={interactive ? (e) => e.key === "Escape" && setSelectedId(null) : undefined}>
      <div className="relative mx-auto aspect-square w-full max-w-xl">
        <svg
          viewBox="-16 -16 132 132"
          className="h-full w-full overflow-visible"
          role={interactive ? "group" : "img"}
          aria-label={label}
          onClick={interactive ? () => setSelectedId(null) : undefined}
        >
          <defs>
            <radialGradient id={id("planet")} cx="0.34" cy="0.3" r="0.85">
              {empty ? (
                <>
                  <stop offset="0" stopColor="#7c88a3" />
                  <stop offset="0.3" stopColor="#4b5568" />
                  <stop offset="0.65" stopColor="#252d3f" />
                  <stop offset="1" stopColor="#111827" />
                </>
              ) : (
                <>
                  <stop offset="0" stopColor="#a5b4fc" />
                  <stop offset="0.25" stopColor="#6366f1" />
                  <stop offset="0.62" stopColor="#3730a3" />
                  <stop offset="1" stopColor="#1e1b4b" />
                </>
              )}
            </radialGradient>
            <radialGradient id={id("shade")} cx="0.3" cy="0.28" r="0.95">
              <stop offset="0.5" stopColor="#020014" stopOpacity="0" />
              <stop offset="1" stopColor="#020014" stopOpacity="0.7" />
            </radialGradient>
            <radialGradient id={id("halo")}>
              <stop offset="0.76" stopColor={empty ? "#64748b" : "#818cf8"} stopOpacity={empty ? 0.18 : 0.5} />
              <stop offset="1" stopColor={empty ? "#64748b" : "#818cf8"} stopOpacity="0" />
            </radialGradient>
            <clipPath id={id("clip")}>
              <circle cx="50" cy="50" r="50" />
            </clipPath>
            {colors.map((color) => (
              <radialGradient key={color} id={id(`dome-${color.slice(1)}`)} cx="0.35" cy="0.3" r="0.8">
                <stop offset="0" stopColor="#ffffff" stopOpacity="0.75" />
                <stop offset="0.35" stopColor={color} stopOpacity="0.95" />
                <stop offset="1" stopColor={color} stopOpacity="0.45" />
              </radialGradient>
            ))}
          </defs>

          {/* Atmosfer parıltısı */}
          <circle cx="50" cy="50" r="65" fill={`url(#${id("halo")})`} className="pf-halo" />

          {/* Gezegenin etrafında yörünge ve dönen küçük bir uydu */}
          <g className="pf-orbit" aria-hidden="true">
            <circle cx="50" cy="50" r="62" fill="none" stroke="#fff" strokeOpacity="0.07" strokeDasharray="1.2 2.4" strokeWidth="0.35" />
            <circle cx="50" cy="-12" r="2.4" fill={empty ? "#94a3b8" : "#e0e7ff"} />
            <circle cx="49.3" cy="-12.7" r="0.9" fill="#fff" opacity="0.7" />
          </g>

          {/* Gezegenin kendisi */}
          <circle cx="50" cy="50" r="50" fill={`url(#${id("planet")})`} />
          <g clipPath={`url(#${id("clip")})`} aria-hidden="true">
            <ellipse cx="50" cy="30" rx="75" ry="7" fill="#e0e7ff" opacity={empty ? 0.05 : 0.09} transform="rotate(-18 50 50)" />
            <ellipse cx="50" cy="62" rx="75" ry="5" fill="#e0e7ff" opacity={empty ? 0.04 : 0.07} transform="rotate(-18 50 50)" />
            <ellipse cx="50" cy="80" rx="75" ry="9" fill="#e0e7ff" opacity={empty ? 0.04 : 0.06} transform="rotate(-18 50 50)" />
            {CRATERS.map((c, i) => (
              <g key={i}>
                <circle cx={c.x} cy={c.y} r={c.r} fill="#0b0830" opacity={empty ? 0.35 : 0.22} />
                <circle cx={c.x - c.r * 0.12} cy={c.y - c.r * 0.12} r={c.r} fill="none" stroke="#fff" strokeOpacity="0.1" strokeWidth="0.5" />
              </g>
            ))}
            <circle cx="50" cy="50" r="50" fill={`url(#${id("shade")})`} />
          </g>
          <circle cx="50" cy="50" r="49.7" fill="none" stroke="#fff" strokeOpacity={empty ? 0.08 : 0.16} strokeWidth="0.7" />

          {/* Boş gezegen: kubbe yerleri ve "ilk kubben buraya" işareti */}
          {empty && (
            <g aria-hidden="true">
              {GHOSTS.map((g, i) => (
                <circle key={i} cx={g.x} cy={g.y} r={g.r} fill="none" stroke="#cbd5e1" strokeOpacity="0.28" strokeDasharray="1.6 1.6" strokeWidth="0.5" />
              ))}
              <g className="pf-ghost">
                <circle cx={GHOST_MAIN.x} cy={GHOST_MAIN.y} r={GHOST_MAIN.r} fill="#cbd5e1" fillOpacity="0.06" stroke="#e2e8f0" strokeDasharray="2 1.6" strokeWidth="0.7" />
                <path d="M50 45.5v9M45.5 50h9" stroke="#e2e8f0" strokeWidth="1.2" strokeLinecap="round" />
              </g>
            </g>
          )}

          {/* Kubbeler */}
          {ordered.map((d) => {
            const r = DOME_RADIUS[d.size];
            const { emoji, color } = subjectStyle(d.subject);
            const isNew = d.id === newDomeId;
            const isActive = d.id === activeId;
            const hitR = Math.max(r, 7.5);
            const delay = isNew ? 0.5 : 0;
            // Seçili/odaktaki kubbenin etrafındaki halka. Zıplama grubunun içinde: yeni kubbeyle birlikte belirir.
            const ring = interactive ? (
              <circle r={r + 1.8} fill="none" stroke="#fff" strokeWidth="0.7" strokeDasharray="2 1.4" className="pf-ring" />
            ) : null;
            const shape = (
              <g className={isNew ? "pf-pop" : undefined} style={isNew ? { animationDelay: `${delay}s` } : undefined}>
                <g className="pf-dome-body">
                  <circle cx={r * 0.14} cy={r * 0.24} r={r} fill="#04021a" opacity="0.38" />
                  <circle r={r} fill={`url(#${id(`dome-${color.slice(1)}`)})`} stroke={color} strokeWidth="0.45" />
                  {d.size !== "SMALL" && <circle r={r * 0.78} fill="none" stroke="#fff" strokeOpacity="0.3" strokeWidth="0.3" />}
                  {d.size === "LARGE" && <circle r={r * 0.56} fill="none" stroke="#fff" strokeOpacity="0.22" strokeWidth="0.3" />}
                  <ellipse cx={-r * 0.34} cy={-r * 0.4} rx={r * 0.3} ry={r * 0.17} fill="#fff" opacity="0.55" transform={`rotate(-35 ${-r * 0.34} ${-r * 0.4})`} />
                  <text
                    y={r * 0.06}
                    fontSize={r * 1.05}
                    textAnchor="middle"
                    dominantBaseline="central"
                    style={{ pointerEvents: "none", userSelect: "none" }}
                    aria-hidden="true"
                  >
                    {emoji}
                  </text>
                </g>
                {ring}
              </g>
            );

            const effects = isNew && (
              <g aria-hidden="true" style={{ pointerEvents: "none" }}>
                {[0.95, 1.45].map((t) => (
                  <circle key={t} r={r} fill="none" stroke={color} strokeWidth="0.8" className="pf-ripple" style={{ animationDelay: `${t}s` }} />
                ))}
                {SPARKS.map((a, i) => (
                  <circle
                    key={i}
                    r="0.8"
                    fill={i % 2 ? "#fde68a" : "#fff"}
                    className="pf-spark"
                    style={
                      {
                        animationDelay: `${0.75 + (i % 3) * 0.05}s`,
                        "--dx": `${Math.cos(a) * (r + 7)}px`,
                        "--dy": `${Math.sin(a) * (r + 7)}px`,
                      } as CSSProperties
                    }
                  />
                ))}
              </g>
            );

            if (!interactive) {
              return (
                <g key={d.id} transform={`translate(${d.x} ${d.y})`}>
                  {shape}
                  {effects}
                </g>
              );
            }

            return (
              <g
                key={d.id}
                transform={`translate(${d.x} ${d.y})`}
                className="pf-dome"
                role="button"
                tabIndex={0}
                aria-pressed={selectedId === d.id}
                aria-label={`${d.subject}, ${d.topic}, ${DOME_SIZE_LABELS[d.size].toLowerCase()} kubbe, ${scoreFormat.format(d.score)} puan`}
                data-active={isActive}
                onClick={(e: MouseEvent) => {
                  e.stopPropagation();
                  toggle(d.id);
                }}
                onKeyDown={(e) => onDomeKey(e, d.id)}
                onPointerEnter={(e) => e.pointerType === "mouse" && setHoverId(d.id)}
                onPointerLeave={() => setHoverId(null)}
                onFocus={() => setHoverId(d.id)}
                onBlur={() => setHoverId(null)}
              >
                {/* Küçük kubbelere parmakla da dokunulabilsin diye görünmez geniş alan */}
                <circle r={hitR} fill="transparent" />
                {shape}
                {effects}
              </g>
            );
          })}
        </svg>

        {/* Detay balonu: kubbenin hemen yanında belirir. Üzerine gelince geçici, tıklayınca sabit kalır. */}
        {interactive && active && (
          <DomePopover
            key={active.id}
            dome={active}
            pinned={selectedId === active.id}
            isNew={active.id === newDomeId}
            onClose={() => setSelectedId(null)}
          />
        )}
      </div>

      {interactive && !empty && (
        <p className="mt-3 text-center text-sm text-slate-300">Bir kubbenin üzerine gel ya da dokun: ders, konu, süre ve doğruluk görünür.</p>
      )}
    </div>
  );
}

// Balon, gezegen karesine göre yüzde olarak konumlanır. Kubbe üst yarıdaysa altında, alt yarıdaysa üstünde açılır.
// Kenarlardan taşmaması için yatay konum sınırlanır.
function DomePopover({
  dome,
  pinned,
  isNew,
  onClose,
}: {
  dome: PlanetDome;
  pinned: boolean;
  isNew: boolean;
  onClose: () => void;
}) {
  const radiusPct = (DOME_RADIUS[dome.size] / 132) * 100;
  const px = ((dome.x + 16) / 132) * 100;
  const py = ((dome.y + 16) / 132) * 100;
  const below = dome.y < 52;
  const style: CSSProperties = {
    left: `clamp(8.6rem, ${px}%, calc(100% - 8.6rem))`,
    ...(below ? { top: `calc(${py}% + ${radiusPct + 1.5}%)` } : { bottom: `calc(${100 - py}% + ${radiusPct + 1.5}%)` }),
    // yeni kubbenin balonu, belirme animasyonu bittikten sonra açılır
    animationDelay: isNew ? "1.5s" : "0s",
  };

  return (
    <div
      role="status"
      style={style}
      // Sabit değilken fareyi engellemesin: altındaki diğer kubbelere de gelinebilsin
      className={`pf-fade absolute z-20 w-[17rem] ${pinned ? "" : "pointer-events-none"}`}
      onClick={(e) => e.stopPropagation()}
    >
      <DomeCard dome={dome} isNew={isNew} onClose={pinned ? onClose : undefined} />
    </div>
  );
}

// onClose verilirse kart "sabit" demektir: kapatma düğmesi ve inceleme bağlantısı görünür
function DomeCard({ dome, isNew, onClose }: { dome: PlanetDome; isNew: boolean; onClose?: () => void }) {
  const { emoji, color } = subjectStyle(dome.subject);
  const percent = Math.round(dome.accuracy * 100);

  return (
    <div
      className="pf-card relative rounded-2xl border p-3.5 shadow-2xl shadow-black/60 backdrop-blur-md"
      style={{ borderColor: `${color}aa`, backgroundColor: "#0b0a2af0", backgroundImage: `linear-gradient(${color}26, ${color}26)` }}
    >
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Kubbe detayını kapat"
          className="absolute right-1 top-1 flex h-11 w-11 items-center justify-center rounded-full text-lg text-slate-200 hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
        >
          ✕
        </button>
      )}
      <div className="flex items-start gap-3">
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xl"
          style={{ background: `radial-gradient(circle at 35% 30%, #ffffffaa, ${color}dd 40%, ${color}77)` }}
          aria-hidden="true"
        >
          {emoji}
        </span>
        <div className={`min-w-0 flex-1 ${onClose ? "pr-8" : ""}`}>
          <p className="text-xs text-slate-200">
            {dome.subject} · {DOME_SIZE_LABELS[dome.size]} kubbe
            {isNew && <span className="ml-2 rounded-full bg-amber-400/20 px-2 py-0.5 text-[11px] font-semibold text-amber-200">✨ Yeni</span>}
          </p>
          <p className="break-words text-base font-bold leading-snug">{dome.topic}</p>
        </div>
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
        <Stat label="Süre" value={`${dome.minutes} dk`} />
        <Stat label="Puan" value={scoreFormat.format(dome.score)} />
        <Stat label="Doğruluk" value={`%${percent} (${dome.correctCount}/${dome.total})`} />
        <Stat label="Tarih" value={dome.dateLabel} />
      </dl>

      {/* İnceleme bağlantısı sadece kubbenin sahibine görünür (başkasının gezegeninde sessionId yoktur) */}
      {onClose && dome.sessionId && (
        <Link
          href={`/test/${dome.sessionId}`}
          className="mt-3 inline-flex min-h-11 items-center text-sm font-medium text-indigo-200 underline-offset-4 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
        >
          Soruların incelemesini gör →
        </Link>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-slate-300">{label}</dt>
      <dd className="font-semibold tabular-nums">{value}</dd>
    </div>
  );
}
