"use client";

import { BadgeCheck, Check, EyeOff, Flag, Loader2, MessageSquareReply, Pencil, Search, Star, ThumbsUp, Trash2 } from "lucide-react";
import Link from "@/components/ui/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";

import { hideReview, removeMyReview, replyToReview, reviewCourse, voteReview } from "@/app/actions/courses";
import { openLogin } from "@/components/auth/login-dialog";
import { openReport } from "@/components/report/report-dialog";
import { UserAvatar } from "@/components/ui/user-avatar";
import { formatDate, formatNumber, type Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { profileHref } from "@/lib/profile/link";
import { cn } from "@/lib/utils";
import { TextHint } from "@/components/moderation/text-hint";

export type ReviewView = {
  userId: string;
  name: string;
  image: string | null;
  username: string | null;
  rating: number;
  body: string | null;
  hidden: boolean;
  createdAt: string;
  updatedAt: string;
  helpful: number;
  voted: boolean;
  completed: boolean;
  reply: string | null;
  replyAt: string | null;
  replyByName: string | null;
};
type Sort = "newest" | "helpful" | "high" | "low";
const PAGE = 6;

function Stars({ value, size = "size-3.5" }: { value: number; size?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value}/5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={cn(size, i <= Math.round(value) ? "fill-accent text-accent" : "text-border")} />
      ))}
    </span>
  );
}

/**
 * Reviews section of a course page: summary with clickable rating bars, sort, filter, search,
 * "helpful" votes, the viewer's own review (write / edit / delete), team replies and moderation.
 */
