"use client";

import { RotateCcw, Shuffle, Trophy } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import type { Locale } from "@/lib/i18n/config";
import { formatNumber } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { currentOk, PASSAGES, score, wordStates, words } from "@/lib/tools/typing";
import { cn } from "@/lib/utils";

type Lang = "bn" | "en";
type Best = { wpm: number; accuracy: number };
const DURATIONS = [1, 2, 5, 0] as const; // minutes; 0 = the whole passage
const BEST_KEY = (lang: Lang) => `nd.typing.best.${lang}`;

const chip = "inline-flex h-9 items-center rounded-full px-4 text-sm font-semibold transition";

/** Bangla / English typing practice: a passage, a timer that starts with the first key, words per minute and accuracy. */
export function TypingPractice({ locale, t }: { locale: Locale; t: Dict["tools"] }) {
  const T = t.typing;
  const [lang, setLang] = useState<Lang>(locale);
  const [minutes, setMinutes] = useState<(typeof DURATIONS)[number]>(1);
  const [pick, setPick] = useState(0);
  const [typed, setTyped] = useState("");
  const [start, setStart] = useState<number | null>(null);
  const [end, setEnd] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [best, setBest] = useState<Best | null>(null);
  const box = useRef<HTMLTextAreaElement>(null);

  const passage = PASSAGES[lang][pick % PASSAGES[lang].length];
  const running = start !== null && end === null;
  const elapsed = start === null ? 0 : (end ?? now) - start;
  const limit = minutes * 60_000;
  const s = useMemo(() => score(passage, typed, elapsed), [passage, typed, elapsed]);
  const states = useMemo(() => wordStates(passage, end !== null && typed ? `${typed} ` : typed), [passage, typed, end]);
  const ok = currentOk(passage, typed);
  const n = (v: number) => formatNumber(v, locale);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const raw = localStorage.getItem(BEST_KEY(lang));
        setBest(raw ? (JSON.parse(raw) as Best) : null);
      } catch {
        setBest(null);
      }
    });
  }, [lang]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [running]);

  // Stop at the time limit or at the end of the passage.
  useEffect(() => {
    if (!running) return;
    if ((limit && elapsed >= limit) || s.finished) {
      queueMicrotask(() => {
        const stop = limit && elapsed >= limit ? start! + limit : Date.now();
        setEnd(stop);
        const final = score(passage, typed, stop - start!);
        if (final.wpm > 0 && (!best || final.wpm > best.wpm)) {
          const b = { wpm: final.wpm, accuracy: final.accuracy };
          setBest(b);
          try {
            localStorage.setItem(BEST_KEY(lang), JSON.stringify(b));
          } catch {}
        }
      });
    }
  }, [running, elapsed, limit, s.finished, start, passage, typed, lang, best]);

  const reset = (next?: { lang?: Lang; pick?: number; minutes?: (typeof DURATIONS)[number] }) => {
    if (next?.lang) setLang(next.lang);
    if (next?.pick !== undefined) setPick(next.pick);
    if (next?.minutes !== undefined) setMinutes(next.minutes);
    setTyped("");
    setStart(null);
    setEnd(null);
    setNow(0);
    queueMicrotask(() => box.current?.focus());
  };

  const left = limit ? Math.max(0, limit - elapsed) : elapsed;
  const clock = `${n(Math.floor(left / 60000))}:${n(Math.floor((left % 60000) / 1000)).padStart(2, n(0))}`;
  const all = words(passage);
  const done = end !== null;

  return (
    <div className="flex flex-col gap-4">
      {/* Settings */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-full bg-card p-1 shadow-soft" role="group" aria-label={T.language}>
          {(["bn", "en"] as const).map((l) => (
            <button key={l} type="button" aria-pressed={lang === l} onClick={() => reset({ lang: l, pick: 0 })} className={cn(chip, lang === l ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}>
              {l === "bn" ? "বাংলা" : "English"}
            </button>
          ))}
        </div>
        <div className="flex rounded-full bg-card p-1 shadow-soft" role="group" aria-label={T.time}>
          {DURATIONS.map((m) => (
            <button key={m} type="button" aria-pressed={minutes === m} onClick={() => reset({ minutes: m })} className={cn(chip, "px-3", minutes === m ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}>
              {m ? T.minutes.replace("{n}", n(m)) : T.whole}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => reset({ pick: pick + 1 })} className={cn(chip, "gap-1.5 bg-card shadow-soft hover:bg-muted")}>
          <Shuffle className="size-4" /> {T.another}
        </button>
      </div>

      {/* Live numbers */}
      <dl className="grid grid-cols-4 gap-2" aria-live="off">
        {[
          { label: limit ? T.left : T.elapsed, v: clock, big: true },
          { label: T.wpm, v: n(s.wpm), big: true },
          { label: T.accuracy, v: `${n(s.accuracy)}%` },
          { label: T.best, v: best ? n(best.wpm) : "—" },
        ].map((x) => (
          <div key={x.label} className="rounded-2xl bg-card p-3 text-center shadow-soft">
            <dd className={x.big ? "font-display text-2xl font-bold tabular-nums" : "text-lg font-semibold tabular-nums"}>{x.v}</dd>
            <dt className="text-xs text-muted-foreground">{x.label}</dt>
          </div>
        ))}
      </dl>

      {/* Passage */}
      <section className="rounded-3xl bg-card p-4 shadow-soft sm:p-6">
        <p lang={lang} className="select-none text-[1.15rem] leading-[2.1] sm:text-xl" aria-label={T.passage}>
          {all.map((w, i) => (
            <span
              key={i}
              className={cn(
                "rounded-md px-0.5",
                states[i] === "done" && "text-muted-foreground",
                states[i] === "wrong" && "text-danger line-through decoration-danger/60",
                states[i] === "current" && (ok ? "bg-foreground/[0.07] underline decoration-2 underline-offset-[6px]" : "bg-danger/10 text-danger underline decoration-2 underline-offset-[6px]"),
              )}
            >
              {w}
            </span>
          )).reduce<ReactNode[]>((acc, el, i) => (i ? [...acc, " ", el] : [el]), [])}
        </p>
        <textarea
          ref={box}
          lang={lang}
          value={typed}
          disabled={done}
          onChange={(e) => {
            const v = e.target.value;
            if (start === null && v.trim()) {
              const t0 = Date.now();
              setStart(t0);
              setNow(t0);
            }
            setTyped(v);
          }}
          onPaste={(e) => e.preventDefault()}
          placeholder={T.placeholder}
          aria-label={T.placeholder}
          rows={4}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          className="mt-4 w-full resize-none rounded-2xl border border-border bg-background p-3 text-[1.05rem] leading-relaxed outline-none focus:border-foreground/40 disabled:opacity-60"
        />
        {!start && <p className="mt-2 text-xs text-muted-foreground">{T.hint}</p>}
      </section>

      {/* Result */}
      {done && (
        <section className="flex flex-col items-center gap-3 rounded-3xl bg-card p-6 text-center shadow-soft" aria-live="polite">
          <Trophy className="size-8 text-warning" />
          <p className="font-display text-3xl font-bold">
            {n(s.wpm)} <span className="text-base font-semibold text-muted-foreground">{T.wpm}</span>
          </p>
          <p className="text-sm text-muted-foreground">
            {T.result.replace("{correct}", n(s.correct)).replace("{wrong}", n(s.wrong)).replace("{accuracy}", n(s.accuracy))}
          </p>
          {best && best.wpm === s.wpm && s.wpm > 0 && <p className="text-sm font-semibold text-success">{T.newBest}</p>}
          <p className="max-w-md text-sm text-muted-foreground">{s.accuracy < 90 ? T.tipAccuracy : s.wpm < 20 ? T.tipSlow : T.tipGood}</p>
          <button type="button" onClick={() => reset()} className="mt-1 inline-flex h-11 items-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground hover:opacity-90">
            <RotateCcw className="size-4" /> {T.again}
          </button>
        </section>
      )}
    </div>
  );
}
