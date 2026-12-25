import { CheckCircle2, Eye, MessageCircle, Pin } from "@/components/icons";

import { FeedTime } from "@/components/ui/feed-time";
import Link from "@/components/ui/link";
import { UserAvatar } from "@/components/ui/user-avatar";
import type { ThreadCard } from "@/lib/forum";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { profileHref } from "@/lib/profile/link";
import { cn, href } from "@/lib/utils";

/**
 * A question in a list: counts on the left (answers turn green when solved), then the title,
 * a short excerpt, tags and who asked when. Phones show the counts in one line under the text.
 */
export function QuestionCard({ q, locale, L }: { q: ThreadCard; locale: Locale; L: Dict["qa"] }) {
  const n = (v: number) => formatNumber(v, locale);
  const link = href(locale, `/community/questions/${q.id}`);
  const answers = (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-sm font-semibold tabular-nums",
        q.solved ? "bg-success text-white" : q.answerCount ? "ring-1 ring-success/50 text-success" : "text-muted-foreground",
      )}
    >
      {q.solved && <CheckCircle2 className="size-3.5" />}
      {n(q.answerCount)} {L.answers}
    </span>
  );
  return (
    <article className="flex gap-4 rounded-2xl border border-border bg-card p-4 shadow-soft transition hover:shadow-hover sm:p-5">
      <div className="hidden w-24 shrink-0 flex-col items-end gap-1.5 pt-0.5 text-sm text-muted-foreground sm:flex">
        <span className="tabular-nums">
          <b className="text-foreground">{n(q.score)}</b> {L.votes}
        </span>
        {answers}
        <span className="tabular-nums">
          {n(q.viewCount)} {L.views}
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <h2 className="text-[17px] font-semibold leading-snug">
          {q.pinned && <Pin className="mr-1 inline size-4 -translate-y-px text-muted-foreground" />}
          <Link href={link} className="hover:underline">
            {q.title}
          </Link>
          {q.faq && <span className="ml-2 inline-block -translate-y-px rounded-full bg-foreground/[0.07] px-2 py-0.5 align-middle text-[11px] font-bold">{L.faq}</span>}
          {q.status === "closed" && <span className="ml-2 inline-block -translate-y-px rounded-full bg-muted px-2 py-0.5 align-middle text-[11px] font-bold text-muted-foreground">{L.closed}</span>}
        </h2>
        {q.excerpt && <p className="mt-1 line-clamp-2 text-[15px] text-muted-foreground">{q.excerpt}</p>}
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
          {q.tags.length > 0 && (
            <ul className="flex flex-wrap gap-1.5">
              {q.tags.map((tag) => (
                <li key={tag}>
                  <Link href={`${href(locale, "/community/questions")}?tag=${encodeURIComponent(tag)}`} className="rounded-md bg-foreground/[0.06] px-2 py-0.5 text-xs font-medium transition hover:bg-foreground/[0.12]">
                    #{tag}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <span className="ml-auto flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
            {q.author ? (
              <Link href={profileHref(locale, q.author)} className="flex min-w-0 items-center gap-1.5 font-medium text-foreground/80 hover:underline">
                <UserAvatar name={q.author.name} image={q.author.image} className="size-5 text-[9px]" />
                <span className="truncate">{q.author.name}</span>
              </Link>
            ) : (
              <span className="font-medium">{L.anonymous}</span>
            )}
            · <FeedTime date={q.createdAt} locale={locale} />
          </span>
        </div>
        <div className="mt-3 flex items-center gap-3 border-t border-border pt-3 text-sm text-muted-foreground sm:hidden">
          <span className="tabular-nums">
            <b className="text-foreground">{n(q.score)}</b> {L.votes}
          </span>
          {answers}
          <span className="ml-auto inline-flex items-center gap-1 tabular-nums">
            <Eye className="size-4" /> {n(q.viewCount)}
          </span>
          {q.commentCount > 0 && (
            <span className="inline-flex items-center gap-1 tabular-nums">
              <MessageCircle className="size-4" /> {n(q.commentCount)}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
