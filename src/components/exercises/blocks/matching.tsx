"use client";

import { ArrowRight, ChevronDown } from "@/components/icons";

import { cn } from "@/lib/utils";

import type { BlockProps } from "../types";
import { Hint, inputBase, Plain, SolutionChip } from "../ui";

export function MatchingBlock({ view, response, onChange, result, showSolution, locked, labels }: BlockProps<"matching">) {
  const pairs = response?.pairs ?? {};
  const solution = (showSolution ? (result?.solution as Record<string, string> | undefined) : undefined) ?? {};
  const taken = new Set(Object.values(pairs));
  return (
    <div className="flex flex-col gap-3">
      {view.prompt && (
        <p className="font-semibold leading-relaxed">
          <Plain text={view.prompt} />
        </p>
      )}
      {!locked && <Hint>{labels.matchHint}</Hint>}
      <ul className="flex flex-col gap-2">
        {view.lefts.map((l) => {
          const mark = result?.marks[l.id];
          return (
            <li
              key={l.id}
              className={cn(
                "grid items-center gap-2 rounded-2xl border-2 p-2.5 sm:grid-cols-[1fr_auto_1fr]",
                mark === true ? "border-success bg-success-soft" : mark === false ? "border-danger bg-danger-soft" : "border-border bg-card",
              )}
            >
              <span className="px-1 font-medium">{l.text}</span>
              <ArrowRight className="hidden size-4 text-muted-foreground sm:block" />
              <span className="relative">
                <select
                  aria-label={`${l.text} — ${labels.choose}`}
                  value={pairs[l.id] ?? ""}
                  disabled={locked}
                  onChange={(e) => onChange({ pairs: { ...pairs, [l.id]: e.target.value } })}
                  className={cn(inputBase, "h-11 w-full appearance-none border-border pr-8")}
                >
                  <option value="">{labels.choose}</option>
                  {view.rights.map((r) => (
                    <option key={r} value={r}>
                      {taken.has(r) && pairs[l.id] !== r ? `${r} ✓` : r}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              </span>
              {mark !== true && solution[l.id] && (
                <span className="sm:col-start-3">
                  <SolutionChip>{solution[l.id]}</SolutionChip>
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
