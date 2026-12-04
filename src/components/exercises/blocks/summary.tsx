"use client";

import { Check, X } from "lucide-react";
import { useState } from "react";

import type { SummaryData } from "@/lib/exercises/model";
import { formatNumber } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

import type { BlockProps } from "../types";
import { Hint, Plain } from "../ui";

/**
 * H5P "Summary": pick the true statement at each step; the picked ones build up the summary.
 * Self-study only (needs the data in the browser to react to every tap).
 */
export function SummaryBlock({ view, data, onComplete, labels, locale, locked }: BlockProps<"summary">) {
  const steps = (data as SummaryData | undefined)?.steps ?? [];
  const [step, setStep] = useState(0);
  const [wrong, setWrong] = useState<Set<string>>(new Set());
  const [firstTry, setFirstTry] = useState<boolean[]>([]);
  const [right, setRight] = useState<string | null>(null);
  const [chosen, setChosen] = useState<string[]>([]);
  const finished = step >= view.steps.length;

  const pick = (text: string) => {
    if (right || locked || finished) return;
    if (text !== steps[step]?.correct) {
      setWrong((w) => new Set(w).add(text));
      return;
    }
    setRight(text);
    const ft = [...firstTry, wrong.size === 0];
    setFirstTry(ft);
    setTimeout(() => {
      setChosen((c) => [...c, text]);
      setRight(null);
      setWrong(new Set());
      setStep(step + 1);
      if (step + 1 >= view.steps.length) onComplete({ firstTry: ft });
    }, 600);
  };

  return (
    <div className="flex flex-col gap-3">
      {view.prompt && (
        <p className="font-semibold leading-relaxed">
          <Plain text={view.prompt} />
        </p>
      )}
      {chosen.length > 0 && (
        <ul className="flex flex-col gap-1.5 rounded-2xl bg-success-soft p-3">
          {chosen.map((c) => (
            <li key={c} className="flex gap-2 text-[0.97rem] leading-relaxed">
              <Check className="mt-1 size-4 shrink-0 text-success" /> {c}
            </li>
          ))}
        </ul>
      )}
      {!finished && (
        <>
          <Hint>
            {labels.step} {formatNumber(step + 1, locale)}/{formatNumber(view.steps.length, locale)} — {labels.summaryHint}
          </Hint>
          <div className="flex flex-col gap-2">
            {view.steps[step].map((text) => {
              const isWrong = wrong.has(text);
              const isRight = right === text;
              return (
                <button
                  key={text}
                  type="button"
                  disabled={isWrong}
                  onClick={() => pick(text)}
                  className={cn(
                    "flex min-h-12 items-center gap-2 rounded-2xl border-2 px-3 py-2.5 text-left leading-relaxed transition",
                    isRight ? "border-success bg-success-soft" : isWrong ? "border-danger bg-danger-soft text-muted-foreground line-through" : "border-border bg-card hover:border-primary/50",
                  )}
                >
                  {isRight ? <Check className="size-4 shrink-0 text-success" /> : isWrong ? <X className="size-4 shrink-0 text-danger" /> : null}
                  {text}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
