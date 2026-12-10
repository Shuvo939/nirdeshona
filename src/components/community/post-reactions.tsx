"use client";

import { Bookmark, Eye, Forward, MessageCircle, ThumbsUp } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { useAccount } from "@/components/account/account-provider";

import { bookmark, react } from "@/app/actions/community";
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
};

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
}: {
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
      loadCommunity(articleId).then((d) => {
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
  }, [articleId, status, user, lazy]);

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
    const res = await react(articleId, target).catch(() => ({ error: "network" }) as const);
    busy.current = false;
    if (wanted.current !== target) return void flush();
    wanted.current = undefined;
    if ("summary" in res && res.summary) {
      setCounts(res.summary.counts);
      setMine(res.summary.mine);
      loadCommunity(articleId, true);
    } else if (res.error === "unauthorized") openLogin(loginHref);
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
    const res = await bookmark(articleId).catch(() => ({ error: "network" }) as { error?: string; saved?: boolean });
    if (res.error === "unauthorized") return openLogin(loginHref);
    if (typeof res.saved !== "boolean") {
      setSaved((v) => !v);
      return toast(labels.loadError);
    }
    setSaved(res.saved);
    toast(res.saved ? (labels.saved ?? "") : (labels.save ?? ""));
    if (res.saved) onSave?.();
    loadCommunity(articleId, true);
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

  const action = "flex h-10 shrink-0 select-none items-center gap-1.5 rounded-full px-2.5 text-[15px] font-semibold tabular-nums transition hover:bg-muted";

  return (
    <div ref={root} role="group" id={onComment ? undefined : "reactions"} aria-label={labels.reactionsTitle} className="scroll-mt-24">
      {/* One compact row, like social feeds: icons with their counts from the left edge, then views on the right. */}
      <div className="border-t border-border pt-1">
      <div className="-ml-2.5 flex min-h-11 items-center gap-0.5 sm:gap-1">
        <div ref={wrap} className="relative" onPointerEnter={openSoon} onPointerLeave={closeSoon}>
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
            className={cn(action, "[-webkit-touch-callout:none]", mine ? REACTION_TEXT[mine] : "text-muted-foreground")}
          >
            {mine ? <ReactionIcon type={mine} size={22} /> : <ThumbsUp className="size-[22px]" strokeWidth={1.8} />}
            {total > 0 && <span>{n(total)}</span>}
          </button>
        </div>
        <button type="button" onClick={goComment} aria-label={labels.commentAction} title={labels.commentAction} className={cn(action, "text-muted-foreground")}>
          <MessageCircle className="size-[22px]" strokeWidth={1.8} />
          {comments > 0 && <span>{n(comments)}</span>}
        </button>
        <button type="button" onClick={share} aria-label={labels.shareAction} title={labels.shareAction} className={cn(action, "text-muted-foreground")}>
          <Forward className="size-[22px]" strokeWidth={1.8} />
        </button>
        {(onSave || withSave) && (
          <button
            type="button"
            onClick={() => void toggleSave()}
            aria-pressed={saved}
            aria-label={saved ? labels.saved : labels.save}
            title={saved ? labels.saved : labels.save}
            className={cn(action, saved ? "text-foreground" : "text-muted-foreground")}
          >
            <Bookmark className={cn("size-[22px]", saved && "fill-current")} strokeWidth={1.8} />
          </button>
        )}

        <div className="ml-auto flex min-w-0 items-center gap-2 pl-2 text-[15px] font-semibold text-muted-foreground">
          {total > 0 && (
            <button type="button" onClick={() => setSheet(true)} aria-label={labels.whoReacted} title={labels.whoReacted} className="shrink-0 rounded-full p-0.5 transition hover:opacity-80">
              <ReactionStack kinds={top} size={20} />
            </button>
          )}
          {views !== undefined && (
            <span className="flex shrink-0 items-center gap-1.5 tabular-nums" title={`${n(views)} ${labels.views ?? ""}`.trim()}>
              <Eye className="size-[22px]" strokeWidth={1.8} aria-hidden />
              {compact(views, locale)}
              <span className="sr-only">{labels.views}</span>
            </span>
          )}
        </div>
      </div>
      </div>

      <ReactorsSheet
        open={sheet}
        onClose={() => setSheet(false)}
        url={`/api/reactions?target=article&id=${articleId}`}
        counts={counts}
        locale={locale}
        labels={labels}
      />
    </div>
  );
}
