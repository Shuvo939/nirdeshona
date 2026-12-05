"use client";

import { Heart, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { enrollCourse, toggleWishlist } from "@/app/actions/courses";
import { cn } from "@/lib/utils";
import { openLogin } from "@/components/auth/login-dialog";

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
        className={cn("inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground shadow-soft transition hover:bg-brand-deep disabled:opacity-60 dark:hover:bg-primary/85", className)}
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
        on ? "border-danger/30 bg-danger-soft text-danger" : "border-border bg-card hover:border-primary",
      )}
    >
      <Heart className={cn("size-4", on && "fill-current")} /> {on ? labels.saved : labels.add}
    </button>
  );
}
