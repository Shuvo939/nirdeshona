"use client";

import { Heart, Loader2 } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { enrollCourse, toggleWishlist } from "@/app/actions/courses";
import { cn } from "@/lib/utils";
import { openLogin } from "@/components/auth/login-dialog";
import Link from "@/components/ui/link";

export function EnrollButton({ courseId, label, busyLabel, firstLessonHref, loginHref, className }: { courseId: string; label: string; busyLabel: string; firstLessonHref: string; loginHref: string; className?: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState(false);
  const router = useRouter();
  return (
    <div className="w-full">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await enrollCourse(courseId);
            if (r.error === "unauthorized") return openLogin(loginHref);
            if (r.ok) router.push(firstLessonHref);
            else setError(true);
          })
        }
        className={cn("inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground shadow-soft hover:shadow-hover transition hover:bg-brand-deep disabled:opacity-60 dark:hover:bg-primary/85", className)}
      >
        {pending && <Loader2 className="size-4 animate-spin" />} {pending ? busyLabel : label}
      </button>
      {error && <p className="mt-2 text-sm text-danger">!</p>}
    </div>
  );
}

/** "Save for later" heart on a course page (signed-in learners; guests are sent to log in). */
export function WishlistButton({ courseId, initial, loginHref, signedIn, labels }: { courseId: string; initial: boolean; loginHref: string; signedIn: boolean; labels: { add: string; saved: string } }) {
  const [on, setOn] = useState(initial);
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      aria-pressed={on}
      disabled={pending}
      onClick={() => {
        if (!signedIn) return openLogin(loginHref);
        const next = !on;
        setOn(next);
        start(async () => {
          const r = await toggleWishlist(courseId, next);
          if (r.error) setOn(!next);
        });
      }}
      className={cn(
        "inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border px-5 text-sm font-semibold transition",
        on ? "border-danger/30 bg-danger-soft text-danger" : "border-border bg-card",
      )}
    >
      <Heart className={cn("size-4", on && "fill-current")} /> {on ? labels.saved : labels.add}
    </button>
  );
}

type StickyAction =
  | { kind: "link"; href: string; label: string }
  | { kind: "enroll"; courseId: string; label: string; busyLabel: string; firstLessonHref: string; loginHref: string }
  | null;

/**
 * Phones only: a slim bar above the tab bar with the course's main action (enrol, log in, continue),
 * shown once the page's own enrol card (`watch`, an element id) has scrolled out of view.
 */
export function StickyEnrollBar({ watch, title, action }: { watch: string; title: string; action: StickyAction }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const el = document.getElementById(watch);
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setShow(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, [watch]);
  if (!action) return null;
  return (
    <div
      aria-hidden={!show}
      inert={!show}
      className={cn(
        "fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 px-4 pb-[max(0.625rem,env(safe-area-inset-bottom))] pt-2.5 backdrop-blur-md transition duration-200 md:hidden print:hidden",
        show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0",
      )}
    >
      <div className="mx-auto flex max-w-md items-center gap-3">
        <p className="line-clamp-2 min-w-0 flex-1 text-sm font-bold leading-snug">{title}</p>
        <div className="w-44 shrink-0 [&_*]:whitespace-nowrap">
          {action.kind === "link" ? (
            <Link href={action.href} className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground">
              {action.label}
            </Link>
          ) : (
            <EnrollButton className="min-h-11 px-4 py-2 text-sm" courseId={action.courseId} label={action.label} busyLabel={action.busyLabel} firstLessonHref={action.firstLessonHref} loginHref={action.loginHref} />
          )}
        </div>
      </div>
    </div>
  );
}
