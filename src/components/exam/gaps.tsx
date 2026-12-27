"use client";

import dynamic from "next/dynamic";

import { Popover } from "@/components/ui/popover";

const NoteText = dynamic(() => import("@/components/content/markdown").then((m) => m.Markdown), { ssr: false });

import { ArrowDown, ArrowRight, ChevronDown, ChevronUp, GripVertical, X } from "@/components/icons";
import { createContext, useContext, useMemo, useRef, useState, type DragEvent, type ReactNode } from "react";

import { InlineText } from "@/components/content/math";
import type { AnswerResponse, QuestionDisplay } from "@/lib/db/schema";
import { gapCount, gapLabel, inlineText, roman, splitGaps, usesBlanks } from "@/lib/exam/blanks";
import { normalizeText } from "@/lib/grading/normalize";
import type { Dict } from "@/lib/i18n/dict";
import { cn } from "@/lib/utils";

/*
 * Answer gaps drawn where they are in the text, as in a printed paper (lib/exam/blanks.ts).
 * - type: an input in each gap (fill in the blanks without clues, right form of verbs, completing sentences).
 * - box: the same, with a word table above (with clues; the table may have more words than gaps). Tapping a word
 *   puts it in the chosen gap.
 * - drag: pieces (phrases, clauses) dragged into the gaps; on touch screens tap a piece, then a gap.
 * - table / flow: gaps in an information table or a flow chart under the passage.
 * The stem is rendered on the server; its <nd-gap> elements become <GapSlot> and read this context.
 */

type Labels = Dict["exams"]["gaps"];
type Mode = "type" | "box" | "drag";

type GapState = {
  bn: boolean;
  mode: Mode;
  /** Words (box) or pieces (drag) the student picks from. */
  bank: string[];
  kind: "blanks" | "text";
  values: string[];
  set: (n: number, v: string) => void;
  disabled: boolean;
  active: number | null;
  setActive: (n: number | null) => void;
  picked: string | null;
  setPicked: (s: string | null) => void;
  /** Result view: accepted answers per gap; the inputs become read-only marks. */
  right: string[][] | null;
  /** Result view: a short explanation per gap, opened from a button beside the gap. */
  notes: string[] | null;
  t: Labels;
};

const GapCtx = createContext<GapState | null>(null);

const isRight = (given: string, accepted: string[] | undefined) => !!given.trim() && (accepted ?? []).some((a) => normalizeText(a) === normalizeText(given));

