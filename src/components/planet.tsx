"use client";

import Link from "next/link";
import { useId, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent } from "react";
import { DOME_RADIUS, DOME_SIZE_LABELS } from "@/lib/dome-rules";
import type { PlanetDome } from "@/lib/planet";
import { DEFAULT_LOOK, skinOf, type PlanetLook, type RingId } from "@/lib/planet-look";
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

// Yeni uydudan saçılan parıltıların yönleri
const SPARKS = Array.from({ length: 8 }, (_, i) => (i / 8) * Math.PI * 2 + Math.PI / 8);

// ---- Yörüngeler ----
// Kazanılan uydular gezegenin yüzeyine değil, etrafındaki yörüngelere yerleşir.
// Gezegen: merkez (50,50), yarıçap 50. İlk yörünge 66 birim uzakta, sonrakiler 18'er birim dışarıda.
// Uydular kazanılma sırasıyla içten dışa doldurulur; her yörüngenin bir kapasitesi vardır (6, 10, 14, ...).
// Bir yörüngedeki uydular eşit aralıklıdır. Dış yörüngeler daha yavaş döner.
const ORBIT_FIRST = 66;
const ORBIT_GAP = 18;
const orbitRadius = (k: number) => ORBIT_FIRST + ORBIT_GAP * k;
const orbitCapacity = (k: number) => 6 + 4 * k;
const orbitSeconds = (k: number) => 120 + 40 * k; // bir tam tur süresi
const SATELLITE_MARGIN = 11; // en dış yörüngenin dışında kalan boşluk (büyük uydu + halka)

type Satellite = { dome: PlanetDome; x: number; y: number };

// Uyduları (kazanılma sırasıyla gelir) yörüngelere dağıtır ve her birinin dönmeye başlamadan önceki konumunu verir
function layoutOrbits(domes: PlanetDome[]): Satellite[][] {
  const orbits: Satellite[][] = [];
  let rest = domes;
  for (let k = 0; rest.length > 0; k++) {
    const group = rest.slice(0, orbitCapacity(k));
    rest = rest.slice(group.length);
    const r = orbitRadius(k);
    const start = -Math.PI / 2 + k * 0.4; // her yörünge biraz kaydırılır: uydular üst üste hizalanmasın
    orbits.push(
      group.map((dome, i) => {
        const a = start + (i / group.length) * Math.PI * 2;
        // 3 ondalığa yuvarlanır: sunucu ve tarayıcı cos/sin sonucunun son basamağında ayrışabiliyor,
        // yuvarlamazsak sayfa yüklenirken React "hydration" uyuşmazlığı uyarısı verir.
        const round = (v: number) => Math.round(v * 1000) / 1000;
        return { dome, x: round(50 + r * Math.cos(a)), y: round(50 + r * Math.sin(a)) };
      }),
    );
  }
  return orbits;
}

// Detay kartının konumu: uydunun merkezi ve yarıçapı, gezegen kutusuna göre yüzde olarak
type Anchor = { x: number; y: number; r: number };

type Props = {
  domes: PlanetDome[];
  look?: PlanetLook; // seçilen doku ve halka (kişiselleştirme)
  newDomeId?: string; // yeni kazanılan uydu: pop animasyonu ve parıltılarla belirir
  interactive?: boolean; // true: uydular üzerine gelince/tıklayınca detay kartı çıkar
  alwaysColored?: boolean; // true: uydusu olmayan gezegen de gri değil, seçilen dokuyla çizilir (önizleme için)
};

