"use client";

import { ActComment, ActLike, ActSave, ActShare, Flag, Link2, MoreHorizontal, ThumbsDown, Trash2, X } from "@/components/icons";
import { useEffect, useRef, useState, type ComponentProps } from "react";
import { createPortal } from "react-dom";

import { CommentThread } from "@/components/community/comment-thread";
import { PostReactions, type PostReactionLabels } from "@/components/community/post-reactions";
import { RemovePostDialog, useCanRemove, type RemoveLabels } from "@/components/community/remove-post";
import { toast } from "@/components/community/toast";
import { FeedTime } from "@/components/ui/feed-time";
import Link from "@/components/ui/link";
import { UserAvatar } from "@/components/ui/user-avatar";
import { REACTIONS, type Reaction } from "@/lib/community/reaction-kinds";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { profileHref } from "@/lib/profile/link";
import { track } from "@/lib/attention";
import { AppMark } from "@/components/layout/brand";
import { useAccount } from "@/components/account/account-provider";
import { queueView } from "@/lib/view-client";
import { publicUrl } from "@/lib/storage/url";
import { bookmark } from "@/app/actions/community";
import { openLogin } from "@/components/auth/login-dialog";
import { cn, href } from "@/lib/utils";

import { postHref } from "./feed-post";
import { TuneItems, type TuneLabels } from "./feed-tune";
import { feedSignal, watchCard } from "@/lib/feed/signals";

/** The collapsed text: about four short lines, cut at a word, like social feeds' "… See more". */
function clip(text: string, max = 230, lines = 4): string {
  let end = Math.min(text.length, max);
  let nl = -1;
  for (let i = 0; i < lines; i++) {
    const next = text.indexOf("\n", nl + 1);
    if (next === -1 || next >= end) break;
    nl = next;
    if (i === lines - 1) end = nl;
  }
  if (end >= text.length) return text;
  if (end === nl) return text.slice(0, end).trimEnd();
  const space = text.lastIndexOf(" ", end);
  return text.slice(0, space > end * 0.6 ? space : end).replace(/[\s,;:—–-]+$/, "");
}

const zero = () => Object.fromEntries(REACTIONS.map((r) => [r, 0])) as Record<Reaction, number>;

/** A feed post as it travels to the browser (dates as ISO strings). */
export type FeedPost = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  coverKey: string | null;
  readingMinutes: number;
  publishedAt: string | null;
  locale: string;
  views: number;
  sectionSlug: string;
  categorySlug: string | null;
  categoryName: string | null;
  author: { id: string; name: string; image: string | null; username: string | null } | null;
  reactions: number;
  comments: number;
  saves?: number;
  /** Cover first, then pictures from the text (up to five). */
  images?: string[];
  /** The opening of the post as plain text. */
  preview?: string;
  /** In the community feed: a member's post, a group post or a question (not a blog post). */
  thread?: import("@/components/feed/thread-card").FeedThreadView;
  /** "For you" only: the post's main topic (for "not interested in …") and why it is here. */
  tune?: FeedTune;
  /** Something to do instead of a post (community feed, lib/feed/activity-rules.ts). */
  activity?: import("@/lib/feed/activity-rules").Activity;
};

/** What the ⋯ menu needs to tune the feed from a card (filled in by /api/blog/feed). */
export type FeedTune = { topic: string | null; topicName: string | null; why: { code: string; name?: string | null } };

export type FeedCardLabels = {
  read: string;
  minutes: string;
  team: string;
  seeMore: string;
  readFull: string;
  options: string;
  hide: string;
  showLess: string;
  report: string;
  photos: string;
  /** "Nirdeshona blog": blog posts lead with the blog, like a page's posts. */
  blog: string;
  /** "Don't show posts from this writer" (feed settings). */
  mute?: string;
  /** The ⋯ items that teach the feed (more / less like this, not this topic, mute, why). */
  tune?: TuneLabels;
};

export type CommunityLabels = PostReactionLabels &
  ComponentProps<typeof CommentThread>["labels"] &
  RemoveLabels & { save: string; saved: string; copyLink: string; linkCopied: string; shareAction: string; reportPrefill: string };


