"use client";

import { Loader2, Star } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { removeTutorReview, reviewTutor } from "@/app/actions/tutors";
import { openLogin } from "@/components/auth/login-dialog";
import { useConfirm } from "@/components/ui/confirm";
import { DELETE_UI } from "@/lib/i18n/delete-strings";
import type { Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { cn } from "@/lib/utils";
import { TextHint } from "@/components/moderation/text-hint";

/** Write, update or delete your review of a tutor (1–5 stars and a note). */
export function ReviewBox({
  code,
  locale,
  L,
  signedIn,
  mine,
}: {
  code: string;
  locale: Locale;
  L: Dict["tutors"]["review"];
  signedIn: boolean;
  mine: { rating: number; body: string } | null;
}) {
  const router = useRouter();
  const [rating, setRating] = useState(mine?.rating ?? 0);
  const [hover, setHover] = useState(0);
  const [body, setBody] = useState(mine?.body ?? "");
  const [busy, setBusy] = useState(false);
  const [confirm, dialog] = useConfirm(locale);
  const [error, setError] = useState<string | null>(null);

  if (!signedIn)
    return (
      <button type="button" onClick={() => openLogin()} className="inline-flex h-11 items-center rounded-full border border-border px-5 text-sm font-semibold transition hover:bg-muted">
        {L.login}
      </button>
    );

  async function save() {
    if (!rating || busy) return;
    setBusy(true);
    setError(null);
    const r = await reviewTutor(code, { rating, body }, locale).catch(() => ({ error: "error" }));
    setBusy(false);
    if ("ok" in r && r.ok) router.refresh();
    else setError((r as { error: string }).error);
  }
  async function remove() {
    if (!(await confirm({ title: DELETE_UI[locale].reviewTitle, mode: "forever" }))) return;
    setBusy(true);
    await removeTutorReview(code, locale).catch(() => null);
    setBusy(false);
    setRating(0);
    setBody("");
    router.refresh();
  }

  const shown = hover || rating;
  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-muted/60 p-4">
      <p className="text-sm font-semibold">{mine ? L.yours : L.write}</p>
      <div className="flex gap-1" onMouseLeave={() => setHover(0)} role="radiogroup" aria-label={L.write}>
        {[1, 2, 3, 4, 5].map((i) => (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={rating === i}
            aria-label={L.stars.replace("{n}", String(i))}
            onMouseEnter={() => setHover(i)}
            onClick={() => setRating(i)}
            className="grid size-10 place-items-center rounded-full transition hover:bg-card"
          >
            <Star className={cn("size-7", i <= shown ? "text-warning" : "text-foreground/20")} fill="currentColor" strokeWidth={0} />
          </button>
        ))}
      </div>
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        maxLength={1000}
        rows={3}
        placeholder={L.ph}
        className="w-full rounded-xl border border-border bg-card px-3.5 py-3 text-[15px] leading-relaxed outline-none focus:ring-2 focus:ring-foreground/25"
      />
      <TextHint text={body} surface="review" />
      {error && <p className="text-sm text-danger">{error}</p>}
      <div className="flex items-center gap-2">
        <button type="button" onClick={save} disabled={!rating || busy} className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-50">
          {busy && <Loader2 className="size-4 animate-spin" />}
          {mine ? L.update : L.submit}
        </button>
        {mine && (
          <button type="button" onClick={remove} disabled={busy} className="h-10 rounded-full px-4 text-sm font-semibold text-muted-foreground transition hover:bg-card hover:text-danger">
            {L.remove}
          </button>
        )}
      </div>
      {dialog}
    </div>
  );
}
