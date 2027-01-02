"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { addEvalSample, judgeEvalSample, removeEvalSample } from "@/app/actions/ai-quality";
import type { RubricCheck } from "@/lib/db/schema";
import { cn } from "@/lib/utils";

import { ConfirmButton } from "./confirm-button";
import { btnGhost, btnPrimary, input } from "./ui";

type Verdict = "met" | "partial" | "not_met";
type Verdicts = Record<string, Verdict>;
export type SampleRow = { id: string; answer: string; state: "second" | "differs" | "final"; mine: boolean; first: Verdicts | null; second: Verdicts | null };

const WORD: Record<Verdict, string> = { met: "Yes", partial: "Half", not_met: "No" };

function Judge({ checks, value, onChange, name, differs }: { checks: RubricCheck[]; value: Verdicts; onChange: (v: Verdicts) => void; name: string; differs?: Set<string> }) {
  return (
    <ul className="flex flex-col gap-2">
      {checks.map((k) => (
        <li key={k.id} className={cn("flex flex-col gap-2 rounded-xl bg-muted/60 p-2.5 text-sm sm:flex-row sm:items-center sm:justify-between", differs?.has(k.id) && "bg-warning-soft")}>
          <span className="min-w-0">{k.text}</span>
          <span role="radiogroup" aria-label={k.text} className="flex shrink-0 gap-1">
            {(["met", ...(k.partialWhen ? (["partial"] as const) : []), "not_met"] as const).map((v) => (
              <label key={v} className={cn("cursor-pointer rounded-full border border-border px-3 py-1.5 text-xs font-semibold", value[k.id] === v ? "bg-foreground text-background" : "bg-card")}>
                <input type="radio" className="sr-only" name={`${name}-${k.id}`} checked={value[k.id] === v} onChange={() => onChange({ ...value, [k.id]: v })} />
                {WORD[v]}
              </label>
            ))}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Answers two teachers judge on their own, for the model test. The first judgement stays hidden from the second teacher. */
export function EvalSamples({ questionId, checks, samples }: { questionId: string; checks: RubricCheck[]; samples: SampleRow[] }) {
  const [answer, setAnswer] = useState("");
  const [mine, setMine] = useState<Verdicts>({});
  const [other, setOther] = useState<Record<string, Verdicts>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  const run = (f: () => Promise<{ ok?: boolean; error?: string } | null>, done?: () => void) =>
    start(async () => {
      const r = await f().catch(() => ({ ok: false, error: "Something went wrong. Try again." }));
      setError(r?.error ?? null);
      if (r?.ok) {
        done?.();
        router.refresh();
      }
    });
  return (
    <div className="flex flex-col gap-4">
      {samples.map((s) => {
        const differs = s.first && s.second ? new Set(Object.keys(s.first).filter((k) => s.first![k] !== s.second![k])) : undefined;
        const value = other[s.id] ?? (s.state === "differs" ? Object.fromEntries(Object.entries(s.first!).filter(([k]) => !differs!.has(k))) : {});
        return (
          <article key={s.id} className="flex flex-col gap-3 rounded-2xl border border-border p-3">
            <p className="whitespace-pre-wrap text-sm">{s.answer}</p>
            {s.state === "final" ? (
              <p className="text-xs font-semibold text-success">Two teachers agree: used in the test</p>
            ) : s.state === "second" && s.mine ? (
              <p className="text-xs text-muted-foreground">Waiting for a second teacher.</p>
            ) : (
              <>
                <p className="text-xs text-muted-foreground">{s.state === "differs" ? "The two judgements differ in the marked checks. Talk it over and record what you agreed." : "Judge it yourself; the first judgement is hidden until you are done."}</p>
                <Judge name={s.id} checks={checks} value={value} differs={differs} onChange={(v) => setOther((o) => ({ ...o, [s.id]: v }))} />
                <button type="button" className={cn(btnPrimary, "self-start")} disabled={pending || checks.some((k) => !value[k.id])} onClick={() => run(() => judgeEvalSample({ id: s.id, verdicts: value, settle: s.state === "differs" }))}>
                  {s.state === "differs" ? "Save what we agreed" : "Save my judgement"}
                </button>
              </>
            )}
            <span className="self-start">
              <ConfirmButton className={cn(btnGhost, "text-danger")} confirmLabel="Yes, take it out" onConfirm={async () => run(() => removeEvalSample(s.id))}>
                Take out of the test
              </ConfirmButton>
            </span>
          </article>
        );
      })}
      <div className="flex flex-col gap-3 rounded-2xl border border-dashed border-border p-3">
        <label className="flex flex-col gap-1 text-sm font-medium">
          Add a real answer (no name, roll or school)
          <textarea className={cn(input, "min-h-24")} value={answer} onChange={(e) => setAnswer(e.target.value)} />
        </label>
        {answer.trim() && <Judge name="new" checks={checks} value={mine} onChange={setMine} />}
        <button
          type="button"
          className={cn(btnPrimary, "self-start")}
          disabled={pending || !answer.trim() || checks.some((k) => !mine[k.id])}
          onClick={() =>
            run(
              () => addEvalSample({ questionId, answer, verdicts: mine }),
              () => {
                setAnswer("");
                setMine({});
              },
            )
          }
        >
          Add with my judgement
        </button>
      </div>
      {error && <p className="rounded-xl bg-danger-soft p-3 text-sm text-danger">{error}</p>}
    </div>
  );
}
