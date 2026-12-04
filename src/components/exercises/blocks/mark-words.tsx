"use client";

import { cn } from "@/lib/utils";

import type { BlockProps } from "../types";
import { Hint, Plain } from "../ui";

export function MarkWordsBlock({ view, response, onChange, result, showSolution, locked, labels }: BlockProps<"mark_words">) {
  const chosen = new Set(response?.ids ?? []);
  const answers = new Set((showSolution ? (result?.solution as string[] | undefined) : undefined) ?? []);
  return (
    <div className="flex flex-col gap-3">
      {view.prompt && (
        <p className="font-semibold leading-relaxed">
          <Plain text={view.prompt} />
        </p>
      )}
      {!locked && <Hint>{labels.tapMark}</Hint>}
      <p className="text-[1.05rem] leading-[2.3]">
        {view.tokens.map((t) => {
          if (!t.text.trim()) return <span key={t.id} className="whitespace-pre-line">{t.text}</span>;
          const mark = result?.marks[t.id];
          const missed = mark === undefined && answers.has(t.id);
          return (
            <button
              key={t.id}
              type="button"
              disabled={locked}
              aria-pressed={chosen.has(t.id)}
              onClick={() => {
                const next = new Set(chosen);
                if (next.has(t.id)) next.delete(t.id);
                else next.add(t.id);
                onChange({ ids: [...next] });
              }}
              className={cn(
                "rounded-lg px-1 py-0.5 transition",
                mark === true
                  ? "bg-success-soft font-semibold text-success ring-2 ring-success/40"
                  : mark === false
                    ? "bg-danger-soft text-danger line-through ring-2 ring-danger/30"
                    : missed
                      ? "underline decoration-success decoration-dashed decoration-2 underline-offset-4"
                      : chosen.has(t.id)
                        ? "bg-secondary font-semibold text-primary ring-2 ring-primary/30"
                        : "hover:bg-muted",
              )}
            >
              {t.text}
            </button>
          );
        })}
      </p>
    </div>
  );
}
