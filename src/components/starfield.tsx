import type { CSSProperties } from "react";

// Uzay arka planı: derin lacivert zemin, uzak bulutsular, yıldızlar ve arada geçen bir kayan yıldız.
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

const TINTS = ["#ffffff", "#ffffff", "#ffffff", "#c7d2fe", "#bae6fd", "#fde68a"];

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
          "radial-gradient(ellipse 60% 45% at 18% 8%, rgba(109,40,217,0.28), transparent 70%)," +
          "radial-gradient(ellipse 55% 50% at 88% 78%, rgba(30,64,175,0.28), transparent 70%)," +
          "radial-gradient(ellipse 40% 30% at 70% 12%, rgba(190,24,93,0.12), transparent 70%)," +
          "linear-gradient(180deg, #02010f 0%, #050520 55%, #02010f 100%)",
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
