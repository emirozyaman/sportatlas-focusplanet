"use client";

import { useActionState, useOptimistic, useState } from "react";
import { savePlanetLook, type LookFormState } from "@/app/actions/planet";
import { MiniPlanet, Planet } from "@/components/planet";
import { withNetworkGuard } from "@/lib/network-guard";
import type { PlanetDome } from "@/lib/planet";
import {
  isUnlocked,
  nextUnlock,
  normalizeLook,
  parseLookChoice,
  RINGS,
  SKINS,
  type LookKind,
  type PlanetLook,
} from "@/lib/planet-look";

const scoreFormat = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 });

// İnternet kesilirse hata sayfası yerine bölümün içinde mesaj göster
const guardedSave = withNetworkGuard<LookFormState, FormData>(savePlanetLook, (message) => ({ ok: false, message }));

type Option = { kind: LookKind; id: string; label: string; unlockAt: number };

const SKIN_OPTIONS: Option[] = SKINS.map((s) => ({ kind: "doku", id: s.id, label: s.label, unlockAt: s.unlockAt }));
const RING_OPTIONS: Option[] = RINGS.map((r) => ({ kind: "halka", id: r.id, label: r.label, unlockAt: r.unlockAt }));

// Mevcut görünümde sadece bir seçeneği değiştirir (doku ya da halka)
function withOption(look: PlanetLook, kind: LookKind, id: string): PlanetLook {
  return normalizeLook(kind === "doku" ? id : look.skin, kind === "halka" ? id : look.ring);
}

function optionName(o: { kind: LookKind; label: string }) {
  return o.kind === "doku" ? `${o.label} dokusu` : o.label;
}

