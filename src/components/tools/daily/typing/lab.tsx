"use client";

import { useMemo, useState } from "react";

import { BriefcaseBusiness, GraduationCap, History, Keyboard, ListChecks, RotateCcw, Shuffle, Target, Trash2, TrendingUp } from "@/components/icons";
import { SelectBar, SelectBox, selectBarBtn, useConfirm, useSelection } from "@/components/ui/confirm";
import { toBanglaDigits } from "@/lib/tools/amount-words";
import { formatDate, type Locale } from "@/lib/i18n/config";
import type { DailyText } from "@/lib/i18n/daily-studio";
import { DELETE_UI } from "@/lib/i18n/delete-strings";
import { learn, match, weak, words, type Lang, type Trouble } from "@/lib/tools/daily/typing";
import { known, stageText, weakText } from "@/lib/tools/daily/typing-lesson";
import { STAGES, TEXTS, type Stage } from "@/lib/tools/daily/typing-words";
import { cn } from "@/lib/utils";

import { DeskSide } from "../../base/desk";
import { chip, field, fill, softBtn } from "../../base/parts";
import { Segmented, useStored } from "../../ui";
import { JobTest } from "./job";
import { Mistakes, Numbers, time } from "./parts";
import { Board, useRun, type Ended } from "./run";

export type Mode = "learn" | "text" | "job";
type Saved = { lang: Lang; mode: Mode; minutes: number; stage: Stage | "mine"; keys: boolean; trouble: Record<Lang, Trouble> };
/** Results from before the lab have no `mode`. */
export type Attempt = { at: number; wpm: number; accuracy: number; lang: Lang; mode?: Mode };
const MINUTES = [1, 2, 5, 0];
const start = (lang: Lang): Saved => ({ lang, mode: "learn", minutes: 1, stage: STAGES[lang][0], keys: true, trouble: { bn: {}, en: {} } });
const valid = (v: unknown) => {
  const x = v as Saved | null;
  return !!x && (x.lang === "bn" || x.lang === "en") && ["learn", "text", "job"].includes(x.mode) && MINUTES.includes(x.minutes) && !!x.trouble?.bn && !!x.trouble.en && (x.stage === "mine" || (STAGES[x.lang] as readonly string[]).includes(x.stage));
};
const stamp = () => Date.now();
const MODES = [["learn", GraduationCap, "learnText"], ["text", Keyboard, "textText"], ["job", BriefcaseBusiness, "jobText"]] as const;

