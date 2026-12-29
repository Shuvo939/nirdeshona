"use client";

import { useState, type Ref } from "react";

import { ArrowDownUp, Camera, Eye, EyeOff, FilePlus, PenLine, RotateCw } from "@/components/icons";
import type { Locale } from "@/lib/i18n/config";
import type { PdfText } from "@/lib/i18n/pdf-studio";
import { splitPages, type Desk, type Numbers, type Source, type Spot, type Stamp } from "@/lib/tools/pdf/model";
import { cn } from "@/lib/utils";

import { chip, field, fill, Input, Slider } from "../base/parts";

/** What is saved and how. It isn't part of the pages, so stepping back doesn't change it. */
export type Out = {
  mode: "one" | "split" | "images";
  by: "each" | "every" | "ranges";
  every: number;
  ranges: string;
  type: "jpg" | "png";
  dpi: 110 | 200;
  size: "same" | "light" | "under";
  mb: number;
  flat: boolean;
  lock: boolean;
  word: string;
};
export const firstOut: Out = { mode: "one", by: "each", every: 2, ranges: "", type: "jpg", dpi: 110, size: "same", mb: 2, flat: false, lock: false, word: "" };
export const splitOf = (o: Out) => (o.by === "ranges" ? ({ by: "ranges", text: o.ranges } as const) : o.by === "every" ? ({ by: "every", n: o.every } as const) : ({ by: "each" } as const));

const head = "mb-2 text-sm font-semibold";
const row = "flex flex-wrap gap-2";
function Tick({ on, onChange, label, text, id }: { on: boolean; onChange: (v: boolean) => void; label: string; text?: string; id?: string }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 lg:min-h-9">
      <input type="checkbox" data-tick={id} checked={on} onChange={(e) => onChange(e.target.checked)} className="size-5 shrink-0 accent-foreground" />
      <span className="text-sm font-semibold">{label}{text && <span className="block text-xs font-normal leading-relaxed text-muted-foreground">{text}</span>}</span>
    </label>
  );
}

export function PagesPanel({ desk, sources, onDesk, onTurnAll, onBlank, onScan, locale, T }: { desk: Desk; sources: Map<string, Source>; onDesk: (to: Partial<Desk>) => void; onTurnAll: () => void; onBlank: () => void; onScan: () => void; locale: Locale; T: PdfText }) {
  const P = T.pages;
  const n = (v: number) => new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-GB").format(v);
  const photos = desk.pages.some((p) => sources.get(p.src)?.kind === "image");
  return (
    <div className="flex flex-col gap-5">
      <section>
        <h2 className={head}>{P.title}</h2>
        <p className="mb-3 text-sm leading-relaxed text-muted-foreground">{P.help}</p>
        <div className={row}>
          <button type="button" onClick={onTurnAll} className={chip}><RotateCw className="size-4" /> {P.turnAll}</button>
          <button type="button" onClick={() => onDesk({ pages: [...desk.pages].reverse() })} className={chip}><ArrowDownUp className="size-4" /> {P.back}</button>
          <button type="button" onClick={onBlank} className={chip}><FilePlus className="size-4" /> {P.addBlank}</button>
          <button type="button" onClick={onScan} className={chip}><Camera className="size-4" /> {T.scan.add}</button>
        </div>
      </section>
      {photos && (
        <section>
          <h2 className={head}>{P.paper}</h2>
          <div className={row}>{(["a4", "letter", "fit"] as const).map((v) => <button key={v} type="button" aria-pressed={desk.paper === v} onClick={() => onDesk({ paper: v })} className={chip}>{P[v]}</button>)}</div>
          {desk.paper !== "fit" && (
            <>
              <h3 className={cn(head, "mt-4")}>{P.margin}</h3>
              <div className={row}>{([0, 8, 18] as const).map((v) => <button key={v} type="button" aria-pressed={desk.margin === v} onClick={() => onDesk({ margin: v })} className={chip}>{P[`m${v}`]}</button>)}</div>
            </>
          )}
        </section>
      )}
      {sources.size > 1 && (
        <section>
          <h2 className={head}>{P.files}</h2>
          <ul className="flex flex-col gap-1 text-sm">{[...sources.values()].map((s) => <li key={s.id} className="flex items-baseline gap-2"><span className="min-w-0 flex-1 truncate">{s.name}</span><span className="shrink-0 text-xs text-muted-foreground">{fill(T.bar.count, { n: n(s.pages) })}</span></li>)}</ul>
        </section>
      )}
    </div>
  );
}

