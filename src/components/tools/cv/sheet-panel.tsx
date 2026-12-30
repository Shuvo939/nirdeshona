"use client";

import { useState } from "react";

import type { Locale } from "@/lib/i18n/config";
import type { CvText } from "@/lib/i18n/cv-studio";
import { FOOTS, PHOTO_SHAPES, PHOTO_SIZE, type Look } from "@/lib/tools/cv/model";
import { MARGIN, MARGIN_SETS, marginOf, marginSet, OWN_H, OWN_W, PAPER_IDS, sheetOf, SIDES, type Margin } from "@/lib/tools/cv/paper";
import type { Template } from "@/lib/tools/cv/templates";
import { cn } from "@/lib/utils";

import { chip } from "../base/parts";
import { Slider } from "./design";

type Range = readonly [number, number];

/** A number of millimetres. While it is typed it may be anything; what is out of range is put right on leaving. */
function Mm({ label, value, range, onChange, className }: { label: string; value: number; range: Range; onChange: (n: number) => void; className?: string }) {
  const [typed, setTyped] = useState<string | null>(null);
  return (
    <input
      type="number" inputMode="decimal" step="any" min={range[0]} max={range[1]} aria-label={label} title={label} value={typed ?? String(value)}
      onChange={(e) => {
        setTyped(e.target.value);
        const n = Number(e.target.value);
        if (e.target.value && n >= range[0] && n <= range[1]) onChange(Math.round(n * 10) / 10);
      }}
      onBlur={() => {
        const n = Number(typed);
        if (typed) onChange(Math.min(range[1], Math.max(range[0], Math.round(n * 10) / 10)));
        setTyped(null);
      }}
      className={cn("h-10 w-16 rounded-xl border border-border bg-background text-center text-base tabular-nums outline-none [appearance:textfield] focus:border-foreground/50 focus:ring-2 focus:ring-foreground/10 lg:h-9 lg:text-sm [&::-webkit-inner-spin-button]:appearance-none", className)}
    />
  );
}

/** The paper: its size, the margins, the photo's shape and the page number. */
export function SheetPanel({ look, template, letter, set, locale, T }: { look: Look; template: Template; letter: boolean; set: (to: Partial<Look>, tag?: string) => void; locale: Locale; T: CvText }) {
  const S = T.sheet;
  const m = marginOf(look, template);
  const which = marginSet(look.margin);
  const [own, setOwn] = useState(false);
  const [same, setSame] = useState(false);
  const { w, h } = sheetOf(look);
  const side = (s: keyof Margin, n: number) => set({ margin: same ? { top: n, right: n, bottom: n, left: n } : { ...m, [s]: n } }, "margin");
  return (
    <>
      <section aria-labelledby="cv-paper">
        <h2 id="cv-paper" className="mb-2 font-semibold">{S.title}</h2>
        <div className="grid grid-cols-2 gap-2">
          {PAPER_IDS.map((p) => (
            <button key={p} type="button" data-paper={p} aria-pressed={look.paper === p} onClick={() => set(p === "own" ? { paper: p, own: [Math.round(w), Math.round(h)] } : { paper: p })} className="min-h-13 rounded-xl border border-border px-3 py-1.5 text-left transition hover:bg-muted aria-pressed:border-foreground aria-pressed:ring-1 aria-pressed:ring-foreground">
              <span className="block text-sm font-semibold">{S.papers[p]}</span>
              <span className="block text-xs text-muted-foreground">{S.papersFor[p]}</span>
            </button>
          ))}
        </div>
        {look.paper === "own" && (
          <div className="mt-3 flex items-center gap-2 text-sm" data-own-size>
            <Mm label={`${S.width} (${S.mm})`} value={look.own[0]} range={OWN_W} onChange={(n) => set({ own: [n, look.own[1]] }, "own")} />
            <span aria-hidden>×</span>
            <Mm label={`${S.height} (${S.mm})`} value={look.own[1]} range={OWN_H} onChange={(n) => set({ own: [look.own[0], n] }, "own")} />
            <span className="text-muted-foreground">{S.mm}</span>
          </div>
        )}
      </section>

      <section aria-labelledby="cv-margin">
        <h2 id="cv-margin" className="mb-2 font-semibold">{S.margin}</h2>
        <div className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={!own && which === "usual"} className={chip} onClick={() => (setOwn(false), set({ margin: null }))}>{S.margins.usual}</button>
          {(Object.keys(MARGIN_SETS) as (keyof typeof MARGIN_SETS)[]).map((k) => (
            <button key={k} type="button" aria-pressed={!own && which === k} className={chip} onClick={() => (setOwn(false), set({ margin: { top: MARGIN_SETS[k], right: MARGIN_SETS[k], bottom: MARGIN_SETS[k], left: MARGIN_SETS[k] } }))}>{S.margins[k]}</button>
          ))}
          <button type="button" aria-pressed={own || which === "own"} className={chip} onClick={() => setOwn(true)}>{S.margins.own}</button>
        </div>
        {(own || which === "own") && (
          <div className="mt-3 rounded-2xl border border-border p-3" data-own-margin>
            <div className="mx-auto grid w-fit grid-cols-[auto_4.5rem_auto] place-items-center gap-2">
              {SIDES.map((s) => (
                <Mm key={s} label={`${S.sides[s]} (${S.mm})`} value={m[s]} range={MARGIN} onChange={(n) => side(s, n)} className={{ top: "col-start-2 row-start-1", left: "col-start-1 row-start-2", right: "col-start-3 row-start-2", bottom: "col-start-2 row-start-3" }[s]} />
              ))}
              <span aria-hidden className="col-start-2 row-start-2 block rounded-md border-2 border-foreground/30" style={{ width: "3.6rem", aspectRatio: `${w}/${h}`, padding: `${(m.top / w) * 3.6}rem ${(m.right / w) * 3.6}rem ${(m.bottom / w) * 3.6}rem ${(m.left / w) * 3.6}rem` }}>
                <span className="block size-full rounded-[2px] bg-foreground/15" />
              </span>
            </div>
            <label className="mt-3 flex min-h-9 cursor-pointer items-center justify-center gap-2 text-sm">
              <input type="checkbox" checked={same} onChange={(e) => (setSame(e.target.checked), e.target.checked && set({ margin: { top: m.left, right: m.left, bottom: m.left, left: m.left } }))} className="size-4 accent-foreground" /> {S.same} <span className="text-muted-foreground">({S.mm})</span>
            </label>
          </div>
        )}
      </section>

      {!letter && (
        <section aria-labelledby="cv-shape">
          <h2 id="cv-shape" className="mb-2 font-semibold">{S.photo}</h2>
          <div className="mb-3 flex flex-wrap gap-2">
            {PHOTO_SHAPES.map((x) => <button key={x} type="button" data-shape={x} aria-pressed={look.photo === x} className={chip} onClick={() => set({ photo: x })}>{S.shapes[x]}</button>)}
          </div>
          {look.photo !== "none" && <Slider label={S.photoSize} value={look.photoSize} range={PHOTO_SIZE} step={5} onChange={(photoSize) => set({ photoSize }, "photo")} reset={T.look.reset} locale={locale} />}
        </section>
      )}

      <section aria-labelledby="cv-foot">
        <h2 id="cv-foot" className="mb-2 font-semibold">{S.foot}</h2>
        <div className="flex flex-wrap gap-2">
          {FOOTS.map((x) => <button key={x} type="button" aria-pressed={look.foot === x} className={chip} onClick={() => set({ foot: x })}>{S.foots[x]}</button>)}
        </div>
      </section>
    </>
  );
}
