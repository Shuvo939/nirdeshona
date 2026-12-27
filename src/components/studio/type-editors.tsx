"use client";

import { ArrowDown, ArrowUp, Check, Plus, X } from "@/components/icons";

import { LiveField } from "@/components/editor/live-field";
import { defaultEvaluation } from "@/lib/exam/question-input";
import { emptyKey, emptyRubric, type Option, type Part, type PartType } from "@/lib/exam/question-defaults";
import { optionLetter, qNumber } from "@/lib/exam/labels";
import { cn } from "@/lib/utils";

import { field } from "./exam-editor";
import { Answers } from "./gap-editor";
import type { StudioQ } from "./question-editor";

/*
 * Studio editors for the types that need their own shape:
 *  - matching: pairs (left → right), or "put in order" (the items in their right order; students
 *    drag them into place), stored as options with matchKey = the match or the position;
 *  - comprehension: a passage with parts, each its own type (written, short answer, MCQ, true/false).
 */

const swap = <T,>(a: T[], i: number, j: number) => {
  const b = [...a];
  [b[i], b[j]] = [b[j], b[i]];
  return b;
};

function IconBtn({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} disabled={disabled} onClick={onClick} className="grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-muted disabled:opacity-30">
      {children}
    </button>
  );
}

const chip = (on: boolean) => cn("h-9 rounded-full px-4 text-sm font-semibold transition", on ? "bg-card shadow-soft" : "text-muted-foreground");

/** Pairs to match, or items to put in order. In order mode each item's matchKey is its position. */
export function PairsEditor({
  L,
  lang,
  options,
  order,
  onChange,
  onOrder,
}: {
  L: StudioQ;
  lang: "bn" | "en";
  options: Option[];
  order: boolean;
  onChange: (o: Option[]) => void;
  onOrder: (on: boolean) => void;
}) {
  const P = L.pairs;
  const upd = (i: number, patch: Partial<Option>) => onChange(options.map((o, j) => (j === i ? { ...o, ...patch } : o)));
  return (
    <div className="flex flex-col gap-3" data-pairs>
      <div className="grid w-fit grid-cols-2 gap-1 rounded-full bg-muted p-1">
        <button type="button" aria-pressed={!order} onClick={() => onOrder(false)} className={chip(!order)}>
          {P.pair}
        </button>
        <button type="button" aria-pressed={order} onClick={() => onOrder(true)} className={chip(order)}>
          {P.order}
        </button>
      </div>
      <p className="text-xs text-muted-foreground">{order ? P.orderHint : P.pairHint}</p>
      <ul className="flex flex-col gap-2">
        {options.map((o, i) => (
          <li key={i} className="flex items-start gap-2 rounded-2xl bg-muted/40 p-2">
            <span className="mt-2 grid size-8 shrink-0 place-items-center rounded-full bg-card text-sm font-bold">{order ? qNumber(i + 1, lang) : optionLetter(i, lang)}</span>
            <div className={cn("grid min-w-0 flex-1 gap-2", !order && "sm:grid-cols-2")}>
              <LiveField compact value={o.text} onChange={(v) => upd(i, { text: v })} lang={lang} placeholder={order ? P.item : P.left} />
              {!order && <LiveField compact value={o.matchKey} onChange={(v) => upd(i, { matchKey: v })} lang={lang} placeholder={P.right} />}
            </div>
            <span className="flex shrink-0 flex-col sm:flex-row">
              {order && (
                <>
                  <IconBtn label={L.up} disabled={i === 0} onClick={() => onChange(swap(options, i, i - 1))}>
                    <ArrowUp className="size-4" />
                  </IconBtn>
                  <IconBtn label={L.down} disabled={i === options.length - 1} onClick={() => onChange(swap(options, i, i + 1))}>
                    <ArrowDown className="size-4" />
                  </IconBtn>
                </>
              )}
              {options.length > 2 && (
                <IconBtn label={L.remove} onClick={() => onChange(options.filter((_, j) => j !== i))}>
                  <X className="size-4" />
                </IconBtn>
              )}
            </span>
          </li>
        ))}
      </ul>
      {options.length < 12 && (
        <button type="button" onClick={() => onChange([...options, { text: "", isCorrect: false, matchKey: "" }])} className="inline-flex h-10 items-center gap-1.5 self-start rounded-full bg-muted px-4 text-sm font-semibold">
          <Plus className="size-4" /> {order ? P.addItem : P.add}
        </button>
      )}
    </div>
  );
}

/** The part types the Studio offers under a passage (the admin form has every one). */
export const STUDIO_PART_TYPES: PartType[] = ["written", "short_answer", "mcq_single", "true_false"];

const tfOptions = (): Option[] => [
  { text: "true", isCorrect: true, matchKey: "" },
  { text: "false", isCorrect: false, matchKey: "" },
];

export function newPart(i: number, lang: "bn" | "en"): Part {
  return { partLabel: optionLetter(i, lang), type: "short_answer", stem: "", marks: 1, evaluation: defaultEvaluation("short_answer"), rubric: emptyRubric(), key: emptyKey(), options: [] };
}

