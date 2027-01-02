"use client";

import { useState, useTransition } from "react";

import { approveExplanationsAction, explainNowAction, explainToAction, goOnExplainingAction, rejectExplanationsAction } from "@/app/actions/explain";
import { ActionForm } from "@/components/admin/action-form";
import { BulkList, type BulkAction } from "@/components/admin/bulk-select";
import { btnGhost, btnPrimary, input, Label } from "@/components/admin/ui";
import { toast } from "@/components/community/toast";
import { Check } from "@/components/icons";
import Link from "@/components/ui/link";
import type { ActionState } from "@/lib/auth/action";
import { cn } from "@/lib/utils";

/** How many questions may be tried, and a turn now. */
export function ExplainForms({ to }: { to: number }) {
  return (
    <div className="mt-3 flex flex-wrap items-end gap-3">
      <ActionForm action={explainToAction} submitLabel="Save" className="flex flex-wrap items-end gap-3">
        {(s) => (
          <Label text="Questions to try" error={s?.fieldErrors?.to}>
            <input name="to" type="number" inputMode="numeric" min={0} max={20000} defaultValue={to} className={cn(input, "w-36")} />
          </Label>
        )}
      </ActionForm>
      <ActionForm action={explainNowAction} submitLabel="Do a turn now" className="flex items-end">
        {() => null}
      </ActionForm>
    </div>
  );
}

export type ExplainItem = {
  id: string;
  /** Rendered on the server: formulas and code as students see them. */
  stem: React.ReactNode;
  options: { text: React.ReactNode; right: boolean }[];
  right: string;
  text: string | null;
  shown: React.ReactNode;
  solved: string | null;
  sure: number | null;
  note: string | null;
  place: string;
};

const said = async (r: Promise<ActionState>, ok: string) => {
  const x = await r.catch(() => ({ error: "No answer from the server. Try again." }));
  toast(x && "error" in x && x.error ? x.error : ok, 2500);
};

function Row({ q, tab, base, ticked, toggle }: { q: ExplainItem; tab: string; base: string; ticked: boolean; toggle: () => void }) {
  const [text, setText] = useState<string | null>(null);
  const [busy, start] = useTransition();
  return (
    <li className="flex gap-3 rounded-2xl bg-card p-4 shadow-soft" data-explanation={q.id}>
      <input type="checkbox" aria-label="Select" className="mt-1 size-4 shrink-0 accent-[var(--primary)]" checked={ticked} onChange={toggle} />
      <div className="min-w-0 flex-1 text-sm">
        <div className="font-medium [&_p]:m-0">{q.stem}</div>
        {q.options.length > 0 ? (
          <ul className="mt-2 grid gap-1 sm:grid-cols-2">
            {q.options.map((o, i) => (
              <li key={i} className={cn("flex items-start gap-2 rounded-xl px-2.5 py-1.5 [&_p]:m-0", o.right ? "bg-success-soft font-semibold text-success" : "bg-muted/60")}>
                {o.right && <Check className="mt-0.5 size-4 shrink-0" />} <div className="min-w-0">{o.text}</div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1">Answer: <strong>{q.right}</strong></p>
        )}
        {tab === "key" ? (
          <div className="mt-3 rounded-xl bg-warning-soft p-3">
            <p>The AI answered <strong>{q.solved}</strong>{q.sure !== null && ` (${Math.round(q.sure * 100)}% sure)`}, the bank says <strong>{q.right}</strong>.</p>
            {q.note && <p className="mt-1 text-muted-foreground">{q.note}</p>}
          </div>
        ) : text !== null ? (
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={6} maxLength={3000} aria-label="Explanation" className={cn(input, "mt-3 h-auto py-2.5 leading-relaxed")} />
        ) : (
          q.shown && <div className="mt-3 rounded-xl bg-muted/60 p-3 leading-relaxed [&_p]:m-0">{q.shown}</div>
        )}
        {tab === "failed" && q.note && <p className="mt-2 text-muted-foreground">{q.note}</p>}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {tab === "draft" && (
            <>
              <button type="button" disabled={busy} className={btnPrimary} onClick={() => start(() => said(approveExplanationsAction([q.id], text ?? undefined), "Approved"))}>{text === null ? "Approve" : "Save and approve"}</button>
              <button type="button" className={btnGhost} onClick={() => setText(text === null ? (q.text ?? "") : null)}>{text === null ? "Change" : "Leave it"}</button>
            </>
          )}
          {tab === "key" && (
            <>
              <button type="button" disabled={busy} className={btnPrimary} onClick={() => start(() => said(goOnExplainingAction([q.id]), "The explanation comes next"))}>Our answer is right</button>
              <Link href={`${base}/${q.id}`} className={btnGhost}>Correct the question</Link>
            </>
          )}
          <span className="ml-auto text-xs text-muted-foreground">{q.place}</span>
        </div>
      </div>
    </li>
  );
}

export function ExplanationList({ rows, tab, base }: { rows: ExplainItem[]; tab: string; base: string }) {
  const reject: BulkAction = { label: "Reject", run: (ids) => said(rejectExplanationsAction(ids), "Rejected") };
  const actions: BulkAction[] =
    tab === "draft"
      ? [{ label: "Approve", run: (ids) => said(approveExplanationsAction(ids), "Approved") }, reject]
      : tab === "key"
        ? [{ label: "Our answer is right", run: (ids) => said(goOnExplainingAction(ids), "The explanations come next") }, reject]
        : tab === "approved"
          ? []
          : [{ label: "Try again", run: (ids) => said(goOnExplainingAction(ids), "Tried again in the next run") }];
  return (
    <BulkList ids={rows.map((r) => r.id)} actions={actions}>
      {({ selected, toggle }) => (
        <ul className="flex flex-col gap-3">
          {rows.map((q) => (
            <Row key={q.id} q={q} tab={tab} base={base} ticked={selected.has(q.id)} toggle={() => toggle(q.id)} />
          ))}
        </ul>
      )}
    </BulkList>
  );
}
