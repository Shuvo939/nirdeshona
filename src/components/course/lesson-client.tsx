"use client";

import { Award, CheckCircle2, Circle, ListTree, Loader2, NotebookPen, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition, type ReactNode } from "react";

import { markLesson, saveLessonNote } from "@/app/actions/courses";
import { cn } from "@/lib/utils";

export function MarkComplete({
  lessonId,
  done,
  nextHref,
  certBase,
  labels,
}: {
  lessonId: string;
  done: boolean;
  nextHref: string | null;
  certBase: string;
  labels: { mark: string; done: string; undo: string; notPassed: string; congrats: string; viewCertificate: string };
}) {
  const [isDone, setDone] = useState(done);
  const [error, setError] = useState<string | null>(null);
  const [finished, setFinished] = useState<string | null | false>(false);
  const [pending, start] = useTransition();
  const router = useRouter();

  const toggle = () =>
    start(async () => {
      setError(null);
      const r = await markLesson(lessonId, !isDone);
      if (r.error) {
        setError(r.error === "quiz_not_passed" ? labels.notPassed : r.error);
        return;
      }
      setDone(!isDone);
      router.refresh();
      if (!isDone && r.courseDone) setFinished(r.serial ?? null);
      else if (!isDone && nextHref) router.push(nextHref);
    });

  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        className={cn(
          "inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 font-semibold transition disabled:opacity-60",
          isDone ? "border-2 border-success bg-success-soft text-success" : "bg-primary text-primary-foreground shadow-soft",
        )}
        title={isDone ? labels.undo : undefined}
      >
        {pending ? <Loader2 className="size-4 animate-spin" /> : isDone ? <CheckCircle2 className="size-5" /> : <Circle className="size-5" />}
        {isDone ? labels.done : labels.mark}
      </button>
      {error && <p className="rounded-2xl bg-warning-soft px-4 py-3 text-sm text-warning">{error}</p>}
      {finished !== false && (
        <div className="hero-pattern flex flex-col items-center gap-3 rounded-3xl p-6 text-center text-white">
          <Award className="size-10 text-accent" />
          <p className="font-display text-xl">{labels.congrats}</p>
          {finished && (
            <Link href={`${certBase}/${finished}`} className="rounded-full bg-accent px-5 py-2.5 font-semibold text-on-accent">
              {labels.viewCertificate}
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

export function NotesPanel({ lessonId, initial, labels }: { lessonId: string; initial: string; labels: { title: string; placeholder: string; save: string; saved: string } }) {
  const [body, setBody] = useState(initial);
  const [saved, setSaved] = useState(true);
  const [pending, start] = useTransition();

  // Autosave a moment after typing stops.
  useEffect(() => {
    if (saved) return;
    const id = setTimeout(() => start(async () => void ((await saveLessonNote(lessonId, body)).ok && setSaved(true))), 1200);
    return () => clearTimeout(id);
  }, [body, saved, lessonId]);

  return (
    <section className="rounded-3xl border border-border bg-card p-5 shadow-soft">
      <div className="mb-2 flex items-center justify-between">
        <p className="flex items-center gap-2 font-semibold">
          <NotebookPen className="size-4 text-primary" /> {labels.title}
        </p>
        <span className="text-xs text-muted-foreground">{pending ? "…" : saved && body ? labels.saved : ""}</span>
      </div>
      <textarea
        value={body}
        onChange={(e) => {
          setBody(e.target.value);
          setSaved(false);
        }}
        rows={5}
        maxLength={10_000}
        placeholder={labels.placeholder}
        className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm leading-relaxed focus:border-primary"
      />
    </section>
  );
}

/** Phone: the curriculum opens as a drawer. */
export function CurriculumDrawer({ label, close, children }: { label: string; close: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold lg:hidden">
        <ListTree className="size-4" /> {label}
      </button>
      {open && (
        <div className="fixed inset-0 z-[60] lg:hidden" role="dialog" aria-modal="true" aria-label={label}>
          <button type="button" aria-label={close} className="absolute inset-0 bg-black/45" onClick={() => setOpen(false)} />
          <div className="animate-menu-in absolute inset-y-0 left-0 flex w-[88%] max-w-sm flex-col bg-card shadow-2xl">
            <div className="flex h-14 items-center justify-between border-b border-border px-4">
              <p className="font-semibold">{label}</p>
              <button type="button" onClick={() => setOpen(false)} aria-label={close} className="grid size-9 place-items-center rounded-full hover:bg-muted">
                <X className="size-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto" onClick={(e) => (e.target as HTMLElement).closest("a") && setOpen(false)}>
              {children}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