/** One gap. Outside a GapArea (previews, the editor) it is printed as "(a) ______". */
export function GapSlot({ n }: { n: number | string }) {
  const ctx = useContext(GapCtx);
  const num = Number(n);
  if (!ctx) return <span className="whitespace-nowrap font-medium">({gapLabel(num, false)}) ______</span>;
  const { bn, mode, kind, values, set, disabled, active, setActive, picked, setPicked, right, notes, t } = ctx;
  const label = gapLabel(num, bn);
  const value = values[num - 1] ?? "";

  if (right) {
    const ok = kind === "text" ? null : isRight(value, right[num - 1]);
    return (
      <span className="mx-0.5 inline-flex flex-wrap items-baseline gap-1 align-baseline">
        {kind === "blanks" && <span className="text-xs font-semibold text-muted-foreground">({label})</span>}
        <span
          className={cn(
            "rounded-lg px-1.5 py-0.5 font-semibold",
            ok === null ? "bg-muted" : ok ? "bg-success-soft text-success" : "bg-danger-soft text-danger line-through decoration-1",
          )}
        >
          {value || "—"}
        </span>
        {ok === false && right[num - 1]?.[0] && <span className="rounded-lg bg-success-soft px-1.5 py-0.5 text-sm font-semibold text-success">{right[num - 1][0]}</span>}
        <GapNote n={num} label={label} note={notes?.[num - 1]} also={right[num - 1]?.slice(ok === false ? 1 : 0).filter((x) => x !== value)} t={t} />
      </span>
    );
  }

  if (kind === "text") {
    return (
      <input
        value={value}
        disabled={disabled}
        onChange={(e) => set(num, e.target.value)}
        aria-label={t.gap}
        className="nd-gap-input mx-1 my-0.5 inline-block max-w-full rounded-lg border-2 border-dashed border-primary/40 bg-background px-2 py-0.5 align-baseline text-[1em] font-normal leading-normal focus:border-solid focus:border-primary"
        style={{ width: `min(100%, ${Math.max(16, value.length + 3)}ch)` }}
      />
    );
  }

  if (mode === "drag") {
    const drop = (e: DragEvent) => {
      e.preventDefault();
      const s = e.dataTransfer.getData("text/plain");
      if (s) set(num, s);
      setPicked(null);
    };
    return (
      <button
        type="button"
        disabled={disabled}
        onDragOver={(e) => e.preventDefault()}
        onDrop={drop}
        onClick={() => {
          if (picked) {
            set(num, picked);
            setPicked(null);
          } else if (value) set(num, "");
          else setActive(active === num ? null : num);
        }}
        aria-label={`${t.gap} (${label})${value ? `: ${value}. ${t.remove}` : ""}`}
        className={cn(
          "mx-0.5 my-0.5 inline-flex min-h-9 max-w-full items-center gap-1.5 rounded-xl border-2 px-2 py-0.5 text-left align-middle transition",
          value ? "border-primary bg-secondary font-medium" : "border-dashed border-primary/50 text-muted-foreground",
          (picked || active === num) && !value && "border-solid bg-accent-soft ring-2 ring-primary/30",
        )}
      >
        <span className="text-xs font-semibold text-muted-foreground">({label})</span>
        {value ? (
          <>
            <span>{value}</span>
            {!disabled && <X className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />}
          </>
        ) : (
          <span className="inline-block w-16" aria-hidden />
        )}
      </button>
    );
  }

  return (
    <span className="mx-0.5 inline-flex items-baseline gap-1 whitespace-nowrap align-baseline">
      <span className="text-xs font-semibold text-muted-foreground">({label})</span>
      <input
        value={value}
        disabled={disabled}
        onChange={(e) => set(num, e.target.value)}
        onFocus={() => setActive(num)}
        aria-label={`${t.gap} (${label})`}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        className={cn(
          "nd-gap-input my-0.5 rounded-lg border-0 border-b-2 bg-muted/40 px-1.5 py-0 text-center text-[1em] font-normal leading-normal focus:bg-accent-soft focus:outline-none",
          value ? "border-primary" : "border-foreground/40",
          active === num && "border-primary",
        )}
        style={{ width: `${Math.max(7, value.length + 2)}ch` }}
      />
    </span>
  );
}

/** Text with gaps and formulas, for table cells and flow-chart boxes. */
function GapText({ text }: { text: string }) {
  return (
    <>
      {splitGaps(text).map((p, i) => (typeof p === "number" ? <GapSlot key={i} n={p} /> : <InlineText key={i} text={p} />))}
    </>
  );
}

function WordTable({ words, t }: { words: string[]; t: Labels }) {
  const ctx = useContext(GapCtx)!;
  const used = new Set(ctx.values.filter(Boolean).map((v) => normalizeText(v)));
  const place = (w: string) => {
    const n = ctx.active ?? ctx.values.findIndex((v) => !v.trim()) + 1;
    if (n >= 1) ctx.set(n, w);
  };
  return (
    <div>
      <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t.words}</p>
      <div className="grid grid-cols-3 overflow-hidden rounded-2xl border-2 border-foreground/70 sm:grid-cols-5">
        {words.map((w, i) => (
          <button
            key={i}
            type="button"
            disabled={ctx.disabled || !!ctx.right}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => place(w)}
            className={cn(
              "-mb-px -mr-px border-b border-r border-foreground/30 px-2 py-2.5 text-center text-[0.95rem] font-medium transition hover:bg-accent-soft",
              used.has(normalizeText(w)) && "text-muted-foreground line-through decoration-1",
            )}
          >
            <InlineText text={w} />
          </button>
        ))}
      </div>
    </div>
  );
}

