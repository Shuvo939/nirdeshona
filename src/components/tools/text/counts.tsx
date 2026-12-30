"use client";

import { useMemo } from "react";

import { ChevronDown } from "@/components/icons";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { TextStudioText } from "@/lib/i18n/text-studio";
import { countText } from "@/lib/tools/grades";
import { textStats, topWords } from "@/lib/tools/text";
import { LIMITS, usedOf, type Limit, type LimitKey, type Unit } from "@/lib/tools/writing/limits";
import { cn } from "@/lib/utils";

import { field, fill } from "../base/parts";
import { useStored } from "../ui";
import { card } from "./parts";

const KEYS = Object.keys(LIMITS) as LimitKey[];

/** Everything that can be counted about a text, and the limit it has to fit in. */
export function Counts({ text, selected, L, locale }: { text: string; selected: string; L: TextStudioText; locale: Locale }) {
  const now = selected.trim() ? selected : text;
  const c = useMemo(() => countText(now), [now]);
  const x = useMemo(() => textStats(now), [now]);
  const top = useMemo(() => topWords(now, 8), [now]);
  const [key, setKey] = useStored<LimitKey>("nd.tools.text.limit.v1", "sms", (v) => typeof v === "string" && v in LIMITS);
  const [own, setOwn] = useStored<Limit>("nd.tools.text.own.v1", { ...LIMITS.own }, (v) => !!v && typeof v === "object" && (v as Limit).max > 0);
  const n = (v: number) => formatNumber(v, locale);
  const S = L.st;
  const u = usedOf(key, now, own);
  const pct = Math.min(100, (u.used / u.max) * 100);
  const over = !u.least && u.used > u.max;
  const unit = u.unit === "words" ? L.words : L.chars;
  const small: [string, string][] = [
    [L.noSpaces, n(c.noSpaces)],
    [S.sentences, n(c.sentences)],
    [S.paragraphs, n(c.paragraphs)],
    [S.lines, n(now ? now.split("\n").length : 0)],
    [S.reading, fill(S.minutes, { n: n(c.readingMinutes) })],
    [S.speaking, fill(S.minutes, { n: n(x.speakingMinutes) })],
  ];
  const more: [string, string][] = [
    [S.unique, n(x.unique)],
    [S.avgWord, n(x.avgWord)],
    [S.longest, fill(S.nWords, { n: n(x.longestSentence) })],
    [S.bn, n(x.bnLetters)],
    [S.en, n(x.enLetters)],
    [S.digits, n(x.digits)],
  ];
  const rows = (list: [string, string][]) =>
    list.map(([a, b]) => (
      <div key={a} className="flex items-baseline justify-between gap-3 py-1.5 text-sm">
        <dt className="text-muted-foreground">{a}</dt>
        <dd className="font-semibold tabular-nums">{b}</dd>
      </div>
    ));
  return (
    <>
      <section data-counts className={cn(card, "p-5")}>
        {selected.trim() && <p className="mb-1 text-xs font-semibold text-success">{L.ed.ofSelected}</p>}
        <dl className="grid grid-cols-2 gap-4">
          <div><dd data-words className="text-4xl font-bold leading-tight tabular-nums">{n(c.words)}</dd><dt className="text-sm text-muted-foreground">{L.words}</dt></div>
          <div><dd data-chars className="text-4xl font-bold leading-tight tabular-nums">{n(c.characters)}</dd><dt className="text-sm text-muted-foreground">{L.chars}</dt></div>
        </dl>
        <dl className="mt-3 divide-y divide-border border-t border-border">{rows(small)}</dl>
        <details className="group border-t border-border">
          <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between text-sm font-semibold">{S.more} <ChevronDown className="size-4 transition group-open:rotate-180" /></summary>
          <dl className="divide-y divide-border">{rows(more)}</dl>
        </details>
      </section>

      <section className={cn(card, "p-5")}>
        <h2 className="mb-2 font-semibold">{L.li.title}</h2>
        <select data-limit value={key} onChange={(e) => setKey(e.target.value as LimitKey)} aria-label={L.li.title} className={field}>
          {KEYS.map((k) => (
            <option key={k} value={k}>{L.li.names[k]}{k !== "own" && k !== "sms" ? ` · ${n(LIMITS[k].max)}` : ""}</option>
          ))}
        </select>
        {key === "own" && (
          <div className="mt-2 grid grid-cols-[1fr_4.5rem_1fr] gap-2">
            <select aria-label={L.li.title} value={own.least ? "least" : "most"} onChange={(e) => setOwn({ ...own, least: e.target.value === "least" })} className={cn(field, "px-2")}>
              <option value="most">{L.li.most}</option>
              <option value="least">{L.li.least}</option>
            </select>
            <input inputMode="numeric" aria-label={L.li.n} value={own.max} onChange={(e) => setOwn({ ...own, max: Math.max(1, Math.min(999_999, Number(e.target.value.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/\D/g, "")) || 1)) })} className={cn(field, "px-2 text-center")} />
            <select aria-label={L.li.unit} value={own.unit} onChange={(e) => setOwn({ ...own, unit: e.target.value as Unit })} className={cn(field, "px-2")}>
              <option value="words">{L.words}</option>
              <option value="chars">{L.chars}</option>
              <option value="noSpaces">{L.noSpaces}</option>
            </select>
          </div>
        )}
        <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label={L.li.title} aria-valuemin={0} aria-valuemax={u.max} aria-valuenow={Math.min(u.used, u.max)}>
          <div className={cn("h-full rounded-full transition-[width]", over ? "bg-danger" : u.least ? (pct >= 100 ? "bg-success" : "bg-foreground/60") : pct > 85 ? "bg-amber-500" : "bg-success")} style={{ width: `${pct}%` }} />
        </div>
        <p data-limit-now className={cn("mt-2 flex justify-between gap-2 text-sm font-semibold tabular-nums", over && "text-danger")}>
          <span>{n(u.used)} / {n(u.max)} {unit}</span>
          <span>{u.least ? (u.used >= u.max ? L.li.met : fill(L.li.need, { n: n(u.max - u.used) })) : fill(over ? L.li.over : L.li.left, { n: n(Math.abs(u.max - u.used)) })}</span>
        </p>
        {key === "sms" && <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{!!u.parts && `${fill(L.li.sms, { n: n(u.parts) })}${locale === "bn" ? "।" : "."} `}{L.li.smsBn}</p>}
      </section>

      <section className={cn(card, "p-5")}>
        <h2 className="mb-2 font-semibold">{S.top}</h2>
        {top.length ? (
          <ol className="flex flex-col gap-2">
            {top.map((w) => (
              <li key={w.word} className="text-sm">
                <p className="flex justify-between gap-2"><span className="truncate font-medium">{w.word}</span><span className="shrink-0 tabular-nums text-muted-foreground">{fill(S.times, { n: n(w.count) })}</span></p>
                <div className="mt-1 h-1.5 rounded-full bg-muted"><div className="h-full rounded-full bg-foreground/60" style={{ width: `${(w.count / top[0].count) * 100}%` }} /></div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-muted-foreground">{S.topNone}</p>
        )}
      </section>
    </>
  );
}
