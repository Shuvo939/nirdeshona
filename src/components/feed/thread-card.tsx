"use client";

import { CheckCircle2, GraduationCap, MessageCircle, MessageCircleQuestion, ThumbsUp, UsersRound } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";

import { castVote } from "@/app/actions/forum";
import { useAccount } from "@/components/account/account-provider";
import { openLogin } from "@/components/auth/login-dialog";
import { toast } from "@/components/community/toast";
import { FeedTime } from "@/components/ui/feed-time";
import Link from "@/components/ui/link";
import { UserAvatar } from "@/components/ui/user-avatar";
import { track } from "@/lib/attention";
import type { Locale } from "@/lib/i18n/config";
import { cn, href } from "@/lib/utils";
import { queueView } from "@/lib/view-client";

/** A member's post, a group post or a question as the feed shows it (lib/feed/mixed.ts FeedThread). */
export type FeedThreadView = {
  kind: "post" | "question";
  id: string;
  title: string | null;
  preview: string;
  anonymous: boolean;
  author: { id: string; name: string; image: string | null; username: string | null; tutor?: boolean } | null;
  group: { slug: string; name: string } | null;
  likes: number;
  liked: boolean;
  comments: number;
  answers: number;
  solved: boolean;
  views: number;
  createdAt: string;
  mine: boolean;
};

export type ThreadCardLabels = {
  like: string;
  comments: string;
  answers: string;
  answer: string;
  question: string;
  solved: string;
  anonymous: string;
  seeMore: string;
  likeOwn: string;
  tutor: string;
  failed: string;
};

export const threadHref = (locale: Locale, t: Pick<FeedThreadView, "kind" | "id" | "group">) =>
  href(locale, t.kind === "question" ? `/community/questions/${t.id}` : t.group ? `/community/groups/${t.group.slug}/posts/${t.id}` : `/community/posts/${t.id}`);

export function ThreadCard({ t, locale, L }: { t: FeedThreadView; locale: Locale; L: ThreadCardLabels }) {
  const { user } = useAccount();
  const [like, setLike] = useState({ on: t.liked, n: t.likes });
  const [, start] = useTransition();
  const self = useRef<HTMLElement>(null);
  const link = threadHref(locale, t);
  const n = (v: number) => v.toLocaleString(locale === "en" ? "en-US" : "bn-BD");
  // Counted as viewed only when really read on screen (lib/attention.ts), like group posts.
  useEffect(() => {
    if (!self.current || t.mine) return; // the author's own post is never a view
    return track(self.current, { chars: Math.min(t.preview.length, 600), onSeen: () => void queueView({ type: "thread", id: t.id }) });
  }, [t.id, t.preview.length, t.mine]);

  const toggle = () => {
    if (!user) return openLogin();
    if (t.mine) return toast(L.likeOwn);
    const next = !like.on;
    setLike({ on: next, n: like.n + (next ? 1 : -1) });
    start(async () => {
      const r = await castVote("thread", t.id, next ? 1 : 0, locale).catch(() => null);
      if (!r || !("ok" in r) || !r.ok) {
        setLike({ on: !next, n: like.n });
        toast(L.failed);
      }
    });
  };

  const who = t.author ? (
    <>
      <Link href={href(locale, `/u/${t.author.username ?? t.author.id}`)} className="font-semibold hover:underline">
        {t.author.name}
      </Link>
      {t.author.tutor && (
        <span className="ml-1.5 inline-flex items-center gap-0.5 rounded-full bg-muted px-1.5 py-0.5 align-middle text-[11px] font-semibold">
          <GraduationCap className="size-3" /> {L.tutor}
        </span>
      )}
    </>
  ) : (
    <span className="font-semibold">{L.anonymous}</span>
  );

  return (
    <article ref={self} className="rounded-3xl bg-card p-4 shadow-soft sm:p-5">
      <header className="flex items-center gap-3">
        <UserAvatar name={t.author?.name ?? "?"} image={t.author?.image ?? null} className="size-10 text-sm" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px]">
            {who}
            {t.group && (
              <>
                <span className="mx-1 text-muted-foreground">▸</span>
                <Link href={href(locale, `/community/groups/${t.group.slug}`)} className="font-semibold hover:underline">
                  {t.group.name}
                </Link>
              </>
            )}
          </p>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            {t.kind === "question" ? (
              <>
                <span className="inline-flex items-center gap-1 font-medium">
                  <MessageCircleQuestion className="size-3.5" /> {L.question}
                </span>
                <span aria-hidden>·</span>
              </>
            ) : (
              t.group && <UsersRound className="size-3.5" />
            )}
            <FeedTime date={t.createdAt} locale={locale} />
          </p>
        </div>
        {t.solved && (
          <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2.5 py-1 text-xs font-semibold text-success">
            <CheckCircle2 className="size-3.5" /> {L.solved}
          </span>
        )}
      </header>

      <Link href={link} className="mt-3 block">
        {t.title && <h3 className="text-[17px] font-semibold leading-snug">{t.title}</h3>}
        <p className={cn("whitespace-pre-line text-[15px] leading-relaxed text-foreground/90", t.title ? "mt-1 line-clamp-3 text-muted-foreground" : "line-clamp-6")}>{t.preview}</p>
        {t.preview.length >= 300 && <span className="mt-1 inline-block text-sm font-semibold text-muted-foreground">{L.seeMore}</span>}
      </Link>

      <footer className="mt-3 flex items-center gap-1 border-t border-border pt-2 text-sm">
        {t.kind === "post" ? (
          <button
            type="button"
            onClick={toggle}
            aria-pressed={like.on}
            className={cn("inline-flex h-9 items-center gap-1.5 rounded-full px-3 font-semibold transition hover:bg-muted", like.on ? "text-foreground" : "text-muted-foreground")}
          >
            <ThumbsUp className={cn("size-4", like.on && "fill-current")} /> {L.like}
            {like.n > 0 && <span className="tabular-nums">{n(like.n)}</span>}
          </button>
        ) : (
          <Link href={link} className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 font-semibold text-muted-foreground transition hover:bg-muted">
            <MessageCircleQuestion className="size-4" /> {L.answer}
            {t.answers > 0 && <span className="tabular-nums">{n(t.answers)}</span>}
          </Link>
        )}
        <Link href={link} className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 font-semibold text-muted-foreground transition hover:bg-muted">
          <MessageCircle className="size-4" /> {t.kind === "question" ? L.answers : L.comments}
          {(t.kind === "question" ? t.answers : t.comments) > 0 && <span className="tabular-nums">{n(t.kind === "question" ? t.answers : t.comments)}</span>}
        </Link>
      </footer>
    </article>
  );
}
