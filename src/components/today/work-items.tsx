"use client";

import { Check, ExternalLink, Mail } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";

import { reviewBlogPost, reviewWriterApplication } from "@/app/actions/blog";
import { reviewAnswer } from "@/app/actions/exams";
import { setMessageStatus } from "@/app/actions/inbox";
import { reviewQuestions } from "@/app/actions/question-review";
import { hideReportedComment, updateReports } from "@/app/actions/reports";
import { decideTutor } from "@/app/actions/tutors";
import type { Dict } from "@/lib/i18n/dict";
import { cn } from "@/lib/utils";

type L = Dict["today"];
type Res = { ok?: boolean; error?: string; fieldErrors?: Record<string, string> } | null | undefined;

/** One queue item: its content, then the decision buttons; it folds away once decided. */
function useDecide() {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  const [pending, start] = useTransition();
  const run = (f: () => Promise<Res>) =>
    start(async () => {
      const r = await f().catch(() => ({ error: "error" }));
      if (r && "ok" in r && r.ok) {
        setState("done");
        router.refresh();
      } else setState("failed");
    });
  return { state, pending, run };
}

const btn = "inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-semibold transition disabled:opacity-50";
const primary = cn(btn, "bg-primary text-primary-foreground shadow-soft");
const ghost = cn(btn, "bg-card shadow-soft ring-1 ring-border");
const danger = cn(btn, "bg-card text-danger shadow-soft ring-1 ring-border");
const box = "w-full rounded-2xl bg-muted px-4 py-3 text-[15px] outline-none focus:bg-card focus:ring-1 focus:ring-foreground/20";

function Shell({ L, state, head, children, actions }: { L: L; state: "idle" | "done" | "failed"; head: ReactNode; children?: ReactNode; actions: ReactNode }) {
  if (state === "done")
    return (
      <li className="flex items-center gap-2 rounded-3xl bg-success-soft px-4 py-3 text-sm font-semibold text-success">
        <Check className="size-4" /> {L.done}
      </li>
    );
  return (
    <li className="flex flex-col gap-3 rounded-3xl bg-card p-4 shadow-soft">
      <div className="min-w-0">{head}</div>
      {children}
      {state === "failed" && <p className="rounded-2xl bg-danger-soft px-3 py-2 text-sm text-danger">{L.failed}</p>}
      <div className="flex flex-wrap gap-2">{actions}</div>
    </li>
  );
}


export function GradeItem({ L, id, max, initial, head, answer, model }: { L: L; id: string; max: number; initial: number | null; head: ReactNode; answer: string; model: string | null }) {
  const d = useDecide();
  const [score, setScore] = useState(initial == null ? "" : String(initial));
  const [fb, setFb] = useState("");
  return (
    <Shell
      L={L}
      state={d.state}
      head={head}
      actions={
        <>
          <label className="flex items-center gap-2 text-sm font-medium">
            {L.score}
            <input type="number" inputMode="decimal" min={0} max={max} step={0.5} value={score} onChange={(e) => setScore(e.target.value)} className="h-10 w-20 rounded-xl bg-muted px-2 text-center tabular-nums" />
            <span className="text-muted-foreground">/ {max}</span>
          </label>
          <button type="button" disabled={d.pending || score === ""} onClick={() => d.run(() => reviewAnswer(id, Number(score), undefined, fb))} className={primary}>
            {L.saveScore}
          </button>
        </>
      }
    >
      <div className="rounded-2xl bg-muted/70 px-4 py-3 text-[15px] leading-relaxed whitespace-pre-wrap">
        <span className="mb-1 block text-xs font-semibold text-muted-foreground">{L.answer}</span>
        {answer || L.noAnswer}
      </div>
      {model && (
        <details className="rounded-2xl px-1 text-sm">
          <summary className="cursor-pointer font-semibold">{L.model}</summary>
          <p className="mt-2 whitespace-pre-wrap text-muted-foreground">{model}</p>
        </details>
      )}
      <textarea value={fb} onChange={(e) => setFb(e.target.value)} rows={2} placeholder={L.feedback} className={box} />
    </Shell>
  );
}

export function QuestionItem({ L, id, head, children }: { L: L; id: string; head: ReactNode; children: ReactNode }) {
  const d = useDecide();
  const go = (decision: "approve" | "reject") => d.run(async () => ((await reviewQuestions([id], decision)).done.length ? { ok: true } : { error: "skipped" }));
  return (
    <Shell
      L={L}
      state={d.state}
      head={head}
      actions={
        <>
          <button type="button" disabled={d.pending} onClick={() => go("approve")} className={primary}>
            {L.approve}
          </button>
          <button type="button" disabled={d.pending} onClick={() => go("reject")} className={danger}>
            {L.reject}
          </button>
        </>
      }
    >
      {children}
    </Shell>
  );
}

/** A decision that may need a note (send back, reject): the note box opens on the first tap. */
function NoteDecision({ L, label, onSend, pending, required = true, tone = danger, placeholder }: { L: L; label: string; onSend: (note: string) => void; pending: boolean; required?: boolean; tone?: string; placeholder: string }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  if (!open)
    return (
      <button type="button" disabled={pending} onClick={() => setOpen(true)} className={tone}>
        {label}
      </button>
    );
  return (
    <div className="flex w-full flex-col gap-2">
      <textarea autoFocus value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder={placeholder} className={box} />
      <div className="flex gap-2">
        <button type="button" disabled={pending || (required && !note.trim())} onClick={() => onSend(note.trim())} className={tone}>
          {L.send}
        </button>
        <button type="button" onClick={() => setOpen(false)} className={ghost}>
          {L.cancel}
        </button>
      </div>
    </div>
  );
}