export function WritePanel({ desk, onWrite, onNumbers, onStamp, locale, T }: { desk: Desk; onWrite: () => void; onNumbers: (to: Partial<Numbers>, tag?: string) => void; onStamp: (to: Partial<Stamp>, tag?: string) => void; locale: Locale; T: PdfText }) {
  const { numbers: v, stamp: s } = desk;
  const [N, S] = [T.numbers, T.stamp];
  const n = (x: number) => new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-GB").format(x);
  const d = (x: string) => (v.digits === "bn" ? x.replace(/\d/g, (c) => "০১২৩৪৫৬৭৮৯"[+c]) : x);
  return (
    <div className="flex flex-col gap-5">
      <button type="button" data-write onClick={onWrite} className="flex items-center gap-3 rounded-2xl border border-border p-3 text-left transition hover:bg-muted">
        <PenLine className="size-6 shrink-0" />
        <span className="text-sm font-semibold">{T.put.title}<span className="block text-xs font-normal leading-relaxed text-muted-foreground">{T.put.lead}</span></span>
      </button>
      <section className="flex flex-col gap-3 border-t border-border pt-4">
        <Tick id="numbers" on={v.on} onChange={(on) => onNumbers({ on })} label={N.on} />
        {v.on && (
          <>
            <div role="group" aria-label={N.at} className="mx-auto grid aspect-3/4 w-40 grid-cols-3 content-between rounded-lg border border-border bg-background p-2">
              {(["tl", "tc", "tr", "bl", "bc", "br"] as Spot[]).map((at) => (
                <button key={at} type="button" aria-pressed={v.at === at} aria-label={N.spots[at]} title={N.spots[at]} onClick={() => onNumbers({ at })} className="mx-auto grid size-11 place-items-center rounded-lg text-sm font-bold tabular-nums text-muted-foreground hover:bg-muted aria-pressed:bg-foreground aria-pressed:text-background">{v.at === at ? d("1") : "·"}</button>
              ))}
            </div>
            <div className={row}>
              <button type="button" aria-pressed={v.form === "n"} onClick={() => onNumbers({ form: "n" })} className={chip}>{d("1")}</button>
              <button type="button" aria-pressed={v.form === "of"} onClick={() => onNumbers({ form: "of" })} className={chip}>{d("1 / 9")}</button>
              <button type="button" aria-pressed={v.form === "page"} onClick={() => onNumbers({ form: "page" })} className={chip}>{v.digits === "bn" ? "পৃষ্ঠা ১" : "Page 1"}</button>
            </div>
            <div className={row} role="group" aria-label={N.digits}>
              {(["bn", "en"] as const).map((x) => <button key={x} type="button" aria-pressed={v.digits === x} onClick={() => onNumbers({ digits: x })} className={chip}>{x === "bn" ? "১ ২ ৩" : "1 2 3"}</button>)}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">{N.from}<input type="number" inputMode="numeric" min={0} max={9999} value={v.from} onChange={(e) => onNumbers({ from: Math.max(0, Math.min(9999, Math.round(+e.target.value) || 0)) }, "from")} className={field} /></label>
              <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">{N.skip}<input type="number" inputMode="numeric" min={0} max={desk.pages.length} value={v.skip} onChange={(e) => onNumbers({ skip: Math.max(0, Math.min(desk.pages.length, Math.round(+e.target.value) || 0)) }, "skip")} className={field} /></label>
            </div>
            <Slider label={N.size} value={v.size} rest={11} range={[8, 24]} shown={n(v.size)} onChange={(size) => onNumbers({ size }, "nsize")} reset={S.reset} />
          </>
        )}
      </section>
      <section className="flex flex-col gap-3 border-t border-border pt-4">
        <Tick id="stamp" on={s.on} onChange={(on) => onStamp({ on })} label={S.on} />
        {s.on && (
          <>
            <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">{S.text}<Input value={s.text} maxLength={60} placeholder={S.sample} onChange={(e) => onStamp({ text: e.target.value }, "text")} /></label>
            <Slider label={S.ink} value={s.ink} rest={18} range={[5, 80]} shown={`${n(s.ink)}%`} onChange={(ink) => onStamp({ ink }, "ink")} reset={S.reset} />
            <Slider label={S.size} value={s.size} rest={60} range={[15, 100]} shown={`${n(s.size)}%`} onChange={(size) => onStamp({ size }, "size")} reset={S.reset} />
            <div className={row}>
              <button type="button" aria-pressed={s.slant} onClick={() => onStamp({ slant: !s.slant })} className={chip}>{S.slant}</button>
              <button type="button" aria-pressed={s.many} onClick={() => onStamp({ many: !s.many })} className={chip}>{S.many}</button>
              <label className={cn(chip, "cursor-pointer")}><input type="color" value={s.colour} onChange={(e) => onStamp({ colour: e.target.value }, "colour")} className="size-6 cursor-pointer border-0 bg-transparent p-0" /> {S.colour}</label>
            </div>
          </>
        )}
      </section>
    </div>
  );
}

