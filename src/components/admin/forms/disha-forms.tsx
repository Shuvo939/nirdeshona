"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import ReactMarkdown from "react-markdown";

import { assignReportAction, draftFixAction, fixReportAction, noteReportAction, rejectReportAction } from "@/app/actions/disha";
import { importSathiAnswers, mergeSathiAnswers } from "@/app/actions/sathi";
import { ActionForm } from "@/components/admin/action-form";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { btnGhost, input, Label } from "@/components/admin/ui";
import { Loader2, Plus, Sparkles, X } from "@/components/icons";

export function MergeButton({ into, from }: { into: string; from: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="mt-auto">
      <ConfirmButton
        className={btnGhost}
        confirmLabel="Yes, keep this one"
        onConfirm={async () => {
          const r = await mergeSathiAnswers(into, from).catch(() => ({ error: "Failed. Try again." }));
          setError(r?.error ?? null);
          router.refresh();
        }}
      >
        Keep this answer
      </ConfirmButton>
      {error && <p className="mt-1 text-xs text-danger">{error}</p>}
    </div>
  );
}

export function ImportAnswers() {
  return (
    <ActionForm action={importSathiAnswers} submitLabel="Import">
      {(s) => (
        <>
          <input type="file" name="file" accept=".csv,text/csv" required className={input} aria-label="CSV file" />
          {s?.ok && <p className="text-sm text-success">Every row was added.</p>}
        </>
      )}
    </ActionForm>
  );
}

export function AssignReport({ id, to, staff }: { id: string; to: string | null; staff: { id: string; name: string }[] }) {
  return (
    <ActionForm action={assignReportAction} submitLabel="Assign">
      {() => (
        <>
          <input type="hidden" name="id" value={id} />
          <Label text="Who looks after it">
            <select name="to" defaultValue={to ?? ""} className={input}>
              <option value="">Nobody yet</option>
              {staff.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </Label>
        </>
      )}
    </ActionForm>
  );
}

export function NoteReport({ id }: { id: string }) {
  return (
    <ActionForm action={noteReportAction} submitLabel="Add note">
      {(s) => (
        <>
          <input type="hidden" name="id" value={id} />
          <Label text="Internal note" hint="Only the team sees it." error={s?.fieldErrors?.text}>
            <textarea name="text" rows={2} className={input} />
          </Label>
        </>
      )}
    </ActionForm>
  );
}

export function RejectReport({ id, back }: { id: string; back: string }) {
  return (
    <ActionForm action={rejectReportAction} submitLabel="Close: the answer was right" redirectTo={back}>
      {() => (
        <>
          <input type="hidden" name="id" value={id} />
          <Label text="Word to the reader" hint="Empty: they are not notified.">
            <input name="reply" maxLength={300} className={input} />
          </Label>
        </>
      )}
    </ActionForm>
  );
}

/** Write the right answer, look at it as Disha shows it, publish. */
export function FixReport({ id, question, answers, keywords, refundable, back }: { id: string; question: string; answers: string[]; keywords: string[]; refundable: boolean; back: string }) {
  const [versions, setVersions] = useState(answers.length ? answers : [""]);
  const [seen, setSeen] = useState(false);
  const [human, setHuman] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [drafting, start] = useTransition();
  const set = (i: number, v: string) => {
    setSeen(false);
    setVersions((all) => all.map((x, j) => (j === i ? v : x)));
  };
  return (
    <ActionForm
      action={fixReportAction}
      submitLabel="Publish and tell the readers"
      redirectTo={back}
      extraButtons={
        <button type="button" className={btnGhost} onClick={() => setSeen((v) => !v)}>
          {seen ? "Hide preview" : "Preview"}
        </button>
      }
    >
      {(s) => (
        <>
          <input type="hidden" name="id" value={id} />
          <Label text="Question" hint="Close wordings find this answer too." error={s?.fieldErrors?.question}>
            <input name="question" required maxLength={300} defaultValue={question} className={input} />
          </Label>
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium">Right answer</p>
              <button
                type="button"
                className={btnGhost}
                disabled={drafting}
                onClick={() =>
                  start(async () => {
                    const r = await draftFixAction(id).catch(() => ({ error: "Failed. Try again.", answers: undefined }));
                    setError(r.error ?? null);
                    if (r.answers) setVersions(r.answers);
                    setSeen(false);
                  })
                }
              >
                {drafting ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />} Draft with AI
              </button>
            </div>
            {error && <p className="text-xs text-danger">{error}</p>}
            {versions.map((v, i) => (
              <div key={i} className="flex items-start gap-2">
                <textarea name={`answer_${i}`} rows={5} value={v} onChange={(e) => set(i, e.target.value)} aria-label={`Version ${i + 1}`} className={input} />
                {versions.length > 1 && (
                  <button type="button" onClick={() => setVersions((all) => all.filter((_, j) => j !== i))} aria-label={`Remove version ${i + 1}`} className="grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted">
                    <X className="size-4" />
                  </button>
                )}
              </div>
            ))}
            {s?.fieldErrors?.answer_0 && <p className="text-xs text-danger">{s.fieldErrors.answer_0}</p>}
            {versions.length < 5 && (
              <button type="button" onClick={() => setVersions((all) => [...all, ""])} className="inline-flex w-fit items-center gap-1 text-sm font-semibold">
                <Plus className="size-4" /> Another wording
              </button>
            )}
          </div>
          {seen && (
            <div className="flex flex-col gap-2" aria-label="Preview">
              {versions
                .filter((v) => v.trim())
                .map((v, i) => (
                  <div key={i} className="chat-md max-w-xl rounded-3xl rounded-bl-lg bg-muted px-4 py-2.5 text-[15px] leading-relaxed">
                    <ReactMarkdown components={{ img: () => null }}>{v}</ReactMarkdown>
                  </div>
                ))}
            </div>
          )}
          <Label text="Extra search words" hint="Comma separated.">
            <input name="keywords" defaultValue={keywords.join(", ")} className={input} />
          </Label>
          <Label text="Word to the readers" hint="With the notification. Empty: a short thank-you.">
            <input name="reply" maxLength={300} className={input} />
          </Label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="human" checked={human} onChange={(e) => setHuman(e.target.checked)} className="size-4" /> Always pass this question to a person
          </label>
          {refundable && (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="refund" defaultChecked className="size-4" /> Give back the credits the wrong answer took
            </label>
          )}
        </>
      )}
    </ActionForm>
  );
}