export function Planet({ domes, look = DEFAULT_LOOK, newDomeId, interactive = false, alwaysColored = false }: Props) {
  const uid = useId().replace(/:/g, "");
  const [selectedId, setSelectedId] = useState<string | null>(
    newDomeId && domes.some((d) => d.id === newDomeId) ? newDomeId : null,
  );
  const [hoverId, setHoverId] = useState<string | null>(null);
  // Uyduların ekrandaki son ölçülen konumları (dönerken yerleri değiştiği için etkileşim anında ölçülür)
  const [anchors, setAnchors] = useState<Record<string, Anchor>>({});
  const boxRef = useRef<HTMLDivElement>(null);

  const empty = domes.length === 0;
  // Uydusu olmayan gezegen "henüz canlanmamış" gibi gri görünür
  const dim = empty && !alwaysColored;
  const skin = skinOf(look.skin);
  const activeId = hoverId ?? selectedId;
  const active = domes.find((d) => d.id === activeId) ?? null;
  const colors = [...new Set(domes.map((d) => subjectStyle(d.subject).color))];
  const orbits = layoutOrbits(domes);

  // Çizim alanı en dış yörüngeye göre büyür (boş gezegende de ilk yörünge görünür)
  const extent = orbitRadius(Math.max(orbits.length, 1) - 1) + SATELLITE_MARGIN;
  const viewBox = `${50 - extent} ${50 - extent} ${extent * 2} ${extent * 2}`;

  const label = empty ? "Boş gezegen" : `Gezegenin, ${domes.length} uydu var`;
  const id = (name: string) => `${uid}-${name}`;

  // Uydunun ekrandaki yerini gezegen kutusuna göre yüzde olarak ölçer
  function measure(domeId: string, el: Element) {
    const box = boxRef.current?.getBoundingClientRect();
    const hit = (el.querySelector(".pf-dome-hit") ?? el).getBoundingClientRect();
    if (!box || box.width === 0) return;
    const anchor: Anchor = {
      x: ((hit.left + hit.width / 2 - box.left) / box.width) * 100,
      y: ((hit.top + hit.height / 2 - box.top) / box.height) * 100,
      r: (hit.height / 2 / box.height) * 100,
    };
    setAnchors((current) => ({ ...current, [domeId]: anchor }));
  }

  // Ölçüm yoksa (ör. sayfa yeni uydu seçili açıldığında) uydunun dönmeye başlamadan önceki yeri kullanılır:
  // bir uydu seçiliyken dönüş durduğu için o an hâlâ başlangıç yerindedir.
  function anchorOf(domeId: string): Anchor | null {
    if (anchors[domeId]) return anchors[domeId];
    const s = orbits.flat().find((o) => o.dome.id === domeId);
    if (!s) return null;
    const toPct = (v: number) => ((v - (50 - extent)) / (extent * 2)) * 100;
    return { x: toPct(s.x), y: toPct(s.y), r: (DOME_RADIUS[s.dome.size] / (extent * 2)) * 100 };
  }

  function toggle(domeId: string) {
    setSelectedId((current) => (current === domeId ? null : domeId));
  }

  function onDomeKey(e: KeyboardEvent<SVGGElement>, domeId: string) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      measure(domeId, e.currentTarget);
      toggle(domeId);
    }
  }

  const activeAnchor = active ? anchorOf(active.id) : null;

  return (
    <div onKeyDown={interactive ? (e) => e.key === "Escape" && setSelectedId(null) : undefined}>
      <div ref={boxRef} className="relative mx-auto aspect-square w-full max-w-xl" data-paused={interactive && activeId !== null}>
        <svg
          viewBox={viewBox}
          className="h-full w-full overflow-visible"
          role={interactive ? "group" : "img"}
          aria-label={label}
          onClick={interactive ? () => setSelectedId(null) : undefined}
        >
          <defs>
            <radialGradient id={id("planet")} cx="0.34" cy="0.3" r="0.85">
              {dim ? (
                <>
                  <stop offset="0" stopColor="#8a8478" />
                  <stop offset="0.3" stopColor="#57524a" />
                  <stop offset="0.65" stopColor="#2c2924" />
                  <stop offset="1" stopColor="#151310" />
                </>
              ) : (
                <>
                  <stop offset="0" stopColor={skin.stops[0]} />
                  <stop offset="0.25" stopColor={skin.stops[1]} />
                  <stop offset="0.62" stopColor={skin.stops[2]} />
                  <stop offset="1" stopColor={skin.stops[3]} />
                </>
              )}
            </radialGradient>
            <radialGradient id={id("shade")} cx="0.3" cy="0.28" r="0.95">
              <stop offset="0.5" stopColor="#0a0602" stopOpacity="0" />
              <stop offset="1" stopColor="#0a0602" stopOpacity="0.7" />
            </radialGradient>
            <radialGradient id={id("halo")}>
              <stop offset="0.76" stopColor={dim ? "#78716c" : skin.halo} stopOpacity={dim ? 0.18 : 0.5} />
              <stop offset="1" stopColor={dim ? "#78716c" : skin.halo} stopOpacity="0" />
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

          {/* Halkanın arka yarısı gezegenin arkasında kalır */}
          {!dim && <PlanetRing ring={look.ring} color={skin.ring} uid={uid} part="back" />}

          {/* Gezegenin kendisi */}
          <circle cx="50" cy="50" r="50" fill={`url(#${id("planet")})`} />
          <g clipPath={`url(#${id("clip")})`} aria-hidden="true">
            <ellipse cx="50" cy="30" rx="75" ry="7" fill={dim ? "#fef3c7" : skin.stripe} opacity={dim ? 0.05 : 0.09} transform="rotate(-18 50 50)" />
            <ellipse cx="50" cy="62" rx="75" ry="5" fill={dim ? "#fef3c7" : skin.stripe} opacity={dim ? 0.04 : 0.07} transform="rotate(-18 50 50)" />
            <ellipse cx="50" cy="80" rx="75" ry="9" fill={dim ? "#fef3c7" : skin.stripe} opacity={dim ? 0.04 : 0.06} transform="rotate(-18 50 50)" />
            {CRATERS.map((c, i) => (
              <g key={i}>
                <circle cx={c.x} cy={c.y} r={c.r} fill={dim ? "#2a1603" : skin.crater} opacity={dim ? 0.35 : 0.22} />
                <circle cx={c.x - c.r * 0.12} cy={c.y - c.r * 0.12} r={c.r} fill="none" stroke="#fff" strokeOpacity="0.1" strokeWidth="0.5" />
              </g>
            ))}
            <circle cx="50" cy="50" r="50" fill={`url(#${id("shade")})`} />
          </g>
          <circle cx="50" cy="50" r="49.7" fill="none" stroke="#fff" strokeOpacity={dim ? 0.08 : 0.16} strokeWidth="0.7" />

          {/* Halkanın ön yarısı gezegenin önünden geçer */}
          {!dim && <PlanetRing ring={look.ring} color={skin.ring} uid={uid} part="front" />}

          {/* Boş gezegen: ilk yörünge ve "ilk uydun buraya" işareti (yörüngenin en üstünde) */}
          {empty && (
            <g aria-hidden="true">
              <circle cx="50" cy="50" r={orbitRadius(0)} fill="none" stroke="#fde68a" strokeOpacity="0.18" strokeDasharray="1.4 2.6" strokeWidth="0.45" />
              <g className="pf-ghost">
                <circle cx="50" cy={50 - orbitRadius(0)} r="7" fill="#d6d3d1" fillOpacity="0.06" stroke="#e7e5e4" strokeDasharray="2 1.6" strokeWidth="0.7" />
                <path d={`M50 ${50 - orbitRadius(0) - 3.5}v7M46.5 ${50 - orbitRadius(0)}h7`} stroke="#e7e5e4" strokeWidth="1.2" strokeLinecap="round" />
              </g>
            </g>
          )}

          {/* Yörüngeler ve uydular (kazanılan uydular). Her yörünge kendi hızında döner. */}
          {orbits.map((orbit, k) => (
            <g key={k} className="pf-orbit" style={{ "--pf-orbit-dur": `${orbitSeconds(k)}s` } as CSSProperties}>
              <circle cx="50" cy="50" r={orbitRadius(k)} fill="none" stroke="#fde68a" strokeOpacity="0.16" strokeDasharray="1.4 2.6" strokeWidth="0.45" aria-hidden="true" />
              {orbit.map((s) => renderSatellite(s))}
            </g>
          ))}
        </svg>

        {/* Detay balonu: uydunun hemen yanında belirir. Üzerine gelince geçici, tıklayınca sabit kalır. */}
        {interactive && active && activeAnchor && (
          <DomePopover
            key={active.id}
            dome={active}
            anchor={activeAnchor}
            pinned={selectedId === active.id}
            isNew={active.id === newDomeId}
            onClose={() => setSelectedId(null)}
          />
        )}
      </div>

      {interactive && !empty && (
        <p className="mt-3 text-center text-sm text-zinc-300">Bir uydunun üzerine gel ya da dokun: ders, konu, süre ve doğruluk görünür.</p>
      )}
    </div>
  );

  // Tek bir uydu: yörüngedeki yerine taşınır, içi yörüngenin tersine döner (emoji hep dik kalır)
  function renderSatellite({ dome: d, x, y }: Satellite) {
    const r = DOME_RADIUS[d.size];
    const { emoji, color } = subjectStyle(d.subject);
    const isNew = d.id === newDomeId;
    const isActive = d.id === activeId;
    const hitR = Math.max(r, 7.5);
    const delay = isNew ? 0.5 : 0;
    // Seçili/odaktaki uydunun etrafındaki halka. Zıplama grubunun içinde: yeni uyduyla birlikte belirir.
    const ring = interactive ? (
      <circle r={r + 1.8} fill="none" stroke="#fff" strokeWidth="0.7" strokeDasharray="2 1.4" className="pf-ring" />
    ) : null;
    const shape = (
      <g className={isNew ? "pf-pop" : undefined} style={isNew ? { animationDelay: `${delay}s` } : undefined}>
        <g className="pf-dome-body">
          <circle cx={r * 0.14} cy={r * 0.24} r={r} fill="#0a0602" opacity="0.38" />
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

    // Dıştaki grup uyduyu yörüngedeki yerine taşır; içteki grup ters döner.
    // Görünmez geniş daire: küçük uydulara parmakla da dokunulabilsin (ve ekrandaki yeri ölçülebilsin).
    const body = (
      <g className="pf-orbit-counter">
        {interactive && <circle className="pf-dome-hit" r={hitR} fill="transparent" />}
        {shape}
        {effects}
      </g>
    );

    if (!interactive) {
      return (
        <g key={d.id} transform={`translate(${x} ${y})`}>
          {body}
        </g>
      );
    }

    return (
      <g
        key={d.id}
        transform={`translate(${x} ${y})`}
        className="pf-dome"
        role="button"
        tabIndex={0}
        aria-pressed={selectedId === d.id}
        aria-label={`${d.subject}, ${d.topic}, ${DOME_SIZE_LABELS[d.size].toLowerCase()} uydu, ${scoreFormat.format(d.score)} puan`}
        data-active={isActive}
        onClick={(e: MouseEvent<SVGGElement>) => {
          e.stopPropagation();
          measure(d.id, e.currentTarget);
          toggle(d.id);
        }}
        onKeyDown={(e) => onDomeKey(e, d.id)}
        onPointerEnter={(e) => {
          if (e.pointerType !== "mouse") return;
          measure(d.id, e.currentTarget);
          setHoverId(d.id);
        }}
        onPointerLeave={() => setHoverId(null)}
        onFocus={(e) => {
          measure(d.id, e.currentTarget);
          setHoverId(d.id);
        }}
        onBlur={() => setHoverId(null)}
      >
        {body}
      </g>
    );
  }
}

