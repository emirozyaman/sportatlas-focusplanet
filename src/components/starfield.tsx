import type { CSSProperties } from "react";

// Uzay arka planı (siyah-altın tema): siyaha yakın zemin, uzak altın-amber bulutsular, yıldızlar ve
// arada geçen bir kayan yıldız.
// Sunucuda üretilir, JavaScript gerektirmez. Yıldız konumları sabit bir tohumdan üretildiği için
// her açılışta aynı gökyüzü görünür.

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TINTS = ["#ffffff", "#ffffff", "#fef3c7", "#fde68a", "#fcd34d", "#fef9c3"];

const random = mulberry32(20261219);
const STARS = Array.from({ length: 150 }, (_, i) => {
  const big = random() > 0.92;
  return {
    id: i,
    x: Math.round(random() * 1000) / 10, // yüzde
    y: Math.round(random() * 1000) / 10,
    r: big ? 1.3 + random() * 0.7 : 0.4 + random() * 0.8,
    o: Math.round((0.35 + random() * 0.65) * 100) / 100,
    tint: TINTS[Math.floor(random() * TINTS.length)],
    // yıldızların bir kısmı yanıp söner
    twinkle: random() > 0.62,
    duration: Math.round((2.5 + random() * 4.5) * 10) / 10,
    delay: Math.round(random() * 60) / 10,
  };
});

export function Starfield() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
      style={{
        background:
          "radial-gradient(ellipse 60% 45% at 18% 8%, rgba(250,204,21,0.2), transparent 70%)," +
          "radial-gradient(ellipse 55% 50% at 88% 78%, rgba(217,119,6,0.22), transparent 70%)," +
          "radial-gradient(ellipse 40% 30% at 70% 12%, rgba(251,146,60,0.1), transparent 70%)," +
          "linear-gradient(180deg, #120d03 0%, #060402 55%, #000000 100%)",
      }}
    >
      <svg className="absolute inset-0 h-full w-full">
        {STARS.map((s) => (
          <circle
            key={s.id}
            cx={`${s.x}%`}
            cy={`${s.y}%`}
            r={s.r}
            fill={s.tint}
            opacity={s.o}
            className={s.twinkle ? "pf-twinkle" : undefined}
            style={
              s.twinkle
                ? ({ "--pf-o": s.o, "--pf-d": `${s.duration}s`, "--pf-delay": `${s.delay}s` } as CSSProperties)
                : undefined
            }
          />
        ))}
      </svg>
      <span
        className="pf-shoot absolute right-[8%] top-[9%] h-[1.5px] w-24 rounded-full opacity-0"
        style={{ background: "linear-gradient(90deg, #fff, rgba(255,255,255,0))" }}
      />
    </div>
  );
}
