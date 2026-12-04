"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";

import type { Segment } from "@/lib/exercises/model";
import { cn } from "@/lib/utils";

import type { BlockProps } from "../types";
import { Hint, inputBase, SolutionChip } from "../ui";

function stateBorder(mark: boolean | undefined) {
  return mark === true ? "border-success bg-success-soft" : mark === false ? "border-danger bg-danger-soft" : "border-border";
}

function Text({ segments, blank }: { segments: Segment[]; blank: (id: string) => React.ReactNode }) {
  return (
    <p className="whitespace-pre-line text-[1.02rem] leading-[2.6]">
      {segments.map((s, i) => (typeof s === "string" ? <span key={i}>{s}</span> : <span key={i}>{blank(s.blank)}</span>))}
    </p>
  );
}

/** Fill in the blanks: typed inputs, or dropdowns where the author gave wrong choices. */
export function BlanksBlock({ view, response, onChange, result, showSolution, locked, labels }: BlockProps<"blanks">) {
  const values = response?.values ?? {};
  const solution = (showSolution ? (result?.solution as Record<string, string> | undefined) : undefined) ?? {};
  const set = (id: string, v: string) => onChange({ values: { ...values, [id]: v } });
  return (
    <Text
      segments={view.segments}
      blank={(id) => {
        const mark = result?.marks[id];
        const choices = view.choices[id];
        return (
          <span className="mx-0.5 inline-flex flex-wrap items-center gap-1 align-middle">
            {choices ? (
              <span className="relative inline-flex">
                <select
                  aria-label={labels.choose}
                  value={values[id] ?? ""}
                  disabled={locked}
                  onChange={(e) => set(id, e.target.value)}
                  className={cn(inputBase, "h-10 appearance-none py-1 pr-8 leading-tight", stateBorder(mark))}
                >
                  <option value="">{labels.choose}</option>
                  {choices.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              </span>
            ) : (
              <input
                aria-label={labels.typeAnswer}
                value={values[id] ?? ""}
                disabled={locked}
                onChange={(e) => set(id, e.target.value)}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                className={cn(inputBase, "h-10 w-36 py-1 leading-tight", stateBorder(mark))}
              />
            )}
            {mark === false && solution[id] && <SolutionChip>{solution[id]}</SolutionChip>}
          </span>
        );
      }}
    />
  );
}

/** Drag the words: tap a word then a blank (works with touch and keyboard), or drag with a mouse. */
export function DragWordsBlock({ view, response, onChange, result, showSolution, locked, labels }: BlockProps<"drag_words">) {
  // Which bank chip sits in which blank (by chip index: a word can appear twice).
  const [placed, setPlaced] = useState<Record<string, number>>(() => {
    const out: Record<string, number> = {};
    const used = new Set<number>();
    for (const [blank, word] of Object.entries(response?.values ?? {})) {
      const i = view.bank.findIndex((w, j) => w === word && !used.has(j));
      if (i >= 0) {
        out[blank] = i;
        used.add(i);
      }
    }
    return out;
  });
  const [picked, setPicked] = useState<number | null>(null);
  const used = new Set(Object.values(placed));
  const solution = (showSolution ? (result?.solution as Record<string, string> | undefined) : undefined) ?? {};

  const commit = (next: Record<string, number>) => {
    setPlaced(next);
    onChange({ values: Object.fromEntries(Object.entries(next).map(([b, i]) => [b, view.bank[i]])) });
  };
  const drop = (blank: string, chip: number) => {
    if (locked) return;
    const next = { ...placed };
    for (const [b, i] of Object.entries(next)) if (i === chip) delete next[b];
    next[blank] = chip;
    setPicked(null);
    commit(next);
  };
  const clear = (blank: string) => {
    if (locked) return;
    const next = { ...placed };
    delete next[blank];
    commit(next);
  };

  return (
    <div className="flex flex-col gap-4">
      {!locked && <Hint>{labels.tapWord}</Hint>}
      <div className="flex min-h-12 flex-wrap gap-2 rounded-2xl border border-dashed border-border bg-muted/40 p-2.5">
        {view.bank.map((w, i) =>
          used.has(i) ? null : (
            <button
              key={i}
              type="button"
              draggable={!locked}
              disabled={locked}
              onDragStart={(e) => e.dataTransfer.setData("text/plain", String(i))}
              onClick={() => setPicked(picked === i ? null : i)}
              aria-pressed={picked === i}
              className={cn(
                "cursor-grab rounded-xl border-2 bg-card px-3 py-1.5 text-[0.95rem] font-medium shadow-sm transition active:scale-95",
                picked === i ? "border-primary bg-secondary ring-2 ring-primary/20" : "border-border hover:border-primary/50",
              )}
            >
              {w}
            </button>
          ),
        )}
      </div>
      <Text
        segments={view.segments}
        blank={(id) => {
          const mark = result?.marks[id];
          const chip = placed[id];
          return (
            <span className="mx-0.5 inline-flex flex-wrap items-center gap-1 align-middle">
              <button
                type="button"
                disabled={locked}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  drop(id, Number(e.dataTransfer.getData("text/plain")));
                }}
                onClick={() => (picked !== null ? drop(id, picked) : chip !== undefined && clear(id))}
                className={cn(
                  "inline-flex h-10 min-w-24 items-center justify-center rounded-xl border-2 px-3 text-[0.95rem] font-medium transition",
                  chip === undefined ? "border-dashed bg-background" : "bg-card",
                  stateBorder(mark),
                  picked !== null && chip === undefined && "border-primary/60 bg-secondary/40",
                )}
              >
                {chip !== undefined ? view.bank[chip] : " "}
              </button>
              {mark === false && solution[id] && <SolutionChip>{solution[id]}</SolutionChip>}
            </span>
          );
        }}
      />
    </div>
  );
}