export function PlanetCustomizer({ domes, look, totalScore }: { domes: PlanetDome[]; look: PlanetLook; totalScore: number }) {
  // Seçim, sunucu cevabını beklemeden hemen görünsün (hata olursa kendiliğinden eski haline döner)
  const [current, setCurrent] = useOptimistic(look);
  // Kilitli bir seçeneğe basınca sadece ÖNİZLEME yapılır, kaydedilmez
  const [preview, setPreview] = useState<Option | null>(null);

  const [state, formAction] = useActionState(async (prev: LookFormState, formData: FormData) => {
    const choice = parseLookChoice(formData.get("secim"));
    if (choice) setCurrent((cur) => withOption(cur, choice.kind, choice.item.id));
    return guardedSave(prev, formData);
  }, undefined);

  const shown = preview ? withOption(current, preview.kind, preview.id) : current;
  const next = nextUnlock(totalScore);
  const progress = next ? Math.min(100, Math.round((totalScore / next.unlockAt) * 100)) : 100;

  function renderOption(o: Option) {
    const unlocked = isUnlocked(o, totalScore);
    const selected = o.kind === "doku" ? current.skin === o.id : current.ring === o.id;
    const previewing = preview?.kind === o.kind && preview.id === o.id;
    const tileLook = withOption(current, o.kind, o.id);
    const base = "flex min-h-28 flex-col items-center justify-center gap-1 rounded-xl border p-2 text-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300";

    if (!unlocked) {
      return (
        <button
          key={o.id}
          type="button"
          onClick={() => setPreview(previewing ? null : o)}
          aria-pressed={previewing}
          aria-label={`${optionName(o)}, kilitli, ${o.unlockAt} puanda açılır. Önizlemek için bas.`}
          className={`${base} ${previewing ? "border-dashed border-orange-300/70 bg-orange-400/10" : "border-white/10 bg-black/25 hover:bg-white/5"}`}
        >
          <span className="relative">
            <MiniPlanet look={tileLook} className="h-14 w-14 opacity-45 grayscale-[55%]" />
            <span className="absolute inset-0 flex items-center justify-center text-lg" aria-hidden="true">
              🔒
            </span>
          </span>
          <span className="text-xs font-semibold text-zinc-300">{o.label}</span>
          <span className="text-[11px] text-zinc-400">{o.unlockAt} puan</span>
        </button>
      );
    }

    return (
      <button
        key={o.id}
        type="submit"
        name="secim"
        value={`${o.kind}:${o.id}`}
        onClick={() => setPreview(null)}
        aria-pressed={selected}
        aria-label={`${optionName(o)}${selected ? ", seçili" : ", seç"}`}
        className={`${base} ${selected ? "border-amber-300 bg-amber-500/20 shadow-lg shadow-amber-500/20" : "border-white/15 bg-white/5 hover:bg-white/10"}`}
      >
        <MiniPlanet look={tileLook} className="h-14 w-14" />
        <span className="text-xs font-semibold text-white">{o.label}</span>
        <span className={`text-[11px] ${selected ? "font-semibold text-amber-200" : "text-zinc-300"}`}>{selected ? "✓ Seçili" : "Seç"}</span>
      </button>
    );
  }

  return (
    <section id="kisisellestir" className="pf-card mt-8 scroll-mt-6 rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm sm:p-6" aria-labelledby="kisisellestir-baslik">
      <h2 id="kisisellestir-baslik" className="text-lg font-bold">
        🎨 Gezegenimi kişiselleştir
      </h2>
      <p className="mt-1 text-sm text-zinc-300">
        Puan topladıkça yeni dokular ve halkalar açılır. Toplam puanın:{" "}
        <span className="font-semibold text-white">{scoreFormat.format(totalScore)}</span>
      </p>

      {/* Sıradaki kilide ne kadar kaldı */}
      {next ? (
        <div className="mt-3">
          <div className="flex justify-between gap-3 text-xs text-zinc-300">
            <span>
              Sıradaki: <span className="font-semibold text-amber-200">{optionName(next)}</span>
            </span>
            <span className="tabular-nums">{scoreFormat.format(Math.max(0, next.unlockAt - totalScore))} puan kaldı</span>
          </div>
          <div
            className="mt-1 h-2 overflow-hidden rounded-full bg-white/10"
            role="progressbar"
            aria-label={`Sıradaki kilit: ${optionName(next)}`}
            aria-valuemin={0}
            aria-valuemax={next.unlockAt}
            aria-valuenow={Math.min(totalScore, next.unlockAt)}
          >
            <div className="h-full rounded-full bg-gradient-to-r from-amber-500 to-yellow-300" style={{ width: `${progress}%` }} />
          </div>
        </div>
      ) : (
        <p className="mt-3 text-sm font-semibold text-amber-200">🏆 Tüm dokuları ve halkaları açtın!</p>
      )}

      <div className="mt-5 grid gap-5 sm:grid-cols-[13rem_1fr] sm:items-start">
        {/* Önizleme: seçili görünüm ya da kilitli bir seçeneğin nasıl görüneceği */}
        <div className="text-center sm:sticky sm:top-4">
          <div className="mx-auto w-full max-w-[12rem]">
            <Planet domes={domes} look={shown} alwaysColored />
          </div>
          <p className="mt-2 text-xs text-zinc-300" aria-live="polite">
            {preview ? (
              <>
                🔒 Önizleme: <span className="font-semibold text-orange-200">{optionName(preview)}</span>, {preview.unlockAt} puanda açılır
              </>
            ) : (
              "Gezegeninin şu anki görünümü"
            )}
          </p>
        </div>

        <form action={formAction} className="space-y-5">
          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-zinc-200">Doku</legend>
            <div className="grid grid-cols-3 gap-2">{SKIN_OPTIONS.map(renderOption)}</div>
          </fieldset>
          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-zinc-200">Halka</legend>
            <div className="grid grid-cols-2 gap-2 min-[480px]:grid-cols-4">{RING_OPTIONS.map(renderOption)}</div>
          </fieldset>
          <p role="status" className={`min-h-5 text-sm ${state?.ok === false ? "text-orange-300" : "text-amber-200"}`}>
            {state?.message}
          </p>
        </form>
      </div>
    </section>
  );
}
