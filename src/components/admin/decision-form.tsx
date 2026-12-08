"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";

import type { ActionState } from "@/lib/auth/action";

import { btnDanger, btnGhost, btnPrimary, input } from "./ui";

type Choice = { value: string; label: string; tone?: "primary" | "ghost" | "danger" };

/**
 * Approve / send back style form: hidden fields, an optional note shown to the person, and one
 * button per decision (the clicked one is sent as `decision`). Refreshes the page on success.
 */
export function DecisionForm({
  action,
  hidden,
  choices,
  noteLabel,
  notePlaceholder,
  children,
}: {
  action: (prev: ActionState, form: FormData) => Promise<ActionState>;
  hidden: Record<string, string>;
  choices: Choice[];
  noteLabel: string;
  notePlaceholder?: string;
  children?: ReactNode;
}) {
  const [state, setState] = useState<ActionState>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  const tone = { primary: btnPrimary, ghost: btnGhost, danger: btnDanger };

  return (
    <form
      className="flex flex-col gap-3"
      action={(fd) =>
        start(async () => {
          const r = await action(null, fd).catch((e: unknown) => ({ error: e instanceof Error ? e.message : "error" }) as ActionState);
          setState(r);
          if (r?.ok) router.refresh();
        })
      }
    >
      {Object.entries(hidden).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      {children}
      <label className="flex flex-col gap-1 text-sm font-medium">
        {noteLabel}
        <textarea name="note" rows={2} placeholder={notePlaceholder} className={input} />
      </label>
      {state?.error && <p className="rounded-xl bg-danger-soft p-2.5 text-sm text-danger">{state.error}</p>}
      {state?.fieldErrors && <p className="rounded-xl bg-danger-soft p-2.5 text-sm text-danger">{Object.values(state.fieldErrors).join(" ")}</p>}
      {state?.ok && <p className="text-sm text-success">Done ✓</p>}
      <div className="flex flex-wrap gap-2">
        {choices.map((c) => (
          <button key={c.value} type="submit" name="decision" value={c.value} disabled={pending} className={tone[c.tone ?? "ghost"]}>
            {pending ? "…" : c.label}
          </button>
        ))}
      </div>
    </form>
  );
}
