"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { draftRubricChecks, saveRubricChecks } from "@/app/actions/ai-quality";
import { Plus, Sparkles, Trash2 } from "@/components/icons";
import type { RubricCheck, RubricCriterion } from "@/lib/db/schema";
import { checksProblem } from "@/lib/grading/checks";
import { cn } from "@/lib/utils";

import { ConfirmButton } from "./confirm-button";
import { btnGhost, btnPrimary, input } from "./ui";

const lines = (v: string) => v.split("\n");

/** The checks of one question: what earns its marks. Saving keeps a draft; approving lets grade-v2 mark with them. */
export function CheckEditor({ questionId, base, marks, criteria, status }: { questionId: string; base: string; marks: number; criteria: RubricCriterion[]; status: "draft" | "approved" }) {
  const [list, setList] = useState(criteria);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();
  const none = list.every((c) => !c.checks?.length);
  const problem = none ? null : checksProblem(list, marks);

  const change = (ci: number, checks: RubricCheck[]) => {
    setSaved(false);
    setList((l) => l.map((c, i) => (i === ci ? { ...c, checks } : c)));
  };
  const edit = (ci: number, ki: number, over: Partial<RubricCheck>) => change(ci, list[ci].checks!.map((k, i) => (i === ki ? { ...k, ...over } : k)));
  const add = (ci: number) => {
    const used = new Set(list.flatMap((c) => c.checks ?? []).map((k) => k.id));
    let n = 0;
    while (used.has(`c${ci + 1}${String.fromCharCode(97 + n)}`)) n++;
    const checks = list[ci].checks ?? [];
    const left = list[ci].maxScore - checks.reduce((s, k) => s + k.marks, 0);
    change(ci, [...checks, { id: `c${ci + 1}${String.fromCharCode(97 + n)}`, text: "", marks: left > 0 ? Math.min(1, left) : 0.5 }]);
  };
  const run = (f: () => Promise<{ ok?: boolean; error?: string } | null>) =>
    start(async () => {
      const r = await f().catch(() => ({ ok: false, error: "Something went wrong. Try again." }));
      setError(r?.error ?? null);
      setSaved(!!r?.ok);
      if (r?.ok) router.refresh();
    });
  const save = (approve: boolean) =>
    run(() =>
      saveRubricChecks({ questionId, base, approve, criteria: list.map((c) => ({ ...c, checks: (c.checks ?? []).map((k) => ({ ...k, accept: (k.accept ?? []).filter((x) => x.trim()), reject: (k.reject ?? []).filter((x) => x.trim()) })) })) }),
    );

  return (
    <div className="flex flex-col gap-4">
      {none && (
        <div className="flex flex-col items-start gap-3 rounded-2xl border border-dashed border-border p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">No checks yet. Let the AI write a first draft to correct, or add them by hand below.</p>
          <button type="button" className={cn(btnPrimary, "shrink-0 whitespace-nowrap")} disabled={pending} onClick={() => run(() => draftRubricChecks(questionId))}>
            <Sparkles className="size-4" /> {pending ? "Writing…" : "Draft with AI"}
          </button>
        </div>
      )}
      {list.map((c, ci) => (
        <fieldset key={ci} className="rounded-2xl border border-border p-3 sm:p-4">
          <legend className="px-1 text-sm font-semibold">
            {c.name} · {c.maxScore} {c.maxScore === 1 ? "mark" : "marks"}
          </legend>
          <ul className="flex flex-col gap-3">
            {(c.checks ?? []).map((k, ki) => (
              <li key={k.id} className="flex flex-col gap-2 rounded-2xl bg-muted/60 p-3">
                <div className="flex items-start gap-2">
                  <span className="mt-2 shrink-0 font-mono text-xs text-muted-foreground">{k.id}</span>
                  <textarea aria-label={`Check ${k.id}: what the answer must have`} className={cn(input, "min-h-16 flex-1")} value={k.text} onChange={(e) => edit(ci, ki, { text: e.target.value })} />
                  <button type="button" aria-label={`Remove check ${k.id}`} className="mt-1 grid size-9 shrink-0 place-items-center rounded-full text-danger hover:bg-danger-soft" onClick={() => change(ci, c.checks!.filter((_, i) => i !== ki))}>
                    <Trash2 className="size-4" />
                  </button>
                </div>
                <div className="grid gap-2 sm:grid-cols-[7rem_1fr]">
                  <label className="flex flex-col gap-1 text-xs font-medium">
                    Marks
                    <input type="number" min={0.25} step={0.25} className={input} value={k.marks} onChange={(e) => edit(ci, ki, { marks: Number(e.target.value) })} />
                  </label>
                  <label className="flex flex-col gap-1 text-xs font-medium">
                    Half marks when (empty = no half marks)
                    <input className={input} value={k.partialWhen ?? ""} onChange={(e) => edit(ci, ki, { partialWhen: e.target.value })} />
                  </label>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <label className="flex flex-col gap-1 text-xs font-medium">
                    Also accept (one per line)
                    <textarea className={cn(input, "min-h-14")} value={(k.accept ?? []).join("\n")} onChange={(e) => edit(ci, ki, { accept: lines(e.target.value) })} />
                  </label>
                  <label className="flex flex-col gap-1 text-xs font-medium">
                    Do not accept (one per line)
                    <textarea className={cn(input, "min-h-14")} value={(k.reject ?? []).join("\n")} onChange={(e) => edit(ci, ki, { reject: lines(e.target.value) })} />
                  </label>
                </div>
              </li>
            ))}
          </ul>
          <button type="button" className={cn(btnGhost, "mt-3")} onClick={() => add(ci)}>
            <Plus className="size-4" /> Add a check
          </button>
        </fieldset>
      ))}
      {problem && <p className="rounded-xl bg-warning-soft p-3 text-sm text-warning">{problem}</p>}
      {error && <p className="rounded-xl bg-danger-soft p-3 text-sm text-danger">{error}</p>}
      {saved && !error && <p className="text-sm text-success">Saved ✓</p>}
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={btnPrimary} disabled={pending || none || !!problem} onClick={() => save(true)}>
          {status === "approved" ? "Save and keep approved" : "Approve"}
        </button>
        {status === "approved" ? (
          <ConfirmButton className={btnGhost} confirmLabel="Yes, stop using them" onConfirm={async () => save(false)}>
            Back to draft
          </ConfirmButton>
        ) : (
          <button type="button" className={btnGhost} disabled={pending || none || !!problem} onClick={() => save(false)}>
            Save draft
          </button>
        )}
      </div>
    </div>
  );
}
