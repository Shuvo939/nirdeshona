"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { applyToWrite } from "@/app/actions/blog";
import { fieldClass } from "@/components/auth/auth-form";
import type { ActionState } from "@/lib/auth/action";
import type { Dict } from "@/lib/i18n/dict";
import { cn } from "@/lib/utils";

type Topic = { slug: string; name: string };

/** "Apply as a writer": about, topics (blog categories) and an optional link to earlier writing. */
export function ApplyForm({ topics, t }: { topics: Topic[]; t: Dict["blog"] }) {
  const [state, setState] = useState<ActionState>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  const err = (k?: string) => (k ? (t.errors[k as keyof typeof t.errors] ?? t.errors.generic) : null);

  if (state?.ok) return <p className="rounded-2xl bg-success-soft p-4 text-sm font-semibold text-success">{t.apply.sent}</p>;

  return (
    <form
      className="flex flex-col gap-5"
      action={(fd) =>
        start(async () => {
          const r = await applyToWrite(null, fd).catch(() => ({ error: "generic" }) as ActionState);
          setState(r);
          if (r?.ok) router.refresh();
        })
      }
    >
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        {t.apply.about}
        <textarea name="about" required minLength={30} maxLength={1500} rows={5} className={cn(fieldClass, "h-auto py-3")} />
        <span className="text-xs font-normal text-muted-foreground">{t.apply.aboutHint}</span>
        {state?.fieldErrors?.about && <span className="text-xs text-danger">{err(state.fieldErrors.about)}</span>}
      </label>

      {topics.length > 0 && (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-sm font-medium">{t.apply.topics}</legend>
          <div className="flex flex-wrap gap-2">
            {topics.map((c) => (
              <label key={c.slug} className="cursor-pointer">
                <input type="checkbox" name="topics" value={c.slug} className="peer sr-only" />
                <span className="inline-flex min-h-10 items-center rounded-full border border-border bg-card px-4 text-sm font-medium transition peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-primary/40">
                  {c.name}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <label className="flex flex-col gap-1.5 text-sm font-medium">
        {t.apply.sample}
        <input name="sampleUrl" type="url" inputMode="url" placeholder="https://" className={fieldClass} />
        <span className="text-xs font-normal text-muted-foreground">{t.apply.sampleHint}</span>
        {state?.fieldErrors?.sampleUrl && <span className="text-xs text-danger">{err(state.fieldErrors.sampleUrl)}</span>}
      </label>

      {state?.error && <p className="rounded-xl bg-danger-soft p-3 text-sm text-danger">{err(state.error)}</p>}
      <button type="submit" disabled={pending} className="w-fit rounded-full bg-primary px-6 py-2.5 font-semibold text-primary-foreground disabled:opacity-60">
        {pending ? "…" : t.apply.submit}
      </button>
    </form>
  );
}