function PieceTray({ pieces, t }: { pieces: string[]; t: Labels }) {
  const ctx = useContext(GapCtx)!;
  // A piece is used once per copy in the tray.
  const left = [...pieces];
  for (const v of ctx.values) {
    const i = left.findIndex((p) => p === v);
    if (i >= 0) left[i] = "";
  }
  return (
    <div>
      <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t.phrases}</p>
      {/* The box of the paper as a table: every cell is a piece to drag (or tap) into a gap. */}
      <div className="grid grid-cols-1 overflow-hidden rounded-2xl border-2 border-foreground/70 sm:grid-cols-2">
        {pieces.map((p, i) => {
          const gone = !left[i];
          const on = ctx.picked === p && !gone;
          return (
            <button
              key={i}
              type="button"
              draggable={!gone && !ctx.disabled}
              disabled={gone || ctx.disabled}
              onDragStart={(e) => {
                e.dataTransfer.setData("text/plain", p);
                e.dataTransfer.effectAllowed = "copy";
              }}
              onClick={() => {
                if (ctx.active && !ctx.values[ctx.active - 1]) {
                  ctx.set(ctx.active, p);
                  ctx.setActive(null);
                } else ctx.setPicked(on ? null : p);
              }}
              aria-pressed={on}
              className={cn(
                "-mb-px -mr-px flex min-h-11 cursor-grab items-center gap-2 border-b border-r border-foreground/30 px-3 py-2 text-left text-[0.95rem] transition active:cursor-grabbing",
                on ? "bg-secondary font-semibold ring-2 ring-inset ring-primary" : "hover:bg-accent-soft",
                gone && "cursor-default text-muted-foreground line-through decoration-1 hover:bg-transparent",
              )}
            >
              <GripVertical className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
              <InlineText text={p} />
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** The word box / piece box of a cloze question; rendered in place of a [[box]] line or above the text. */
/** Result view: an "i" beside the gap; tapping it opens that gap's explanation and other right forms. */
function GapNote({ n, label, note, also, t }: { n: number; label: string; note?: string; also?: string[]; t: Labels }) {
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const extra = (also ?? []).filter(Boolean);
  if (!note?.trim() && !extra.length) return null;
  return (
    <span className="inline-block align-baseline">
      <button
        ref={btn}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={`${t.explain} (${label})`}
        className={cn("inline-grid size-6 place-items-center rounded-full text-xs font-bold transition", open ? "bg-foreground text-background" : "bg-muted text-muted-foreground hover:text-foreground")}
      >
        i
      </button>
      <Popover open={open} onClose={() => setOpen(false)} anchor={btn} label={`${t.explain} (${label})`}>
        <span data-gap={n} className="block text-xs font-semibold text-muted-foreground">
          {t.explain} ({label})
        </span>
        {note?.trim() && <NoteText math className="prose-nd mt-1 text-[13px] [&_p]:my-1">{note}</NoteText>}
        {extra.length > 0 && (
          <span className="mt-1.5 block text-xs">
            <b>{t.alsoRight}:</b> {extra.join(", ")}
          </span>
        )}
      </Popover>
    </span>
  );
}

export function GapBank() {
  const ctx = useContext(GapCtx);
  if (!ctx || ctx.mode === "type" || ctx.bank.length === 0) return null;
  const { mode, bank, right, t } = ctx;
  if (mode === "drag" && right) return null;
  return (
    <div className="my-3 leading-normal">
      {!right && <p className="mb-2 text-sm text-muted-foreground">{mode === "box" ? t.box : t.drag}</p>}
      {mode === "box" ? <WordTable words={bank} t={t} /> : <PieceTray pieces={bank} t={t} />}
    </div>
  );
}

function InfoTable({ head, rows }: { head?: string[]; rows: string[][] }) {
  const cell = "border border-foreground/40 px-3 py-2 align-middle";
  return (
    <div className="mt-4 overflow-x-auto rounded-xl border-2 border-foreground/70">
      <table className={cn("w-full border-collapse text-[0.95rem] [&_tr>*:first-child]:border-l-0 [&_tr>*:last-child]:border-r-0 [&_tbody_tr:last-child>td]:border-b-0", !head?.length && "[&_tbody_tr:first-child>td]:border-t-0")}>
        {head && head.length > 0 && (
          <thead className="bg-muted/60">
            <tr>
              {head.map((h, i) => (
                <th key={i} className={cn(cell, "border-t-0 text-left font-semibold")}>
                  <GapText text={h} />
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j} className={cell}>
                  <GapText text={c} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function FlowChart({ steps }: { steps: string[] }) {
  return (
    <ol className="mt-4 flex flex-col items-stretch sm:flex-row sm:flex-wrap sm:items-center">
      {steps.map((s, i) => (
        <li key={i} className="flex flex-col items-center sm:flex-row">
          <div className="w-full rounded-2xl border-2 border-foreground/70 bg-card px-4 py-3 text-center leading-relaxed sm:w-auto sm:max-w-60">
            <GapText text={s} />
          </div>
          {i < steps.length - 1 && (
            <span className="grid place-items-center p-1.5 text-muted-foreground" aria-hidden>
              <ArrowDown className="size-5 sm:hidden" />
              <ArrowRight className="hidden size-5 sm:block" />
            </span>
          )}
        </li>
      ))}
    </ol>
  );
}

export type GapQuestion = { type: string; stem: string; display?: QuestionDisplay | null };

/** Does this question draw its own answer area (gaps, table, flow chart, ordering)? */
export const hasGapArea = (q: GapQuestion) => usesBlanks(q) || inlineText(q);

/**
 * The stem with live gaps, plus the word table / pieces / information table / flow chart.
 * `right` (accepted answers per gap) turns it into the marked result view.
 */
export function GapArea({
  q,
  stem,
  value,
  onChange,
  disabled = false,
  bn,
  t,
  right = null,
  notes = null,
}: {
  q: GapQuestion;
  stem: ReactNode;
  value: AnswerResponse | null | undefined;
  onChange?: (r: AnswerResponse | null) => void;
  disabled?: boolean;
  bn: boolean;
  t: Labels;
  right?: string[][] | null;
  notes?: string[] | null;
}) {
  const kind = usesBlanks(q) ? "blanks" : "text";
  const count = gapCount(q.stem, q.display);
  const d = q.display;
  const mode: Mode = d?.kind === "cloze" ? (d.mode ?? "type") : "type";
  const bank = d?.kind === "cloze" ? (d.bank ?? []) : [];
  const [active, setActive] = useState<number | null>(null);
  const [picked, setPicked] = useState<string | null>(null);

  const values = useMemo(() => {
    if (kind === "text") return [value && "text" in value ? value.text : ""];
    const b = value && "blanks" in value ? value.blanks : [];
    return Array.from({ length: count }, (_, i) => b[i] ?? "");
  }, [value, kind, count]);

  const set = (n: number, v: string) => {
    if (!onChange) return;
    if (kind === "text") return onChange(v ? { text: v } : null);
    const next = Array.from({ length: count }, (_, i) => values[i] ?? "");
    next[n - 1] = v;
    onChange(next.some((x) => x.trim()) ? { blanks: next } : null);
  };

  const state: GapState = { bn, mode, bank, kind, values, set, disabled: disabled || !onChange, active, setActive, picked, setPicked, right, notes, t };
  return (
    <GapCtx.Provider value={state}>
      {/* A stem can place the box itself with a [[box]] line (after the instruction, as in the paper). */}
      {!q.stem.includes("[[box]]") && <GapBank />}
      <div className="nd-gaps leading-[2.4]">{stem}</div>
      {d?.kind === "table" && <InfoTable head={d.head} rows={d.rows} />}
      {d?.kind === "flow" && <FlowChart steps={d.steps} />}
    </GapCtx.Provider>
  );
}

/* ------------------------------------------------------------------ put in order (rearranging) */

type Opt = { id: string; text: string };

/** Current order from the answer (option id → position "1".."n"), else the order on the paper. */
function orderOf(options: Opt[], value: AnswerResponse | null | undefined): Opt[] {
  const pairs = value && "pairs" in value ? value.pairs : null;
  if (!pairs || Object.keys(pairs).length === 0) return options;
  return [...options].sort((a, b) => Number(pairs[a.id] ?? 99) - Number(pairs[b.id] ?? 99));
}

export function OrderList({
  options,
  value,
  onChange,
  disabled = false,
  t,
}: {
  options: Opt[];
  value: AnswerResponse | null | undefined;
  onChange: (r: AnswerResponse | null) => void;
  disabled?: boolean;
  t: Labels;
}) {
  const order = orderOf(options, value);
  const answered = !!value && "pairs" in value && Object.keys(value.pairs).length > 0;
  const [dragId, setDragId] = useState<string | null>(null);
  const tag = (o: Opt) => `(${roman(options.findIndex((x) => x.id === o.id))})`;

  const commit = (list: Opt[]) => onChange({ pairs: Object.fromEntries(list.map((o, i) => [o.id, String(i + 1)])) });
  const move = (from: number, to: number) => {
    if (to < 0 || to >= order.length || from === to) return;
    const list = [...order];
    const [x] = list.splice(from, 1);
    list.splice(to, 0, x);
    commit(list);
  };

  return (
    <div>
      <p className="mb-3 text-sm text-muted-foreground">{t.order}</p>
      <ol className="flex flex-col gap-2">
        {order.map((o, i) => (
          <li
            key={o.id}
            draggable={!disabled}
            onDragStart={(e) => {
              setDragId(o.id);
              e.dataTransfer.effectAllowed = "move";
              e.dataTransfer.setData("text/plain", o.id);
            }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const from = order.findIndex((x) => x.id === (dragId ?? e.dataTransfer.getData("text/plain")));
              move(from, i);
              setDragId(null);
            }}
            onDragEnd={() => setDragId(null)}
            className={cn(
              "flex items-start gap-2.5 rounded-2xl border-2 bg-card px-3 py-2.5 transition",
              answered ? "border-primary/40" : "border-border",
              dragId === o.id && "opacity-50",
              !disabled && "cursor-grab active:cursor-grabbing",
            )}
          >
            <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-primary text-sm font-bold text-primary-foreground">{i + 1}</span>
            <span className="flex-1 leading-relaxed">
              <span className="mr-1.5 font-semibold text-muted-foreground">{tag(o)}</span>
              <InlineText text={o.text} />
            </span>
            <span className="flex shrink-0 flex-col">
              <button type="button" disabled={disabled || i === 0} onClick={() => move(i, i - 1)} aria-label={`${t.up}: ${tag(o)}`} className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted disabled:opacity-25">
                <ChevronUp className="size-4" />
              </button>
              <button type="button" disabled={disabled || i === order.length - 1} onClick={() => move(i, i + 1)} aria-label={`${t.down}: ${tag(o)}`} className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted disabled:opacity-25">
                <ChevronDown className="size-4" />
              </button>
            </span>
          </li>
        ))}
      </ol>
      <div className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl bg-muted/50 px-4 py-2.5 text-sm">
        <span className="font-semibold">{t.yourOrder}:</span>
        <span className="font-medium tracking-wide">{answered ? order.map(tag).join(" → ") : "—"}</span>
        {!answered && !disabled && (
          <button type="button" onClick={() => commit(order)} className="ml-auto rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold hover:bg-muted">
            {t.keep}
          </button>
        )}
      </div>
    </div>
  );
}

/** Result view of an ordering question: the student's order and the right one, by roman tag. */
export function OrderReview({ options, picked, t }: { options: (Opt & { matchKey?: string | null })[]; picked: Record<string, string> | null; t: Labels }) {
  const tag = (id: string) => `(${roman(options.findIndex((x) => x.id === id))})`;
  const by = (key: (o: Opt & { matchKey?: string | null }) => string | null | undefined) =>
    [...options].filter((o) => key(o)).sort((a, b) => Number(key(a)) - Number(key(b)));
  const mine = picked ? by((o) => picked[o.id]) : [];
  const right = by((o) => o.matchKey);
  return (
    <div className="mt-4 grid gap-2 text-sm">
      <ol className="flex flex-col gap-1.5">
        {options.map((o) => (
          <li key={o.id}>
            <span className="mr-1.5 font-semibold text-muted-foreground">{tag(o.id)}</span>
            <InlineText text={o.text} />
          </li>
        ))}
      </ol>
      <p className="rounded-2xl bg-muted/50 px-4 py-2.5">
        <span className="font-semibold">{t.yourOrder}: </span>
        {mine.length
          ? mine.map((o, i) => (
              <span key={o.id} className={cn("font-semibold", o.matchKey === String(i + 1) ? "text-success" : "text-danger")}>
                {i ? " → " : ""}
                {tag(o.id)}
              </span>
            ))
          : "—"}
      </p>
      <p className="rounded-2xl bg-success-soft px-4 py-2.5">
        <span className="font-semibold">{t.rightOrder}: </span>
        {right.map((o) => tag(o.id)).join(" → ")}
      </p>
    </div>
  );
}
