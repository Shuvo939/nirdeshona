"use client";

import { Plus, Trash2, X } from "lucide-react";
import { useRef, useState, type KeyboardEvent } from "react";

import { gapLabel } from "@/lib/exam/blanks";
import type { Dict } from "@/lib/i18n/dict";
import { cn } from "@/lib/utils";

import { SmartField } from "@/components/editor/smart-field";

import { field } from "./exam-editor";

type L = Dict["studio"]["q"];
export type Gap = { answers: string[]; note: string; marks: number };
export type ClozeMode = "type" | "box" | "drag";

const TOKEN = /\[\[(\d{1,2})\]\]/g;

/** Gap numbers in order of appearance. */
const order = (stem: string) => [...stem.matchAll(TOKEN)].map((m) => Number(m[1]));

/**
 * Number the gaps 1, 2, 3 … in reading order and move each gap's answers with it, so inserting a gap
 * in the middle or deleting one never mixes up the answers.
 */
export function renumber(stem: string, gaps: Gap[]): { stem: string; gaps: Gap[] } {
  const seen: number[] = [];
  const out = stem.replace(TOKEN, (_, d: string) => {
    const n = Number(d);
    let i = seen.indexOf(n);
    if (i < 0) {
      seen.push(n);
      i = seen.length - 1;
    }
    return `[[${i + 1}]]`;
  });
  return { stem: out, gaps: seen.map((n) => gaps[n - 1] ?? { answers: [], note: "", marks: 1 }) };
}

/**
 * The fill-in-the-blank editor: write the sentence, tap "Add a blank" where it goes (at the cursor),
 * and fill each blank's card: its right answers (alternatives too), its marks and a short
 * explanation the student sees beside that blank in the result. Tapping a blank in the preview
 * opens its card. Answer style: type, pick from a word table, or drag pieces.
 */
