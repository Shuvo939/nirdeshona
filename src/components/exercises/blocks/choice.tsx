"use client";

import { Check, X } from "@/components/icons";

import { cn } from "@/lib/utils";

import type { BlockProps } from "../types";
import { LETTERS, Plain, toneClass, toneFor } from "../ui";

export function ChoiceBlock({ view, response, onChange, result, showSolution, locked, labels, locale }: BlockProps<"choice">) {
  const chosen = new Set(response?.ids ?? []);
  const solution = new Set((showSolution ? (result?.solution as string[] | undefined) : undefined) ?? []);
  const toggle = (id: string) => {
    if (locked) return;
    if (view.multiple) {
      const next = new Set(chosen);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      onChange({ ids: [...next] });
    } else onChange({ ids: [id] });
  };
  return (
    <div className="flex flex-col gap-3">
      <p className="text-[1.05rem] font-semibold leading-relaxed">
        <Plain text={view.question} />
      </p>
      {view.multiple && <p className="text-sm text-muted-foreground">{labels.pickMany}</p>}
      <div role={view.multiple ? "group" : "radiogroup"} className="flex flex-col gap-2">
        {view.options.map((o, i) => {
          const mark = result?.marks[o.id];
          const tone = toneFor({ selected: chosen.has(o.id), mark, solution: showSolution, isAnswer: solution.has(o.id) });
          return (
            <button
              key={o.id}
              type="button"
              role={view.multiple ? "checkbox" : "radio"}
              aria-checked={chosen.has(o.id)}
              disabled={locked}
              onClick={() => toggle(o.id)}
              className={cn("flex min-h-12 w-full items-center gap-3 rounded-2xl border-2 px-3 py-2.5 text-left transition active:scale-[0.99]", toneClass(tone), locked && "cursor-default")}
            >
              <span
                className={cn(
                  "grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold",
                  tone === "right" ? "bg-success text-white" : tone === "wrong" ? "bg-danger text-white" : chosen.has(o.id) ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                )}
              >
                {tone === "right" ? <Check className="size-4" /> : tone === "wrong" ? <X className="size-4" /> : LETTERS[locale][i] ?? i + 1}
              </span>
              <span className="flex-1 text-[0.98rem] leading-relaxed">{o.text}</span>
              {tone === "missed" && <Check className="size-4 shrink-0 text-success" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function TrueFalseBlock({ view, response, onChange, result, showSolution, locked, labels }: BlockProps<"true_false">) {
  const answer = showSolution ? (result?.solution as boolean | undefined) : undefined;
  const opts: { v: boolean; label: string }[] = [
    { v: true, label: labels.trueLabel },
    { v: false, label: labels.falseLabel },
  ];
  return (
    <div className="flex flex-col gap-3">
      <p className="text-[1.05rem] font-semibold leading-relaxed">
        <Plain text={view.statement} />
      </p>
      <div role="radiogroup" className="grid grid-cols-2 gap-2">
        {opts.map(({ v, label }) => {
          const tone = toneFor({ selected: response?.value === v, mark: result?.marks[String(v)], solution: showSolution, isAnswer: answer === v });
          return (
            <button
              key={label}
              type="button"
              role="radio"
              aria-checked={response?.value === v}
              disabled={locked}
              onClick={() => onChange({ value: v })}
              className={cn("flex h-14 items-center justify-center gap-2 rounded-2xl border-2 text-base font-semibold transition active:scale-[0.98]", toneClass(tone))}
            >
              {tone === "right" || tone === "missed" ? <Check className="size-5 text-success" /> : tone === "wrong" ? <X className="size-5 text-danger" /> : null}
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