/** Pictures laid out like a social post: one large, two side by side, one + two, or a 2×2 grid with "+N". */
function Gallery({ images, url, label }: { images: string[]; url: string; label: string }) {
  const n = images.length;
  if (n === 0) return null;
  const img = (src: string, cls?: string) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="" loading="lazy" decoding="async" className={cn("size-full object-cover", cls)} />
  );
  if (n === 1)
    return (
      <Link href={url} tabIndex={-1} aria-hidden className="block bg-muted">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={images[0]} alt="" loading="lazy" decoding="async" className="max-h-[36rem] w-full object-cover" />
      </Link>
    );
  const shown = images.slice(0, 4);
  const extra = n - 4;
  return (
    <Link href={url} tabIndex={-1} aria-label={label} className={cn("grid gap-0.5 bg-border", n === 2 ? "aspect-[2/1] grid-cols-2" : "aspect-[4/3] grid-cols-2 grid-rows-2")}>
      {shown.map((src, i) => (
        <span key={src} className={cn("relative overflow-hidden bg-muted", n === 3 && i === 0 && "row-span-2")}>
          {img(src)}
          {i === 3 && extra > 0 && <span className="absolute inset-0 grid place-items-center bg-black/45 text-3xl font-semibold text-white">+{extra}</span>}
        </span>
      ))}
    </Link>
  );
}

/** The ⋯ menu: copy link, share, fewer like this, hide, report (Save sits in the bar below the post). */
function CardMenu({
  p,
  url,
  locale,
  labels,
  community,
  onHide,
  onRemove,
}: {
  p: FeedPost;
  url: string;
  locale: Locale;
  labels: FeedCardLabels;
  community: CommunityLabels;
  onHide?: (less: boolean, confirmed?: boolean) => void;
  /** Author, admin or super admin: "Delete post" (opens the confirm dialog in the card). */
  onRemove?: () => void;
}) {
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!pos) return;
    const close = () => setPos(null);
    const onDown = (e: PointerEvent) => !btn.current?.contains(e.target as Node) && !menu.current?.contains(e.target as Node) && close();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", close, { passive: true });
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", close);
      window.removeEventListener("resize", close);
    };
  }, [pos]);

  const toggle = () => {
    if (pos) return setPos(null);
    const r = btn.current?.getBoundingClientRect();
    if (!r) return;
    const width = Math.min(272, window.innerWidth - 16);
    setPos({ top: r.bottom + 6, left: Math.max(8, Math.min(r.right - width, window.innerWidth - width - 8)) });
  };
  const abs = () => new URL(url, window.location.origin).toString();
  const copy = async () => {
    setPos(null);
    try {
      await navigator.clipboard.writeText(abs());
      toast(community.linkCopied);
    } catch {
      /* clipboard blocked */
    }
  };
  const share = async () => {
    setPos(null);
    if (navigator.share) await navigator.share({ title: p.title, url: abs() }).catch(() => {});
    else await copy();
  };
  const report = `${href(locale, "/contact")}?topic=report&page=${encodeURIComponent(url)}&message=${encodeURIComponent(community.reportPrefill.replace("{title}", p.title))}`;
  const item = "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition hover:bg-muted";

  return (
    <>
      <button ref={btn} type="button" onClick={toggle} aria-label={labels.options} aria-expanded={!!pos} aria-haspopup="menu" className="grid size-9 place-items-center rounded-full text-muted-foreground transition hover:bg-foreground/[0.06] hover:text-foreground">
        <MoreHorizontal className="size-5" />
      </button>
      {pos &&
        createPortal(
          <div ref={menu} role="menu" style={{ top: pos.top, left: pos.left, width: Math.min(272, window.innerWidth - 16) }} className="animate-menu-in fixed z-[70] rounded-2xl border border-border bg-card p-1.5 shadow-float">
            <button type="button" role="menuitem" onClick={copy} className={item}>
              <Link2 className="size-[18px]" /> {community.copyLink}
            </button>
            <button type="button" role="menuitem" onClick={share} className={item}>
              <ActShare className="size-[18px]" /> {community.shareAction}
            </button>
            <div className="my-1 h-px bg-border" />
            {labels.tune ? (
              <TuneItems p={p} L={labels.tune} close={() => setPos(null)} onHide={onHide} item={item} />
            ) : (
              onHide && <button type="button" role="menuitem" onClick={() => (setPos(null), onHide(true))} className={item}>
                <ThumbsDown className="size-[18px]" /> {labels.showLess}
              </button>
            )}
            <Link href={report} role="menuitem" onClick={() => setPos(null)} className={item}>
              <Flag className="size-[18px]" /> {labels.report}
            </Link>
            {onRemove && (
              <>
                <div className="my-1 h-px bg-border" />
                <button type="button" role="menuitem" onClick={() => (setPos(null), onRemove())} className={cn(item, "text-danger hover:bg-danger-soft")}>
                  <Trash2 className="size-[18px]" /> {community.removePost}
                </button>
              </>
            )}
          </div>,
          document.body,
        )}
    </>
  );
}