// Balon, uydunun ekrandaki yerine göre (gezegen kutusuna göre yüzde) konumlanır. Uydu üst yarıdaysa
// altında, alt yarıdaysa üstünde açılır. Kenarlardan taşmaması için yatay konum sınırlanır.
function DomePopover({
  dome,
  anchor,
  pinned,
  isNew,
  onClose,
}: {
  dome: PlanetDome;
  anchor: Anchor;
  pinned: boolean;
  isNew: boolean;
  onClose: () => void;
}) {
  const below = anchor.y < 50;
  const style: CSSProperties = {
    left: `clamp(8.6rem, ${anchor.x}%, calc(100% - 8.6rem))`,
    ...(below ? { top: `calc(${anchor.y}% + ${anchor.r + 1.5}%)` } : { bottom: `calc(${100 - anchor.y}% + ${anchor.r + 1.5}%)` }),
    // yeni uydunun balonu, belirme animasyonu bittikten sonra açılır
    animationDelay: isNew ? "1.5s" : "0s",
  };

  return (
    <div
      role="status"
      style={style}
      // Sabit değilken fareyi engellemesin: altındaki diğer uydulara de gelinebilsin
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
      style={{ borderColor: `${color}aa`, backgroundColor: "#0c0a06f0", backgroundImage: `linear-gradient(${color}26, ${color}26)` }}
    >
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Uydu detayını kapat"
          className="absolute right-1 top-1 flex h-11 w-11 items-center justify-center rounded-full text-lg text-zinc-200 hover:bg-white/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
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
          <p className="text-xs text-zinc-200">
            {dome.subject} · {DOME_SIZE_LABELS[dome.size]} uydu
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

      {/* İnceleme bağlantısı sadece uydunun sahibine görünür (başkasının gezegeninde sessionId yoktur) */}
      {onClose && dome.sessionId && (
        <Link
          href={`/test/${dome.sessionId}`}
          className="mt-3 inline-flex min-h-11 items-center text-sm font-medium text-amber-200 underline-offset-4 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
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
      <dt className="text-xs text-zinc-300">{label}</dt>
      <dd className="font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

// ---- Halka ----
// Gezegenle aynı eğimde (-18°) duran elipsler. İki parça halinde çizilir: "back" gezegenden ÖNCE çizilir
// (gezegenin arkasında kalır), "front" gezegenden SONRA çizilir ama sadece alt yarısı görünür (önden geçer).
const RING_TILT = -18;
const RING_FLATNESS = 0.19; // elipsin yüksekliği = genişliği x 0.19 (yandan bakış)
const RING_BANDS: Record<Exclude<RingId, "yok">, { rx: number; width: number; opacity: number }[]> = {
  ince: [
    { rx: 63, width: 0.6, opacity: 0.45 },
    { rx: 68, width: 2.2, opacity: 0.8 },
  ],
  genis: [
    { rx: 59, width: 3.2, opacity: 0.4 },
    { rx: 65.5, width: 4.2, opacity: 0.75 },
    { rx: 72, width: 2, opacity: 0.5 },
  ],
  kristal: [
    { rx: 60, width: 2.6, opacity: 0.55 },
    { rx: 66.5, width: 4.6, opacity: 0.9 },
    { rx: 72.5, width: 1.4, opacity: 0.6 },
  ],
};
// Kristal halkadaki parıltıların halka üzerindeki açıları
const CRYSTAL_SPARKLES = [0.3, 1.1, 1.9, 2.6, 3.5, 4.4, 5.2, 5.9];

export function PlanetRing({ ring, color, uid, part }: { ring: RingId; color: string; uid: string; part: "back" | "front" }) {
  if (ring === "yok") return null;
  const bands = RING_BANDS[ring];
  const clipId = `${uid}-ring-front`;
  const gradientId = `${uid}-ring-crystal`;
  const stroke = ring === "kristal" ? `url(#${gradientId})` : color;

  return (
    <g transform={`rotate(${RING_TILT} 50 50)`} aria-hidden="true" style={{ pointerEvents: "none" }}>
      <defs>
        {part === "front" && (
          <clipPath id={clipId}>
            <rect x="-60" y="50" width="220" height="60" />
          </clipPath>
        )}
        {part === "back" && ring === "kristal" && (
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor={color} />
            <stop offset="0.3" stopColor="#ffffff" />
            <stop offset="0.5" stopColor="#a5f3fc" />
            <stop offset="0.75" stopColor="#f0abfc" />
            <stop offset="1" stopColor={color} />
          </linearGradient>
        )}
      </defs>
      <g clipPath={part === "front" ? `url(#${clipId})` : undefined}>
        {bands.map((b) => (
          <ellipse key={b.rx} cx="50" cy="50" rx={b.rx} ry={b.rx * RING_FLATNESS} fill="none" stroke={stroke} strokeWidth={b.width} strokeOpacity={b.opacity} />
        ))}
        {ring === "kristal" &&
          CRYSTAL_SPARKLES.map((a) => (
            <circle
              key={a}
              cx={Math.round((50 + 66.5 * Math.cos(a)) * 1000) / 1000}
              cy={Math.round((50 + 66.5 * RING_FLATNESS * Math.sin(a)) * 1000) / 1000}
              r="1"
              fill="#fff"
              className="pf-ring-sparkle"
              style={{ animationDelay: `${a * 0.4}s` }}
            />
          ))}
      </g>
    </g>
  );
}

// Küçük gezegen resmi (kişiselleştirme seçeneklerinde): doku + halka, uydular yok
export function MiniPlanet({ look, className }: { look: PlanetLook; className?: string }) {
  const uid = useId().replace(/:/g, "");
  const skin = skinOf(look.skin);
  return (
    <svg viewBox="-27 -27 154 154" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`${uid}-mini`} cx="0.34" cy="0.3" r="0.85">
          <stop offset="0" stopColor={skin.stops[0]} />
          <stop offset="0.25" stopColor={skin.stops[1]} />
          <stop offset="0.62" stopColor={skin.stops[2]} />
          <stop offset="1" stopColor={skin.stops[3]} />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="60" fill={skin.halo} opacity="0.14" />
      <PlanetRing ring={look.ring} color={skin.ring} uid={uid} part="back" />
      <circle cx="50" cy="50" r="50" fill={`url(#${uid}-mini)`} />
      <circle cx="50" cy="50" r="49.5" fill="none" stroke="#fff" strokeOpacity="0.18" strokeWidth="1" />
      <PlanetRing ring={look.ring} color={skin.ring} uid={uid} part="front" />
    </svg>
  );
}
