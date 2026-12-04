"use client";

import { cn } from "@/lib/utils";

import type { BlockProps } from "../types";
import { inputBase, Plain, SolutionChip } from "../ui";

function Answer({ question, value, onValue, mark, solution, locked, placeholder, suffix, inputMode, onEnter }: {
  question: string;
  value: string;
  onValue: (v: string) => void;
  mark: boolean | undefined;
  solution?: string;
  locked: boolean;
  placeholder: string;
  suffix?: string;
  inputMode?: "decimal" | "text";
  onEnter: () => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-[1.05rem] font-semibold leading-relaxed">
        <Plain text={question} />
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <input
          value={value}
          disabled={locked}
          onChange={(e) => onValue(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && onEnter()}
          inputMode={inputMode}
          placeholder={placeholder}
          aria-label={placeholder}
          autoComplete="off"
          spellCheck={false}
          className={cn(inputBase, "h-12 w-full max-w-sm", mark === true ? "border-success bg-success-soft" : mark === false ? "border-danger bg-danger-soft" : "border-border")}
        />
        {suffix && <span className="text-sm text-muted-foreground">{suffix}</span>}
      </div>
      {mark !== true && solution && (
        <p>
          <SolutionChip>{solution}</SolutionChip>
        </p>
      )}
    </div>
  );
}

export function ShortAnswerBlock({ view, response, onChange, result, showSolution, locked, labels, onComplete }: BlockProps<"short_answer">) {
  return (
    <Answer
      question={view.question}
      value={response?.text ?? ""}
      onValue={(text) => onChange({ text })}
      mark={result?.marks.answer}
      solution={showSolution ? (result?.solution as string | undefined) : undefined}
      locked={locked}
      placeholder={labels.typeAnswer}
      onEnter={() => response?.text.trim() && onComplete(response)}
    />
  );
}

export function NumericBlock({ view, response, onChange, result, showSolution, locked, labels, onComplete }: BlockProps<"numeric">) {
  return (
    <Answer
      question={view.question}
      value={response?.text ?? ""}
      onValue={(text) => onChange({ text })}
      mark={result?.marks.answer}
      solution={showSolution ? (result?.solution as string | undefined) : undefined}
      locked={locked}
      placeholder={labels.typeAnswer}
      suffix={view.units[0] ? `${labels.unit}: ${view.units[0]}` : undefined}
      inputMode="decimal"
      onEnter={() => response?.text.trim() && onComplete(response)}
    />
  );
}
