"use client";

import { Copy, Download, Eraser, Undo2 } from "@/components/icons";
import { useDeferredValue, useMemo, useState } from "react";

import { toast } from "@/components/community/toast";
import type { Locale } from "@/lib/i18n/config";
import { formatNumber } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { countText } from "@/lib/tools/grades";
import { textStats, topWords, transform, type Transform } from "@/lib/tools/text";
import { cn } from "@/lib/utils";

import { field, panel, useStored } from "./ui";

type Limit = "sms" | "x" | "meta" | "title" | "custom";
const TRANSFORMS: Transform[] = ["spaces", "lines", "sentence", "title", "upper", "lower", "bnDigits", "enDigits"];

/** Word counter and text clean-up: live counts, limits, most used words, case and digit tools. Text stays in the browser. */
export function WordCounter({ locale, t }: { locale: Locale; t: Dict["tools"] }) {
  const W = t.wc;
  const [text, setText] = useStored("nd.tools.words.v1", "", (v) => typeof v === "string");
  const [history, setHistory] = useState<string[]>([]);
  const [limit, setLimit] = useStored<Limit>("nd.tools.words.limit.v1", "sms", (v) => typeof v === "string");
  const [custom, setCustom] = useStored("nd.tools.words.custom.v1", { n: 300, unit: "words" as "words" | "chars" }, (v) => !!v && typeof v === "object");
  const slow = useDeferredValue(text);
  const c = useMemo(() => countText(slow), [slow]);
  const x = useMemo(() => textStats(slow), [slow]);
  const top = useMemo(() => topWords(slow, 8), [slow]);
  const n = (v: number) => formatNumber(v, locale);
  const min = (v: number) => t.minutes.replace("{n}", n(v));

  const change = (next: string) => {
    if (next === text) return;
    setHistory((h) => [...h.slice(-19), text]);
    setText(next);
  };

  const unicode = /[^\x00-\x7F]/.test(slow);
  const limits: Record<Limit, { max: number; unit: "chars" | "words"; label: string }> = {
    sms: { max: unicode ? 70 : 160, unit: "chars", label: `${W.limitNames.sms} · ${n(unicode ? 70 : 160)}` },
    x: { max: 280, unit: "chars", label: `${W.limitNames.x} · ${n(280)}` },
    meta: { max: 160, unit: "chars", label: `${W.limitNames.meta} · ${n(160)}` },
    title: { max: 60, unit: "chars", label: `${W.limitNames.title} · ${n(60)}` },
    custom: { max: Math.max(1, custom.n), unit: custom.unit, label: W.limitNames.custom },
  };
  const L = limits[limit] ?? limits.sms;
  const used = L.unit === "chars" ? c.characters : c.words;
  const pct = Math.min(100, (used / L.max) * 100);
  const over = used > L.max;
  const smsParts = limit === "sms" && c.characters > 0 ? Math.ceil(c.characters / (unicode ? 67 : 153)) : 0;

  const stats = [
    { label: t.wordsN, v: n(c.words), big: true },
    { label: t.chars, v: n(c.characters), big: true },
    { label: t.sentences, v: n(c.sentences) },
    { label: t.paragraphs, v: n(c.paragraphs) },
    { label: t.reading, v: min(c.readingMinutes) },
    { label: W.speaking, v: min(x.speakingMinutes) },
  ];
  const more = [
    { label: t.charsNoSpace, v: n(c.noSpaces) },
    { label: W.unique, v: n(x.unique) },
    { label: W.avgWord, v: formatNumber(x.avgWord, locale) },
    { label: W.longest, v: W.wordsUnit.replace("{n}", n(x.longestSentence)) },
    { label: W.bn, v: n(x.bnLetters) },
    { label: W.en, v: n(x.enLetters) },
    { label: W.digits, v: n(x.digits) },
    { label: W.lines, v: n(x.lines) },
  ];
  const btn = "inline-flex h-10 items-center gap-1.5 rounded-full border border-border px-4 text-sm font-semibold transition hover:bg-muted disabled:opacity-40";

  return (
    <div className="flex flex-col gap-5">
      <dl className="grid grid-cols-3 gap-2 sm:grid-cols-6" aria-live="polite">
        {stats.map((s) => (
          <div key={s.label} className={cn("rounded-2xl p-3 text-center shadow-soft", s.big ? "bg-foreground text-background" : "bg-card")}>
            <dd className={s.big ? "font-display text-2xl font-bold tabular-nums sm:text-3xl" : "text-lg font-semibold tabular-nums"}>{s.v}</dd>
            <dt className={cn("text-xs", s.big ? "opacity-70" : "text-muted-foreground")}>{s.label}</dt>
          </div>
        ))}
      </dl>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section className="flex min-w-0 flex-col rounded-3xl bg-card shadow-soft">
          <div className="nd-scroll-thin flex gap-1.5 overflow-x-auto border-b border-border p-3" role="toolbar" aria-label={W.fix}>
            {TRANSFORMS.map((k) => (
              <button key={k} type="button" disabled={!text} onClick={() => change(transform(text, k))} className="h-9 shrink-0 rounded-full bg-muted px-3 text-xs font-semibold transition hover:bg-foreground hover:text-background disabled:opacity-40 sm:text-sm">
                {W.tf[k]}
              </button>
            ))}
          </div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t.typeHere}
            aria-label={t.typeHere}
            rows={14}
            spellCheck
            className="min-h-72 w-full flex-1 resize-y bg-transparent p-5 text-[1.05rem] leading-relaxed outline-none"
          />
          <div className="flex flex-wrap items-center gap-2 border-t border-border p-3">
            <p className="mr-auto hidden text-xs text-muted-foreground sm:block">{W.saved}</p>
            <button type="button" disabled={!history.length} onClick={() => (setText(history.at(-1) ?? ""), setHistory((h) => h.slice(0, -1)))} className={btn} aria-label={W.undo} title={W.undo}>
              <Undo2 className="size-4" />
            </button>
            <button type="button" disabled={!text} onClick={() => navigator.clipboard?.writeText(text).then(() => toast(t.copy + " ✓"))} className={btn}>
              <Copy className="size-4" /> {t.copy}
            </button>
            <button
              type="button"
              disabled={!text}
              onClick={() => {
                const a = document.createElement("a");
                a.href = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
                a.download = "nirdeshona-text.txt";
                a.click();
                setTimeout(() => URL.revokeObjectURL(a.href), 1000);
              }}
              className={btn}
            >
              <Download className="size-4" /> <span className="hidden sm:inline">{W.download}</span>
            </button>
            <button type="button" disabled={!text} onClick={() => change("")} className={cn(btn, "border-transparent text-muted-foreground")}>
              <Eraser className="size-4" /> {t.clear}
            </button>
          </div>
        </section>

        <aside className="flex flex-col gap-5">
          <section className={panel}>
            <h2 className="mb-3 font-bold">{W.limits}</h2>
            <select value={limit} onChange={(e) => setLimit(e.target.value as Limit)} aria-label={W.limits} className={field}>
              {(Object.keys(limits) as Limit[]).map((k) => (
                <option key={k} value={k}>
                  {limits[k].label}
                </option>
              ))}
            </select>
            {limit === "custom" && (
              <div className="mt-2 flex gap-2">
                <input type="number" min={1} value={custom.n} onChange={(e) => setCustom({ ...custom, n: Math.max(1, Number(e.target.value) || 1) })} aria-label={W.limitNames.custom} className={cn(field, "w-28")} />
                <select value={custom.unit} onChange={(e) => setCustom({ ...custom, unit: e.target.value as "words" | "chars" })} aria-label={W.unitWords} className={field}>
                  <option value="words">{W.unitWords}</option>
                  <option value="chars">{W.unitChars}</option>
                </select>
              </div>
            )}
            <div className="mt-4 h-3 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={L.max} aria-valuenow={used}>
              <div className={cn("h-full rounded-full transition-all", over ? "bg-danger" : pct > 85 ? "bg-amber-500" : "bg-success")} style={{ width: `${pct}%` }} />
            </div>
            <p className={cn("mt-2 flex justify-between text-sm font-semibold tabular-nums", over && "text-danger")}>
              <span>
                {n(used)} / {n(L.max)} {L.unit === "chars" ? W.unitChars : W.unitWords}
              </span>
              <span>{over ? W.over.replace("{n}", n(used - L.max)) : W.left.replace("{n}", n(L.max - used))}</span>
            </p>
            {smsParts > 1 && <p className="mt-1 text-xs text-muted-foreground">SMS × {n(smsParts)}</p>}
          </section>

          <section className={panel}>
            <h2 className="mb-3 font-bold">{W.top}</h2>
            {top.length === 0 ? (
              <p className="text-sm text-muted-foreground">{W.topNone}</p>
            ) : (
              <ol className="flex flex-col gap-2">
                {top.map((w) => (
                  <li key={w.word} className="text-sm">
                    <div className="flex justify-between gap-2">
                      <span className="truncate font-semibold">{w.word}</span>
                      <span className="shrink-0 tabular-nums text-muted-foreground">
                        {W.times.replace("{n}", n(w.count))} · {formatNumber(w.share, locale)}%
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 rounded-full bg-muted">
                      <div className="h-full rounded-full bg-foreground/70" style={{ width: `${(w.count / top[0].count) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <details className={cn(panel, "group")} open>
            <summary className="cursor-pointer list-none font-bold">{W.more}</summary>
            <dl className="mt-3 grid grid-cols-2 gap-2">
              {more.map((s) => (
                <div key={s.label} className="rounded-2xl bg-muted/70 px-3 py-2">
                  <dd className="font-semibold tabular-nums">{s.v}</dd>
                  <dt className="text-xs text-muted-foreground">{s.label}</dt>
                </div>
              ))}
            </dl>
          </details>
        </aside>
      </div>
      <p className="text-xs text-muted-foreground sm:hidden">{W.saved}</p>
    </div>
  );
}