/**
 * One post in the feed, like a social post: writer and time, the text with "See more", pictures
 * edge to edge, then reactions, comments (opening right here) and share.
 */
export function FeedCard({
  p,
  locale,
  labels,
  community,
  loginHref,
  signupHref,
  onHide,
}: {
  p: FeedPost;
  locale: Locale;
  labels: FeedCardLabels;
  community: CommunityLabels;
  loginHref: string;
  signupHref: string;
  /** Left out where hiding makes no sense (a writer's own list). */
  onHide?: (less: boolean, confirmed?: boolean) => void;
}) {
  const url = postHref(locale, p);
  const [open, setOpen] = useState(false);
  const [comments, setComments] = useState(false);
  const [asking, setAsking] = useState(false);
  const [gone, setGone] = useState(false);
  const [views, setViews] = useState(p.views ?? 0);
  const canRemove = useCanRemove(p.author?.id);
  const { user: viewer } = useAccount();
  const ownPost = !!viewer && viewer.id === p.author?.id;
  const self = useRef<HTMLElement>(null);
  const n = (v: number) => formatNumber(v, locale);
  const preview = p.preview || p.excerpt || "";
  const short = clip(preview);
  const long = short.length < preview.length;
  const who = { id: p.id, cat: p.categorySlug, author: p.author?.id ?? null };

  // A view only when the reader really looked at the card (lib/attention.ts): enough time in
  // focus, not while flinging past, longer for longer text; a deliberate tap inside counts at once.
  // Counts toward the post's views (once per visitor per day, decided by the server) and feed
  // personalisation. The number on the card goes up at once the first time today.
  const chars = (p.title?.length ?? 0) + Math.min(preview.length, 400);
  useEffect(() => {
    const el = self.current;
    if (!el) return;
    return track(el, {
      chars,
      onSeen: () => {
        feedSignal({ type: "impression", item: p.id }, { id: p.id, cat: p.categorySlug, author: p.author?.id ?? null });
        // The author's own reading is not a view (the server checks co-authors too).
        if (!ownPost && queueView({ type: "article", id: p.id })) setViews((v) => v + 1);
      },
    });
  }, [p.id, chars, ownPost]);
  // How long the card stays in view, and taps on its links: what the feed learns from (lib/feed/signals.ts).
  useEffect(() => {
    const el = self.current;
    if (!el || ownPost) return;
    return watchCard(el, { id: p.id, cat: p.categorySlug, author: p.author?.id ?? null });
  }, [p.id, p.categorySlug, p.author?.id, ownPost]);

  if (gone) return null;

  return (
    // No overflow-hidden: a comment's ⋯ menu near the bottom of the card must not be cut off.
    <article ref={self} data-post={p.id} data-kind="blog" className="nd-kind-blog rounded-2xl border border-border bg-card shadow-soft">
      <header className="flex items-center gap-2.5 px-4 pt-3 sm:px-4">
        {/* The blog's mark first (like a page), the writer's face on its corner. */}
        <Link href={href(locale, "/blog")} className="relative shrink-0" aria-label={labels.blog}>
          <AppMark className="size-11 rounded-xl" alt={labels.blog} />
          {p.author && <UserAvatar name={p.author.name} image={p.author.image} className="absolute -bottom-1 -right-1 size-6 text-[10px] ring-2 ring-card" />}
        </Link>
        <div className="min-w-0 flex-1">
          <Link href={href(locale, "/blog")} className="block truncate text-[15px] font-bold leading-tight hover:underline">
            {labels.blog}
          </Link>
          <span className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[13px] text-muted-foreground">
            {p.author ? (
              <Link href={profileHref(locale, p.author)} className="max-w-[45%] truncate text-foreground/80 hover:underline">
                {p.author.name}
              </Link>
            ) : (
              <span className="truncate text-foreground/80">{labels.team}</span>
            )}
            <span aria-hidden>·</span>
            {p.publishedAt && (
              <Link href={url} className="shrink-0 hover:underline">
                <FeedTime date={p.publishedAt} locale={locale} />
              </Link>
            )}
            {p.categoryName && (
              <>
                <span aria-hidden>·</span>
                <Link href={href(locale, `/${p.sectionSlug}/${p.categorySlug}`)} className="truncate hover:text-foreground hover:underline">
                  {p.categoryName}
                </Link>
              </>
            )}
            <span aria-hidden className="hidden sm:inline">·</span>
            <span className="hidden shrink-0 sm:inline">
              {n(p.readingMinutes)} {labels.minutes}
            </span>
          </span>
        </div>
        <div className="-mr-1.5 flex shrink-0 items-center">
          <CardMenu p={p} url={url} locale={locale} labels={labels} community={community} onHide={onHide} onRemove={canRemove ? () => setAsking(true) : undefined} />
          {/* No "hide" on one's own post, or on a writer's own list (their profile). */}
          {onHide && !ownPost && <button type="button" data-no-view onClick={() => onHide(false)} aria-label={labels.hide} title={labels.hide} className="grid size-9 place-items-center rounded-full text-muted-foreground transition hover:bg-foreground/[0.06] hover:text-foreground">
            <X className="size-5" />
          </button>}
        </div>
      </header>

      <div className="px-4 pb-3 pt-2.5">
        <Link href={url} className="block">
          <h2 lang={p.locale} className="text-[1.15rem] font-bold leading-snug hover:underline sm:text-[1.2rem]">
            {p.title}
          </h2>
        </Link>
        {preview && (
          <div lang={p.locale} className="mt-1.5 text-[15px] leading-relaxed text-foreground/85">
            <p
              className={cn("whitespace-pre-line", long && "cursor-pointer")}
              // Like Facebook: a tap on the text (not a link or button) opens it, and another tap folds it back.
              onClick={(e) => {
                if (long && !(e.target as HTMLElement).closest("a, button")) setOpen((v) => !v);
              }}
            >
              {open || !long ? preview : short}
              {long && !open && (
                <>
                  {"… "}
                  <button type="button" onClick={() => setOpen(true)} className="font-semibold text-foreground hover:underline">
                    {labels.seeMore}
                  </button>
                </>
              )}
            </p>
            {open && (
              <Link href={url} className="mt-2 inline-block font-semibold text-primary hover:underline">
                {labels.readFull} →
              </Link>
            )}
          </div>
        )}
      </div>

      <Gallery images={p.images ?? []} url={url} label={labels.photos.replace("{n}", n(p.images?.length ?? 0))} />

      <div className="px-4 pb-1">
        <PostReactions
          articleId={p.id}
          initial={{ counts: { ...zero(), like: p.reactions }, mine: null }}
          commentTotal={p.comments}
          locale={locale}
          loginHref={loginHref}
          labels={community}
          shareUrl={url}
          lazy
          onComment={() => setComments((v) => !v)}
          onEngage={() => feedSignal({ type: "like", item: p.id }, who)}
          onSave={() => feedSignal({ type: "save", item: p.id }, who)}
          views={views}
        />
      </div>

      {comments && (
        <div className="border-t border-border px-4 pb-3 pt-3">
          <CommentThread target={{ kind: "article", id: p.id }} anchorId={`comments-${p.id}`} locale={locale} loginHref={loginHref} signupHref={signupHref} postAuthorId={p.author?.id ?? null} labels={community} />
        </div>
      )}
      {canRemove && <RemovePostDialog open={asking} onClose={() => setAsking(false)} articleId={p.id} labels={community} onRemoved={() => setGone(true)} />}
    </article>
  );
}

