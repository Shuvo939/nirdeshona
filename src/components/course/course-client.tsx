"use client";

import { Check, Heart, Loader2, Star } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { enrollCourse, reviewCourse, toggleWishlist } from "@/app/actions/courses";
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

export function ReviewForm({ courseId, initial, labels }: { courseId: string; initial: { rating: number; body: string } | null; labels: { rate: string; placeholder: string; submit: string; saved: string } }) {
  const [rating, setRating] = useState(initial?.rating ?? 0);
  const [hover, setHover] = useState(0);
  const [body, setBody] = useState(initial?.body ?? "");
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <div className="rounded-3xl border border-border bg-card p-5 shadow-soft">
      <p className="font-semibold">{labels.rate}</p>
      <div className="mt-2 flex gap-1" role="radiogroup" aria-label={labels.rate} onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((i) => (
          <button key={i} type="button" role="radio" aria-checked={rating === i} aria-label={String(i)} onMouseEnter={() => setHover(i)} onClick={() => setRating(i)} className="p-0.5">
            <Star className={cn("size-7 transition", i <= (hover || rating) ? "fill-accent text-accent" : "text-border")} />
          </button>
        ))}
      </div>
      <textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={1000} rows={3} placeholder={labels.placeholder} className="mt-3 w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm focus:border-primary" />
      <div className="mt-3 flex items-center gap-3">
        <button
          type="button"
          disabled={!rating || pending}
          onClick={() =>
            start(async () => {
              const r = await reviewCourse(courseId, rating, body);
              if (r.ok) {
                setSaved(true);
                router.refresh();
              }
            })
          }
          className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50"
        >
          {pending && <Loader2 className="size-4 animate-spin" />} {labels.submit}
        </button>
        {saved && (
          <span className="inline-flex items-center gap-1 text-sm text-success">
            <Check className="size-4" /> {labels.saved}
          </span>
        )}
      </div>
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
