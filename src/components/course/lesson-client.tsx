"use client";

import { Award, CheckCircle2, Circle, ListTree, Loader2 } from "@/components/icons";
import Link from "@/components/ui/link";
import { useRouter } from "next/navigation";
import { useCallback, useState, useTransition, type ReactNode } from "react";

import { markLesson } from "@/app/actions/courses";
import { Overlay } from "@/components/ui/sheet";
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
  labels: { mark: string; done: string; undo: string; notPassed: string; exercisesNotPassed: string; locked: string; congrats: string; viewCertificate: string };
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
        setError(
          r.error === "quiz_not_passed" ? labels.notPassed : r.error === "locked" ? labels.locked : r.error === "exercises_not_passed" ? labels.exercisesNotPassed.replace("{list}", (r.missing ?? []).join(", ")) : r.error,
        );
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

/** Phone: the curriculum opens as a drawer. */
export function CurriculumDrawer({ label, close, children }: { label: string; close: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const hide = useCallback(() => setOpen(false), []);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-semibold lg:hidden">
        <ListTree className="size-4" /> {label}
      </button>
      <Overlay open={open} onClose={hide} side="bottom" title={label} closeLabel={close} hideFrom="lg">
        <div onClick={(e) => (e.target as HTMLElement).closest("a") && hide()}>{children}</div>
      </Overlay>
    </>
  );
}