/** A passage's parts: each with a type, its text, marks and its own answer. */
export function PartsEditor({ L, lang, parts, onChange }: { L: StudioQ; lang: "bn" | "en"; parts: Part[]; onChange: (p: Part[]) => void }) {
  const P = L.parts;
  const upd = (i: number, patch: Partial<Part>) => onChange(parts.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  const retype = (i: number, type: PartType) =>
    upd(i, {
      type,
      evaluation: type === "written" ? "ai" : defaultEvaluation(type),
      options: type === "true_false" ? tfOptions() : type === "mcq_single" ? Array.from({ length: 4 }, () => ({ text: "", isCorrect: false, matchKey: "" })) : [],
    });
  const relabel = (list: Part[]) => list.map((p, j) => ({ ...p, partLabel: optionLetter(j, lang) }));
  return (
    <div className="flex flex-col gap-3" data-parts>
      <p className="text-xs text-muted-foreground">{P.hint}</p>
      {parts.map((p, i) => (
        <div key={i} className="flex flex-col gap-2 rounded-2xl bg-muted/50 p-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-card text-sm font-bold">{p.partLabel}</span>
            <select aria-label={P.type} value={p.type} onChange={(e) => retype(i, e.target.value as PartType)} className={cn(field, "h-9 w-auto min-w-[9.5rem] flex-1 py-0 text-sm sm:flex-none")}>
              {STUDIO_PART_TYPES.map((t) => (
                <option key={t} value={t}>
                  {L.types[t]}
                </option>
              ))}
            </select>
            <label className="flex items-center gap-1.5 text-sm">
              <span className="text-muted-foreground">{L.marks}</span>
              <input type="number" inputMode="decimal" min={0.5} max={100} step={0.5} value={p.marks} onChange={(e) => upd(i, { marks: Number(e.target.value) })} className={cn(field, "h-9 w-20 py-0")} />
            </label>
            <span className="ml-auto flex">
              <IconBtn label={L.up} disabled={i === 0} onClick={() => onChange(relabel(swap(parts, i, i - 1)))}>
                <ArrowUp className="size-4" />
              </IconBtn>
              <IconBtn label={L.down} disabled={i === parts.length - 1} onClick={() => onChange(relabel(swap(parts, i, i + 1)))}>
                <ArrowDown className="size-4" />
              </IconBtn>
              {parts.length > 1 && (
                <IconBtn label={L.remove} onClick={() => onChange(relabel(parts.filter((_, j) => j !== i)))}>
                  <X className="size-4" />
                </IconBtn>
              )}
            </span>
          </div>
          <LiveField value={p.stem} onChange={(v) => upd(i, { stem: v })} lang={lang} rows={2} placeholder={L.stem} />
          {p.type === "written" && <LiveField value={p.rubric.modelAnswer} onChange={(v) => upd(i, { rubric: { ...p.rubric, modelAnswer: v } })} lang={lang} rows={2} placeholder={L.modelAnswer} />}
          {(p.type === "written" || (p.type === "short_answer" && p.marks > 2)) && <KeyPoints L={L} value={p.rubric.keyPoints} onChange={(v) => upd(i, { rubric: { ...p.rubric, keyPoints: v } })} />}
          {p.type === "short_answer" && <Answers L={L} values={p.key.accepted.split("\n").filter((x) => x.trim())} onChange={(v) => upd(i, { key: { ...p.key, accepted: v.join("\n") } })} />}
          {p.type === "true_false" && (
            <div className="grid grid-cols-2 gap-2">
              {p.options.map((o, k) => (
                <button
                  key={o.text}
                  type="button"
                  onClick={() => upd(i, { options: p.options.map((x, j) => ({ ...x, isCorrect: j === k })) })}
                  className={cn("flex h-11 items-center justify-center gap-2 rounded-2xl text-sm font-semibold ring-1 transition", o.isCorrect ? "bg-success-soft text-success ring-success" : "bg-card ring-transparent")}
                >
                  {o.isCorrect && <Check className="size-4" />} {o.text === "true" ? L.trueText : L.falseText}
                </button>
              ))}
            </div>
          )}
          {p.type === "mcq_single" && (
            <ul className="flex flex-col gap-2">
              {p.options.map((o, k) => (
                <li key={k} className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-pressed={o.isCorrect}
                    aria-label={`${L.correct} ${optionLetter(k, lang)}`}
                    onClick={() => upd(i, { options: p.options.map((x, j) => ({ ...x, isCorrect: j === k })) })}
                    className={cn("grid size-10 shrink-0 place-items-center rounded-full ring-1 transition", o.isCorrect ? "bg-success text-white ring-success" : "bg-card text-muted-foreground ring-border")}
                  >
                    {o.isCorrect ? <Check className="size-4" /> : <span className="text-sm font-bold">{optionLetter(k, lang)}</span>}
                  </button>
                  <LiveField compact value={o.text} onChange={(v) => upd(i, { options: p.options.map((x, j) => (j === k ? { ...x, text: v } : x)) })} lang={lang} placeholder={`${L.optionN} ${optionLetter(k, lang)}`} className="flex-1" />
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
      {parts.length < 10 && (
        <button type="button" onClick={() => onChange([...parts, newPart(parts.length, lang)])} className="inline-flex h-10 items-center gap-1.5 self-start rounded-full bg-muted px-4 text-sm font-semibold">
          <Plus className="size-4" /> {P.add}
        </button>
      )}
    </div>
  );
}

/** What earns the marks, one point per line; the marks are shared over them (lib/grading/criteria.ts). */
export function KeyPoints({ L, value, onChange, error }: { L: StudioQ; value: string; onChange: (v: string) => void; error?: string }) {
  return (
    <label className="flex min-w-0 flex-col gap-1.5">
      <span className="text-sm font-medium">{L.keyPoints}</span>
      <textarea value={value} onChange={(e) => onChange(e.target.value)} rows={3} className={cn(field, "h-auto py-3", error && "ring-2 ring-danger")} />
      <span className={cn("text-xs", error ? "text-danger" : "text-muted-foreground")}>{error ?? L.keyPointsHint}</span>
    </label>
  );
}
