"use client";

import { Bookmark, MessageCircle, Share2, ThumbsUp } from "lucide-react";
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
  /** Feed cards also show Save at the end of the bar. */
  save?: string;
  saved?: string;
};

/**
 * Facebook-style reactions under a post: a summary row (top reaction icons, "You and N others",
 * comment count) and a Like · Comment · Share bar. Hover (mouse) or long-press (touch) on Like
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
}: {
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
  const root = useRef<HTMLElement>(null);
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

  return (
    <section ref={root} id={onComment ? undefined : "reactions"} aria-label={labels.reactionsTitle} className="scroll-mt-24">
      {/* Feed cards skip the empty summary row, like social feeds. */}
      {!(onComment && total === 0 && comments === 0) && (
      <div className="flex min-h-11 items-center justify-between gap-3 text-sm text-muted-foreground">
        {total > 0 ? (
          <button
            type="button"
            onClick={() => setSheet(true)}
            aria-label={labels.whoReacted}
            className="flex min-w-0 items-center gap-2 rounded-full py-1 pr-1 hover:underline"
          >
            <ReactionStack kinds={top} size={20} />
            <span className="truncate">{mine ? (total > 1 ? labels.youAndOthers.replace("{n}", n(total - 1)) : labels.you) : n(total)}</span>
          </button>
        ) : (
          <span>{labels.firstReaction}</span>
        )}
        {comments > 0 && (
          <button type="button" onClick={goComment} className="shrink-0 hover:underline">
            {labels.commentCount.replace("{n}", n(comments))}
          </button>
        )}
      </div>
      )}

      <div className={cn("-mx-4 grid gap-1 border-t border-border px-4 pt-1 sm:mx-0 sm:px-0", onSave ? "grid-cols-[1fr_1fr_1fr_auto]" : "grid-cols-3", onComment && total === 0 && comments === 0 && "mt-2")}>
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
            className={cn(
              "flex h-11 w-full select-none items-center justify-center gap-2 rounded-xl text-sm font-semibold transition hover:bg-muted [-webkit-touch-callout:none]",
              mine ? REACTION_TEXT[mine] : "text-muted-foreground",
            )}
          >
            {mine ? <ReactionIcon type={mine} size={20} /> : <ThumbsUp className="size-[18px]" />}
            {mine ? labels.reactions[mine] : labels.reactions.like}
          </button>
        </div>
        <button
          type="button"
          onClick={goComment}
          className="flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-semibold text-muted-foreground transition hover:bg-muted"
        >
          <MessageCircle className="size-[18px]" /> {labels.commentAction}
        </button>
        <button
          type="button"
          onClick={share}
          className="flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-semibold text-muted-foreground transition hover:bg-muted"
        >
          <Share2 className="size-[18px]" /> {labels.shareAction}
        </button>
        {onSave && (
          <button
            type="button"
            onClick={() => void toggleSave()}
            aria-pressed={saved}
            aria-label={saved ? labels.saved : labels.save}
            title={saved ? labels.saved : labels.save}
            className={cn("flex h-11 min-w-11 items-center justify-center gap-2 rounded-xl px-2 text-sm font-semibold transition hover:bg-muted sm:px-3", saved ? "text-foreground" : "text-muted-foreground")}
          >
            <Bookmark className={cn("size-[18px]", saved && "fill-current")} />
            <span className="hidden sm:inline">{saved ? labels.saved : labels.save}</span>
          </button>
        )}
      </div>

      <ReactorsSheet
        open={sheet}
        onClose={() => setSheet(false)}
        url={`/api/reactions?target=article&id=${articleId}`}
        counts={counts}
        locale={locale}
        labels={labels}
      />
    </section>
  );
}
