"use client";

import { Bookmark, Eye, MessageCircle, Share2, ThumbsUp } from "@/components/icons";
import { useEffect, useRef, useState } from "react";

import { useAccount } from "@/components/account/account-provider";

import { bookmark, react } from "@/app/actions/community";
import { reactThread, threadCommunity, toggleThreadSave } from "@/app/actions/forum";
import { REACTIONS, REACTION_TEXT, topReactions, type Reaction } from "@/lib/community/reaction-kinds";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

import { loadCommunity } from "./community-data";
import { ReactionIcon, ReactionStack } from "./reaction-icon";
import { ReactorsSheet, type ReactorLabels } from "./reactors-sheet";
import { toast } from "./toast";
import { openLogin } from "@/components/auth/login-dialog";

type Counts = Record<Reaction, number>;

export type PostReactionLabels = ReactorLabels & {
  commentAction: string;
  shareAction: string;
  linkCopied: string;
  youAndOthers: string;
  you: string;
  commentCount: string;
  firstReaction: string;
  chooseReaction: string;
  whoReacted: string;
  /** Save button in the bar (feed cards and the post page). */
  save?: string;
  saved?: string;
  /** "views", for screen readers next to the view count. */
  views?: string;
  /** Said when someone reacts to their own question. */
  ownReact?: string;
};

/** One request per post for its live reactions, saved state and comment count (like loadCommunity). */
const threadMemo = new Map<string, Promise<{ total: number; reactions: { counts: Counts; mine: Reaction | null; saved: boolean } } | null>>();
function loadThread(id: string, fresh = false) {
  if (fresh) threadMemo.delete(id);
  let p = threadMemo.get(id);
  if (!p) {
    p = threadCommunity(id).catch(() => null);
    threadMemo.set(id, p);
  }
  return p;
}

/** 1.2K / ১.২K style for the view count; small numbers stay whole. */
function compact(v: number, locale: Locale): string {
  if (v < 1000) return formatNumber(v, locale);
  const s = new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en", { notation: "compact", maximumFractionDigits: 1 }).format(v);
  return s;
}

/**
 * Facebook-style reactions under a post: one row of icons with their counts — Like, Comment,
 * Share, Save — from the left edge, and the top reaction icons (who reacted) and views on the right. Hover (mouse) or long-press (touch) on Like
 * opens the picker; a tap likes or removes the reaction.
 */
