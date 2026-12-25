"use client";

import { History, ListChecks, PenLine, RotateCcw, Shuffle, Trash2, Trophy } from "@/components/icons";

import { SelectBar, SelectBox, selectBarBtn, useConfirm, useSelection } from "@/components/ui/confirm";
import { DELETE_UI } from "@/lib/i18n/delete-strings";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import type { Locale } from "@/lib/i18n/config";
import { formatDate, formatNumber } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { currentOk, PASSAGES, score, wordStates, words } from "@/lib/tools/typing";
import { cn } from "@/lib/utils";

import { useStored } from "./ui";

type Lang = "bn" | "en";
type Best = { wpm: number; accuracy: number };
type Attempt = { at: number; wpm: number; accuracy: number; lang: Lang };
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
  const [src, setSrc] = useState<"set" | "own">("set");
  const [own, setOwn] = useStored("nd.typing.own.v1", "", (v) => typeof v === "string");
  const [draft, setDraft] = useState("");
  const [hist, setHist] = useStored<Attempt[]>("nd.typing.hist.v1", [], Array.isArray);

  const passage = src === "own" && own.trim() ? own.trim().replace(/\s+/g, " ").slice(0, 3000) : PASSAGES[lang][pick % PASSAGES[lang].length];
  const running = start !== null && end === null;
  const elapsed = start === null ? 0 : (end ?? now) - start;
  const limit = minutes * 60_000;
  const s = useMemo(() => score(passage, typed, elapsed), [passage, typed, elapsed]);
  const states = useMemo(() => wordStates(passage, end !== null && typed ? `${typed} ` : typed), [passage, typed, end]);
  const ok = currentOk(passage, typed);
  const n = (v: number) => formatNumber(v, locale);
  const [confirm, dialog] = useConfirm(locale);
  const sel = useSelection();
  const D = DELETE_UI[locale];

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
        if (final.correct + final.wrong > 0) setHist((h) => [{ at: Date.now(), wpm: final.wpm, accuracy: final.accuracy, lang }, ...h].slice(0, 20));
        if (final.wpm > 0 && (!best || final.wpm > best.wpm)) {
          const b = { wpm: final.wpm, accuracy: final.accuracy };
          setBest(b);
          try {
            localStorage.setItem(BEST_KEY(lang), JSON.stringify(b));
          } catch {}
        }
      });
    }
  }, [running, elapsed, limit, s.finished, start, passage, typed, lang, best, setHist]);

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
  const typedWords = words(typed);
  const progress = all.length ? Math.min(100, (Math.min(typedWords.length, all.length) / all.length) * 100) : 0;
  const mistakes = done ? typedWords.flatMap((w, i) => (all[i] !== undefined && w !== all[i] ? [{ want: all[i], got: w }] : [])).slice(0, 12) : [];
  const mine = hist.filter((h) => h.lang === lang);
  const avg = mine.length ? Math.round(mine.reduce((a, h) => a + h.wpm, 0) / mine.length) : 0;
  const maxWpm = Math.max(1, ...mine.map((h) => h.wpm));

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
        <div className="flex rounded-full bg-card p-1 shadow-soft" role="group">
          <button type="button" aria-pressed={src === "set"} onClick={() => (setSrc("set"), reset())} className={cn(chip, "px-3", src === "set" ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}>
            {T.sets}
          </button>
          <button type="button" aria-pressed={src === "own"} onClick={() => (setSrc("own"), setDraft(own), reset())} className={cn(chip, "gap-1.5 px-3", src === "own" ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}>
            <PenLine className="size-4" /> {T.own}
          </button>
        </div>
        {src === "set" && (
          <button type="button" onClick={() => reset({ pick: pick + 1 })} className={cn(chip, "gap-1.5 bg-card shadow-soft hover:bg-muted")}>
            <Shuffle className="size-4" /> {T.another}
          </button>
        )}
      </div>

      {src === "own" && (
        <section className="flex flex-col gap-2 rounded-3xl bg-card p-4 shadow-soft">
          <textarea value={draft} onChange={(e) => setDraft(e.target.value.slice(0, 3000))} rows={3} placeholder={T.ownPh} aria-label={T.own} className="w-full resize-y rounded-2xl border border-border bg-background p-3 text-[15px] outline-none focus:border-foreground/40" />
          <button type="button" disabled={!draft.trim() || draft === own} onClick={() => (setOwn(draft), reset())} className="self-end rounded-full bg-foreground px-4 py-2 text-sm font-semibold text-background disabled:opacity-40">
            {T.useOwn}
          </button>
        </section>
      )}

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
        <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label={T.progress} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)}>
          <div className="h-full rounded-full bg-foreground transition-[width]" style={{ width: `${progress}%` }} />
        </div>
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
          {mistakes.length > 0 && (
            <div className="w-full max-w-lg text-left">
              <p className="mb-2 text-sm font-semibold">{T.mistakes}</p>
              <ul className="flex flex-wrap gap-2">
                {mistakes.map((m, i) => (
                  <li key={i} lang={lang} className="rounded-xl bg-muted px-3 py-1.5 text-sm">
                    <span className="font-semibold text-success">{m.want}</span> <span className="text-xs text-muted-foreground">· {T.typedAs}</span> <span className="text-danger line-through">{m.got}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <button type="button" onClick={() => reset()} className="mt-1 inline-flex h-11 items-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground hover:opacity-90">
            <RotateCcw className="size-4" /> {T.again}
          </button>
        </section>
      )}

      {/* History */}
      <section className="rounded-3xl bg-card p-5 shadow-soft">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-bold">
            <History className="size-4" /> {T.history}
          </h2>
          {mine.length > 0 && !sel.on && (
            <button type="button" onClick={sel.start} className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold text-muted-foreground hover:bg-muted">
              <ListChecks className="size-3.5" /> {D.select}
            </button>
          )}
        </div>
        {mine.length === 0 ? (
          <p className="text-sm text-muted-foreground">{T.noHistory}</p>
        ) : sel.on ? (
          <>
            <ul className="flex flex-col divide-y divide-border">
              {mine.map((h) => (
                <li key={h.at} className="flex items-center gap-2 py-1">
                  <SelectBox checked={sel.has(String(h.at))} onChange={() => sel.toggle(String(h.at))} label={formatDate(new Date(h.at), locale, true)} />
                  <button type="button" onClick={() => sel.toggle(String(h.at))} className="flex min-w-0 flex-1 items-center justify-between gap-3 text-left text-sm">
                    <span className="text-muted-foreground">{formatDate(new Date(h.at), locale, true)}</span>
                    <span className="tabular-nums">
                      <span className="font-semibold">{n(h.wpm)}</span> {T.wpm} · {n(h.accuracy)}%
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="mt-3">
              <SelectBar locale={locale} count={sel.ids.size} total={mine.length} onAll={() => sel.setAll(mine.map((h) => String(h.at)))} onDone={sel.stop}>
                <button
                  type="button"
                  disabled={!sel.ids.size}
                  onClick={async () => {
                    const ids = sel.ids;
                    if (!(await confirm({ title: D.deleteSelected, mode: "forever", count: ids.size }))) return;
                    setHist((xs) => xs.filter((x) => !ids.has(String(x.at))));
                    sel.stop();
                  }}
                  className={selectBarBtn}
                >
                  <Trash2 className="size-4" /> {D.deleteSelected}
                </button>
              </SelectBar>
            </div>
          </>
        ) : (
          <>
            <p className="mb-3 text-sm text-muted-foreground">
              {T.avg}: <span className="font-semibold text-foreground">{n(avg)}</span> {T.wpm}
            </p>
            <div className="flex h-28 items-end gap-1.5" aria-hidden>
              {[...mine].reverse().map((h) => (
                <div key={h.at} className="flex flex-1 flex-col items-center justify-end gap-1" title={`${h.wpm} · ${h.accuracy}%`}>
                  <span className="text-[10px] tabular-nums text-muted-foreground">{n(h.wpm)}</span>
                  <div className={cn("w-full max-w-8 rounded-t-md", h.accuracy >= 90 ? "bg-foreground" : "bg-foreground/40")} style={{ height: `${Math.max(6, (h.wpm / maxWpm) * 80)}px` }} />
                </div>
              ))}
            </div>
          </>
        )}
      </section>
      {dialog}
    </div>
  );
}
