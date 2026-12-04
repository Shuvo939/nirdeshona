"use client";

import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

import type { BlockProps } from "../types";
import { Hint, Plain } from "../ui";

export function GroupingBlock({ view, response, onChange, result, showSolution, locked, labels }: BlockProps<"grouping">) {
  const placement = response?.placement ?? {};
  const solution = (showSolution ? (result?.solution as Record<string, number> | undefined) : undefined) ?? {};
  return (
    <div className="flex flex-col gap-3">
      {view.prompt && (
        <p className="font-semibold leading-relaxed">
          <Plain text={view.prompt} />
        </p>
      )}
      {!locked && <Hint>{labels.groupHint}</Hint>}
      <ul className="flex flex-col gap-2">
        {view.items.map((item) => {
          const mark = result?.marks[item];
          return (
            <li
              key={item}
              className={cn(
                "flex flex-col gap-2 rounded-2xl border-2 p-2.5 sm:flex-row sm:items-center",
                mark === true ? "border-success bg-success-soft" : mark === false ? "border-danger bg-danger-soft" : "border-border bg-card",
              )}
            >
              <span className="flex-1 px-1 font-medium">{item}</span>
              <span role="radiogroup" aria-label={item} className="flex flex-wrap gap-1.5">
                {view.groups.map((g, gi) => {
                  const on = placement[item] === gi;
                  const answer = solution[item] === gi && mark !== true;
                  return (
                    <button
                      key={g}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      disabled={locked}
                      onClick={() => onChange({ placement: { ...placement, [item]: gi } })}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full border-2 px-3 py-1.5 text-sm font-medium transition",
                        on ? "border-primary bg-primary text-primary-foreground" : answer ? "border-dashed border-success text-success" : "border-border bg-background hover:border-primary/50",
                      )}
                    >
                      {answer && <Check className="size-3.5" />}
                      {g}
                    </button>
                  );
                })}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
