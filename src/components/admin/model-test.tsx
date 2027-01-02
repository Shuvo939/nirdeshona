"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { approveEvalAnswer, startModelTest, stopModelTest } from "@/app/actions/ai-quality";
import { Check, CircleX } from "@/components/icons";
import { OWN, OWN_IDS } from "@/lib/ai/own-rules";
import { cn } from "@/lib/utils";

import { ActionForm } from "./action-form";
import { ConfirmButton } from "./confirm-button";
import { btnGhost, input, Label } from "./ui";

/** Starts a test: one model, on any of the tools, with the made-up samples or the teachers'. */
export function ModelTestForm({ tools, ready, teacher }: { tools: { id: string; label: string; samples: number }[]; ready: string[]; teacher: number }) {
  const [origin, setOrigin] = useState("fixture");
  return (
    <ActionForm action={startModelTest} submitLabel="Start the test" className="flex flex-col gap-4">
      {() => (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <Label text="Company">
              <select name="provider" defaultValue="gemini" className={input}>
                {OWN_IDS.map((p) => (
                  <option key={p} value={p}>
                    {OWN[p].name}
                    {ready.includes(p) ? "" : " (my own account)"}
                  </option>
                ))}
              </select>
            </Label>
            <Label text="Model" hint="The exact name, never “latest”.">
              <input name="model" required maxLength={100} spellCheck={false} autoComplete="off" placeholder="gemini-3.5-flash-lite" className={input} />
            </Label>
            <Label text="Samples">
              <select name="origin" value={origin} onChange={(e) => setOrigin(e.target.value)} className={input}>
                <option value="fixture">Made-up, a dry run</option>
                <option value="teacher">Judged by teachers ({teacher})</option>
              </select>
            </Label>
          </div>
          <fieldset>
            <legend className="text-sm font-medium">Jobs</legend>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-sm">
              {tools.map((t) => (
                <label key={t.id} className={cn("flex min-h-9 items-center gap-2", origin === "teacher" && t.id !== "marking" && "text-muted-foreground line-through")}>
                  <input type="checkbox" name="tools" value={t.id} defaultChecked={t.id === "marking"} className="size-4 accent-foreground" /> {t.label} <span className="text-muted-foreground">{t.samples}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </>
      )}
    </ActionForm>
  );
}

/** A running test moves on by itself; the page looks again every few seconds while there is one. */
export function RunWatch() {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => document.visibilityState === "visible" && router.refresh(), 8000);
    return () => clearInterval(t);
  }, [router]);
  return null;
}

export function StopTest({ id }: { id: string }) {
  const router = useRouter();
  return (
    <ConfirmButton title="Stop this test?" text="What is done so far is kept, but it gives no result." confirmLabel="Stop" className={btnGhost} onConfirm={async () => (await stopModelTest(id), router.refresh())}>
      Stop
    </ConfirmButton>
  );
}

/** A person's own yes or no on one answer. */
export function ApproveAnswer({ id, approved }: { id: string; approved: boolean | null }) {
  const [now, setNow] = useState(approved);
  const [pending, start] = useTransition();
  const say = (v: boolean) => start(async () => void ((await approveEvalAnswer(id, v))?.error || setNow(v)));
  return (
    <span className="flex gap-2">
      {[true, false].map((v) => (
        <button key={String(v)} type="button" disabled={pending} aria-pressed={now === v} onClick={() => say(v)} className={cn("inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border px-3 text-xs font-semibold", now === v && "bg-foreground text-background")}>
          {v ? <Check className="size-3.5" /> : <CircleX className="size-3.5" />} {v ? "Good" : "Not good"}
        </button>
      ))}
    </span>
  );
}
