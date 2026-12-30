"use client";

import { startTransition, useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { Check } from "@/components/icons";
import type { Locale } from "@/lib/i18n/config";
import type { CvText } from "@/lib/i18n/cv-studio";
import { FONT_IDS, GAP, isBlank, SIZE, type Doc, type Look } from "@/lib/tools/cv/model";
import { COLORS, templateOf, templatesFor } from "@/lib/tools/cv/templates";
import { sample } from "@/lib/tools/cv/words";
import { cn } from "@/lib/utils";

import { fill } from "../base/parts";
import { sheetOf } from "@/lib/tools/cv/paper";

import { FirstPage, Fit, FONT } from "./sheet";
import { SheetPanel } from "./sheet-panel";
import type { Change } from "./write";

/** The look: templates shown with the person's own words, colour, font, size and spacing. */
export function DesignPanel({ doc, change, locale, T }: { doc: Doc; change: Change; locale: Locale; T: CvText }) {
  const L = T.look;
  const set = (to: Partial<Look>, tag?: string) => change((d) => ({ ...d, look: { ...d.look, ...to } }), tag);
  const now = templateOf(doc.look.template, doc.kind);
  // An empty page tells nothing about a template: until something is written the example stands in.
  const words = useDeferredValue(doc);
  const shown = useMemo(() => (isBlank(words) ? sample(words) : words), [words]);
  const color = doc.look.color || now.color;
  const [part, setPart] = useState<"templates" | "words" | "sheet">("templates");
  return (
    <div className="flex flex-col gap-5">
      <div role="group" aria-label={T.tabs.design} className="grid grid-cols-3 gap-1 rounded-xl bg-card p-1 lg:bg-muted">
        {(["templates", "words", "sheet"] as const).map((p) => (
          <button key={p} type="button" data-design={p} aria-pressed={part === p} onClick={() => setPart(p)} className="min-h-10 rounded-lg px-1 text-sm font-semibold leading-tight text-muted-foreground transition aria-pressed:bg-foreground/10 aria-pressed:text-foreground lg:min-h-8 lg:text-xs lg:aria-pressed:bg-card lg:aria-pressed:shadow-soft">{L.parts[p]}</button>
        ))}
      </div>
      {part === "templates" && (
      <section aria-label={L.templates}>
        <p className="mb-3 text-xs text-muted-foreground">{L.safe}</p>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2">
          {templatesFor(doc.kind).map((t) => {
            const on = t.id === now.id;
            return (
              <li key={t.id} className="[contain-intrinsic-size:auto_16rem] [content-visibility:auto]">
                <button type="button" aria-pressed={on} data-template={t.id} onClick={() => set({ template: t.id, color: "" })} className="group block w-full text-left">
                  <span className={cn("relative block overflow-hidden rounded-xl border bg-white transition", on ? "border-foreground ring-2 ring-foreground" : "border-border group-hover:border-foreground/40")}>
                    <span aria-hidden className="pointer-events-none block aspect-[210/250] overflow-hidden">
                      <Seen><Fit wide={sheetOf(shown.look).w}><FirstPage doc={shown} template={t.id} /></Fit></Seen>
                    </span>
                    {on && <span className="absolute right-2 top-2 grid size-6 place-items-center rounded-full bg-foreground text-background"><Check className="size-4" /></span>}
                  </span>
                  <span className="mt-1.5 block text-sm font-semibold leading-snug">{locale === "bn" ? t.bn : t.en}</span>
                  <span className="block text-xs leading-snug text-muted-foreground">{locale === "bn" ? t.bnFor : t.enFor}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
      )}

      {part === "words" && (<>
      <section aria-labelledby="cv-color">
        <h2 id="cv-color" className="mb-2 font-semibold">{L.color}</h2>
        <div className="flex flex-wrap gap-2">
          {[now.color, ...COLORS.filter((c) => c !== now.color)].map((c, i) => (
            <button key={c} type="button" aria-pressed={color === c} aria-label={i ? fill(L.colorOf, { n: i }) : L.colorOwn} title={i ? undefined : L.colorOwn} onClick={() => set({ color: i ? c : "" })} className={cn("grid size-10 place-items-center rounded-full border-2 transition", color === c ? "border-foreground" : "border-transparent hover:border-border")}>
              <span className="size-7 rounded-full border border-black/10" style={{ background: c }} />
            </button>
          ))}
        </div>
      </section>

      <section aria-labelledby="cv-font">
        <h2 id="cv-font" className="mb-2 font-semibold">{L.font}</h2>
        <div className="grid grid-cols-2 gap-2">
          {FONT_IDS.map((f) => (
            <button key={f} type="button" aria-pressed={doc.look.font === f} onClick={() => set({ font: f })} className={cn("min-h-12 rounded-xl border px-3 text-left text-base transition", doc.look.font === f ? "border-foreground ring-1 ring-foreground" : "border-border hover:bg-muted")} style={{ fontFamily: FONT[f] }}>
              {L.fonts[f]}
            </button>
          ))}
        </div>
      </section>

      <Slider label={L.size} value={doc.look.size} range={SIZE} step={1} onChange={(size) => set({ size }, "size")} reset={L.reset} locale={locale} />
      <Slider label={L.gap} value={doc.look.gap} range={GAP} step={5} onChange={(gap) => set({ gap }, "gap")} reset={L.reset} locale={locale} />
      </>)}
      {part === "sheet" && <SheetPanel look={doc.look} template={now} letter={doc.kind === "letter"} set={set} locale={locale} T={T} />}
    </div>
  );
}

/** Draws what is in it once it comes near the screen: a dozen pages at once is too much for a slow phone. */
function Seen({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && startTransition(() => setSeen(true)), { rootMargin: "120px" });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, []);
  return <span ref={ref} className="block size-full">{seen && children}</span>;
}

export function Slider({ label, value, range, step, onChange, reset, locale }: { label: string; value: number; range: readonly [number, number]; step: number; onChange: (n: number) => void; reset: string; locale: Locale }) {
  const shown = `${new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-GB").format(value)}%`;
  return (
    <label className="block">
      <span className="mb-1 flex min-h-8 items-center gap-2 font-semibold">
        {label} <span className="text-sm font-normal tabular-nums text-muted-foreground">{shown}</span>
        {value !== 100 && <button type="button" onClick={() => onChange(100)} className="ml-auto h-8 rounded-full px-3 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground">{reset}</button>}
      </span>
      <input type="range" min={range[0]} max={range[1]} step={step} value={value} aria-valuetext={shown} onChange={(e) => onChange(+e.target.value)} className="h-8 w-full accent-foreground" />
    </label>
  );
}
