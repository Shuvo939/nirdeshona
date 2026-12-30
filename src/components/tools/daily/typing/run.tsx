"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { avro, keyFor, progress, result, ROWS, words, type Lang, type Result, type WordState } from "@/lib/tools/daily/typing";
import type { DailyText } from "@/lib/i18n/daily-studio";
import { cn } from "@/lib/utils";

import { field } from "../../base/parts";

type T = DailyText["type"];
/** `marks`: how long each finished word took. */
type Run = { typed: string; from: number; end: number; last: number; marks: number[] };
const EMPTY: Run = { typed: "", from: 0, end: 0, last: 0, marks: [] };
const clock = () => Date.now();
const finished = (typed: string) => words(typed).length - (/\s$/.test(typed) || !typed ? 0 : 1);
export type Ended = { result: Result; typed: string; marks: number[]; ms: number };

/** One go at a text: the clock starts with the first letter and stops at the limit or at the text's end. */
export function useRun({ text, limit, onEnd }: { text: string; /** Milliseconds; 0: until the text is done. */ limit: number; onEnd: (e: Ended) => void }) {
  const want = useMemo(() => words(text), [text]);
  const [run, setRun] = useState<Run>(EMPTY);
  const [now, setNow] = useState(0);
  const going = run.from > 0 && !run.end;

  const close = (r: Run, at: number) => {
    setRun({ ...r, end: at });
    onEnd({ result: result(want, r.typed, at - r.from, true), typed: r.typed, marks: r.marks, ms: at - r.from });
  };
  const type = (typed: string) => {
    if (run.end) return;
    const t = clock();
    if (!run.from && !typed.trim()) return;
    const from = run.from || t;
    const count = finished(typed);
    const marks = count > run.marks.length ? [...run.marks, t - (run.last || from)] : run.marks.slice(0, count);
    const next: Run = { typed, from, end: 0, last: count > run.marks.length ? t : run.last || from, marks };
    if (limit && t - from >= limit) return close(run, from + limit);
    if (result(want, typed, t - from).finished) return close(next, t);
    setNow(t);
    setRun(next);
  };
  const hand = () => close(run, Math.max(clock(), run.from + 1));
  const reset = () => setRun(EMPTY);

  useEffect(() => {
    if (!going) return;
    const id = window.setInterval(() => setNow(clock()), 250);
    return () => window.clearInterval(id);
  }, [going]);
  useEffect(() => {
    if (!going || !limit) return;
    const id = window.setTimeout(() => close(run, run.from + limit), Math.max(0, run.from + limit - clock()));
    return () => window.clearTimeout(id);
    // `close` is made anew with every letter, as is `run`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [going, limit, run]);

  const gone = !run.from ? 0 : Math.max(0, (run.end || Math.max(now, run.last)) - run.from);
  return { want, typed: run.typed, going, ended: run.end > 0, gone, left: limit ? Math.max(0, limit - gone) : 0, type, hand, reset };
}

const LOOK: Record<WordState, string> = {
  todo: "",
  now: "rounded-md bg-foreground/10 underline decoration-2 underline-offset-[6px]",
  done: "text-muted-foreground",
  wrong: "text-danger line-through decoration-danger/60",
  missed: "text-danger/80 underline decoration-dotted underline-offset-[6px]",
};

/** The text and the box to type it in. The line being typed stays in sight. */
export function Board({ T, lang, want, typed, onType, off, blind, keys, tall }: { T: T; lang: Lang; want: string[]; typed: string; onType: (s: string) => void; off: boolean; /** The job test: right and wrong aren't told. */ blind?: boolean; keys?: boolean; tall?: boolean }) {
  const page = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const card = useRef<HTMLElement>(null);
  /** A phone's keyboard takes half the screen: the text and the box go to the top of what is left. */
  const focus = () => matchMedia("(pointer: coarse)").matches && setTimeout(() => card.current?.scrollIntoView({ block: "start", behavior: "smooth" }), 250);
  const { states, now, fits } = useMemo(() => progress(want, typed), [want, typed]);
  useEffect(() => {
    const el = page.current?.querySelector<HTMLElement>("[data-now]");
    if (el && page.current) page.current.scrollTo({ top: Math.max(0, el.offsetTop - page.current.clientHeight / 3), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [now, want]);
  const part = /\s$/.test(typed) ? "" : (words(typed).pop() ?? "");
  const target = want[now] ?? "";
  const next = !fits ? "" : (Array.from(target)[Array.from(part).length] ?? " ");
  return (
    <section ref={card} className="scroll-mt-20 rounded-2xl bg-card p-3 shadow-soft sm:p-5">
      <div ref={page} lang={lang} aria-label={T.passage} role="group" onClick={() => box.current?.focus()} className={cn("nd-scroll-thin relative cursor-text select-none overflow-y-auto overscroll-contain text-[1.15rem] leading-[2.1] sm:text-xl sm:leading-[2.1]", tall ? "max-h-[13.5rem] lg:max-h-[min(24rem,45dvh)]" : "max-h-44 lg:max-h-60")}>
        {want.map((w, i) => {
          const s = blind && states[i] !== "now" && states[i] !== "todo" ? "done" : states[i];
          return (
            <span key={i}>
              <span data-now={s === "now" || undefined} data-word={s} className={cn("px-0.5", LOOK[s], s === "now" && !fits && !blind && "bg-danger/10 text-danger")}>
                {w}
              </span>{" "}
            </span>
          );
        })}
      </div>
      <textarea
        ref={box} data-typing-box onFocus={focus} lang={lang} value={typed} disabled={off} rows={2} placeholder={T.write} aria-label={T.write}
        onChange={(e) => onType(e.target.value)} onPaste={(e) => e.preventDefault()} onDrop={(e) => e.preventDefault()}
        autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} data-gramm="false"
        className={cn(field, "mt-3 resize-none text-[1.05rem] leading-relaxed disabled:opacity-60 lg:text-[1.05rem]")}
      />
      {!typed && !off && (
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          {T.begin} {lang === "bn" && T.board}
        </p>
      )}
      {keys && !off && (lang === "en" ? <Keys T={T} next={next} /> : <AvroHint T={T} word={target} />)}
    </section>
  );
}

function AvroHint({ T, word }: { T: T; word: string }) {
  const k = avro(word);
  if (!k) return null;
  return (
    <p data-avro className="mt-3 flex items-center gap-2 border-t border-border pt-3 text-sm text-muted-foreground">
      {T.avro} <kbd className="rounded-lg border border-border bg-background px-2.5 py-1 font-mono text-base text-foreground">{k}</kbd>
    </p>
  );
}

/** One soft colour for each finger, the same on both hands. */
const TINT = ["bg-rose-500/15", "bg-amber-500/15", "bg-emerald-500/15", "bg-sky-500/15", "", "bg-violet-500/15", "bg-emerald-500/15", "bg-amber-500/15", "bg-rose-500/15"];
/** The keyboard with the next key lit and the finger named: on computers only, a phone has its own. */
function Keys({ T, next }: { T: T; next: string }) {
  const k = next ? keyFor(next) : null;
  const names = T.finger.split("|");
  const finger = !k ? "" : k.finger === 4 ? names[4] : (k.finger < 4 ? T.left : T.right).replace("{f}", names[k.finger]);
  const cap = (lit: boolean) => cn("grid h-9 place-items-center rounded-lg text-sm font-medium transition-colors", lit && "!bg-foreground !text-background");
  // With shift, the other hand holds it.
  const shift = k?.shift ? (k.finger < 4 ? "right" : "left") : "";
  return (
    <div data-keys className="mt-4 hidden border-t border-border pt-4 lg:block" aria-hidden>
      <div className="mx-auto flex max-w-2xl flex-col gap-1">
        {ROWS.map((row, r) => (
          <div key={row} className="flex gap-1" style={{ paddingLeft: ["0", "1.6rem", "2.2rem", "0"][r] }}>
            {r === 3 && <span className={cn(cap(shift === "left"), "w-[3rem] bg-muted text-xs text-muted-foreground")}>shift</span>}
            {[...row].map((c) => (
              <span key={c} className={cn(cap(k?.key === c), "min-w-0 flex-1", TINT[keyFor(c)?.finger ?? 4])}>
                {c}
              </span>
            ))}
            {r === 3 && <span className={cn(cap(shift === "right"), "w-[4.4rem] bg-muted text-xs text-muted-foreground")}>shift</span>}
          </div>
        ))}
        <span className={cn(cap(k?.key === " "), "mx-auto w-1/2 bg-muted text-xs text-muted-foreground")}>{T.space}</span>
      </div>
      <p className="mt-2 text-center text-sm text-muted-foreground">{finger}&nbsp;</p>
    </div>
  );
}