export function GapEditor({ L, lang, stem, gaps, mode, bank, caseSensitive, partial, onChange }: {
  L: L;
  lang: "bn" | "en";
  stem: string;
  gaps: Gap[];
  mode: ClozeMode;
  bank: string[];
  caseSensitive: boolean;
  partial: boolean;
  onChange: (p: Partial<{ stem: string; gaps: Gap[]; mode: ClozeMode; bank: string[]; caseSensitive: boolean; partial: boolean }>) => void;
}) {
  const box = useRef<HTMLTextAreaElement>(null);
  const [active, setActive] = useState<number | null>(null);
  const bn = lang === "bn";
  const count = new Set(order(stem)).size;

  const commit = (nextStem: string, nextGaps: Gap[]) => {
    const r = renumber(nextStem, nextGaps);
    onChange({ stem: r.stem, gaps: r.gaps });
    return r;
  };

  const insert = () => {
    const el = box.current;
    const at = el ? el.selectionStart : stem.length;
    const end = el ? el.selectionEnd : stem.length;
    // A word selected in the sentence becomes the blank's answer.
    const picked = stem.slice(at, end).trim();
    const n = count + 1;
    const token = `[[${n}]]`;
    const before = stem.slice(0, at);
    const pad = before && !/\s$/.test(before) ? " " : "";
    const next = `${before}${pad}${token}${stem.slice(end)}`;
    commit(next, [...gaps.slice(0, count), { answers: picked ? [picked] : [], note: "", marks: 1 }]);
    // After renumbering, the new blank's place is its position in reading order.
    setActive([...new Set(order(next))].indexOf(n));
    queueMicrotask(() => {
      el?.focus();
      const c = before.length + pad.length + token.length;
      el?.setSelectionRange(c, c);
    });
  };

  const remove = (i: number) => {
    const next = stem.replace(new RegExp(`\\s?\\[\\[${i + 1}\\]\\]`, "g"), "");
    commit(next, gaps);
    setActive(null);
  };

  const setGap = (i: number, g: Partial<Gap>) => onChange({ gaps: gaps.map((x, j) => (j === i ? { ...x, ...g } : x)) });
  const total = gaps.reduce((a, g) => a + (Number(g.marks) || 0), 0);

  // Preview: the sentence with the blanks as tappable chips.
  const parts: (string | number)[] = [];
  let last = 0;
  for (const m of stem.matchAll(TOKEN)) {
    if (m.index! > last) parts.push(stem.slice(last, m.index));
    parts.push(Number(m[1]));
    last = m.index! + m[0].length;
  }
  if (last < stem.length) parts.push(stem.slice(last));

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2">
        <SmartField
          label={<span className="text-sm font-medium">{L.stem}</span>}
          value={stem}
          onChange={(v) => commit(v, gaps)}
          lang={lang}
          rows={4}
          fieldRef={box}
          tools={
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={insert} className="mr-1 inline-flex h-9 shrink-0 items-center gap-1 rounded-full bg-primary px-3 text-xs font-semibold text-primary-foreground">
              <Plus className="size-4" /> {L.addGap}
            </button>
          }
        />
        <p className="text-xs text-muted-foreground">{L.gapHow}</p>
      </div>

      {count > 0 && (
        <div className="rounded-2xl bg-muted/60 px-4 py-3 text-[15px] leading-[2.3]">
          <span className="mb-1 block text-xs font-semibold text-muted-foreground">{L.preview}</span>
          {parts.map((p, i) =>
            typeof p === "string" ? (
              <span key={i} className="whitespace-pre-wrap">{p}</span>
            ) : (
              <button
                key={i}
                type="button"
                onClick={() => setActive(p - 1)}
                className={cn(
                  "mx-0.5 inline-flex items-center gap-1 rounded-lg border-2 border-dashed px-2 align-baseline text-sm font-semibold leading-7 transition",
                  active === p - 1 ? "border-solid border-foreground bg-card" : "border-foreground/30",
                  !gaps[p - 1]?.answers.length && "border-danger text-danger",
                )}
              >
                ({gapLabel(p, bn)}) {gaps[p - 1]?.answers[0] || "____"}
              </button>
            ),
          )}
        </div>
      )}

      {gaps.length > 0 && (
        <ol className="flex flex-col gap-2">
          {gaps.map((g, i) => (
            <li key={i} className={cn("rounded-2xl ring-1 transition", active === i ? "bg-card ring-foreground/30" : "bg-muted/40 ring-transparent")}>
              <button type="button" onClick={() => setActive(active === i ? null : i)} className="flex w-full items-center gap-3 px-3 py-2.5 text-left">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-foreground text-sm font-bold text-background">{gapLabel(i + 1, bn)}</span>
                <span className="min-w-0 flex-1 truncate text-sm">{g.answers.length ? g.answers.join(" · ") : <span className="text-danger">{L.gapNoAnswer}</span>}</span>
                <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                  {g.marks} {L.marks}
                </span>
              </button>
              {active === i && (
                <div className="flex flex-col gap-3 border-t border-border px-3 pb-3 pt-3">
                  <Answers L={L} values={g.answers} onChange={(answers) => setGap(i, { answers })} />
                  <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-[7rem_1fr]">
                    <label className="flex flex-col gap-1.5">
                      <span className="text-sm font-medium">{L.marks}</span>
                      <input type="number" inputMode="decimal" min={0} max={100} step={0.5} value={g.marks} onChange={(e) => setGap(i, { marks: Number(e.target.value) })} className={field} />
                    </label>
                    <div className="flex min-w-0 flex-col gap-1.5">
                      <span className="text-sm font-medium">{L.gapNote}</span>
                      <SmartField value={g.note} onChange={(v) => setGap(i, { note: v })} lang={lang} rows={2} images={false} placeholder={L.gapNoteHint} />
                    </div>
                  </div>
                  <button type="button" onClick={() => remove(i)} className="inline-flex h-9 items-center gap-1.5 self-start rounded-full px-3 text-sm font-semibold text-danger hover:bg-danger-soft">
                    <Trash2 className="size-4" /> {L.gapRemove}
                  </button>
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
      {gaps.length > 0 && (
        <p className="text-xs text-muted-foreground">
          {L.gapTotal.replace("{n}", String(gaps.length)).replace("{m}", String(total))}
        </p>
      )}

      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium">{L.gapMode}</span>
        <div className="grid grid-cols-3 gap-1 rounded-full bg-muted p-1">
          {(["type", "box", "drag"] as const).map((m) => (
            <button key={m} type="button" onClick={() => onChange({ mode: m })} className={cn("h-10 rounded-full text-[13px] font-semibold transition", mode === m ? "bg-card shadow-soft" : "text-muted-foreground")}>
              {L.gapModes[m]}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">{L.gapModeHint[mode]}</p>
        {mode !== "type" && (
          <>
            <Answers L={L} label={mode === "box" ? L.bankWords : L.bankPieces} values={bank} onChange={(b) => onChange({ bank: b })} />
            <button
              type="button"
              onClick={() => onChange({ bank: [...new Set([...gaps.map((g) => g.answers[0]).filter(Boolean), ...bank])] })}
              className="inline-flex h-9 items-center gap-1.5 self-start rounded-full bg-muted px-3 text-sm font-semibold"
            >
              <Plus className="size-4" /> {L.bankFromAnswers}
            </button>
          </>
        )}
      </div>

      <div className="flex flex-col gap-2 text-[15px]">
        <label className="flex items-center gap-3">
          <input type="checkbox" checked={partial} onChange={(e) => onChange({ partial: e.target.checked })} className="size-5 accent-current" />
          {L.partial}
        </label>
        <label className="flex items-center gap-3">
          <input type="checkbox" checked={caseSensitive} onChange={(e) => onChange({ caseSensitive: e.target.checked })} className="size-5 accent-current" />
          {L.caseSensitive}
        </label>
      </div>
    </div>
  );
}

/** Answers as chips: type and press Enter (or comma) to add; × removes. */
export function Answers({ L, values, onChange, label }: { L: L; values: string[]; onChange: (v: string[]) => void; label?: string }) {
  const [text, setText] = useState("");
  const add = () => {
    const parts = text.split(/[,،]|\|\|/).map((x) => x.trim()).filter(Boolean);
    if (parts.length) onChange([...new Set([...values, ...parts])]);
    setText("");
  };
  const key = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      add();
    } else if (e.key === "Backspace" && !text && values.length) onChange(values.slice(0, -1));
  };
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-medium">{label ?? L.accepted}</span>
      <div className="flex min-h-12 flex-wrap items-center gap-1.5 rounded-2xl bg-muted px-2 py-1.5 focus-within:bg-card focus-within:ring-1 focus-within:ring-foreground/20">
        {values.map((v, i) => (
          <span key={v} className={cn("inline-flex items-center gap-1 rounded-full py-1 pl-3 pr-1 text-sm font-medium", i === 0 && !label ? "bg-success-soft text-success" : "bg-card shadow-soft")}>
            {v}
            <button type="button" aria-label={`${L.remove} ${v}`} onClick={() => onChange(values.filter((x) => x !== v))} className="grid size-6 place-items-center rounded-full hover:bg-muted">
              <X className="size-3.5" />
            </button>
          </span>
        ))}
        <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={key} onBlur={add} placeholder={values.length ? L.addAlt : L.addAnswer} className="h-9 min-w-[8rem] flex-1 bg-transparent px-2 text-[15px] outline-none" />
      </div>
      {!label && <span className="text-xs text-muted-foreground">{L.answersHint}</span>}
    </div>
  );
}
