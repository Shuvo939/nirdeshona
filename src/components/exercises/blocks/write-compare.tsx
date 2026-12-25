"use client";

import { Check, Circle } from "@/components/icons";

import { cn } from "@/lib/utils";

import type { BlockProps } from "../types";
import { inputBase, Plain } from "../ui";

/** Write freely, then compare with the model answer and a key-point checklist (self-marked, no AI). */
export function WriteCompareBlock({ view, response, onChange, result, locked, labels }: BlockProps<"write_compare">) {
  const sol = result?.solution as { model: string; keywords: string[] } | undefined;
  return (
    <div className="flex flex-col gap-3">
      <p className="text-[1.05rem] font-semibold leading-relaxed">
        <Plain text={view.prompt} />
      </p>
      <textarea
        value={response?.text ?? ""}
        onChange={(e) => onChange({ text: e.target.value, self: 0 })}
        disabled={locked}
        rows={5}
        placeholder={labels.writeHere}
        className={cn(inputBase, "w-full resize-y border-border leading-relaxed")}
      />
      {sol && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-success/40 bg-success-soft p-4">
            <p className="mb-1 text-sm font-semibold text-success">{labels.model}</p>
            <p className="whitespace-pre-line leading-relaxed">{sol.model}</p>
          </div>
          {sol.keywords.length > 0 && (
            <div className="rounded-2xl border border-border bg-card p-4">
              <p className="mb-2 text-sm font-semibold text-muted-foreground">{labels.keywords}</p>
              <ul className="flex flex-col gap-1.5">
                {sol.keywords.map((k) => (
                  <li key={k} className={cn("flex items-center gap-2", result?.marks[k] ? "text-success" : "text-muted-foreground")}>
                    {result?.marks[k] ? <Check className="size-4" /> : <Circle className="size-4" />} {k}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