const form = (o: Record<string, string | undefined>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) if (v) f.set(k, v);
  return f;
};

export function PostItem({ L, id, categoryId, head, children }: { L: L; id: string; categoryId: string | null; head: ReactNode; children: ReactNode }) {
  const d = useDecide();
  return (
    <Shell
      L={L}
      state={d.state}
      head={head}
      actions={
        <>
          <button type="button" disabled={d.pending} onClick={() => d.run(() => reviewBlogPost(null, form({ id, decision: "publish", categoryId: categoryId ?? undefined })))} className={primary}>
            {L.publish}
          </button>
          <NoteDecision L={L} label={L.giveBack} placeholder={L.noteFor} pending={d.pending} onSend={(note) => d.run(() => reviewBlogPost(null, form({ id, decision: "return", note })))} />
        </>
      }
    >
      <details className="rounded-2xl bg-muted/60 px-4 py-3">
        <summary className="cursor-pointer text-sm font-semibold">{L.readAll}</summary>
        <div className="mt-3">{children}</div>
      </details>
    </Shell>
  );
}

export function WriterItem({ L, id, head, children }: { L: L; id: string; head: ReactNode; children: ReactNode }) {
  const d = useDecide();
  return (
    <Shell
      L={L}
      state={d.state}
      head={head}
      actions={
        <>
          <button type="button" disabled={d.pending} onClick={() => d.run(() => reviewWriterApplication(null, form({ id, decision: "approve" })))} className={primary}>
            {L.approve}
          </button>
          <NoteDecision L={L} label={L.reject} placeholder={L.reasonFor} pending={d.pending} onSend={(note) => d.run(() => reviewWriterApplication(null, form({ id, decision: "reject", note })))} />
        </>
      }
    >
      {children}
    </Shell>
  );
}

export function ReportItem({ L, type, id, link, head, children }: { L: L; type: string; id: string; link: string | null; head: ReactNode; children?: ReactNode }) {
  const d = useDecide();
  const t = [{ type, id }];
  return (
    <Shell
      L={L}
      state={d.state}
      head={head}
      actions={
        <>
          {link && (
            <a href={link} target="_blank" rel="noreferrer" className={ghost}>
              {L.open} <ExternalLink className="size-3.5" />
            </a>
          )}
          {type === "comment" && (
            <button type="button" disabled={d.pending} onClick={() => d.run(() => hideReportedComment(id))} className={danger}>
              {L.hide}
            </button>
          )}
          <NoteDecision L={L} label={L.resolve} tone={primary} required={false} placeholder={L.noteFor} pending={d.pending} onSend={(note) => d.run(() => updateReports(t, "open", "resolved", note))} />
          <button type="button" disabled={d.pending} onClick={() => d.run(() => updateReports(t, "open", "dismissed"))} className={ghost}>
            {L.dismiss}
          </button>
        </>
      }
    >
      {children}
    </Shell>
  );
}

export function InboxItem({ L, id, email, subject, head, children }: { L: L; id: string; email: string; subject: string; head: ReactNode; children: ReactNode }) {
  const d = useDecide();
  return (
    <Shell
      L={L}
      state={d.state}
      head={head}
      actions={
        <>
          <a href={`mailto:${email}?subject=${encodeURIComponent(subject)}`} onClick={() => setMessageStatus(id, "read").catch(() => {})} className={primary}>
            <Mail className="size-4" /> {L.reply}
          </a>
          <button type="button" disabled={d.pending} onClick={() => d.run(() => setMessageStatus(id, "read"))} className={ghost}>
            {L.markRead}
          </button>
          <button type="button" disabled={d.pending} onClick={() => d.run(() => setMessageStatus(id, "archived"))} className={ghost}>
            {L.archive}
          </button>
        </>
      }
    >
      {children}
    </Shell>
  );
}

export function TutorItem({ L, userId, docUrl, profileUrl, head, children }: { L: L; userId: string; docUrl: string | null; profileUrl: string; head: ReactNode; children?: ReactNode }) {
  const d = useDecide();
  return (
    <Shell
      L={L}
      state={d.state}
      head={head}
      actions={
        <>
          {docUrl ? (
            <a href={docUrl} target="_blank" rel="noreferrer" className={ghost}>
              {L.doc} <ExternalLink className="size-3.5" />
            </a>
          ) : (
            <span className="inline-flex h-10 items-center px-2 text-sm text-muted-foreground">{L.noDoc}</span>
          )}
          <a href={profileUrl} target="_blank" rel="noreferrer" className={ghost}>
            {L.profile} <ExternalLink className="size-3.5" />
          </a>
          <button type="button" disabled={d.pending} onClick={() => d.run(() => decideTutor({ userId, from: "pending", to: "verified" }))} className={primary}>
            {L.verify}
          </button>
          <NoteDecision L={L} label={L.reject} placeholder={L.reasonFor} pending={d.pending} onSend={(reason) => d.run(() => decideTutor({ userId, from: "pending", to: "rejected", reason }))} />
        </>
      }
    >
      {children}
    </Shell>
  );
}
