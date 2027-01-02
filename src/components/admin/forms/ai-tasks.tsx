"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";

import { checkAiTask, saveAiTask, saveOwnModel, undoAiTask, usualAiTask } from "@/app/actions/ai-tasks";
import { ActionForm } from "@/components/admin/action-form";
import { btnGhost, btnPrimary, input, Label } from "@/components/admin/ui";
import { CircleCheck, CircleX, Undo2 } from "@/components/icons";
import { verdictOf, type EvalRow } from "@/lib/ai/verdict";
import { KNOWN_MODELS, type Step, type TaskId, type TaskProvider } from "@/lib/ai/tasks";

const NAMES: Record<TaskProvider, string> = { gemini: "Gemini", "workers-ai": "Cloudflare Workers AI" };

function ModelFields({ allowed, step, error }: { allowed: TaskProvider[]; step: Step; error?: string }) {
  const list = useId();
  const [provider, setProvider] = useState(step.provider);
  const [model, setModel] = useState(step.model ?? "");
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Label text="Provider">
        <select
          name="provider"
          value={provider}
          className={input}
          onChange={(e) => {
            const p = e.target.value as TaskProvider;
            setProvider(p);
            setModel(p === step.provider ? (step.model ?? "") : p === "gemini" ? "" : KNOWN_MODELS[p][0]);
          }}
        >
          {allowed.map((p) => (
            <option key={p} value={p}>
              {NAMES[p]}
            </option>
          ))}
        </select>
      </Label>
      <Label text="Model" error={error} hint={provider === "gemini" ? "Empty: the site's usual Gemini model." : undefined}>
        <input name="model" value={model} onChange={(e) => setModel(e.target.value)} list={list} maxLength={100} spellCheck={false} autoComplete="off" className={input} />
        <datalist id={list}>
          {KNOWN_MODELS[provider].map((m) => (
            <option key={m} value={m} />
          ))}
        </datalist>
      </Label>
    </div>
  );
}

/** One suggested model for members' own accounts. */
export function OwnModelForm({ id, label, model, usual }: { id: string; label: string; model: string; usual: string }) {
  return (
    <ActionForm action={saveOwnModel} submitLabel="Save" className="flex flex-col gap-2">
      {(s) => (
        <>
          <input type="hidden" name="key" value={id} />
          <Label text={label} error={s?.fieldErrors?.model} hint={model === usual ? undefined : `Empty goes back to ${usual}.`}>
            <input name="model" defaultValue={model} maxLength={120} spellCheck={false} autoComplete="off" className={input} />
          </Label>
        </>
      )}
    </ActionForm>
  );
}

export function AiTaskForm({ task, step, allowed }: { task: TaskId; step: Step; allowed: TaskProvider[] }) {
  return (
    <ActionForm action={saveAiTask} submitLabel="Try and save" className="flex flex-col gap-3">
      {(s) => (
        <>
          <input type="hidden" name="task" value={task} />
          <ModelFields allowed={allowed} step={step} error={s?.fieldErrors?.model} />
        </>
      )}
    </ActionForm>
  );
}

export function AiTaskUndo({ task, back, changed }: { task: TaskId; back: string | null; changed: boolean }) {
  const [busy, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const run = (f: (t: string) => Promise<{ error?: string }>) =>
    start(async () => {
      const r = await f(task).catch(() => ({ error: "That didn't work. Try again." }));
      setError(r.error ?? null);
      router.refresh();
    });
  if (!back && !changed) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {back && (
        <button type="button" className={btnGhost} disabled={busy} onClick={() => run(undoAiTask)}>
          <Undo2 className="size-4" /> Go back to {back}
        </button>
      )}
      {changed && back !== "the usual model" && (
        <button type="button" className={btnGhost} disabled={busy} onClick={() => run(usualAiTask)}>
          Use the usual model
        </button>
      )}
      {error && <p className="text-sm text-danger">{error}</p>}
    </div>
  );
}

type Job = { id: TaskId; label: string; allowed: TaskProvider[]; step: Step; samples: { id: string; q: string }[] };

/** Runs the written samples five at a time and shows every answer. */
export function ModelCheck({ jobs }: { jobs: Job[] }) {
  const [job, setJob] = useState(jobs[0]);
  const [rows, setRows] = useState<EvalRow[]>([]);
  const [on, setOn] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (provider: string, model: string) => {
    setBusy(true);
    setError(null);
    setRows([]);
    setOn(model || "the site's model");
    for (let i = 0; i < job.samples.length; i += 5) {
      const r = await checkAiTask(job.id, provider, model, job.samples.slice(i, i + 5).map((s) => s.id)).catch(() => ({ rows: undefined, error: "The check stopped. Try again." }));
      if (!r.rows) {
        setError(r.error ?? "The check stopped.");
        break;
      }
      const got = r.rows;
      setRows((x) => [...x, ...got]);
    }
    setBusy(false);
  };

  const v = verdictOf(rows);
  const done = rows.length === job.samples.length;
  return (
    <div className="mt-4 flex flex-col gap-4">
      <form
        className="flex flex-col gap-3 lg:max-w-3xl"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          void run(String(f.get("provider")), String(f.get("model") ?? "").trim());
        }}
      >
        <Label text="Job">
          <select
            value={job.id}
            disabled={busy}
            className={input}
            onChange={(e) => {
              setJob(jobs.find((j) => j.id === e.target.value)!);
              setRows([]);
              setError(null);
            }}
          >
            {jobs.map((j) => (
              <option key={j.id} value={j.id}>
                {j.label}
              </option>
            ))}
          </select>
        </Label>
        <ModelFields key={job.id} allowed={job.allowed} step={job.step} />
        <button type="submit" disabled={busy} className={`${btnPrimary} self-start`}>
          {busy ? `Checking, ${rows.length} of ${job.samples.length}` : `Run ${job.samples.length} samples`}
        </button>
      </form>
      {error && <p className="rounded-xl bg-danger-soft p-3 text-sm text-danger">{error}</p>}
      {rows.length > 0 && (
        <>
          <p className="text-sm" aria-live="polite">
            <b>{done ? (v.pass ? "Passed" : "Didn't pass") : "So far"}</b> ({on}): {Math.round(v.rate * 100)}% through the checks, 9 of 10 within {(v.p90 / 1000).toFixed(1)} seconds.
          </p>
          <ul className="divide-y divide-border text-sm">
            {rows.map((r) => (
              <li key={r.id} className="flex gap-2.5 py-2.5">
                {r.problem ? <CircleX className="mt-0.5 size-4 shrink-0 text-danger" /> : <CircleCheck className="mt-0.5 size-4 shrink-0 text-success" />}
                <div className="min-w-0">
                  <p className="text-muted-foreground">{job.samples.find((s) => s.id === r.id)?.q}</p>
                  {r.said && <p className="mt-0.5 whitespace-pre-line break-words">{r.said}</p>}
                  {r.problem && <p className="mt-0.5 break-words text-danger">{r.problem}</p>}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