export function FilePanel({ desk, o, set, lockRef, locale, T }: { desk: Desk; o: Out; set: (to: Partial<Out>) => void; lockRef: Ref<HTMLInputElement>; locale: Locale; T: PdfText }) {
  const F = T.file;
  const [seen, setSeen] = useState(false);
  const n = (v: number) => new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-GB", { maximumFractionDigits: 1 }).format(v);
  const files = o.mode === "split" ? splitPages(desk.pages, splitOf(o)) : null;
  const badRange = o.by === "ranges" && !!o.ranges.trim() && !files;
  return (
    <div className="flex flex-col gap-5">
      <section>
        <h2 className={head}>{F.what}</h2>
        <div className={row}>{(["one", "split", "images"] as const).map((m) => <button key={m} type="button" data-mode={m} aria-pressed={o.mode === m} onClick={() => set({ mode: m })} className={chip}>{F[m]}</button>)}</div>
      </section>
      {o.mode === "split" && (
        <section>
          <h2 className={head}>{F.how}</h2>
          <div className={row}>{(["each", "every", "ranges"] as const).map((b) => <button key={b} type="button" aria-pressed={o.by === b} onClick={() => set({ by: b })} className={chip}>{F[b]}</button>)}</div>
          {o.by === "every" && <label className="mt-3 flex flex-col gap-1 text-xs font-medium text-muted-foreground">{F.everyN}<input type="number" inputMode="numeric" min={1} max={desk.pages.length} value={o.every} onChange={(e) => set({ every: Math.max(1, Math.round(+e.target.value) || 1) })} className={field} /></label>}
          {o.by === "ranges" && (
            <label className="mt-3 flex flex-col gap-1 text-xs font-medium text-muted-foreground">
              <span className="sr-only">{F.ranges}</span>
              <input value={o.ranges} data-ranges placeholder={locale === "bn" ? "১-৩, ৪, ৫-৮" : "1-3, 4, 5-8"} aria-invalid={badRange} onChange={(e) => set({ ranges: e.target.value })} className={cn(field, badRange && "border-danger")} />
              <span className={cn("text-xs font-normal", badRange && "text-danger")}>{badRange ? fill(F.rangesBad, { n: n(desk.pages.length) }) : F.rangesHint}</span>
            </label>
          )}
          {files && <p className="mt-2 text-sm font-medium" data-makes={files.length}>{fill(F.makes, { n: n(files.length) })}</p>}
        </section>
      )}
      {o.mode === "images" ? (
        <section>
          <h2 className={head}>{F.kind}</h2>
          <div className={row}>{(["jpg", "png"] as const).map((t) => <button key={t} type="button" aria-pressed={o.type === t} onClick={() => set({ type: t })} className={cn(chip, "uppercase")}>{t}</button>)}</div>
          <h2 className={cn(head, "mt-4")}>{F.fine}</h2>
          <div className={row}>
            <button type="button" aria-pressed={o.dpi === 110} onClick={() => set({ dpi: 110 })} className={chip}>{F.screen}</button>
            <button type="button" aria-pressed={o.dpi === 200} onClick={() => set({ dpi: 200 })} className={chip}>{F.print}</button>
          </div>
        </section>
      ) : (
        <>
          <section>
            <h2 className={head}>{F.size}</h2>
            <div className={row}>{(["same", "light", "under"] as const).map((s) => <button key={s} type="button" data-size={s} aria-pressed={o.size === s} onClick={() => set({ size: s })} className={chip}>{F[s]}</button>)}</div>
            {o.size === "under" && (
              <div className={cn(row, "mt-3")}>
                {[0.5, 1, 2, 5].map((v) => <button key={v} type="button" aria-pressed={o.mb === v} onClick={() => set({ mb: v })} className={chip}>{n(v)} {F.mb}</button>)}
                <label className="flex min-h-11 items-center gap-2 rounded-xl border border-border px-3 text-sm lg:min-h-9"><input type="number" inputMode="decimal" step="0.1" min={0.05} max={500} aria-label={F.own} value={o.mb || ""} onChange={(e) => set({ mb: Math.max(0, Math.min(500, +e.target.value)) })} className="w-14 bg-transparent text-base tabular-nums outline-none lg:text-sm" /> {F.mb}</label>
              </div>
            )}
            {o.size !== "same" && <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{F.sizeText}</p>}
            {o.size === "under" && <div className="mt-2"><Tick id="flat" on={o.flat} onChange={(flat) => set({ flat })} label={F.flat} text={F.flatText} /></div>}
          </section>
          <section className="border-t border-border pt-4">
            <Tick id="lock" on={o.lock} onChange={(lock) => set({ lock })} label={F.lockOn} />
            {o.lock && (
              <div className="mt-2">
                <span className="relative block">
                  <input ref={lockRef} data-lock-word type={seen ? "text" : "password"} autoComplete="new-password" aria-label={F.word} placeholder={F.word} value={o.word} onChange={(e) => set({ word: e.target.value })} className={cn(field, "pr-12")} />
                  <button type="button" onClick={() => setSeen(!seen)} aria-label={seen ? F.hide : F.show} title={seen ? F.hide : F.show} className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted-foreground">{seen ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button>
                </span>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{F.lockText}</p>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