/**
 * The blog's own list, Medium-style: no box, a hairline between stories; the writer and date small on
 * top, a bold title and two lines of the opening, the picture as a small square on the right, then the
 * reading time, likes, comments, a bookmark and the ⋯ menu.
 */
export function StoryCard({ p, locale, labels, community, loginHref, onHide }: { p: FeedPost; locale: Locale; labels: FeedCardLabels; community: CommunityLabels; loginHref: string; onHide?: (less: boolean, confirmed?: boolean) => void }) {
  const url = postHref(locale, p);
  const { user: viewer } = useAccount();
  const ownPost = !!viewer && viewer.id === p.author?.id;
  const [saved, setSaved] = useState(false);
  const self = useRef<HTMLElement>(null);
  const n = (v: number) => formatNumber(v, locale);
  const preview = p.excerpt || p.preview || "";
  const pic = p.images?.[0] ?? publicUrl(p.coverKey);
  const chars = (p.title?.length ?? 0) + Math.min(preview.length, 200);
  useEffect(() => {
    const el = self.current;
    if (!el) return;
    return track(el, {
      chars,
      onSeen: () => {
        feedSignal({ type: "impression", item: p.id }, { id: p.id, cat: p.categorySlug, author: p.author?.id ?? null });
        if (!ownPost) queueView({ type: "article", id: p.id });
      },
    });
  }, [p.id, chars, ownPost]);
  // How long the card stays in view, and taps on its links: what the feed learns from (lib/feed/signals.ts).
  useEffect(() => {
    const el = self.current;
    if (!el || ownPost) return;
    return watchCard(el, { id: p.id, cat: p.categorySlug, author: p.author?.id ?? null });
  }, [p.id, p.categorySlug, p.author?.id, ownPost]);

  const save = async () => {
    if (!viewer) return openLogin(loginHref);
    setSaved((v) => !v);
    const r = await bookmark(p.id).catch(() => ({ error: "network" }) as { error?: string; saved?: boolean });
    if (r.error === "unauthorized") return openLogin(loginHref);
    if (typeof r.saved !== "boolean") {
      setSaved((v) => !v);
      return toast(community.loadError);
    }
    setSaved(r.saved);
    if (r.saved) feedSignal({ type: "save", item: p.id }, { id: p.id, cat: p.categorySlug, author: p.author?.id ?? null });
    toast(r.saved ? community.saved : community.save);
  };

  return (
    <article ref={self} data-post={p.id} data-kind="blog" className="border-b border-border bg-card px-4 py-5 last:border-b-0 sm:px-5">
      <p className="flex min-w-0 items-center gap-2 text-[13px] text-muted-foreground">
        {p.author ? (
          <Link href={profileHref(locale, p.author)} className="flex min-w-0 items-center gap-2 text-foreground/85 hover:underline">
            <UserAvatar name={p.author.name} image={p.author.image} className="size-6 text-[10px]" />
            <span className="truncate">{p.author.name}</span>
          </Link>
        ) : (
          <span className="flex min-w-0 items-center gap-2 text-foreground/85">
            <AppMark className="size-6 rounded-md" alt="" />
            <span className="truncate">{labels.team}</span>
          </span>
        )}
        {p.publishedAt && (
          <>
            <span aria-hidden>·</span>
            <FeedTime date={p.publishedAt} locale={locale} />
          </>
        )}
      </p>
      <Link href={url} className="mt-2.5 flex gap-4">
        <div className="min-w-0 flex-1">
          <h2 lang={p.locale} className="line-clamp-3 text-[1.2rem] font-bold leading-snug sm:text-[1.35rem]">
            {p.title}
          </h2>
          {preview && (
            <p lang={p.locale} className="mt-1.5 line-clamp-2 text-[15px] leading-relaxed text-muted-foreground">
              {preview}
            </p>
          )}
        </div>
        {pic && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={pic} alt="" loading="lazy" decoding="async" className="mt-1 aspect-[4/3] w-24 shrink-0 rounded-md bg-muted object-cover sm:w-40" />
        )}
      </Link>
      <div className="mt-3 flex items-center gap-4 text-[13px] text-muted-foreground">
        <span>
          {n(p.readingMinutes)} {labels.minutes}
        </span>
        {p.reactions > 0 && (
          <span className="inline-flex items-center gap-1">
            <ActLike className="size-[18px]" strokeWidth={1.8} /> {n(p.reactions)}
          </span>
        )}
        {p.comments > 0 && (
          <Link href={`${url}#comments`} className="inline-flex items-center gap-1 hover:text-foreground">
            <ActComment className="size-[18px]" strokeWidth={1.8} /> {n(p.comments)}
          </Link>
        )}
        {p.categoryName && (
          <Link href={href(locale, `/${p.sectionSlug}/${p.categorySlug}`)} className="hidden truncate rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-foreground/80 hover:bg-foreground/10 sm:inline">
            {p.categoryName}
          </Link>
        )}
        <span className="ml-auto flex items-center">
          <button type="button" data-no-view onClick={() => void save()} aria-pressed={saved} aria-label={saved ? community.saved : community.save} className="grid size-9 place-items-center rounded-full hover:bg-foreground/[0.06] hover:text-foreground">
            <ActSave strokeWidth={1.8} className={cn("size-[18px]", saved && "fill-current text-foreground")} />
          </button>
          <CardMenu p={p} url={url} locale={locale} labels={labels} community={community} onHide={onHide} />
        </span>
      </div>
    </article>
  );
}
