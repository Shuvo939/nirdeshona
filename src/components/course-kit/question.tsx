"use client";

import { ArrowRight, Check, CircleCheck, CircleHelp, CircleX, Lightbulb, Loader2, Play, RotateCcw, X } from "@/components/icons";
import { useMemo, useState, type ReactNode } from "react";

import type { IctLabels } from "@/lib/i18n/ict";
import { isRight, kindOf, rightAnswerText, seededOrder, type Answer, type Question } from "@/lib/ict/questions";
import { cn } from "@/lib/utils";

import { M } from "./maths-text";
import { useCoursePrefs } from "./prefs";
import { SentenceDiff } from "./sentence-diff";

const LETTERS = ["ক", "খ", "গ", "ঘ", "ঙ", "চ"];
type Q = IctLabels["qs"];

/**
 * One question of any kind (MCQ, several answers, true/false, fill the gap, a number, order,
 * match, predict the output). It is checked here, in the browser: lesson practice teaches, it is
 * not an exam. `onResult` reports the first check (for the lesson's score).
 */
export function QuestionCard({ q, n, seed, Q, onResult, compact, initial, body }: { q: Question; /** The question as shown, when it has pictures, tables or code. */ body?: ReactNode; n?: number | string; seed: string; Q: Q; onResult?: (right: boolean, answer: Answer) => void; compact?: boolean; initial?: Answer | null }) {
  const kind = kindOf(q);
  const { settings } = useCoursePrefs();
  // A saved answer (from the learner's last attempt) is shown already checked.
  const [answer, setAnswer] = useState<Answer | null>(initial ?? null);
  const [result, setResult] = useState<boolean | null>(() => (initial ? isRight(q, initial) : null));
  const [reported, setReported] = useState(!!initial);
  const [hint, setHint] = useState(false);
  const [round, setRound] = useState(0);
  const done = result !== null;

  const check = () => {
    if (!answer) return;
    const r = isRight(q, answer);
    setResult(r);
    if (settings.vibrate) navigator.vibrate?.(r ? 30 : [40, 60, 40]);
    if (!reported) {
      setReported(true);
      onResult?.(r, answer);
    }
  };
  const retry = () => {
    setAnswer(null);
    setResult(null);
    setRound((x) => x + 1);
  };
  // Fill-in and number answers are typed into the sentence itself, like a gap on an exam paper.
  const whole = q.kind === "fill" && !!q.sentence;
  const inlineBlank = kind === "fill" || kind === "number";
  const [before, after] = (() => {
    if (!inlineBlank) return ["", ""];
    const at = q.q.indexOf("___");
    if (at < 0) return [`${q.q.trimEnd()} `, ""];
    return [q.q.slice(0, at), q.q.slice(at).replace(/^_+/, "").replace(/___/g, "______")];
  })();
  const expected = q.kind === "fill" ? (q.accept[0] ?? "") : q.kind === "number" ? q.a : "";
  const blankWidth = Math.min(22, Math.max(7, [...expected].length + 3));
  const ready = answer !== null && (answer.kind !== "fill" && answer.kind !== "number" && answer.kind !== "predict" ? true : answer.text.trim().length > 0) && (answer.kind !== "multi" || answer.picks.length > 0) && (answer.kind !== "match" || answer.map.every((v) => v >= 0)) && (answer.kind !== "order" || (q.kind === "order" && answer.order.length === q.items.length));

  return (
    <div className={cn("rounded-2xl border border-border bg-background", compact ? "p-3.5" : "p-4 sm:p-5")}>
      <div className="flex items-start gap-3">
        <span className={cn("grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold", done ? (result ? "bg-success text-background" : "bg-danger text-background") : "bg-muted")}>
          {done ? result ? <Check className="size-4" /> : <X className="size-4" /> : n ?? <CircleHelp className="size-4" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="mb-0.5 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
            {Q.kinds[kind]}
            {q.beyond && <span className="ml-2 rounded-full bg-warning-soft px-2 py-0.5 normal-case tracking-normal text-foreground">{Q.beyond}</span>}
          </p>
          {whole ? (
            <>
              <p className="whitespace-pre-line font-semibold leading-relaxed"><M>{before.trimEnd()}</M></p>
              <textarea
                rows={2}
                lang="en"
                value={answer?.kind === "fill" ? answer.text : (q.marks ?? "")}
                disabled={done}
                onChange={(e) => setAnswer({ kind: "fill", text: e.target.value.replace(/\n/g, " ") })}
                onKeyDown={(e) => {
                  if (e.key !== "Enter") return;
                  e.preventDefault();
                  if (ready && !done) check();
                }}
                aria-label={Q.typeHere}
                placeholder={Q.typeHere}
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                className={cn("mt-2 block w-full resize-none rounded-2xl border bg-card px-3 py-2 font-semibold leading-relaxed outline-none transition", done ? (result ? "border-success bg-success-soft" : "border-danger bg-danger-soft") : "border-border focus:border-foreground/40")}
              />
            </>
          ) : inlineBlank ? (
            <p className="whitespace-pre-line font-semibold leading-[2.2]">
              <M>{before}</M>
              <input
                value={answer && "text" in answer ? answer.text : ""}
                disabled={done}
                onChange={(e) => setAnswer({ kind: kind as "fill" | "number", text: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && ready && !done) check();
                }}
                aria-label={Q.typeHere}
                inputMode={kind === "number" ? "text" : undefined}
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                style={{ width: `${blankWidth}ch` }}
                className={cn(
                  "mx-1 inline-block h-9 max-w-full rounded-t-lg border-0 border-b-2 bg-muted/50 px-2 text-center align-baseline font-semibold text-primary outline-none transition focus:bg-muted",
                  done ? (result ? "border-success bg-success-soft text-success" : "border-danger bg-danger-soft text-danger") : "border-foreground/40 focus:border-foreground",
                )}
              />
              <M>{after}</M>
            </p>
          ) : body ? (
            body
          ) : (
            <p className="whitespace-pre-line font-semibold leading-relaxed"><M>{q.q.replace(/___/g, "______")}</M></p>
          )}
        </div>
      </div>

      <div className="mt-3 sm:pl-10" key={round}>
        <Body q={q} Q={Q} seed={seed} answer={answer} setAnswer={setAnswer} done={done} initial={round === 0 ? initial : null} />
      </div>

      {done && (
        <div className={cn("mt-3 rounded-2xl px-4 py-3 text-[15px] sm:ml-10 motion-safe:animate-[fade-in_0.25s_ease-out]", result ? "bg-success-soft" : "bg-danger-soft/70")} role="status">
          <p className={cn("flex items-center gap-1.5 font-bold", result ? "text-success" : "text-danger")}>
            {result ? <CircleCheck className={cn("size-5", POP)} /> : <CircleX className={cn("size-5", POP)} />} {result ? Q.right : Q.notQuite}
          </p>
          {!result && whole && !q.marks && answer?.kind === "fill" && q.kind === "fill" ? <SentenceDiff given={answer.text} answers={q.accept} yours={Q.yours} right={Q.answerIs} /> : !result && (
            <p className="mt-1">
              <b>{Q.answerIs}:</b> <span className="whitespace-pre-line"><M>{rightAnswerText(q)}</M></span>
            </p>
          )}
          <p className="mt-1 leading-relaxed"><M>{q.why}</M></p>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2 sm:pl-10">
        {!done ? (
          <button type="button" onClick={check} disabled={!ready} className="inline-flex h-11 items-center gap-1.5 rounded-full bg-foreground px-5 text-sm font-semibold text-background transition active:scale-95 disabled:opacity-40">
            <Check className="size-4" /> {Q.check}
          </button>
        ) : (
          !result && (
            <button type="button" onClick={retry} className="inline-flex h-11 items-center gap-1.5 rounded-full bg-muted px-5 text-sm font-semibold">
              <RotateCcw className="size-4" /> {Q.tryAgain}
            </button>
          )
        )}
        {q.hint && !done && (
          <button type="button" onClick={() => setHint((h) => !h)} className="inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-muted-foreground hover:bg-muted" aria-expanded={hint}>
            <Lightbulb className="size-4" /> {Q.hint}
          </button>
        )}
        {hint && !done && q.hint && <p className="w-full rounded-xl bg-warning-soft px-3 py-2 text-sm"><M>{q.hint}</M></p>}
      </div>
    </div>
  );
}

/** Options, tiles and slots share one look: calm until picked, green when right, red when wrong. */
type Tone = "idle" | "on" | "right" | "wrong" | "dim";
const TONE: Record<Tone, string> = {
  idle: "border-border bg-background hover:border-foreground/30 hover:bg-muted/40",
  on: "border-foreground bg-muted/70",
  right: "border-success bg-success-soft",
  wrong: "border-danger bg-danger-soft",
  dim: "border-border opacity-55",
};
const POP = "motion-safe:animate-[pop-in_0.2s_ease-out]";
const tile = (tone: Tone) => cn("flex w-full items-center gap-3 rounded-2xl border-[1.5px] px-3 py-2.5 text-left text-[15px] leading-snug transition active:scale-[0.99] disabled:active:scale-100", TONE[tone]);

/** The round (or, for several answers, square) mark before an option: its letter, then a tick or a cross. */
function Mark({ tone, square, children }: { tone: Tone; square?: boolean; children: ReactNode }) {
  return (
    <span
      className={cn(
        "grid size-7 shrink-0 place-items-center text-xs font-bold transition",
        square ? "rounded-lg" : "rounded-full",
        tone === "right" ? "bg-success text-background" : tone === "wrong" ? "bg-danger text-background" : tone === "on" ? "bg-foreground text-background" : "bg-muted",
      )}
    >
      {tone === "right" ? <Check className={cn("size-4", POP)} strokeWidth={3} /> : tone === "wrong" ? <X className={cn("size-4", POP)} strokeWidth={3} /> : square && tone === "on" ? <Check className={cn("size-4", POP)} strokeWidth={3} /> : children}
    </span>
  );
}
/** After checking: right answers green, the learner's wrong pick red, the rest fade back. */
const toneOf = (done: boolean, on: boolean, right: boolean): Tone => (done ? (right ? "right" : on ? "wrong" : "dim") : on ? "on" : "idle");

function Body({ q, Q, seed, answer, setAnswer, done, initial }: { q: Question; Q: Q; seed: string; answer: Answer | null; setAnswer: (a: Answer) => void; done: boolean; initial?: Answer | null }) {
  const kind = kindOf(q);

  if (kind === "mcq" || kind === "multi") {
    const opts = (q as { options: string[] }).options;
    const multi = kind === "multi";
    const picks = answer?.kind === "multi" ? answer.picks : answer?.kind === "mcq" ? [answer.pick] : [];
    const rightSet = new Set(multi ? (q as { a: number[] }).a : [(q as { a: number }).a]);
    return (
      <div className="flex flex-col gap-2">
        {multi && <Help>{Q.pickAll}</Help>}
        <div className="grid gap-2 sm:grid-cols-2">
          {opts.map((o, k) => {
            const on = picks.includes(k);
            const tone = toneOf(done, on, rightSet.has(k));
            return (
              <button
                key={k}
                type="button"
                disabled={done}
                aria-pressed={on}
                onClick={() => (multi ? setAnswer({ kind: "multi", picks: on ? picks.filter((x) => x !== k) : [...picks, k] }) : setAnswer({ kind: "mcq", pick: k }))}
                className={tile(tone)}
              >
                <Mark tone={tone} square={multi}>{LETTERS[k]}</Mark>
                <span className="min-w-0 flex-1 break-words"><M>{o}</M></span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (kind === "tf") {
    const v = answer?.kind === "tf" ? answer.value : null;
    const a = (q as { a: boolean }).a;
    return (
      <div className="grid grid-cols-2 gap-2 sm:max-w-sm">
        {[true, false].map((b) => {
          const tone = toneOf(done, v === b, b === a);
          return (
            <button key={String(b)} type="button" disabled={done} aria-pressed={v === b} onClick={() => setAnswer({ kind: "tf", value: b })} className={cn(tile(tone), "py-3 font-semibold")}>
              <Mark tone={tone}>{b ? <Check className="size-4" /> : <X className="size-4" />}</Mark>
              {b ? Q.true : Q.false}
            </button>
          );
        })}
      </div>
    );
  }

  // Typed into the sentence (QuestionCard), so no separate box here.
  if (kind === "fill" || kind === "number") return null;
  if (kind === "predict") return <Predict q={q as Extract<Question, { kind: "predict" }>} Q={Q} answer={answer} setAnswer={setAnswer} done={done} />;
  if (kind === "order") return <Order q={q as Extract<Question, { kind: "order" }>} Q={Q} seed={seed} setAnswer={setAnswer} done={done} initial={initial?.kind === "order" ? initial.order : null} />;
  return <Match q={q as Extract<Question, { kind: "match" }>} Q={Q} seed={seed} answer={answer} setAnswer={setAnswer} done={done} />;
}

const Help = ({ children }: { children: ReactNode }) => <p className="text-xs font-semibold text-muted-foreground">{children}</p>;
/** A loose piece waiting to be placed (order, match). */
const chip = "inline-flex min-h-11 max-w-full items-center gap-2 rounded-2xl border-[1.5px] border-border bg-background px-3.5 py-2 text-left text-[15px] leading-snug shadow-[0_1.5px_0_var(--border)] transition hover:border-foreground/30 hover:bg-muted/40 active:translate-y-px active:shadow-none";

/** Tap the steps one after another: each goes to the next place; tapping a placed one sends it back. */
function Order({ q, Q, seed, setAnswer, done, initial }: { q: Extract<Question, { kind: "order" }>; Q: Q; seed: string; setAnswer: (a: Answer) => void; done: boolean; initial?: number[] | null }) {
  const pool = useMemo(() => seededOrder(q.items.length, seed), [q.items.length, seed]);
  const [order, setOrder] = useState<number[]>(() => (initial && initial.length === q.items.length ? initial : []));
  const set = (next: number[]) => {
    setOrder(next);
    setAnswer({ kind: "order", order: next });
  };
  const left = pool.filter((x) => !order.includes(x));
  return (
    <div className="flex flex-col gap-3">
      {!done && <Help>{Q.orderHelp}</Help>}
      <ol className="flex flex-col gap-1.5">
        {q.items.map((_, i) => {
          const item = order[i];
          if (item === undefined)
            return (
              <li key={`gap${i}`} className={cn("flex min-h-11 items-center gap-3 rounded-2xl border-[1.5px] border-dashed px-3", i === order.length ? "border-foreground/40 bg-muted/40" : "border-border")}>
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-muted text-xs font-bold text-muted-foreground tabular-nums">{bnNum(i + 1)}</span>
              </li>
            );
          const tone: Tone = done ? (item === i ? "right" : "wrong") : "on";
          return (
            <li key={item} className={POP}>
              <button type="button" disabled={done} onClick={() => set(order.filter((x) => x !== item))} aria-label={`${bnNum(i + 1)}. ${q.items[item]} — ${Q.takeBack}`} className={cn(tile(tone), "min-h-11 py-2")}>
                <span className={cn("grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold tabular-nums", tone === "right" ? "bg-success text-background" : tone === "wrong" ? "bg-danger text-background" : "bg-foreground text-background")}>{bnNum(i + 1)}</span>
                <span className="min-w-0 flex-1 break-words"><M>{q.items[item]}</M></span>
                {done ? item === i ? <Check className="size-4 shrink-0 text-success" /> : <X className="size-4 shrink-0 text-danger" /> : <X className="size-4 shrink-0 text-muted-foreground" />}
              </button>
            </li>
          );
        })}
      </ol>
      {!done && left.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {left.map((x) => (
            <button key={x} type="button" onClick={() => set([...order, x])} className={chip}>
              <span className="min-w-0 break-words"><M>{q.items[x]}</M></span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Tap an answer below and it fills the marked row; tap a row to choose it, or to take its answer back. */
function Match({ q, Q, seed, answer, setAnswer, done }: { q: Extract<Question, { kind: "match" }>; Q: Q; seed: string; answer: Answer | null; setAnswer: (a: Answer) => void; done: boolean }) {
  const rights = useMemo(() => seededOrder(q.pairs.length, seed + ":m"), [q.pairs.length, seed]);
  const map = answer?.kind === "match" ? answer.map : q.pairs.map(() => -1);
  const [picked, setPicked] = useState(0);
  // The row being filled: the chosen one, or the first still empty.
  const row = map[picked] === -1 ? picked : map.indexOf(-1);
  const put = (i: number, v: number) => setAnswer({ kind: "match", map: map.map((x, j) => (j === i ? v : x)) });
  const left = rights.filter((r) => !map.includes(r));
  return (
    <div className="flex flex-col gap-3">
      {!done && <Help>{Q.matchHelp}</Help>}
      <ul className="flex flex-col gap-1.5">
        {q.pairs.map(([l], i) => {
          const v = map[i];
          const tone: Tone = done ? (v === i ? "right" : "wrong") : i === row ? "on" : "idle";
          return (
            <li key={i}>
              <button
                type="button"
                disabled={done}
                aria-pressed={!done && i === row}
                onClick={() => {
                  setPicked(i);
                  if (v >= 0) put(i, -1);
                }}
                className={cn(tile(tone), "grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1.25fr)] gap-2 py-2")}
              >
                <span className="min-w-0 break-words font-semibold"><M>{l}</M></span>
                <ArrowRight className="size-4 text-muted-foreground" />
                {v >= 0 ? (
                  <span key={v} className={cn("min-w-0 break-words rounded-xl px-2.5 py-1.5", done ? "" : "bg-foreground text-background", POP)}><M>{q.pairs[v][1]}</M></span>
                ) : (
                  <span className="min-h-9 rounded-xl border-[1.5px] border-dashed border-foreground/25" />
                )}
              </button>
            </li>
          );
        })}
      </ul>
      {!done && left.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {left.map((r) => (
            <button key={r} type="button" onClick={() => row >= 0 && put(row, r)} className={chip}>
              <span className="min-w-0 break-words"><M>{q.pairs[r][1]}</M></span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Predict({ q, Q, answer, setAnswer, done }: { q: Extract<Question, { kind: "predict" }>; Q: Q; answer: Answer | null; setAnswer: (a: Answer) => void; done: boolean }) {
  const [out, setOut] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    const { runC, runPython } = await import("@/components/ict/runner");
    const r = await (q.lang === "c" ? runC(q.code, "") : runPython(q.code, "")).catch(() => null);
    setOut(r ? (r.error ? `${r.out}\n${r.error}` : r.out) : "—");
    setBusy(false);
  };
  const text = answer?.kind === "predict" ? answer.text : "";
  return (
    <div className="flex flex-col gap-2">
      <div className="overflow-hidden rounded-2xl bg-[var(--code-bg,#0f1115)] text-[var(--code-fg,#e6e6e6)]">
        <p className="border-b border-white/10 px-3.5 py-2 text-[11px] font-bold uppercase tracking-wide opacity-70">{q.lang === "c" ? "C" : "Python"}</p>
        <pre className="nd-scroll-thin overflow-x-auto p-3.5 font-mono text-[13px] leading-relaxed">
          <code>{q.code}</code>
        </pre>
        <div className={cn("border-t border-white/10 transition", done && (isRight(q, { kind: "predict", text }) ? "bg-success/25" : "bg-danger/25"))}>
          <textarea value={text} disabled={done} onChange={(e) => setAnswer({ kind: "predict", text: e.target.value })} rows={Math.min(8, Math.max(2, q.a.split("\n").length + 1))} placeholder={Q.typeOutput} aria-label={Q.typeOutput} spellCheck={false} autoCapitalize="off" autoCorrect="off" className="block w-full resize-y bg-transparent px-3.5 py-3 font-mono text-sm outline-none placeholder:font-sans placeholder:text-white/50" />
        </div>
      </div>
      {done && (
        <div>
          <button type="button" onClick={run} disabled={busy} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-muted px-4 text-sm font-semibold">
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />} {busy ? Q.running : Q.runIt}
          </button>
          {out !== null && (
            <div className="mt-2">
              <p className="text-xs font-semibold text-muted-foreground">{Q.actual}</p>
              <pre className="mt-1 overflow-x-auto rounded-xl bg-muted px-3 py-2 font-mono text-sm">{out}</pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const bnNum = (n: number) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]);