export function PostReactions({
  articleId,
  initial,
  commentTotal,
  locale,
  loginHref,
  labels,
  onComment,
  onEngage,
  shareUrl,
  lazy,
  onSave,
  withSave,
  views,
  thread = false,
  bleed = false,
}: {
  /** The bar runs edge to edge on phones (its lines full width); the words keep the page's gutter. */
  bleed?: boolean;
  /** A community post or question (forum_votes) instead of a blog post: same bar, same reactions. */
  thread?: boolean;
  /** Show the Save button without a callback (server pages can't pass functions). */
  withSave?: boolean;
  /** View count, shown at the right end of the bar. */
  views?: number;
  /** Feed cards: a Save button at the right end of the bar; called after a post is saved. */
  onSave?: () => void;
  /** Feed cards: open the comments in place instead of scrolling to the page's thread. */
  onComment?: () => void;
  /** Called after the reader reacts (feed personalisation). */
  onEngage?: () => void;
  /** The post's address (feed cards share their post, not the page they sit on). */
  shareUrl?: string;
  /** Load live counts only once the bar comes near the screen (long feeds). */
  lazy?: boolean;
  articleId: string;
  initial: { counts: Counts; mine: Reaction | null };
  commentTotal: number;
  locale: Locale;
  loginHref: string;
  labels: PostReactionLabels;
}) {
  const { status, user } = useAccount();
  const [counts, setCounts] = useState<Counts>(initial.counts);
  const [mine, setMine] = useState<Reaction | null>(initial.mine);
  const [comments, setComments] = useState(commentTotal);
  const [picker, setPicker] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [saved, setSaved] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const hover = useRef<number | null>(null);
  const press = useRef<number | null>(null);
  const longPressed = useRef(false);
  // Latest choice wins: only the newest wanted state is sent, so fast taps never double count.
  const wanted = useRef<Reaction | null | undefined>(undefined);
  const busy = useRef(false);

  // The cached page carries public counts; the live numbers and the viewer's own reaction load here.
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (status !== "ready") return;
    let alive = true;
    const go = () =>
      (thread ? loadThread(articleId) : loadCommunity(articleId)).then((d) => {
        if (!alive || !d) return;
        setCounts(d.reactions.counts);
        setMine(d.reactions.mine);
        setComments(d.total);
        setSaved(d.reactions.saved);
      });
    const el = root.current;
    if (!lazy || !el) {
      void go();
      return () => {
        alive = false;
      };
    }
    const io = new IntersectionObserver((e) => {
      if (e.some((x) => x.isIntersecting)) {
        io.disconnect();
        void go();
      }
    }, { rootMargin: "400px 0px" });
    io.observe(el);
    return () => {
      alive = false;
      io.disconnect();
    };
  }, [articleId, status, user, lazy, thread]);

  // A comment posted below updates the count here.
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<{ id: string; total: number }>).detail;
      if (d.id === articleId) setComments(d.total);
    };
    window.addEventListener("nd:comment-count", on);
    return () => window.removeEventListener("nd:comment-count", on);
  }, [articleId]);

  useEffect(() => {
    if (!picker) return;
    const onDown = (e: PointerEvent) => !wrap.current?.contains(e.target as Node) && setPicker(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPicker(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [picker]);

  async function flush() {
    busy.current = true;
    const target = wanted.current ?? null;
    const res = await (thread ? reactThread(articleId, target) : react(articleId, target)).catch(() => ({ error: "network" }) as const);
    busy.current = false;
    if (wanted.current !== target) return void flush();
    wanted.current = undefined;
    if ("summary" in res && res.summary) {
      setCounts(res.summary.counts);
      setMine(res.summary.mine);
      if (thread) loadThread(articleId, true);
      else loadCommunity(articleId, true);
    } else if (res.error === "unauthorized") openLogin(loginHref);
    else if (res.error === "own") {
      setCounts(initial.counts);
      setMine(null);
      toast(labels.ownReact ?? labels.loadError);
    }
    else toast(labels.loadError);
  }

  function choose(next: Reaction | null) {
    setPicker(false);
    if (status === "ready" && !user) return openLogin(loginHref);
    setCounts((c) => {
      const u = { ...c };
      if (mine) u[mine] = Math.max(0, u[mine] - 1);
      if (next) u[next] += 1;
      return u;
    });
    setMine(next);
    if (next) onEngage?.();
    wanted.current = next;
    if (!busy.current) void flush();
  }

  const openSoon = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    if (hover.current) window.clearTimeout(hover.current);
    hover.current = window.setTimeout(() => setPicker(true), 350);
  };
  const closeSoon = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    if (hover.current) window.clearTimeout(hover.current);
    hover.current = window.setTimeout(() => setPicker(false), 300);
  };

  async function toggleSave() {
    if (status === "ready" && !user) return openLogin(loginHref);
    setSaved((v) => !v);
    const res = thread
      ? await toggleThreadSave(articleId, locale)
          .then((r) => ("error" in r ? { error: r.error } : { saved: !!r.value }))
          .catch(() => ({ error: "network" }) as { error?: string; saved?: boolean })
      : await bookmark(articleId).catch(() => ({ error: "network" }) as { error?: string; saved?: boolean });
    if (res.error === "unauthorized") return openLogin(loginHref);
    if (typeof res.saved !== "boolean") {
      setSaved((v) => !v);
      return toast(labels.loadError);
    }
    setSaved(res.saved);
    toast(res.saved ? (labels.saved ?? "") : (labels.save ?? ""));
    if (res.saved) onSave?.();
    if (thread) loadThread(articleId, true);
    else loadCommunity(articleId, true);
  }

  async function share() {
    const url = shareUrl ? new URL(shareUrl, window.location.origin).toString() : window.location.href.split("#")[0];
    try {
      if (navigator.share) await navigator.share({ url, title: shareUrl ? undefined : document.title });
      else {
        await navigator.clipboard.writeText(url);
        toast(labels.linkCopied);
      }
    } catch {
      /* the reader closed the share sheet */
    }
  }

  function goComment() {
    if (onComment) return onComment();
    const box = document.getElementById("comments");
    box?.scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(() => box?.querySelector<HTMLTextAreaElement>("textarea")?.focus({ preventScroll: true }), 450);
  }

  const total = REACTIONS.reduce((n, r) => n + counts[r], 0);
  const top = topReactions(counts);
  const n = (v: number) => formatNumber(v, locale);

  // Facebook-style, the same as the post cards (components/feed/thread-card.tsx): a summary line —
  // reactions on the left, comments and views on the right — then four labelled buttons.
  const btn = "flex h-10 flex-1 select-none items-center justify-center gap-1.5 rounded-xl text-[14px] font-semibold text-muted-foreground transition hover:bg-foreground/[0.05] sm:text-[15px]";
  const hasCounts = total > 0 || comments > 0 || (views ?? 0) > 0;

  return (
    <div ref={root} role="group" id={onComment ? undefined : "reactions"} aria-label={labels.reactionsTitle} className="scroll-mt-24">
      {hasCounts && (
        <div className={cn("flex items-center justify-between gap-3 py-2 text-[13px] text-muted-foreground", bleed && "px-4 sm:px-0")}>
          <span className="inline-flex items-center gap-1.5">
            {total > 0 && (
              <button type="button" onClick={() => setSheet(true)} aria-label={labels.whoReacted} title={labels.whoReacted} className="inline-flex items-center gap-1.5 hover:underline">
                <ReactionStack kinds={top} size={22} /> {n(total)}
              </button>
            )}
          </span>
          <span className="flex items-center gap-3">
            {comments > 0 && (
              <button type="button" onClick={goComment} className="hover:underline">
                {n(comments)} {labels.commentAction}
              </button>
            )}
            {views !== undefined && views > 0 && (
              <span className="inline-flex items-center gap-1" title={`${n(views)} ${labels.views ?? ""}`.trim()}>
                <Eye className="size-4" aria-hidden /> {compact(views, locale)}
                <span className="sr-only">{labels.views}</span>
              </span>
            )}
          </span>
        </div>
      )}
      <div className={cn("flex border-t border-border py-1", bleed && "px-2 sm:px-0")}>
        <div ref={wrap} className="relative flex-1" onPointerEnter={openSoon} onPointerLeave={closeSoon}>
          {picker && (
            <div
              role="menu"
              aria-label={labels.chooseReaction}
              className="animate-menu-in absolute bottom-full left-0 z-30 mb-2 flex gap-0.5 rounded-full border border-border bg-card p-1.5 shadow-float"
            >
              {REACTIONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  role="menuitem"
                  title={labels.reactions[r]}
                  aria-label={labels.reactions[r]}
                  onClick={() => choose(mine === r ? null : r)}
                  className={cn(
                    "grid size-10 place-items-center rounded-full transition duration-150 hover:-translate-y-1 hover:scale-125 focus-visible:-translate-y-1 focus-visible:scale-125 sm:size-11",
                    mine === r && "bg-muted",
                  )}
                >
                  <ReactionIcon type={r} size={34} />
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            aria-pressed={!!mine}
            aria-haspopup="menu"
            aria-label={mine ? labels.reactions[mine] : labels.reactions.like}
            title={mine ? labels.reactions[mine] : labels.reactions.like}
            onClick={() => {
              if (longPressed.current) {
                longPressed.current = false;
                return;
              }
              choose(mine ? null : "like");
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowUp") {
                e.preventDefault();
                setPicker(true);
              }
            }}
            onTouchStart={() => {
              longPressed.current = false;
              press.current = window.setTimeout(() => {
                longPressed.current = true;
                setPicker(true);
              }, 400);
            }}
            onTouchEnd={() => press.current && window.clearTimeout(press.current)}
            onTouchMove={() => press.current && window.clearTimeout(press.current)}
            onContextMenu={(e) => e.preventDefault()}
            className={cn(btn, "w-full [-webkit-touch-callout:none]", mine ? REACTION_TEXT[mine] : "text-muted-foreground")}
          >
            {mine ? <ReactionIcon type={mine} size={24} /> : <ThumbsUp className="size-6" strokeWidth={1.9} />}
            <span>{mine ? labels.reactions[mine] : labels.reactions.like}</span>
          </button>
        </div>
        <button type="button" onClick={goComment} className={btn}>
          <MessageCircle className="size-5" strokeWidth={1.9} /> {labels.commentAction}
        </button>
        <button type="button" onClick={share} className={btn}>
          <Share2 className="size-5" strokeWidth={1.9} /> {labels.shareAction}
        </button>
        {(onSave || withSave) && (
          <button type="button" onClick={() => void toggleSave()} aria-pressed={saved} aria-label={saved ? labels.saved : labels.save} className={cn(btn, saved && "text-foreground")}>
            <Bookmark className={cn("size-5", saved && "fill-current")} strokeWidth={1.9} /> <span className="hidden min-[400px]:inline">{saved ? labels.saved : labels.save}</span>
          </button>
        )}
      </div>

      <ReactorsSheet
        open={sheet}
        onClose={() => setSheet(false)}
        url={`/api/reactions?target=${thread ? "thread" : "article"}&id=${articleId}`}
        counts={counts}
        locale={locale}
        labels={labels}
      />
    </div>
  );
}
