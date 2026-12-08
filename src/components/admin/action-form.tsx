"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";

import type { ActionState } from "@/lib/auth/action";

import { btnPrimary } from "./ui";

/**
 * Calls a server action with the form data, shows errors, and on success optionally
 * navigates (`redirectTo` may use {id} for the saved row's id) or refreshes.
 */
export function ActionForm({
  action,
  children,
  submitLabel = "Save",
  redirectTo,
  className,
  extraButtons,
}: {
  action: (prev: ActionState, form: FormData) => Promise<ActionState>;
  children: (state: ActionState) => ReactNode;
  submitLabel?: string;
  redirectTo?: string;
  className?: string;
  extraButtons?: ReactNode;
}) {
  const [state, setState] = useState<ActionState>(null);
  const [pending, start] = useTransition();
  const router = useRouter();

  return (
    <form
      className={className ?? "flex flex-col gap-4"}
      // onSubmit, not the form `action` prop: React resets a form after an action, which on a
      // validation error threw away the editor's changes (and left selects showing other values).
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
        start(async () => {
          const r: ActionState = await action(state, fd).catch((err: unknown) => ({ error: err instanceof Error ? err.message : "error" }));
          setState(r);
          if (r?.ok) {
            if (redirectTo) router.push(redirectTo.replace("{id}", r.id ?? ""));
            else router.refresh();
          }
        });
      }}
    >
      {children(state)}
      {state?.error && <p className="rounded-xl bg-danger-soft p-3 text-sm text-danger">{state.error}</p>}
      {state?.fieldErrors && Object.keys(state.fieldErrors).length > 0 && (
        <p className="rounded-xl bg-danger-soft p-3 text-sm text-danger">Please fix: {Object.entries(state.fieldErrors).map(([k, v]) => `${k} — ${v}`).join("; ")}</p>
      )}
      {state?.ok && !redirectTo && <p className="text-sm text-success">Saved ✓</p>}
      <div className="flex flex-wrap items-center gap-2">
        <button type="submit" className={btnPrimary} disabled={pending}>
          {pending ? "Saving…" : submitLabel}
        </button>
        {extraButtons}
      </div>
    </form>
  );
}