/** Bangla and English typing: lessons made of the letters one gets wrong, short texts, and the test of a government job. */
export function TypingLab({ locale, L }: { locale: Locale; L: DailyText }) {
  const T = L.type;
  const [s, setS] = useStored<Saved>("nd.typing.lab.v1", () => start(locale), valid);
  const [own, setOwn] = useStored("nd.typing.own.v1", "", (v) => typeof v === "string");
  const [hist, setHist] = useStored<Attempt[]>("nd.typing.hist.v1", [], Array.isArray);
  const [mine, setMine] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const [seed, setSeed] = useState(0);
  const [confirm, dialog] = useConfirm(locale);
  const n = (v: number) => (locale === "bn" ? toBanglaDigits(v) : String(v));
  const { lang, mode, stage } = s;
  const set = (p: Partial<Saved>) => setS((o) => ({ ...o, ...p }));

  const bad = useMemo(() => {
    const k = known(lang);
    return weak(s.trouble[lang]).filter((w) => k.has(w.piece));
  }, [s.trouble, lang]);
  // The lesson must not change under one's hands when the counts do: the letters are taken when it is made.
  const [aim, setAim] = useState<string[]>([]);
  const text = useMemo(() => {
    if (mode === "learn") return stage === "mine" ? weakText(lang, aim, 28, seed) : stageText(lang, stage, 28, seed);
    if (mine && own.trim()) return own.trim().replace(/\s+/g, " ").slice(0, 6000);
    return TEXTS[lang][seed % TEXTS[lang].length];
  }, [mode, stage, lang, aim, seed, mine, own]);

  const keep = (e: Ended, m: Mode, l: Lang, passage: string[]) => {
    if (!e.result.strokes) return;
    const pairs = match(passage, words(e.typed));
    setS((o) => {
      let t = o.trouble[l];
      pairs.forEach((p, i) => {
        // The last word may be only half typed when the time ran out.
        if (p.at >= 0 && (p.ok || i < pairs.length - 1)) t = learn(t, passage[p.at], p.got, e.marks[i] ?? 0, l);
      });
      return { ...o, trouble: { ...o.trouble, [l]: t } };
    });
    setHist((h) => [{ at: stamp(), wpm: Math.round(e.result.wpm), accuracy: e.result.accuracy, lang: l, mode: m }, ...h].slice(0, 60));
  };

  const go = (p: Partial<Saved>) => {
    const next = { ...s, ...p };
    if (p.lang && p.lang !== s.lang) next.stage = STAGES[p.lang][0];
    if (next.stage === "mine") {
      if (!bad.length || next.lang !== s.lang) next.stage = STAGES[next.lang][0];
      else setAim(bad.map((x) => x.piece));
    }
    setS(next);
    setSeed((x) => x + 1);
  };

  const past = hist.filter((h) => h.lang === lang);
  return (
    <div data-typing={mode} className="flex flex-col gap-3 sm:gap-4">
      <DeskSide at="left" label={T.modes} body="flex flex-col gap-3 lg:gap-5">
        <div role="group" aria-label={T.modes} className="grid grid-cols-3 gap-2 lg:grid-cols-1 lg:gap-1">
          {MODES.map(([m, Icon, sub]) => (
            <button key={m} type="button" aria-pressed={mode === m} data-mode={m} onClick={() => go({ mode: m })} className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl border border-border bg-card px-2 py-2 text-center text-xs font-semibold leading-tight transition hover:bg-muted aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background lg:flex-row lg:justify-start lg:gap-3 lg:border-transparent lg:px-3 lg:text-left lg:text-sm">
              <Icon className="size-5 shrink-0" aria-hidden />
              <span>
                {T[m]} <span className="block text-xs font-normal opacity-70 max-lg:hidden">{T[sub]}</span>
              </span>
            </button>
          ))}
        </div>
        {mode !== "job" && <Segmented label={T.lang} value={lang} onChange={(l) => go({ lang: l })} options={[{ id: "bn", label: T.bn }, { id: "en", label: T.en }]} />}
        {mode === "learn" && (
          <div role="group" aria-label={T.stages} className="nd-scroll-thin flex gap-2 overflow-x-auto max-lg:-mx-4 max-lg:px-4 lg:shrink-0 lg:flex-col lg:gap-1 lg:overflow-visible">
            <p className="hidden px-3 text-xs font-semibold text-muted-foreground lg:block">{T.stages}</p>
            {bad.length > 0 && (
              <button type="button" data-stage="mine" aria-pressed={stage === "mine"} onClick={() => go({ stage: "mine" })} className={cn(chip, "shrink-0 max-lg:bg-card lg:min-h-11 lg:justify-start lg:gap-3")}>
                <Target className="size-4 shrink-0" aria-hidden /> {T.mine}
              </button>
            )}
            {(STAGES[lang] as readonly Stage[]).map((x, i) => (
              <button key={x} type="button" data-stage={x} aria-pressed={stage === x} onClick={() => go({ stage: x })} className={cn(chip, "shrink-0 max-lg:bg-card lg:min-h-10 lg:justify-start lg:gap-3 lg:border-transparent")}>
                <span className="w-4 text-center tabular-nums opacity-60" aria-hidden>{n(i + 1)}</span> {T[x]}
              </button>
            ))}
          </div>
        )}
        {mode === "text" && (
          <>
            <div role="group" aria-label={T.time} className="nd-scroll-thin flex gap-2 overflow-x-auto lg:flex-wrap">
              {MINUTES.map((m) => (
                <button key={m} type="button" aria-pressed={s.minutes === m} onClick={() => go({ minutes: m })} className={cn(chip, "shrink-0 max-lg:bg-card")}>
                  {m ? fill(T.min, { n: n(m) }) : T.whole}
                </button>
              ))}
            </div>
            <Segmented label={T.from} value={mine ? "own" : "ready"} onChange={(v) => (setMine(v === "own"), setDraft(v === "own" ? own : null), setSeed((x) => x + 1))} options={[{ id: "ready", label: T.ready }, { id: "own", label: T.own }]} />
            {mine && (
              <div className="flex flex-col gap-2">
                <textarea value={draft ?? own} onChange={(e) => setDraft(e.target.value.slice(0, 6000))} rows={3} placeholder={T.ownPh} aria-label={T.own} className={cn(field, "resize-y")} />
                <button type="button" disabled={!(draft ?? "").trim() || draft === own} onClick={() => (setOwn(draft ?? ""), setSeed((x) => x + 1))} className={softBtn}>{T.useOwn}</button>
              </div>
            )}
          </>
        )}
        {mode !== "job" && (
          <label className={cn("flex min-h-11 items-center gap-3 text-sm font-medium lg:px-3", lang === "en" && "max-lg:hidden")}>
            <input type="checkbox" checked={s.keys} onChange={(e) => set({ keys: e.target.checked })} className="size-5 shrink-0 accent-foreground" /> {T.keys}
          </label>
        )}
      </DeskSide>

      {mode === "job" ? <JobTest T={T} n={n} locale={locale} confirm={confirm} onEnd={(e, l, passage) => keep(e, "job", l, passage)} /> : <Practice key={`${mode}|${lang}|${stage}|${seed}|${s.minutes}|${mine}`} T={T} n={n} lang={lang} text={text} minutes={mode === "text" ? s.minutes : 0} keys={s.keys} best={Math.max(0, ...past.map((h) => h.wpm))} onEnd={(e) => keep(e, mode, lang, words(text))} onNext={() => go({})} own={mode === "text" && mine} />}

      <DeskSide at="right" label={T.numbers} body="flex flex-col gap-3 lg:gap-5">
        <section data-weak className="max-lg:rounded-2xl max-lg:bg-card max-lg:p-4 max-lg:shadow-soft">
          <h2 className="mb-2 flex items-center gap-2 text-sm font-bold"><Target className="size-4" aria-hidden /> {T.weak}</h2>
          {bad.length ? (
            <>
              <ul className="flex flex-wrap gap-2" lang={lang}>
                {bad.map((w) => (
                  <li key={w.piece} className="flex min-w-14 flex-col items-center rounded-xl border border-border px-2.5 py-1.5">
                    <span className="text-lg font-bold leading-normal">{w.piece}</span>
                    <span className={cn("text-xs", w.right < 90 ? "text-danger" : "text-muted-foreground")} lang={locale}>{w.right < 97 ? `${n(w.right)}%` : T.slow}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button type="button" data-weak-go onClick={() => go({ mode: "learn", stage: "mine" })} className={cn(softBtn, "flex-1 bg-primary text-primary-foreground hover:bg-primary hover:opacity-90")}>{T.weakGo}</button>
                <button type="button" aria-label={T.clear} title={T.clear} onClick={async () => (await confirm({ title: T.clear, text: T.clearText, confirmLabel: T.clear, mode: "forever" })) && setS((o) => ({ ...o, stage: o.stage === "mine" ? STAGES[lang][0] : o.stage, trouble: { ...o.trouble, [lang]: {} } }))} className="grid size-11 place-items-center rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground lg:size-10"><Trash2 className="size-4" /></button>
              </div>
            </>
          ) : (
            <p className="text-sm leading-relaxed text-muted-foreground">{Object.keys(s.trouble[lang]).length > 8 ? T.weakClean : T.weakNone}</p>
          )}
        </section>
        <Past T={T} n={n} locale={locale} past={past} confirm={confirm} remove={(ids) => setHist((h) => h.filter((x) => !ids.has(String(x.at))))} />
        <p className="text-xs leading-relaxed text-muted-foreground max-lg:px-1">{T.scale}</p>
      </DeskSide>
      {dialog}
    </div>
  );
}

function Practice({ T, n, lang, text, minutes, keys, best, own, onEnd, onNext }: { T: DailyText["type"]; n: (v: number) => string; lang: Lang; text: string; minutes: number; keys: boolean; best: number; own: boolean; onEnd: (e: Ended) => void; onNext: () => void }) {
  const [end, setEnd] = useState<(Ended & { best: boolean }) | null>(null);
  const run = useRun({ text, limit: minutes * 60_000, onEnd: (e) => (setEnd({ ...e, best: e.result.wpm > best && best > 0 }), onEnd(e)) });
  const r = end?.result ?? null;
  const again = () => (setEnd(null), run.reset());
  return (
    <div className="flex flex-col gap-3">
      {r ? (
        <section data-typing-result aria-live="polite" className="rounded-2xl bg-card p-4 shadow-soft sm:p-6">
          <h2 className="text-lg font-bold">{end?.best ? T.newBest : T.done}</h2>
          <Numbers T={T} n={n} r={r} />
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{fill(T.sum, { right: n(r.right), faults: n(r.wrong + r.missed + r.extra), gross: n(Math.round(r.gross)) })} {r.accuracy < 92 ? T.tipWrong : r.wpm < 25 ? T.tipSlow : T.tipGood}</p>
          <Mistakes T={T} n={n} lang={lang} r={r} />
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" data-typing-again onClick={again} className={cn(softBtn, "flex-1 sm:flex-none")}><RotateCcw className="size-4" /> {T.again}</button>
            {!own && <button type="button" data-typing-next onClick={onNext} className={cn(softBtn, "flex-1 border-transparent bg-primary text-primary-foreground hover:bg-primary hover:opacity-90 sm:flex-none")}>{T.next}</button>}
          </div>
        </section>
      ) : (
        <>
          <div className="flex items-center gap-4 px-1 text-sm tabular-nums" data-typing-live>
            <Live run={run} T={T} n={n} timed={minutes > 0} />
            <button type="button" onClick={run.typed ? again : onNext} disabled={own && !run.typed} className="ml-auto inline-flex h-11 items-center gap-1.5 rounded-xl px-3 font-semibold text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:opacity-0 lg:h-9">
              {run.typed ? <><RotateCcw className="size-4" /> {T.again}</> : <><Shuffle className="size-4" /> {T.another}</>}
            </button>
          </div>
          <Board T={T} lang={lang} want={run.want} typed={run.typed} onType={run.type} off={run.ended} keys={keys} />
        </>
      )}
    </div>
  );
}

function Live({ run, T, n, timed }: { run: ReturnType<typeof useRun>; T: DailyText["type"]; n: (v: number) => string; timed: boolean }) {
  const min = run.gone / 60_000;
  const strokes = Array.from(run.typed).length;
  const states = [[timed ? T.leftTime : T.gone, time(timed && run.going ? run.left : timed ? run.left || 0 : run.gone, n)], [T.wpm, n(min > 0.05 ? Math.round(strokes / 5 / min) : 0)]];
  return states.map(([label, v]) => (
    <p key={label}><strong className="text-xl">{v}</strong> <span className="text-xs text-muted-foreground">{label}</span></p>
  ));
}

function Past({ T, n, locale, past, confirm, remove }: { T: DailyText["type"]; n: (v: number) => string; locale: Locale; past: Attempt[]; confirm: ReturnType<typeof useConfirm>[0]; remove: (ids: Set<string>) => void }) {
  const sel = useSelection();
  const D = DELETE_UI[locale];
  const last = past.slice(0, 20);
  const top = Math.max(1, ...last.map((h) => h.wpm));
  const avg = last.length ? Math.round(last.reduce((a, h) => a + h.wpm, 0) / last.length) : 0;
  return (
    <section data-typing-past className="max-lg:rounded-2xl max-lg:bg-card max-lg:p-4 max-lg:shadow-soft">
      <div className="mb-2 flex min-h-9 items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-bold"><History className="size-4" aria-hidden /> {T.history}</h2>
        {past.length > 0 && !sel.on && <button type="button" onClick={sel.start} aria-label={D.select} title={D.select} className="grid size-9 place-items-center rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground"><ListChecks className="size-4" /></button>}
      </div>
      {!past.length ? (
        <p className="text-sm text-muted-foreground">{T.noHistory}</p>
      ) : sel.on ? (
        <>
          <ul className="nd-scroll-thin max-h-72 divide-y divide-border overflow-y-auto">
            {past.map((h) => (
              <li key={h.at} className="flex items-center gap-2 py-1">
                <SelectBox checked={sel.has(String(h.at))} onChange={() => sel.toggle(String(h.at))} label={formatDate(new Date(h.at), locale, true)} />
                <button type="button" onClick={() => sel.toggle(String(h.at))} className="min-w-0 flex-1 text-left text-xs">
                  <span className="font-semibold tabular-nums">{n(h.wpm)} · {n(h.accuracy)}%</span> <span className="block text-muted-foreground">{formatDate(new Date(h.at), locale, true)}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-3">
            <SelectBar locale={locale} count={sel.ids.size} total={past.length} onAll={() => sel.setAll(past.map((h) => String(h.at)))} onDone={sel.stop}>
              <button type="button" disabled={!sel.ids.size} className={selectBarBtn} onClick={async () => {
                const ids = sel.ids;
                if (!(await confirm({ title: D.deleteSelected, mode: "forever", count: ids.size }))) return;
                remove(ids);
                sel.stop();
              }}>
                <Trash2 className="size-4" /> {D.deleteSelected}
              </button>
            </SelectBar>
          </div>
        </>
      ) : (
        <>
          <p className="mb-3 flex gap-4 text-sm text-muted-foreground">
            <span>{T.best} <strong className="text-foreground">{n(Math.max(...past.map((h) => h.wpm)))}</strong></span>
            <span>{T.avg} <strong className="text-foreground">{n(avg)}</strong></span>
            <TrendingUp className="ml-auto size-4" aria-hidden />
          </p>
          <ol className="flex h-24 items-end gap-1" aria-label={T.history}>
            {[...last].reverse().map((h) => (
              <li key={h.at} title={`${n(h.wpm)} ${T.wpm} · ${n(h.accuracy)}%`} className="flex h-full min-w-0 max-w-6 flex-1 flex-col justify-end">
                <span className="sr-only">{n(h.wpm)} {T.wpm}, {n(h.accuracy)}%</span>
                <span className={cn("block rounded-t", h.mode === "job" ? "bg-success" : h.accuracy >= 92 ? "bg-foreground" : "bg-foreground/40")} style={{ height: `${Math.max(6, (h.wpm / top) * 100)}%` }} />
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
}
