"use client";

import { TuneItems, type TuneLabels, type TunePost } from "@/components/blog/feed-tune";
import { feedSignal, watchCard } from "@/lib/feed/signals";

import {
  Bell,
  BellOff,
  Bookmark,
  CheckCircle2,
  Eye,
  EyeOff,
  Flag,
  GraduationCap,
  Link2,
  Loader2,
  MessageCircle,
  MessageCircleQuestion,
  MoreHorizontal,
  Pencil,
  Pin,
  Share2,
  ThumbsUp,
  Trash2,
  UsersRound,
} from "@/components/icons";
import { useRouter } from "next/navigation";
import type React from "react";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";

import { castVote, deleteThread, followThread, moderateThread, toggleThreadSave, updateThread } from "@/app/actions/forum";
import { useAccount } from "@/components/account/account-provider";
import { openLogin } from "@/components/auth/login-dialog";
import { CommentThread } from "@/components/community/comment-thread";
import { toast } from "@/components/community/toast";
import { Markdown } from "@/components/content/markdown";
import { LiveField } from "@/components/editor/live-field";
import { openReport } from "@/components/report/report-dialog";
import { FeedTime } from "@/components/ui/feed-time";
import Link from "@/components/ui/link";
import { follow, useFollowing } from "@/components/people/following-store";
import { postLikers } from "@/app/actions/people";
import { Overlay } from "@/components/ui/sheet";
import { PostReactions, type PostReactionLabels } from "@/components/community/post-reactions";
import { REACTIONS } from "@/lib/community/reaction-kinds";
import { UserAvatar } from "@/components/ui/user-avatar";
import { track } from "@/lib/attention";
import { softBreaks } from "@/lib/content/soft-breaks";
import { cardKind, threadPath, type CardThread } from "@/lib/feed/card";
import type { Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { cn, href } from "@/lib/utils";
import { queueView } from "@/lib/view-client";

/** A post or question as a card (lib/feed/card.ts). */
export type FeedThreadView = CardThread;
export type ThreadCardLabels = Dict["feed"]["card"];
const ZERO = Object.fromEntries(REACTIONS.map((r) => [r, 0])) as Record<(typeof REACTIONS)[number], number>;
type R = { ok?: boolean; error?: string; value?: number | boolean };

export const threadHref = (locale: Locale, t: Pick<CardThread, "kind" | "id" | "group">) => href(locale, threadPath(t));

/** The group's own mark: a rounded square with its first letter (groups have no picture). */
function GroupMark({ name, image, className }: { name: string; image?: string | null; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  if (image) return <img src={image} alt="" aria-hidden className={cn("shrink-0 rounded-xl object-cover", className)} />;
  return (
    <span aria-hidden className={cn("grid shrink-0 place-items-center rounded-xl bg-[color:var(--kind-group-soft)] font-bold text-[color:var(--kind-group)]", className)}>
      {name.trim().charAt(0) || "#"}
    </span>
  );
}

function Menu({ label, children }: { label: string; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent | TouchEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", off);
    document.addEventListener("touchstart", off);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", off);
      document.removeEventListener("touchstart", off);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  return (
    <div ref={box} className="relative" data-no-view>
      <button type="button" aria-label={label} title={label} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="grid size-9 place-items-center rounded-full text-muted-foreground transition hover:bg-foreground/[0.06] hover:text-foreground">
        <MoreHorizontal className="size-5" />
      </button>
      {open && (
        <div role="menu" className="animate-fade-in absolute right-0 top-10 z-30 w-60 rounded-2xl border border-border bg-card p-1.5 shadow-hover">
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}
const item = "flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition hover:bg-foreground/[0.05]";

/**
 * Every post and question card on the site: the community feed, profiles, group pages and a post's
 * own page. Like, comment (in place), share, save; and in the ⋯ menu copy link, notifications,
 * edit, delete (with a confirmation), pin (staff, in a group), report and "don't show in my feed".
 *
 * Each kind looks different at a glance, like a person's, a page's and a group's posts on Facebook:
 * a group post leads with the group; a verified tutor's post has a tutor badge and a teal edge;
 * a question has a violet "?" and leads to answering; a member's post is the plain one.
 */
export function ThreadCard({
  t,
  locale,
  L,
  community,
  onHide,
  openComments = false,
  showGroup = true,
  noFollow = false,
  feed,
}: {
  t: CardThread;
  locale: Locale;
  L: ThreadCardLabels;
  /** The comment thread's labels; without them "Comment" opens the post's page. */
  community?: React.ComponentProps<typeof CommentThread>["labels"];
  /** In the feed: hide this card (less = and see less like it). */
  onHide?: (less: boolean, confirmed?: boolean) => void;
  /** In a "for you" feed: the post as the feed knows it (topic, why it's here) and the tune labels. */
  feed?: { post: TunePost; tune?: TuneLabels };
  /** A post's own page: comments start open and the view is counted by the page. */
  openComments?: boolean;
  /** Inside the group's own page the group's name isn't repeated. */
  showGroup?: boolean;
  /** On the author's own profile, the page already has a Follow button. */
  noFollow?: boolean;
}) {
  const router = useRouter();
  const { user } = useAccount();
  const followSet = useFollowing(user?.id);
  const [likers, setLikers] = useState<{ id: string; name: string; username: string | null; image: string | null }[] | null>(null);
  const [likersOpen, setLikersOpen] = useState(false);
  // Platform staff only (an instructor is "teacher" by level but moderates nothing here; the server checks too).
  const staff = !!user?.staff;
  const [like, setLike] = useState({ on: t.liked, n: t.likes });
  const [saved, setSaved] = useState(t.saved);
  const [following, setFollowing] = useState(t.following);
  const [pinned, setPinned] = useState(t.pinned);
  // Pinning only means something on the group's own page (pinned posts open the group), so
  // the feed, profiles and saved lists neither show the pin nor offer it.
  const pinnable = !showGroup && !!t.group;
  const [body, setBody] = useState(t.body);
  const [editing, setEditing] = useState<string | null>(null);
  const [comments, setComments] = useState(openComments);
  const [confirm, setConfirm] = useState(false);
  const [gone, setGone] = useState(false);
  const [busy, start] = useTransition();
  const self = useRef<HTMLElement>(null);
  const link = threadHref(locale, t);
  const kind = cardKind(t);
  const n = (v: number) => v.toLocaleString(locale === "en" ? "en-US" : "bn-BD");
  const [views, setViews] = useState(t.views);

  const sig = feed ? { id: feed.post.id, cat: t.group?.slug ?? null, author: t.author?.id ?? null } : undefined;
  // Counted as viewed only when really read on screen (lib/attention.ts); never the author's own.
  useEffect(() => {
    if (openComments || !self.current || t.mine) return;
    // Like the blog's cards: a counted view shows at once (+1), the server keeps the real number.
    return track(self.current, {
      chars: Math.min(body.length, 600),
      onSeen: () => {
        if (feed) feedSignal({ type: "impression", item: feed.post.id }, sig);
        if (queueView({ type: "thread", id: t.id })) setViews((v) => v + 1);
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t.id, body.length, t.mine, openComments]);
  // Time on the card and taps on its links teach the feed (lib/feed/signals.ts).
  const feedId = feed?.post.id;
  useEffect(() => {
    if (!feedId || !self.current || t.mine) return;
    return watchCard(self.current, { id: feedId, cat: t.group?.slug ?? null, author: t.author?.id ?? null });
  }, [feedId, t.mine, t.group?.slug, t.author?.id]);
  const learn = (type: "like" | "save" | "open" | "share") => feed && sig && feedSignal({ type, item: sig.id }, sig);

  const needLogin = () => {
    if (user) return false;
    openLogin();
    return true;
  };
  const run = (f: () => Promise<R>, ok: (r: R) => void, undo?: () => void) =>
    start(async () => {
      const r = await f().catch((): R => ({ error: L.failed }));
      if (r.ok) ok(r);
      else {
        undo?.();
        toast(r.error ?? L.failed);
      }
    });

  const toggleLike = () => {
    if (needLogin()) return;
    // Own posts can be liked too (no points for it); own questions are voted on by others only.
    if (t.mine && t.kind !== "post") return toast(L.likeOwn);
    const next = !like.on;
    const before = like;
    setLike({ on: next, n: like.n + (next ? 1 : -1) });
    if (next) learn("like");
    run(() => castVote("thread", t.id, next ? 1 : 0, locale), () => {}, () => setLike(before));
  };
  const toggleSave = () => {
    if (needLogin()) return;
    const next = !saved;
    setSaved(next);
    if (next) learn("save");
    run(() => toggleThreadSave(t.id, locale), (r) => {
      setSaved(!!r.value);
      toast(r.value ? L.savedToast : L.unsavedToast);
    }, () => setSaved(!next));
  };
  const toggleFollow = () => {
    if (needLogin()) return;
    run(() => followThread(t.id, locale), (r) => {
      setFollowing(!!r.value);
      toast(r.value ? L.followOn : L.followOff);
    });
  };
  const share = async () => {
    const url = `${location.origin}${link}`;
    const text = (t.title ?? body).replace(/[#*_`>[\]()!]/g, "").slice(0, 120);
    if (navigator.share) {
      try {
        await navigator.share({ url, title: t.title ?? undefined, text });
        return;
      } catch {
        /* closed, or not allowed: copy instead */
      }
    }
    copy();
  };
  const copy = () => {
    const url = `${location.origin}${link}`;
    navigator.clipboard?.writeText(url).then(() => toast(L.copied), () => toast(url));
  };
  const remove = () =>
    run(() => deleteThread(t.id, locale), () => {
      setConfirm(false);
      setGone(true);
      toast(L.deleted);
      if (openComments) router.back();
    });
  const togglePin = () => run(() => moderateThread(t.id, { pinned: !pinned }, locale), () => {
    setPinned(!pinned);
    router.refresh();
  });
  const saveEdit = () => {
    const next = (editing ?? "").trim();
    if (next.length < 2) return;
    run(() => updateThread(t.id, { body: next, ...(t.title ? { title: t.title } : {}) }, locale), () => {
      setBody(next);
      setEditing(null);
    });
  };

  if (gone) return null;

  const authorHref = t.author ? href(locale, `/u/${encodeURIComponent(t.author.username ?? t.author.id)}`) : null;
  const name = t.author ? (
    <Link href={authorHref!} className="font-semibold hover:underline">
      {t.author.name}
    </Link>
  ) : (
    <span className="font-semibold">{L.anonymous}</span>
  );
  // LinkedIn/Facebook style: "· Follow" beside the name of someone the reader doesn't follow yet.
  const canFollow = !noFollow && !!user && !!t.author && !t.anonymous && !t.mine && t.author.id !== user.id && !!followSet && !followSet.has(t.author.id);
  const followLink = canFollow ? (
    <>
      <span aria-hidden className="text-muted-foreground">
        ·
      </span>
      <button
        type="button"
        onClick={async () => {
          if (await follow(t.author!.id)) toast(L.followedToast, 3200);
          else toast(L.failed);
        }}
        className="shrink-0 text-[14px] font-semibold text-primary hover:underline"
      >
        {L.followPerson}
      </button>
    </>
  ) : null;
  const openLikers = () => {
    setLikersOpen(true);
    if (!likers)
      postLikers(t.id)
        .then(setLikers)
        .catch(() => setLikers([]));
  };
  const time = (
    <Link href={link} className="hover:underline">
      <FeedTime date={t.createdAt} locale={locale} />
    </Link>
  );
  const meta = (
    <>
      {time}
      {t.editedAt && (
        <>
          <span aria-hidden>·</span>
          <span>{L.edited}</span>
        </>
      )}
    </>
  );

  // The head: what kind of post this is, at a glance.
  let head: ReactNode;
  if (kind === "group" && t.group && showGroup) {
    head = (
      <>
        <Link href={href(locale, `/community/groups/${t.group.slug}`)} className="relative shrink-0" aria-label={t.group.name}>
          <GroupMark name={t.group.name} image={t.group.image} className="size-11 text-lg" />
          {t.author && <UserAvatar name={t.author.name} image={t.author.image} className="absolute -bottom-1 -right-1 size-6 text-[10px] ring-2 ring-card" />}
        </Link>
        <div className="min-w-0 flex-1">
          <Link href={href(locale, `/community/groups/${t.group.slug}`)} className="block truncate text-[15px] font-bold leading-tight hover:underline">
            {t.group.name}
          </Link>
          <p className="mt-0.5 flex min-w-0 items-center gap-1.5 truncate text-[13px] text-muted-foreground">
            <span className="truncate text-foreground/80">{name}</span>
            {t.author?.tutor && <GraduationCap className="size-3.5 shrink-0 text-[color:var(--kind-tutor)]" aria-label={L.tutor} />}
            {followLink}
            <span aria-hidden>·</span>
            {meta}
          </p>
        </div>
      </>
    );
  } else if (kind === "question") {
    head = (
      <>
        <span className="relative shrink-0">
          <UserAvatar name={t.author?.name ?? "?"} image={t.author?.image ?? null} className="size-11 text-sm" />
          <span className="absolute -bottom-1 -right-1 grid size-5 place-items-center rounded-full bg-[color:var(--kind-question)] text-background ring-2 ring-card">
            <MessageCircleQuestion className="size-3" />
          </span>
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex min-w-0 items-center gap-1.5 text-[15px] leading-tight">
            <span className="truncate">{name}</span>
            {t.author?.tutor && <GraduationCap className="inline size-3.5 shrink-0 text-[color:var(--kind-tutor)]" aria-label={L.tutor} />}
            {followLink}
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 text-[13px] text-muted-foreground">
            <span className="font-semibold text-[color:var(--kind-question)]">{L.question}</span>
            <span aria-hidden>·</span>
            {meta}
          </p>
        </div>
      </>
    );
  } else {
    head = (
      <>
        {authorHref ? (
          <Link href={authorHref} className="relative shrink-0" aria-label={t.author!.name}>
            <UserAvatar name={t.author!.name} image={t.author!.image} className="size-11 text-sm" />
            {kind === "tutor" && (
              <span className="absolute -bottom-1 -right-1 grid size-5 place-items-center rounded-full bg-[color:var(--kind-tutor)] text-white ring-2 ring-card">
                <GraduationCap className="size-3" />
              </span>
            )}
          </Link>
        ) : (
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-foreground/[0.08] font-bold">?</span>
        )}
        <div className="min-w-0 flex-1">
          <p className="flex min-w-0 items-center gap-1.5 text-[15px] leading-tight">
            <span className="truncate">{name}</span>
            {kind === "tutor" && (
              <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[color:var(--kind-tutor-soft)] px-1.5 py-0.5 text-[11px] font-semibold text-[color:var(--kind-tutor)]">
                <GraduationCap className="size-3" /> {L.tutor}
              </span>
            )}
            {followLink}
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 text-[13px] text-muted-foreground">
            {kind === "tutor" && (
              <>
                <span className="font-medium text-[color:var(--kind-tutor)]">{L.tutorPost}</span>
                <span aria-hidden>·</span>
              </>
            )}
            {kind === "group" && <UsersRound className="size-3.5" />}
            {meta}
          </p>
        </div>
      </>
    );
  }

  const btn = "flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl text-[14px] font-semibold text-muted-foreground transition hover:bg-foreground/[0.05] disabled:opacity-60 sm:text-[15px]";
  const counts = like.n > 0 || t.comments > 0 || t.answers > 0 || views > 0;

  return (
    <article
      ref={self}
      id={`post-${t.id}`}
      data-kind={kind}
      className={cn(
        "nd-thread-card scroll-mt-24 rounded-2xl border border-border bg-card shadow-soft",
        kind === "tutor" && "nd-kind-tutor",
        kind === "question" && "nd-kind-question",
        kind === "group" && "nd-kind-group",
      )}
    >
      {pinnable && pinned && (
        <p className="flex items-center gap-1.5 px-4 pt-3 text-xs font-semibold text-muted-foreground">
          <Pin className="size-3.5" /> {L.pinned}
        </p>
      )}
      <header className="flex items-center gap-3 px-4 pb-1 pt-3.5">
        {head}
        {t.solved && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-success-soft px-2.5 py-1 text-xs font-semibold text-success">
            <CheckCircle2 className="size-3.5" /> <span className="hidden min-[380px]:inline">{L.solved}</span>
          </span>
        )}
        <div className="-mr-1.5 flex shrink-0 items-center">
          <Menu label={L.options}>
            {(close) => (
              <>
                <button type="button" role="menuitem" className={item} onClick={() => (close(), toggleSave())}>
                  <Bookmark className={cn("size-4", saved && "fill-current")} /> {saved ? L.saved : L.save}
                </button>
                <button type="button" role="menuitem" className={item} onClick={() => (close(), copy())}>
                  <Link2 className="size-4" /> {L.copyLink}
                </button>
                <button type="button" role="menuitem" className={item} onClick={() => (close(), toggleFollow())}>
                  {following ? <BellOff className="size-4" /> : <Bell className="size-4" />} {following ? L.unfollow : L.follow}
                </button>
                {t.mine && t.kind === "post" && (
                  <button type="button" role="menuitem" className={item} onClick={() => (close(), setEditing(body))}>
                    <Pencil className="size-4" /> {L.edit}
                  </button>
                )}
                {t.mine && t.kind === "question" && (
                  <Link role="menuitem" href={link} className={item} onClick={close}>
                    <Pencil className="size-4" /> {L.edit}
                  </Link>
                )}
                {staff && pinnable && (
                  <button type="button" role="menuitem" className={item} onClick={() => (close(), togglePin())}>
                    <Pin className="size-4" /> {pinned ? L.unpin : L.pin}
                  </button>
                )}
                {feed?.tune && !t.mine ? (
                  <>
                    <div className="my-1 h-px bg-border" />
                    <TuneItems p={feed.post} L={feed.tune} close={close} onHide={onHide} item={item} />
                  </>
                ) : (
                  onHide &&
                  !t.mine && (
                    <button type="button" role="menuitem" className={item} onClick={() => (close(), onHide(true))}>
                      <EyeOff className="size-4" /> {L.hide}
                    </button>
                  )
                )}
                {!t.mine && (
                  <button type="button" role="menuitem" className={item} onClick={() => (close(), openReport({ type: "thread", id: t.id, signedIn: !!user }))}>
                    <Flag className="size-4" /> {L.report}
                  </button>
                )}
                {(t.mine || staff) && (
                  <button type="button" role="menuitem" className={cn(item, "text-danger")} onClick={() => (close(), setConfirm(true))}>
                    <Trash2 className="size-4" /> {L.delete}
                  </button>
                )}
              </>
            )}
          </Menu>
        </div>
      </header>

      {editing !== null ? (
        <div className="space-y-2 px-4 pb-3 pt-2">
          <LiveField post value={editing} onChange={(v) => setEditing(v.slice(0, 8000))} lang={locale === "en" ? "en" : "bn"} rows={5} images={false} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditing(null)} className="h-9 rounded-full border border-border px-4 text-sm font-semibold">
              {L.cancel}
            </button>
            <button type="button" onClick={saveEdit} disabled={busy || (editing ?? "").trim().length < 2} className="inline-flex h-9 items-center gap-2 rounded-full bg-foreground px-4 text-sm font-semibold text-background disabled:opacity-50">
              {busy && <Loader2 className="size-4 animate-spin" />} {L.editSave}
            </button>
          </div>
        </div>
      ) : (
        <div className="px-4 pb-2 pt-2">
          {t.title && (
            <Link href={link} className="mb-1 block">
              <h3 className="text-[17px] font-bold leading-snug hover:underline">{t.title}</h3>
            </Link>
          )}
          {/* A post shows whole in the feed (questions keep a three-line preview and open on their page). */}
          <div className={cn("break-words", t.kind === "question" && "line-clamp-3 text-muted-foreground")}>
            <Markdown className="prose-nd max-w-none text-[15.5px] leading-relaxed">{softBreaks(body)}</Markdown>
          </div>
        </div>
      )}

      {t.kind === "post" && community ? (
        // Posts (feed, groups, profiles): the blog's reaction bar — six reactions on a long press or
        // hover, who reacted, comment, share, save — so every post looks and works the same.
        <div className="px-4">
          <PostReactions
            thread
            articleId={t.id}
            initial={{ counts: { ...ZERO, like: Math.max(0, like.n) }, mine: like.on ? "like" : null }}
            commentTotal={t.comments}
            locale={locale}
            loginHref={href(locale, "/login")}
            labels={{ ...(community as unknown as PostReactionLabels), save: L.save, saved: L.saved, views: L.views, ownReact: L.likeOwn }}
            shareUrl={link}
            lazy
            withSave
            onComment={() => (setComments((v) => !v), learn("open"))}
            views={views}
          />
        </div>
      ) : (
        <>
      {counts && (
        <div className="flex items-center justify-between gap-3 px-4 pb-2 text-[13px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            {like.n > 0 && (
              <button type="button" onClick={openLikers} className="inline-flex items-center gap-1.5 hover:underline" aria-label={`${L.likedBy}: ${n(like.n)}`}>
                <span className="grid size-[18px] place-items-center rounded-full bg-foreground text-background">
                  <ThumbsUp className="size-2.5" />
                </span>
                {n(like.n)}
              </button>
            )}
          </span>
          <span className="flex items-center gap-3">
            {t.kind === "question" ? (
              t.answers > 0 && (
                <Link href={link} className="hover:underline">
                  {n(t.answers)} {L.answers}
                </Link>
              )
            ) : (
              t.comments > 0 && (
                <button type="button" onClick={() => (community ? setComments(true) : router.push(link))} className="hover:underline">
                  {n(t.comments)} {L.comment}
                </button>
              )
            )}
            {views > 0 && (
              <span className="inline-flex items-center gap-1" title={`${n(views)} ${L.views}`}>
                <Eye className="size-4" aria-hidden /> {n(views)}
              </span>
            )}
          </span>
        </div>
      )}

      <div className="mx-3 flex border-t border-border py-1">
        {t.kind === "question" ? (
          <Link href={link} className={cn(btn, "text-[color:var(--kind-question)]")}>
            <MessageCircleQuestion className="size-5" /> {L.answer}
          </Link>
        ) : (
          <button type="button" onClick={toggleLike} disabled={busy} className={cn(btn, like.on && "text-foreground")} aria-pressed={like.on}>
            <ThumbsUp className="size-5" fill={like.on ? "currentColor" : "none"} /> {L.like}
          </button>
        )}
        {t.kind === "post" &&
          (community ? (
            <button type="button" onClick={() => setComments((v) => !v)} className={btn} aria-expanded={comments}>
              <MessageCircle className="size-5" /> {L.comment}
            </button>
          ) : (
            <Link href={link} className={btn}>
              <MessageCircle className="size-5" /> {L.comment}
            </Link>
          ))}
        <button type="button" onClick={() => void share()} className={btn}>
          <Share2 className="size-5" /> {L.share}
        </button>
        <button type="button" onClick={toggleSave} disabled={busy} className={cn(btn, saved && "text-foreground")} aria-pressed={saved} aria-label={saved ? L.saved : L.save}>
          <Bookmark className="size-5" fill={saved ? "currentColor" : "none"} /> <span className="hidden min-[400px]:inline">{saved ? L.saved : L.save}</span>
        </button>
      </div>
        </>
      )}

      {comments && community && t.kind === "post" && (
        <div className="border-t border-border px-4 pb-4 pt-2">
          <CommentThread
            target={{ kind: "thread", id: t.id }}
            locale={locale}
            loginHref={href(locale, "/login")}
            signupHref={href(locale, "/signup")}
            postAuthorId={t.anonymous ? null : (t.author?.id ?? null)}
            labels={community}
            title=""
            placeholder={L.commentPh}
            empty=""
            anchorId={`post-comments-${t.id}`}
          />
        </div>
      )}

      <Overlay open={likersOpen} onClose={() => setLikersOpen(false)} side="center" bodyClassName="p-4 sm:p-5" title={L.likedBy} closeLabel={L.close} z={95}>
        {likers === null ? (
          <div className="flex justify-center py-6">
            <Loader2 className="size-5 animate-spin text-muted-foreground" />
          </div>
        ) : likers.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">{L.likersEmpty}</p>
        ) : (
          <ul className="-mx-2 flex max-h-[60vh] flex-col overflow-y-auto">
            {likers.map((p) => (
              <li key={p.id}>
                <Link href={href(locale, `/u/${encodeURIComponent(p.username ?? p.id)}`)} className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-muted">
                  <UserAvatar name={p.name} image={p.image} className="size-10 text-sm" />
                  <span className="min-w-0 flex-1 truncate font-semibold">{p.name}</span>
                  <ThumbsUp className="size-4 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Overlay>

      <Overlay open={confirm} onClose={() => setConfirm(false)} side="center" bodyClassName="p-4 sm:p-5" title={L.deleteTitle} closeLabel={L.cancel} z={95}>
        <p className="text-[15px] text-muted-foreground">{L.deleteText}</p>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={() => setConfirm(false)} className="h-10 rounded-full border border-border px-4 text-sm font-semibold">
            {L.cancel}
          </button>
          <button type="button" disabled={busy} onClick={remove} className="inline-flex h-10 items-center gap-2 rounded-full bg-danger px-4 text-sm font-semibold text-white disabled:opacity-60">
            {busy && <Loader2 className="size-4 animate-spin" />} {L.delete}
          </button>
        </div>
      </Overlay>
    </article>
  );
}
