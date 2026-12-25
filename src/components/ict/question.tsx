"use client";

import { ArrowDown, ArrowUp, Check, CircleHelp, Lightbulb, Loader2, Play, RotateCcw, X } from "@/components/icons";
import { useEffect, useMemo, useState } from "react";

import type { IctLabels } from "@/lib/i18n/ict";
import { isRight, kindOf, rightAnswerText, seededOrder, type Answer, type Question } from "@/lib/ict/questions";
import { cn } from "@/lib/utils";

import { M } from "./maths-text";

const LETTERS = ["ক", "খ", "গ", "ঘ", "ঙ", "চ"];
type Q = IctLabels["qs"];

/**
 * One question of any kind (MCQ, several answers, true/false, fill the gap, a number, order,
 * match, predict the output). It is checked here, in the browser: lesson practice teaches, it is
 * not an exam. `onResult` reports the first check (for the lesson's score).
 */
export function QuestionCard({ q, n, seed, Q, onResult, compact, initial }: { q: Question; n?: number | string; seed: string; Q: Q; onResult?: (right: boolean, answer: Answer) => void; compact?: boolean; initial?: Answer | null }) {
  const kind = kindOf(q);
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
  const inlineBlank = kind === "fill" || kind === "number";
  const [before, after] = (() => {
    if (!inlineBlank) return ["", ""];
    const at = q.q.indexOf("___");
    if (at < 0) return [`${q.q.trimEnd()} `, ""];
    return [q.q.slice(0, at), q.q.slice(at).replace(/^_+/, "").replace(/___/g, "______")];
  })();
  const expected = q.kind === "fill" ? (q.accept[0] ?? "") : q.kind === "number" ? q.a : "";
  const blankWidth = Math.min(22, Math.max(7, [...expected].length + 3));
  const ready = answer !== null && (answer.kind !== "fill" && answer.kind !== "number" && answer.kind !== "predict" ? true : answer.text.trim().length > 0) && (answer.kind !== "multi" || answer.picks.length > 0) && (answer.kind !== "match" || answer.map.every((v) => v >= 0));

  return (
    <div className={cn("rounded-2xl border border-border bg-background", compact ? "p-3.5" : "p-4 sm:p-5")}>
      <div className="flex items-start gap-3">
        <span className={cn("grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold", done ? (result ? "bg-success text-white" : "bg-danger text-white") : "bg-muted")}>
          {done ? result ? <Check className="size-4" /> : <X className="size-4" /> : n ?? <CircleHelp className="size-4" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="mb-0.5 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">{Q.kinds[kind]}</p>
          {inlineBlank ? (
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
          ) : (
            <p className="whitespace-pre-line font-semibold leading-relaxed"><M>{q.q.replace(/___/g, "______")}</M></p>
          )}
        </div>
      </div>

      <div className="mt-3 sm:pl-10" key={round}>
        <Body q={q} Q={Q} seed={seed} answer={answer} setAnswer={setAnswer} done={done} initial={round === 0 ? initial : null} />
      </div>

      {done && (
        <div className={cn("mt-3 rounded-xl px-3.5 py-3 text-sm sm:ml-10", result ? "bg-success-soft" : "bg-danger-soft/70")} role="status">
          <p className="font-bold">{result ? Q.right : Q.notQuite}</p>
          {!result && (
            <p className="mt-1">
              <b>{Q.answerIs}:</b> <span className="whitespace-pre-line"><M>{rightAnswerText(q)}</M></span>
            </p>
          )}
          <p className="mt-1 leading-relaxed"><M>{q.why}</M></p>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2 sm:pl-10">
        {!done ? (
          <button type="button" onClick={check} disabled={!ready} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-foreground px-4 text-sm font-semibold text-background transition active:scale-95 disabled:opacity-40">
            <Check className="size-4" /> {Q.check}
          </button>
        ) : (
          !result && (
            <button type="button" onClick={retry} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-muted px-4 text-sm font-semibold">
              <RotateCcw className="size-4" /> {Q.tryAgain}
            </button>
          )
        )}
        {q.hint && !done && (
          <button type="button" onClick={() => setHint((h) => !h)} className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-muted-foreground hover:bg-muted" aria-expanded={hint}>
            <Lightbulb className="size-4" /> {Q.hint}
          </button>
        )}
        {hint && !done && q.hint && <p className="w-full rounded-xl bg-warning-soft px-3 py-2 text-sm"><M>{q.hint}</M></p>}
      </div>
    </div>
  );
}

function Body({ q, Q, seed, answer, setAnswer, done, initial }: { q: Question; Q: Q; seed: string; answer: Answer | null; setAnswer: (a: Answer) => void; done: boolean; initial?: Answer | null }) {
  const kind = kindOf(q);
  const optionBtn = (on: boolean, right: boolean | null) =>
    cn(
      "flex w-full items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-sm transition",
      right === true && "border-success bg-success-soft",
      right === false && on && "border-danger bg-danger-soft",
      right === null && on && "border-foreground bg-muted",
      right === null && !on && "border-border hover:border-foreground/30",
      right === false && !on && "border-border opacity-60",
    );

  if (kind === "mcq" || kind === "multi") {
    const opts = (q as { options: string[] }).options;
    const multi = kind === "multi";
    const picks = answer?.kind === "multi" ? answer.picks : answer?.kind === "mcq" ? [answer.pick] : [];
    const rightSet = new Set(multi ? (q as { a: number[] }).a : [(q as { a: number }).a]);
    return (
      <div className="flex flex-col gap-1.5">
        {multi && <p className="text-xs font-semibold text-muted-foreground">{Q.pickAll}</p>}
        <div className="grid gap-1.5 sm:grid-cols-2">
          {opts.map((o, k) => {
            const on = picks.includes(k);
            return (
              <button
                key={k}
                type="button"
                disabled={done}
                aria-pressed={on}
                onClick={() => (multi ? setAnswer({ kind: "multi", picks: on ? picks.filter((x) => x !== k) : [...picks, k] }) : setAnswer({ kind: "mcq", pick: k }))}
                className={optionBtn(on, done ? rightSet.has(k) || (on ? false : null) : null)}
              >
                <span className={cn("grid size-6 shrink-0 place-items-center text-xs font-bold", multi ? "rounded-md border border-border" : "rounded-full bg-muted")}>{multi && on ? <Check className="size-3.5" /> : LETTERS[k]}</span>
                <span className="min-w-0 flex-1"><M>{o}</M></span>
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
        {[true, false].map((b) => (
          <button key={String(b)} type="button" disabled={done} aria-pressed={v === b} onClick={() => setAnswer({ kind: "tf", value: b })} className={cn(optionBtn(v === b, done ? (b === a ? true : v === b ? false : null) : null), "justify-center font-semibold")}>
            {b ? Q.true : Q.false}
          </button>
        ))}
      </div>
    );
  }

  // Typed into the sentence (QuestionCard), so no separate box here.
  if (kind === "fill" || kind === "number") return null;
  if (kind === "predict") return <Predict q={q as Extract<Question, { kind: "predict" }>} Q={Q} answer={answer} setAnswer={setAnswer} done={done} />;
  if (kind === "order") return <Order q={q as Extract<Question, { kind: "order" }>} Q={Q} seed={seed} setAnswer={setAnswer} done={done} initial={initial?.kind === "order" ? initial.order : null} />;
  return <Match q={q as Extract<Question, { kind: "match" }>} Q={Q} seed={seed} answer={answer} setAnswer={setAnswer} done={done} />;
}

function Order({ q, Q, seed, setAnswer, done, initial }: { q: Extract<Question, { kind: "order" }>; Q: Q; seed: string; setAnswer: (a: Answer) => void; done: boolean; initial?: number[] | null }) {
  const start = useMemo(() => (initial && initial.length === q.items.length ? initial : seededOrder(q.items.length, seed)), [initial, q.items.length, seed]);
  const [order, setOrder] = useState(start);
  // The first arrangement counts as an answer too.
  useEffect(() => {
    if (!initial) setAnswer({ kind: "order", order: start });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= order.length) return;
    const next = [...order];
    [next[i], next[j]] = [next[j], next[i]];
    setOrder(next);
    setAnswer({ kind: "order", order: next });
  };
  return (
    <div>
      <p className="mb-2 text-xs font-semibold text-muted-foreground">{Q.orderHelp}</p>
      <ol className="flex flex-col gap-1.5">
        {order.map((item, i) => (
          <li key={item} className={cn("flex items-center gap-2 rounded-xl border bg-background px-2 py-1.5", done ? (item === i ? "border-success bg-success-soft" : "border-danger bg-danger-soft") : "border-border")}>
            <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-muted text-xs font-bold tabular-nums">{bnNum(i + 1)}</span>
            <span className="min-w-0 flex-1 text-sm"><M>{q.items[item]}</M></span>
            <span className="flex shrink-0">
              <button type="button" disabled={done || i === 0} onClick={() => move(i, -1)} aria-label={Q.up} className="grid size-9 place-items-center rounded-lg hover:bg-muted disabled:opacity-25">
                <ArrowUp className="size-4" />
              </button>
              <button type="button" disabled={done || i === order.length - 1} onClick={() => move(i, 1)} aria-label={Q.down} className="grid size-9 place-items-center rounded-lg hover:bg-muted disabled:opacity-25">
                <ArrowDown className="size-4" />
              </button>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Match({ q, Q, seed, answer, setAnswer, done }: { q: Extract<Question, { kind: "match" }>; Q: Q; seed: string; answer: Answer | null; setAnswer: (a: Answer) => void; done: boolean }) {
  const rights = useMemo(() => seededOrder(q.pairs.length, seed + ":m"), [q.pairs.length, seed]);
  const map = answer?.kind === "match" ? answer.map : q.pairs.map(() => -1);
  return (
    <div className="flex flex-col gap-2">
      {q.pairs.map(([left], i) => (
        <div key={i} className={cn("grid items-center gap-2 rounded-xl border p-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]", done ? (map[i] === i ? "border-success bg-success-soft" : "border-danger bg-danger-soft") : "border-border")}>
          <span className="px-1 text-sm font-semibold"><M>{left}</M></span>
          <select
            value={map[i]}
            disabled={done}
            onChange={(e) => setAnswer({ kind: "match", map: map.map((v, j) => (j === i ? Number(e.target.value) : v)) })}
            className="h-10 w-full rounded-lg border border-border bg-background px-2 text-sm"
            aria-label={left}
          >
            <option value={-1}>{Q.choose}</option>
            {rights.map((r) => (
              <option key={r} value={r}>
                {q.pairs[r][1]}
              </option>
            ))}
          </select>
        </div>
      ))}
    </div>
  );
}

function Predict({ q, Q, answer, setAnswer, done }: { q: Extract<Question, { kind: "predict" }>; Q: Q; answer: Answer | null; setAnswer: (a: Answer) => void; done: boolean }) {
  const [out, setOut] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    const { runC, runPython } = await import("./runner");
    const r = await (q.lang === "c" ? runC(q.code, "") : runPython(q.code, "")).catch(() => null);
    setOut(r ? (r.error ? `${r.out}\n${r.error}` : r.out) : "—");
    setBusy(false);
  };
  const text = answer?.kind === "predict" ? answer.text : "";
  return (
    <div className="flex flex-col gap-2">
      <pre className="nd-scroll-thin overflow-x-auto rounded-xl bg-[var(--code-bg,#0f1115)] p-3 font-mono text-[13px] leading-relaxed text-[var(--code-fg,#e6e6e6)]">
        <code>{q.code}</code>
      </pre>
      <textarea value={text} disabled={done} onChange={(e) => setAnswer({ kind: "predict", text: e.target.value })} rows={3} placeholder={Q.typeOutput} spellCheck={false} className="w-full rounded-xl border border-border bg-background px-3 py-2 font-mono text-sm outline-none focus:border-foreground" />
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