export function CourseReviews({
  courseId,
  reviews,
  viewerId,
  canReview,
  staff,
  locale,
  labels,
}: {
  courseId: string;
  reviews: ReviewView[];
  viewerId: string | null;
  canReview: boolean;
  staff: boolean;
  locale: Locale;
  labels: Dict["reviews"] & { title: string };
}) {
  const L = labels;
  const n = (v: number) => formatNumber(v, locale);
  const [stars, setStars] = useState<number | null>(null);
  const [withText, setWithText] = useState(false);
  const [sort, setSort] = useState<Sort>("newest");
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(PAGE);

  const visible = reviews.filter((r) => !r.hidden);
  const total = visible.length;
  const avg = total ? visible.reduce((s, r) => s + r.rating, 0) / total : 0;
  const dist = [5, 4, 3, 2, 1].map((s) => visible.filter((r) => r.rating === s).length);
  const mine = viewerId ? reviews.find((r) => r.userId === viewerId) : undefined;

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const rows = reviews.filter(
      (r) => r.userId !== viewerId && (stars === null || r.rating === stars) && (!withText || !!r.body) && (!needle || (r.body ?? "").toLowerCase().includes(needle) || r.name.toLowerCase().includes(needle)),
    );
    const by: Record<Sort, (a: ReviewView, b: ReviewView) => number> = {
      newest: (a, b) => b.updatedAt.localeCompare(a.updatedAt),
      helpful: (a, b) => b.helpful - a.helpful || b.updatedAt.localeCompare(a.updatedAt),
      high: (a, b) => b.rating - a.rating || b.updatedAt.localeCompare(a.updatedAt),
      low: (a, b) => a.rating - b.rating || b.updatedAt.localeCompare(a.updatedAt),
    };
    return rows.sort(by[sort]);
  }, [reviews, viewerId, stars, withText, q, sort]);

  return (
    <section id="reviews" className="flex scroll-mt-24 flex-col gap-4">
      <h2 className="text-2xl text-brand-deep">{L.title}</h2>

      {total > 0 && (
        <div className="grid gap-5 rounded-3xl border border-border bg-card p-5 shadow-soft sm:grid-cols-[auto_1fr] sm:items-center">
          <div className="text-center sm:px-4">
            <p className="font-display text-5xl tabular-nums">{n(Math.round(avg * 10) / 10)}</p>
            <Stars value={avg} size="size-4" />
            <p className="mt-1 text-xs text-muted-foreground">
              {n(total)} {L.basedOn}
            </p>
          </div>
          <ul className="flex flex-col gap-1">
            {dist.map((count, i) => {
              const s = 5 - i;
              const on = stars === s;
              return (
                <li key={s}>
                  <button
                    type="button"
                    onClick={() => {
                      setStars(on ? null : s);
                      setLimit(PAGE);
                    }}
                    aria-pressed={on}
                    className={cn("flex w-full items-center gap-2 rounded-lg px-1.5 py-1 text-sm transition hover:bg-muted", on && "bg-muted")}
                  >
                    <span className="w-3 text-right tabular-nums">{n(s)}</span>
                    <Star className="size-3.5 fill-accent text-accent" />
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                      <span className="block h-full rounded-full bg-accent" style={{ width: `${total ? (count / total) * 100 : 0}%` }} />
                    </span>
                    <span className="w-9 text-right text-xs tabular-nums text-muted-foreground">{total ? n(Math.round((count / total) * 100)) : n(0)}%</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {canReview && <MyReview courseId={courseId} mine={mine} labels={L} locale={locale} />}

      {reviews.length > (mine ? 1 : 0) && (
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <label className="relative col-span-2 sm:min-w-52 sm:flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={L.search} className="h-10 w-full rounded-xl border border-border bg-card pl-9 pr-3 text-sm" />
          </label>
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="h-10 rounded-xl border border-border bg-card px-3 text-sm">
            {(Object.keys(L.sort) as Sort[]).map((k) => (
              <option key={k} value={k}>
                {L.sort[k]}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setWithText((v) => !v)}
            aria-pressed={withText}
            className={cn("h-10 rounded-xl border px-3 text-sm font-medium", withText ? "border-foreground bg-foreground text-background" : "border-border bg-card")}
          >
            {L.withText}
          </button>
          {stars !== null && (
            <button type="button" onClick={() => setStars(null)} className="col-span-2 inline-flex h-10 items-center justify-center gap-1 rounded-xl border border-border bg-card px-3 text-sm sm:col-span-1">
              {n(stars)} <Star className="size-3.5 fill-accent text-accent" /> ✕
            </button>
          )}
        </div>
      )}

      {reviews.length === 0 ? (
        <p className="rounded-3xl border border-dashed border-border px-5 py-8 text-center text-sm text-muted-foreground">{L.none}</p>
      ) : list.length === 0 && reviews.length > (mine ? 1 : 0) ? (
        <p className="rounded-3xl border border-dashed border-border px-5 py-8 text-center text-sm text-muted-foreground">{L.noneMatch}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {list.slice(0, limit).map((r) => (
            <li key={r.userId}>
              <ReviewCard r={r} courseId={courseId} viewerId={viewerId} staff={staff} locale={locale} labels={L} />
            </li>
          ))}
        </ul>
      )}
      {list.length > limit && (
        <button type="button" onClick={() => setLimit((x) => x + PAGE)} className="mx-auto inline-flex h-10 items-center rounded-full border border-border bg-card px-5 text-sm font-semibold">
          {L.showMore} ({n(list.length - limit)})
        </button>
      )}
    </section>
  );
}

function ReviewCard({ r, courseId, viewerId, staff, locale, labels: L }: { r: ReviewView; courseId: string; viewerId: string | null; staff: boolean; locale: Locale; labels: Dict["reviews"] }) {
  const [voted, setVoted] = useState(r.voted);
  const [helpful, setHelpful] = useState(r.helpful);
  const [replying, setReplying] = useState(false);
  const [reply, setReply] = useState(r.reply ?? "");
  const [pending, start] = useTransition();
  const router = useRouter();
  const edited = r.updatedAt.slice(0, 16) !== r.createdAt.slice(0, 16);
  const link = profileHref(locale, { id: r.userId, username: r.username });

  return (
    <article className={cn("rounded-3xl border border-border bg-card p-4 shadow-soft sm:p-5", r.hidden && "opacity-60")}>
      <div className="flex items-start gap-3">
        <Link href={link} className="shrink-0">
          <UserAvatar name={r.name} image={r.image} className="size-10 text-sm" />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <Link href={link} className="truncate font-semibold hover:underline">
              {r.name}
            </Link>
            {r.completed && (
              <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-[11px] font-semibold text-success">
                <BadgeCheck className="size-3" /> {L.completed}
              </span>
            )}
            {r.hidden && (
              <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold">
                <EyeOff className="size-3" /> {L.hidden}
              </span>
            )}
          </div>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
            <Stars value={r.rating} />
            <span>{formatDate(r.updatedAt, locale)}</span>
            {edited && <span>· {L.edited}</span>}
          </p>
        </div>
      </div>
      {r.body && <p className="mt-3 whitespace-pre-line break-words text-[0.95rem] leading-relaxed">{r.body}</p>}

      {r.reply && !replying && (
        <div className="mt-3 rounded-2xl border-l-4 border-foreground/70 bg-muted/70 px-4 py-3">
          <p className="flex items-center gap-1.5 text-xs font-semibold">
            <MessageSquareReply className="size-3.5" /> {L.replyFrom}
            {r.replyByName && <span className="font-normal text-muted-foreground">· {r.replyByName}</span>}
          </p>
          <p className="mt-1 whitespace-pre-line text-sm leading-relaxed">{r.reply}</p>
        </div>
      )}

      {replying && (
        <div className="mt-3 flex flex-col gap-2">
          <textarea value={reply} onChange={(e) => setReply(e.target.value)} rows={3} maxLength={1500} placeholder={L.replyPh} className="w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm" />
          <div className="flex flex-wrap justify-end gap-2">
            {r.reply && (
              <button type="button" disabled={pending} onClick={() => start(async () => void (await replyToReview(courseId, r.userId, ""), setReplying(false), router.refresh()))} className="h-9 rounded-full border border-border px-4 text-sm">
                {L.removeReply}
              </button>
            )}
            <button type="button" onClick={() => setReplying(false)} className="h-9 rounded-full border border-border px-4 text-sm">
              {L.cancel}
            </button>
            <button
              type="button"
              disabled={pending || !reply.trim()}
              onClick={() => start(async () => void (await replyToReview(courseId, r.userId, reply), setReplying(false), router.refresh()))}
              className="h-9 rounded-full bg-foreground px-4 text-sm font-semibold text-background disabled:opacity-40"
            >
              {L.saveReply}
            </button>
          </div>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-border pt-3">
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            if (!viewerId) return openLogin();
            const next = !voted;
            setVoted(next);
            setHelpful((h) => h + (next ? 1 : -1));
            start(async () => {
              const res = await voteReview(courseId, r.userId);
              if (res.error) {
                setVoted(!next);
                setHelpful((h) => h + (next ? -1 : 1));
              }
            });
          }}
          aria-pressed={voted}
          className={cn("inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition", voted ? "border-foreground bg-foreground text-background" : "border-border hover:bg-muted")}
        >
          <ThumbsUp className="size-3.5" /> {L.helpful}
          {helpful > 0 && <span className="tabular-nums">{formatNumber(helpful, locale)}</span>}
        </button>
        {helpful > 0 && (
          <span className="text-xs text-muted-foreground">
            {formatNumber(helpful, locale)} {L.helpfulN}
          </span>
        )}
        <span className="ml-auto flex items-center gap-1">
          {staff && (
            <>
              <button type="button" onClick={() => setReplying((v) => !v)} className="inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground">
                <MessageSquareReply className="size-3.5" /> {L.reply}
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => start(async () => void (await hideReview(courseId, r.userId, !r.hidden), router.refresh()))}
                className="inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <EyeOff className="size-3.5" /> {r.hidden ? L.show : L.hide}
              </button>
            </>
          )}
          {!staff && viewerId !== r.userId && (
            <button
              type="button"
              onClick={() => openReport({ type: "user", id: r.userId, signedIn: !!viewerId })}
              className="inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <Flag className="size-3.5" /> {L.report}
            </button>
          )}
        </span>
      </div>
    </article>
  );
}

/** The viewer's own review: write it, or see it with edit / delete. */
function MyReview({ courseId, mine, labels: L, locale }: { courseId: string; mine?: ReviewView; labels: Dict["reviews"]; locale: Locale }) {
  const [editing, setEditing] = useState(!mine);
  const [rating, setRating] = useState(mine?.rating ?? 0);
  const [hover, setHover] = useState(0);
  const [body, setBody] = useState(mine?.body ?? "");
  const [asking, setAsking] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  const shown = hover || rating;

  if (mine && !editing) {
    return (
      <div className="rounded-3xl border-2 border-foreground/15 bg-card p-4 shadow-soft sm:p-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{L.yours}</p>
        <p className="mt-1 flex items-center gap-2 text-sm">
          <Stars value={mine.rating} size="size-4" /> <span className="font-medium">{L.ratingWords[mine.rating]}</span>
        </p>
        {mine.body && <p className="mt-2 whitespace-pre-line text-[0.95rem] leading-relaxed">{mine.body}</p>}
        {mine.hidden && <p className="mt-2 text-xs text-muted-foreground">{L.hidden}</p>}
        {mine.reply && (
          <div className="mt-3 rounded-2xl border-l-4 border-foreground/70 bg-muted/70 px-4 py-3 text-sm">
            <p className="text-xs font-semibold">{L.replyFrom}</p>
            <p className="mt-1 whitespace-pre-line">{mine.reply}</p>
          </div>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setEditing(true)} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-4 text-sm font-semibold">
            <Pencil className="size-3.5" /> {L.edit}
          </button>
          {asking ? (
            <>
              <span className="text-sm">{L.confirmDelete}</span>
              <button
                type="button"
                disabled={pending}
                onClick={() => start(async () => void (await removeMyReview(courseId), setAsking(false), setRating(0), setBody(""), setEditing(true), router.refresh()))}
                className="h-9 rounded-full bg-danger px-4 text-sm font-semibold text-white"
              >
                {L.delete}
              </button>
              <button type="button" onClick={() => setAsking(false)} className="h-9 rounded-full border border-border px-4 text-sm">
                {L.cancel}
              </button>
            </>
          ) : (
            <button type="button" onClick={() => setAsking(true)} className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm text-danger hover:bg-danger-soft">
              <Trash2 className="size-3.5" /> {L.delete}
            </button>
          )}
          <span className="ml-auto text-xs text-muted-foreground">{formatDate(mine.updatedAt, locale)}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-border bg-card p-4 shadow-soft sm:p-5">
      <p className="font-semibold">{L.write}</p>
      <p className="mt-0.5 text-sm text-muted-foreground">{L.writeHint}</p>
      <div className="mt-3 flex items-center gap-3">
        <div className="flex gap-1" role="radiogroup" aria-label={L.write} onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((i) => (
            <button key={i} type="button" role="radio" aria-checked={rating === i} aria-label={L.ratingWords[i]} onMouseEnter={() => setHover(i)} onClick={() => setRating(i)} className="p-0.5">
              <Star className={cn("size-8 transition", i <= shown ? "fill-accent text-accent" : "text-border")} />
            </button>
          ))}
        </div>
        {shown > 0 && <span className="text-sm font-medium">{L.ratingWords[shown]}</span>}
      </div>
      <textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={1000} rows={4} className="mt-3 w-full rounded-2xl border border-border bg-background px-4 py-3 text-sm leading-relaxed focus:border-foreground/40" />
      <TextHint text={body} surface="review" className="mt-2" />
      <div className="mt-1 text-right text-xs text-muted-foreground">{formatNumber(body.length, locale)}/{formatNumber(1000, locale)}</div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            if (!rating) return setMsg(L.pickRating);
            start(async () => {
              const r = await reviewCourse(courseId, rating, body);
              if (r.ok) {
                setMsg(L.saved);
                setEditing(false);
                router.refresh();
              } else setMsg(r.error ?? "error");
            });
          }}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-background disabled:opacity-50"
        >
          {pending && <Loader2 className="size-4 animate-spin" />} {mine ? L.update : L.submit}
        </button>
        {mine && (
          <button type="button" onClick={() => setEditing(false)} className="h-10 rounded-full border border-border px-4 text-sm">
            {L.cancel}
          </button>
        )}
        {msg && (
          <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
            {msg === L.saved && <Check className="size-4 text-success" />} {msg}
          </span>
        )}
      </div>
    </div>
  );
}
