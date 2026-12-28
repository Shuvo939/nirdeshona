"use client";

import { BadgeCheck, BookOpen, ChevronDown, Flag, Languages, Link2, Loader2, MessageCircle, MoreHorizontal, Pencil, SendHorizontal, ThumbsUp, Trash2 } from "@/components/icons";
import Link from "@/components/ui/link";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";

import { deleteComment, postComment, reactToComment, updateComment } from "@/app/actions/community";
import { useAccount, type Me } from "@/components/account/account-provider";
import { Overlay } from "@/components/ui/sheet";
import { UserAvatar } from "@/components/ui/user-avatar";
import type { CommentItem } from "@/lib/community/comments";
import { REACTIONS, REACTION_TEXT, type Reaction } from "@/lib/community/reaction-kinds";
import { formatDate, formatNumber, timeAgo, type Locale } from "@/lib/i18n/config";
import { useNow } from "@/lib/use-now";
import { profileHref } from "@/lib/profile/link";
import { cn } from "@/lib/utils";

import { ReactionIcon, ReactionStack } from "./reaction-icon";
import { ReactorsSheet, type ReactorLabels } from "./reactors-sheet";
import { toast } from "./toast";
import { openLogin } from "@/components/auth/login-dialog";
import { openReport } from "@/components/report/report-dialog";
import { TextHint } from "@/components/moderation/text-hint";

type Target = { kind: "article" | "lesson" | "thread" | "course" | "quote"; id: string };
/** Narrow a long thread down: words to look for, unanswered questions, or the reader's own. */
export type ThreadFilter = { q: string; only: "all" | "open" | "mine" };
type Sort = "relevant" | "newest" | "oldest";
type ReportReason = "spam" | "abuse" | "misinformation" | "personal_info" | "other";

export type ThreadLabels = ReactorLabels & {
  comments: string;
  noComments: string;
  noCommentsText: string;
  placeholder: string;
  replyPlaceholder: string;
  reply: string;
  cancel: string;
  edit: string;
  delete: string;
  hide: string;
  save2: string;
  edited: string;
  removed: string;
  you: string;
  rules: string;
  sortRelevant: string;
  sortNewest: string;
  sortOldest: string;
  sortBy: string;
  seeReplies: string;
  replyTo: string;
  authorBadge: string;
  posting: string;
  send: string;
  commentOptions: string;
  copyCommentLink: string;
  linkCopied: string;
  reportComment: string;
  reportTitle: string;
  reasons: Record<ReportReason, string>;
  reportNote: string;
  reportSend: string;
  reported: string;
  deleteTitle: string;
  deleteText: string;
  hideTitle: string;
  hideText: string;
  deletedToast: string;
  hiddenToast: string;
  translatedFrom: Record<"bn" | "en", string>;
  seeOriginal: string;
  seeTranslation: string;
  translating: string;
  translateFailed: string;
  translateLimit: string;
  viewMore: string;
  joinPrompt: string;
  signIn: string;
  createAccount: string;
  chooseReaction: string;
};

/*
 * Threads already read on this page visit (`keep`), so switching between "this lesson" and "whole
 * course" or reopening the popup asks the server nothing. A change in one forgets the others.
 */
const kept = new Map<string, { at: number; items: CommentItem[]; canTranslate: boolean }>();
const KEEP_MS = 5 * 60_000;
const KEPT_CHANGED = "nd:thread-changed";
/** The server drops its shared copy just after answering a change: a list read sooner could still be the old one. */
const SETTLE_MS = 900;
let changedAt = 0;

type Ctx = {
  /** In a course's list: where a question was asked (label and link), shown under its writer's name. */
  place?: (c: CommentItem) => { label: string; href: string; onOpen?: () => void } | null;
  locale: Locale;
  labels: ThreadLabels;
  viewer: Me | null;
  postAuthorId: string | null;
  now: number;
  highlight: string | null;
  canTranslate: boolean;
  translating: Set<string>;
  original: Set<string>;
  toggleOriginal: (id: string) => void;
  requestTranslation: (id: string) => void;
  onReply: (c: CommentItem) => void;
  /** The comment whose Reply button is now "Cancel" (its reply box is open). */
  replyingTo: string | null;
  onCancelReply: () => void;
  onReact: (c: CommentItem, r: Reaction | null) => void;
  onEdit: (c: CommentItem, text: string) => Promise<boolean>;
  onDelete: (c: CommentItem) => void;
  onReport: (c: CommentItem) => void;
  onReactors: (c: CommentItem) => void;
};

const isTouch = () => typeof window !== "undefined" && window.matchMedia("(hover: none) and (pointer: coarse)").matches;

/* ------------------------------------------------------------------ composer */

function Composer({
  viewer,
  placeholder,
  sendLabel,
  cancelLabel,
  initial = "",
  compact,
  autoFocus,
  onSubmit,
  onCancel,
  hideCancel,
}: {
  viewer: Me;
  placeholder: string;
  sendLabel: string;
  cancelLabel: string;
  initial?: string;
  compact?: boolean;
  autoFocus?: boolean;
  onSubmit: (text: string) => Promise<boolean>;
  onCancel?: () => void;
  /** Esc still cancels, but no Cancel link under the box (the Reply button turned into Cancel). */
  hideCancel?: boolean;
}) {
  const [text, setText] = useState(initial);
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLTextAreaElement>(null);

  // Grow with the text up to ~8 lines, then scroll.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 240)}px`;
  }, [text]);

  useEffect(() => {
    if (!autoFocus || !ref.current) return;
    const el = ref.current;
    el.focus({ preventScroll: true });
    el.setSelectionRange(el.value.length, el.value.length);
    el.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [autoFocus]);

  async function send() {
    const v = text.trim();
    if (v.length < 2 || busy) return;
    setBusy(true);
    const ok = await onSubmit(v);
    setBusy(false);
    if (ok) setText("");
  }

  return (
    <div className="flex items-start gap-2.5">
      <UserAvatar name={viewer.name} image={viewer.image} className={compact ? "size-8 text-sm" : "size-10"} />
      <div className="min-w-0 flex-1">
        <div className="flex items-end gap-1 rounded-3xl border border-border bg-muted/60 py-1 pl-4 pr-1 transition focus-within:border-primary/50 focus-within:bg-card focus-within:ring-4 focus-within:ring-primary/10">
          <textarea
            ref={ref}
            rows={1}
            value={text}
            maxLength={2000}
            placeholder={placeholder}
            aria-label={placeholder}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              // Enter sends on a keyboard computer; on phones Enter is a new line.
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && !isTouch()) {
                e.preventDefault();
                void send();
              }
              if (e.key === "Escape" && onCancel) onCancel();
            }}
            className="max-h-60 min-h-10 flex-1 resize-none bg-transparent py-2 text-[15px] leading-6 outline-none placeholder:text-muted-foreground"
          />
          <button
            type="button"
            onClick={send}
            disabled={busy || text.trim().length < 2}
            aria-label={sendLabel}
            className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition enabled:hover:brightness-110 disabled:bg-transparent disabled:text-muted-foreground"
          >
            {busy ? <Loader2 className="size-[18px] animate-spin" /> : <SendHorizontal className="size-[18px]" />}
          </button>
        </div>
        <TextHint text={text} surface="comment" className="mt-2" />
        {onCancel && !hideCancel && (
          <button type="button" onClick={onCancel} className="ml-4 mt-1 text-xs font-semibold text-muted-foreground hover:text-foreground">
            {cancelLabel}
          </button>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ body text */

/** Links URLs; everything else stays plain text (no HTML from comments ever reaches the page). */
function RichText({ text }: { text: string }) {
  const parts = text.split(/(https?:\/\/[^\s<]+[^\s<.,;:!?)"'\]])/g);
  return (
    <>
      {parts.map((p, i) =>
        i % 2 ? (
          <a key={i} href={p} target="_blank" rel="nofollow ugc noopener" className="break-all font-medium text-primary underline underline-offset-2">
            {p.replace(/^https?:\/\//, "")}
          </a>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        ),
      )}
    </>
  );
}

/* ------------------------------------------------------------------ react button */

function ReactButton({ c, ctx }: { c: CommentItem; ctx: Ctx }) {
  const [open, setOpen] = useState(false);
  const hover = useRef<number | null>(null);
  const press = useRef<number | null>(null);
  const long = useRef(false);
  const wrap = useRef<HTMLSpanElement>(null);
  const mine = c.reactions.mine;
  const L = ctx.labels;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const openSoon = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    if (hover.current) window.clearTimeout(hover.current);
    hover.current = window.setTimeout(() => setOpen(true), 450);
  };
  const closeSoon = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    if (hover.current) window.clearTimeout(hover.current);
    hover.current = window.setTimeout(() => setOpen(false), 300);
  };

  return (
    <span ref={wrap} className="relative" onPointerEnter={openSoon} onPointerLeave={closeSoon}>
      {open && (
        <span role="menu" aria-label={L.chooseReaction} className="animate-menu-in absolute bottom-full left-[-6px] z-30 mb-1.5 flex gap-0.5 rounded-full border border-border bg-card p-1 shadow-float">
          {REACTIONS.map((r) => (
            <button
              key={r}
              type="button"
              role="menuitem"
              title={L.reactions[r]}
              aria-label={L.reactions[r]}
              onClick={() => {
                setOpen(false);
                ctx.onReact(c, mine === r ? null : r);
              }}
              className={cn("grid size-10 place-items-center rounded-full transition duration-150 hover:-translate-y-1 hover:scale-125", mine === r && "bg-muted")}
            >
              <ReactionIcon type={r} size={30} />
            </button>
          ))}
        </span>
      )}
      <button
        type="button"
        aria-pressed={!!mine}
        aria-haspopup="menu"
        onClick={() => {
          if (long.current) {
            long.current = false;
            return;
          }
          ctx.onReact(c, mine ? null : "like");
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowUp") {
            e.preventDefault();
            setOpen(true);
          }
        }}
        onTouchStart={() => {
          long.current = false;
          press.current = window.setTimeout(() => {
            long.current = true;
            setOpen(true);
          }, 400);
        }}
        onTouchEnd={() => press.current && window.clearTimeout(press.current)}
        onTouchMove={() => press.current && window.clearTimeout(press.current)}
        onContextMenu={(e) => e.preventDefault()}
        className={cn(
          "inline-flex h-8 select-none items-center gap-1.5 rounded-full px-2.5 text-[13px] font-semibold transition hover:bg-muted [-webkit-touch-callout:none]",
          mine ? REACTION_TEXT[mine] : "text-muted-foreground",
        )}
      >
        {mine ? <ReactionIcon type={mine} size={16} /> : <ThumbsUp className="size-4" />}
        {mine ? L.reactions[mine] : L.reactions.like}
      </button>
    </span>
  );
}

/* ------------------------------------------------------------------ one comment */

function Row({ c, ctx, isReply }: { c: CommentItem; ctx: Ctx; isReply: boolean }) {
  const L = ctx.labels;
  const [menu, setMenu] = useState(false);
  // Opens upward when there is no room below (last comment near the bottom of the screen).
  const [menuUp, setMenuUp] = useState(false);
  const [editing, setEditing] = useState(false);
  const menuRef = useRef<HTMLSpanElement>(null);
  const pending = c.id.startsWith("temp-");
  const mine = ctx.viewer?.id === c.author.id;
  const staff = !!ctx.viewer?.staff;
  const removed = c.status !== "visible";

  useEffect(() => {
    if (!menu) return;
    const onDown = (e: PointerEvent) => !menuRef.current?.contains(e.target as Node) && setMenu(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menu]);

  if (editing && ctx.viewer) {
    return (
      <Composer
        viewer={ctx.viewer}
        compact={isReply}
        autoFocus
        initial={c.body}
        placeholder={L.edit}
        sendLabel={L.save2}
        cancelLabel={L.cancel}
        onCancel={() => setEditing(false)}
        onSubmit={async (t) => {
          const ok = await ctx.onEdit(c, t);
          if (ok) setEditing(false);
          return ok;
        }}
      />
    );
  }

  const foreign = !removed && c.locale !== ctx.locale;
  // Comments stay in their own language until the reader asks for a translation.
  const showOriginal = !ctx.original.has(c.id) || !c.translation;
  const place = ctx.place?.(c) ?? null;
  const text = foreign && !showOriginal ? c.translation! : c.body;
  const when = new Date(c.createdAt);
  const item = "flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm transition hover:bg-muted";

  return (
    <div
      id={`comment-${c.id}`}
      className={cn(
        "flex scroll-mt-28 gap-2.5 rounded-2xl transition-colors duration-700",
        pending && "opacity-60",
        ctx.highlight === c.id && "-mx-2 bg-accent-soft px-2 py-1.5 ring-1 ring-accent/40",
      )}
    >
      {removed ? (
        <UserAvatar name={c.author.name} image={c.author.image} className={isReply ? "size-8 text-sm" : "size-10"} />
      ) : (
        <Link href={profileHref(ctx.locale, c.author)} className="shrink-0 self-start" aria-label={c.author.name}>
          <UserAvatar name={c.author.name} image={c.author.image} className={isReply ? "size-8 text-sm" : "size-10"} />
        </Link>
      )}
      <div className="min-w-0 flex-1">
        <div className="rounded-2xl bg-muted/70 px-3.5 py-2.5">
          <div className="flex items-start gap-2">
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5 gap-y-0.5">
              {removed ? (
                <span className="truncate text-sm font-semibold leading-5">—</span>
              ) : (
                <Link href={profileHref(ctx.locale, c.author)} className="truncate text-sm font-semibold leading-5 hover:underline">
                  {c.author.name}
                </Link>
              )}
              {!removed && c.author.id === ctx.postAuthorId && (
                <span className="rounded-md bg-accent-soft px-1.5 py-px text-[11px] font-semibold text-warning">{L.authorBadge}</span>
              )}
              {!removed && c.author.role !== "student" && c.author.id !== ctx.postAuthorId && (
                <span className="inline-flex items-center gap-0.5 rounded-md bg-secondary px-1.5 py-px text-[11px] font-semibold text-primary">
                  <BadgeCheck className="size-3" /> {L.staff}
                </span>
              )}
            </div>
            <a
              href={`#comment-${c.id}`}
              className="shrink-0 text-xs leading-5 text-muted-foreground hover:underline"
              title={when.toLocaleString(ctx.locale === "bn" ? "bn-BD" : "en-GB")}
              suppressHydrationWarning
            >
              {pending ? L.posting : ctx.now ? timeAgo(when, ctx.locale, ctx.now) : formatDate(when, ctx.locale)}
              {c.editedAt && !pending && <span className="ml-1">· {L.edited}</span>}
            </a>
            {!pending && !removed && (
              <span ref={menuRef} className="relative -my-1 -mr-1.5 shrink-0">
                <button
                  type="button"
                  aria-label={L.commentOptions}
                  aria-haspopup="menu"
                  aria-expanded={menu}
                  onClick={(e) => {
                    setMenuUp(window.innerHeight - e.currentTarget.getBoundingClientRect().bottom < 240);
                    setMenu((v) => !v);
                  }}
                  className="grid size-7 place-items-center rounded-full text-muted-foreground transition hover:bg-card hover:text-foreground"
                >
                  <MoreHorizontal className="size-4" />
                </button>
                {menu && (
                  <span role="menu" className={cn("animate-menu-in absolute right-0 z-30 block w-52 rounded-2xl border border-border bg-card p-1.5 shadow-float", menuUp ? "bottom-full mb-1" : "top-full mt-1")}>
                    <button
                      type="button"
                      role="menuitem"
                      className={item}
                      onClick={() => {
                        setMenu(false);
                        const page = place ? new URL(place.href, window.location.origin).toString() : window.location.href.split("#")[0];
                        void navigator.clipboard?.writeText(`${page}#comment-${c.id}`).then(() => toast(L.linkCopied));
                      }}
                    >
                      <Link2 className="size-4 text-muted-foreground" /> {L.copyCommentLink}
                    </button>
                    {mine && (
                      <button type="button" role="menuitem" className={item} onClick={() => (setMenu(false), setEditing(true))}>
                        <Pencil className="size-4 text-muted-foreground" /> {L.edit}
                      </button>
                    )}
                    {(mine || staff) && (
                      <button type="button" role="menuitem" className={cn(item, "text-danger hover:bg-danger-soft")} onClick={() => (setMenu(false), ctx.onDelete(c))}>
                        <Trash2 className="size-4" /> {mine ? L.delete : L.hide}
                      </button>
                    )}
                    {!mine && (
                      <button type="button" role="menuitem" className={item} onClick={() => (setMenu(false), ctx.onReport(c))}>
                        <Flag className="size-4 text-muted-foreground" /> {L.reportComment}
                      </button>
                    )}
                  </span>
                )}
              </span>
            )}
          </div>
          {place && !isReply && !removed && (
            <Link href={place.href} onClick={place.onOpen} className="mt-1 inline-flex max-w-full items-center gap-1 rounded-full bg-card px-2 py-0.5 text-xs font-semibold text-muted-foreground transition hover:text-foreground">
              <BookOpen className="size-3.5 shrink-0" /> <span className="truncate">{place.label}</span>
            </Link>
          )}
          {removed ? (
            <p className="mt-0.5 text-sm italic text-muted-foreground">{L.removed}</p>
          ) : (
            <p className="mt-0.5 whitespace-pre-wrap break-words text-[15px] leading-relaxed" lang={foreign && !showOriginal ? ctx.locale : c.locale}>
              {c.mention && (
                <>
                  {c.mention.id ? (
                    <Link href={profileHref(ctx.locale, c.mention)} className="font-semibold text-primary hover:underline">
                      @{c.mention.name}
                    </Link>
                  ) : (
                    <span className="font-semibold text-primary">@{c.mention.name}</span>
                  )}{" "}
                </>
              )}
              <RichText text={text} />
            </p>
          )}
          {foreign && (
            <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
              <Languages className="size-3.5" />
              {c.translation && !showOriginal ? (
                <>
                  {!showOriginal && <span>{L.translatedFrom[c.locale === "en" ? "en" : "bn"]} ·</span>}
                  <button type="button" onClick={() => ctx.toggleOriginal(c.id)} className="font-semibold hover:text-foreground hover:underline">
                    {showOriginal ? L.seeTranslation : L.seeOriginal}
                  </button>
                </>
              ) : ctx.translating.has(c.id) ? (
                <span>{L.translating}</span>
              ) : c.translation || ctx.canTranslate ? (
                <button type="button" onClick={() => (c.translation ? ctx.toggleOriginal(c.id) : ctx.requestTranslation(c.id))} className="font-semibold hover:text-foreground hover:underline">
                  {L.seeTranslation}
                </button>
              ) : null}
            </p>
          )}
        </div>

        {!pending && !removed && (
          <div className="-ml-1 mt-0.5 flex items-center gap-0.5">
            <ReactButton c={c} ctx={ctx} />
            <button
              type="button"
              onClick={() => (ctx.replyingTo === c.id ? ctx.onCancelReply() : ctx.onReply(c))}
              className={cn(
                "inline-flex h-8 items-center rounded-full px-2.5 text-[13px] font-semibold transition hover:bg-muted",
                ctx.replyingTo === c.id ? "text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {ctx.replyingTo === c.id ? L.cancel : L.reply}
            </button>
            <span className="flex-1" />
            {c.reactions.total > 0 && (
              <button
                type="button"
                onClick={() => ctx.onReactors(c)}
                aria-label={`${L.reactionsTitle}: ${formatNumber(c.reactions.total, ctx.locale)}`}
                className="inline-flex h-8 items-center gap-1.5 rounded-full px-1.5 text-[13px] font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"
              >
                {c.reactions.total > 1 && <span className="tabular-nums">{formatNumber(c.reactions.total, ctx.locale)}</span>}
                <ReactionStack kinds={c.reactions.top} size={20} />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ thread */

/**
 * Facebook-style comments for an article or a lesson's Q&A: pill composer, two-level replies
 * with @mentions, reactions with a who-reacted sheet, edit/delete/report, deep links
 * (#comment-<id>), and comments in the other language shown translated with "See original".
 */
export function CommentThread({
  target,
  locale,
  loginHref,
  signupHref,
  postAuthorId,
  labels,
  title,
  placeholder,
  empty,
  anchorId = "comments",
  keep = false,
  filter,
  noMatch,
  place,
}: {
  /** Keep the loaded thread for this visit (popups that open and close). */
  keep?: boolean;
  filter?: ThreadFilter;
  /** Shown when the filter leaves nothing. */
  noMatch?: string;
  place?: Ctx["place"];
  /** Element id of the thread (several threads on one page, e.g. the blog feed, need their own). */
  anchorId?: string;
  target: Target;
  locale: Locale;
  loginHref: string;
  signupHref: string;
  postAuthorId: string | null;
  labels: ThreadLabels;
  title?: string;
  placeholder?: string;
  empty?: string;
}) {
  const { status, user } = useAccount();
  const now = useNow();
  const box = useRef<HTMLElement>(null);
  const [items, setItems] = useState<CommentItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [canTranslate, setCanTranslate] = useState(false);
  const [sort, setSort] = useState<Sort>("relevant");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [visibleRoots, setVisibleRoots] = useState(10);
  const [replyTo, setReplyTo] = useState<{ rootId: string; targetId: string; name: string | null; key: number } | null>(null);
  const [highlight, setHighlight] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<CommentItem | null>(null);
  const [reactors, setReactors] = useState<CommentItem | null>(null);
  const [original, setOriginal] = useState<Set<string>>(new Set());
  const [translating, setTranslating] = useState<Set<string>>(new Set());
  const viewer = user;
  const L = labels;

  const cacheKey = keep ? `${target.kind}:${target.id}:${locale}:${user?.id ?? ""}` : null;
  /** Something changed here: other kept copies (the same question in the course's list) are out of date. */
  const forgetOthers = () => {
    if (!cacheKey) return;
    for (const k of kept.keys()) if (k !== cacheKey) kept.delete(k);
    changedAt = Date.now();
    window.dispatchEvent(new CustomEvent(KEPT_CHANGED, { detail: cacheKey }));
  };
  useEffect(() => {
    if (!cacheKey || !items) return;
    kept.set(cacheKey, { at: kept.get(cacheKey)?.at ?? Date.now(), items: items.filter((c) => !c.id.startsWith("temp-")), canTranslate });
  }, [cacheKey, items, canTranslate]);

  const load = useCallback(async () => {
    const k = cacheKey ? kept.get(cacheKey) : undefined;
    if (k && Date.now() - k.at < KEEP_MS) {
      setItems(k.items);
      setCanTranslate(k.canTranslate);
      return;
    }
    if (cacheKey) {
      kept.delete(cacheKey);
      const wait = changedAt + SETTLE_MS - Date.now();
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    }
    try {
      const r = await fetch(`/api/comments?target=${target.kind}&id=${target.id}&lang=${locale}`, { cache: "no-store" });
      if (!r.ok) throw new Error(String(r.status));
      const d = (await r.json()) as { items: CommentItem[]; canTranslate: boolean };
      // One being sent while the list was on its way stays on screen.
      setItems((prev) => [...d.items, ...(prev ?? []).filter((c) => c.id.startsWith("temp-"))]);
      setCanTranslate(d.canTranslate);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [target.kind, target.id, locale, cacheKey]);

  // Load when the thread comes near the screen (or straight away for a #comment- link), and
  // again when the account changes so the viewer's own reactions show.
  useEffect(() => {
    if (status !== "ready") return;
    const el = box.current;
    if (!el) return;
    if (/^#comment-/.test(window.location.hash)) {
      // A deep link needs the thread now; this fetch only sets state after it resolves.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      void load();
      return;
    }
    const io = new IntersectionObserver(
      (e) => {
        if (e.some((x) => x.isIntersecting)) {
          io.disconnect();
          void load();
        }
      },
      { rootMargin: "800px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [status, user?.id, load]);

  // A question sent from "this lesson" can finish after the reader switched to the course's list.
  useEffect(() => {
    if (!cacheKey) return;
    const on = (e: Event) => (e as CustomEvent<string>).detail !== cacheKey && void load();
    window.addEventListener(KEPT_CHANGED, on);
    return () => window.removeEventListener(KEPT_CHANGED, on);
  }, [cacheKey, load]);

  // "See translation": translate this one comment on demand (stored once, free for later readers).
  const requestTranslation = useCallback(
    async (id: string) => {
      setTranslating((s) => new Set(s).add(id));
      const res = await fetch("/api/comments/translate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ids: [id], to: locale }) })
        .then((r) => r.json() as Promise<{ translations: Record<string, string>; limited?: boolean }>)
        .catch(() => ({ translations: {} as Record<string, string>, limited: false }));
      setTranslating((s) => {
        const n = new Set(s);
        n.delete(id);
        return n;
      });
      const text = res.translations?.[id];
      if (text) {
        setItems((prev) => prev && prev.map((c) => (c.id === id ? { ...c, translation: text } : c)));
        setOriginal((s) => new Set(s).add(id));
      } else toast(res.limited ? L.translateLimit : L.translateFailed);
    },
    [locale, L.translateFailed, L.translateLimit],
  );

  // Deep links: #comment-<id> opens its thread, scrolls to it and highlights it for a moment.
  useEffect(() => {
    if (!items) return;
    const go = () => {
      const m = window.location.hash.match(/^#(?:comment|c)-([0-9a-f-]{36})$/);
      const t = m && items.find((c) => c.id === m[1]);
      if (!t) return;
      if (t.parentId) setExpanded((e) => ({ ...e, [t.parentId!]: true }));
      setVisibleRoots(1000);
      setHighlight(t.id);
      window.setTimeout(() => document.getElementById(`comment-${t.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 80);
      window.setTimeout(() => setHighlight(null), 2600);
    };
    go();
    window.addEventListener("hashchange", go);
    return () => window.removeEventListener("hashchange", go);
    // Only on first load and on later hash changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items === null]);

  const { roots: allRoots, replies } = useMemo(() => {
    const replies: Record<string, CommentItem[]> = {};
    const roots: CommentItem[] = [];
    for (const c of items ?? []) {
      if (c.parentId) (replies[c.parentId] ??= []).push(c);
      else roots.push(c);
    }
    const score = (c: CommentItem) => c.reactions.total * 2 + (replies[c.id]?.length ?? 0) * 3 + (c.author.id === postAuthorId ? 1 : 0);
    roots.sort((a, b) => {
      const ta = a.id.startsWith("temp-") ? 1 : 0;
      const tb = b.id.startsWith("temp-") ? 1 : 0;
      if (ta !== tb) return tb - ta;
      if (sort === "oldest") return +new Date(a.createdAt) - +new Date(b.createdAt);
      if (sort === "newest") return +new Date(b.createdAt) - +new Date(a.createdAt);
      return score(b) - score(a) || +new Date(b.createdAt) - +new Date(a.createdAt);
    });
    return { roots, replies };
  }, [items, sort, postAuthorId]);
  const words = filter?.q.trim().toLowerCase() ?? "";
  const only = filter?.only ?? "all";
  const roots = !words && only === "all" ? allRoots : allRoots.filter((c) => {
    const thread = [c, ...(replies[c.id] ?? [])];
    if (only === "open" && thread.some((x) => x.author.id !== c.author.id)) return false;
    if (only === "mine" && !thread.some((x) => x.author.id === viewer?.id)) return false;
    return !words || thread.some((x) => x.body.toLowerCase().includes(words) || x.author.name.toLowerCase().includes(words)) || !!c.lesson?.title.toLowerCase().includes(words);
  });

  const total = (items ?? []).filter((c) => c.status === "visible" && !c.id.startsWith("temp-")).length;

  useEffect(() => {
    if (items && target.kind === "article") window.dispatchEvent(new CustomEvent("nd:comment-count", { detail: { id: target.id, total } }));
  }, [items, total, target.kind, target.id]);

  function needLogin() {
    openLogin(loginHref);
  }

  async function submit(text: string, parentId: string | null, rootId: string | null, mentionName: string | null) {
    if (!viewer) return needLogin(), false;
    const tempId = `temp-${crypto.randomUUID()}`;
    const optimistic: CommentItem = {
      id: tempId,
      parentId: rootId,
      body: text,
      status: "visible",
      locale,
      createdAt: new Date().toISOString(),
      editedAt: null,
      author: { id: viewer.id, name: viewer.name, image: viewer.image, role: viewer.role, username: viewer.username ?? null },
      mention: mentionName ? { id: "", name: mentionName, username: null } : null,
      reactions: { total: 0, top: [], mine: null },
      translation: null,
    };
    setItems((prev) => [...(prev ?? []), optimistic]);
    if (rootId) setExpanded((e) => ({ ...e, [rootId]: true }));
    const res = await postComment(target, text, parentId, locale).catch(() => ({ error: L.loadError }));
    if (!("ok" in res) || !res.ok) {
      setItems((prev) => (prev ?? []).filter((c) => c.id !== tempId));
      const err = "error" in res ? res.error : L.loadError;
      if (err === "unauthorized") needLogin();
      else toast(err);
      return false;
    }
    forgetOthers();
    // A list that arrived meanwhile may already hold it: keep one copy.
    setItems((prev) => (prev ?? []).filter((c) => c.id !== res.comment.id).map((c) => (c.id === tempId ? res.comment : c)));
    return true;
  }

  // Latest choice wins per comment; the server sets exactly that state.
  const wanted = useRef<Record<string, Reaction | null>>({});
  const busy = useRef<Set<string>>(new Set());
  async function flush(id: string) {
    busy.current.add(id);
    const want = wanted.current[id];
    const res = await reactToComment(id, want).catch(() => ({ error: L.loadError }));
    busy.current.delete(id);
    if (wanted.current[id] !== want) return void flush(id);
    if ("ok" in res && res.ok) {
      forgetOthers();
      setItems((prev) => prev && prev.map((c) => (c.id === id ? { ...c, reactions: { total: res.total, top: res.top, mine: res.mine } } : c)));
    } else if ("error" in res) {
      if (res.error === "unauthorized") needLogin();
      else toast(L.loadError);
    }
  }

  const ctx: Ctx = {
    place,
    locale,
    labels,
    viewer,
    postAuthorId,
    now,
    highlight,
    canTranslate,
    translating,
    original,
    requestTranslation: (id) => void requestTranslation(id),
    toggleOriginal: (id) =>
      setOriginal((s) => {
        const n = new Set(s);
        if (n.has(id)) n.delete(id);
        else n.add(id);
        return n;
      }),
    replyingTo: replyTo?.targetId ?? null,
    onCancelReply: () => setReplyTo(null),
    onReply: (c) => {
      if (!viewer) return needLogin();
      const rootId = c.parentId ?? c.id;
      setExpanded((e) => ({ ...e, [rootId]: true }));
      setReplyTo({ rootId, targetId: c.id, name: c.author.id !== viewer.id ? c.author.name : null, key: Date.now() });
    },
    onReact: (c, next) => {
      if (!viewer) return needLogin();
      setItems((prev) =>
        prev &&
        prev.map((x) => {
          if (x.id !== c.id) return x;
          const had = x.reactions.mine;
          const count = Math.max(0, x.reactions.total + (next && !had ? 1 : !next && had ? -1 : 0));
          let top = x.reactions.top.filter((r) => r !== had || count > 1);
          if (next && !top.includes(next)) top = [next, ...top].slice(0, 3);
          return { ...x, reactions: { total: count, top: count ? top : [], mine: next } };
        }),
      );
      wanted.current[c.id] = next;
      if (!busy.current.has(c.id)) void flush(c.id);
    },
    onEdit: async (c, text) => {
      const res = await updateComment(c.id, text, locale).catch(() => ({ error: L.loadError }));
      if (!("ok" in res) || !res.ok) {
        toast("error" in res ? res.error : L.loadError);
        return false;
      }
      forgetOthers();
      setItems((prev) => prev && prev.map((x) => (x.id === c.id ? { ...x, body: text, editedAt: res.editedAt, locale, translation: null } : x)));
      return true;
    },
    onDelete: (c) => setConfirm(c),
    onReport: (c) => (viewer ? openReport({ type: "comment", id: c.id }) : needLogin()),
    onReactors: (c) => setReactors(c),
  };

  function remove(c: CommentItem) {
    const snapshot = items;
    const mine = viewer?.id === c.author.id;
    setItems((prev) => (prev ?? []).filter((x) => x.id !== c.id && x.parentId !== c.id));
    deleteComment(c.id)
      .catch(() => ({ error: L.loadError }))
      .then((res) => {
        if (res && "error" in res && res.error) {
          setItems(snapshot);
          toast(res.error === "forbidden" ? L.loadError : res.error);
        } else {
          forgetOthers();
          toast(mine ? L.deletedToast : L.hiddenToast);
        }
      });
  }

  const n = (v: number) => formatNumber(v, locale);

  return (
    <section ref={box} id={anchorId} className="scroll-mt-24" aria-labelledby={`${anchorId}-title`}>
      <div className={cn("flex items-center justify-between gap-3", (title || roots.length > 1) && "mb-3")}>
        {title ? (
          <h2 id={`${anchorId}-title`} className="flex items-center gap-2 font-display text-xl">
            <MessageCircle className="size-5" /> {title}
            {total > 0 && <span className="rounded-full bg-muted px-2.5 py-0.5 font-sans text-sm font-semibold">{n(total)}</span>}
          </h2>
        ) : (
          <h2 id={`${anchorId}-title`} className="sr-only">
            {L.comments}
          </h2>
        )}
        {roots.length > 1 && (
          <label className="relative flex items-center">
            <span className="sr-only">{L.sortBy}</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              className="h-9 cursor-pointer appearance-none rounded-full bg-transparent pl-3 pr-8 text-sm font-semibold outline-none hover:bg-muted"
            >
              <option value="relevant">{L.sortRelevant}</option>
              <option value="newest">{L.sortNewest}</option>
              <option value="oldest">{L.sortOldest}</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-2.5 size-4" />
          </label>
        )}
      </div>

      {status === "ready" && viewer ? (
        <>
          <Composer viewer={viewer} placeholder={placeholder ?? L.placeholder} sendLabel={L.send} cancelLabel={L.cancel} onSubmit={(t) => submit(t, null, null, null)} />
        </>
      ) : status === "ready" ? (
        <div className="flex flex-col items-start gap-3 rounded-2xl border border-border bg-muted/50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">{L.joinPrompt}</p>
          <div className="flex gap-2">
            <Link href={loginHref} className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:brightness-110">
              {L.signIn}
            </Link>
            <Link href={signupHref} className="rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold">
              {L.createAccount}
            </Link>
          </div>
        </div>
      ) : (
        <div className="h-12 animate-pulse rounded-full bg-muted" />
      )}

      {failed ? (
        <p className="mt-8 text-center text-sm text-muted-foreground">
          {L.loadError}{" "}
          <button type="button" onClick={() => void load()} className="font-semibold text-primary underline">
            ↻
          </button>
        </p>
      ) : !items ? (
        <ul className="mt-6 flex flex-col gap-5" aria-hidden>
          {[0, 1].map((i) => (
            <li key={i} className="flex gap-2.5">
              <span className="size-10 animate-pulse rounded-full bg-muted" />
              <span className="h-16 flex-1 animate-pulse rounded-2xl bg-muted" />
            </li>
          ))}
        </ul>
      ) : roots.length === 0 && allRoots.length > 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-border px-5 py-6 text-center text-sm text-muted-foreground">{noMatch ?? "—"}</p>
      ) : roots.length === 0 ? (
        <div className="mt-6 flex flex-col items-center rounded-2xl border border-dashed border-border px-5 py-8 text-center">
          <span className="relative grid size-14 place-items-center rounded-full bg-muted text-muted-foreground">
            <MessageCircle className="size-6" />
            <span className="absolute -right-1 -top-1 size-3 rounded-full border-2 border-background bg-accent" />
          </span>
          <p className="mt-3 font-semibold">{empty ?? L.noComments}</p>
          {!empty && <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted-foreground">{L.noCommentsText}</p>}
        </div>
      ) : (
        <ul className="mt-6 flex flex-col gap-5">
          {roots.slice(0, visibleRoots).map((root) => {
            const thread = replies[root.id] ?? [];
            const open = !!expanded[root.id];
            return (
              <li key={root.id}>
                <Row c={root} ctx={ctx} isReply={false} />
                {(thread.length > 0 || replyTo?.rootId === root.id) && (
                  <div className="ml-5 mt-2 flex flex-col gap-3 border-l-2 border-border pl-3 sm:ml-5 sm:pl-5">
                    {!open && (
                      <button
                        type="button"
                        onClick={() => setExpanded((e) => ({ ...e, [root.id]: true }))}
                        className="w-fit text-left text-[13px] font-semibold text-muted-foreground hover:text-foreground hover:underline"
                      >
                        {L.seeReplies.replace("{n}", n(thread.length))}
                      </button>
                    )}
                    {open && thread.map((r) => <Row key={r.id} c={r} ctx={ctx} isReply />)}
                    {viewer && replyTo?.rootId === root.id && (
                      <Composer
                        key={replyTo.key}
                        viewer={viewer}
                        compact
                        autoFocus
                        placeholder={replyTo.name ? L.replyTo.replace("{name}", replyTo.name) : L.replyPlaceholder}
                        sendLabel={L.send}
                        cancelLabel={L.cancel}
                        hideCancel
                        onCancel={() => setReplyTo(null)}
                        onSubmit={async (t) => {
                          const ok = await submit(t, replyTo.targetId, root.id, replyTo.name);
                          if (ok) setReplyTo(null);
                          return ok;
                        }}
                      />
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {roots.length > visibleRoots && (
        <button
          type="button"
          onClick={() => setVisibleRoots((v) => v + 10)}
          className="mt-6 w-full rounded-2xl border border-border py-3 text-sm font-semibold hover:bg-muted"
        >
          {L.viewMore} ({n(roots.length - visibleRoots)})
        </button>
      )}

      <Overlay open={!!confirm} onClose={() => setConfirm(null)} side="center" closeLabel={L.close} z={90}>
        {confirm && (
          <div className="p-6">
            <h3 className="text-lg font-semibold">{viewer?.id === confirm.author.id ? L.deleteTitle : L.hideTitle}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{viewer?.id === confirm.author.id ? L.deleteText : L.hideText}</p>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setConfirm(null)} className="rounded-full border border-border px-4 py-2 text-sm font-semibold hover:bg-muted">
                {L.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  remove(confirm);
                  setConfirm(null);
                }}
                className="rounded-full bg-danger px-4 py-2 text-sm font-semibold text-white hover:brightness-110"
              >
                {viewer?.id === confirm.author.id ? L.delete : L.hide}
              </button>
            </div>
          </div>
        )}
      </Overlay>


      <ReactorsSheet
        open={!!reactors}
        onClose={() => setReactors(null)}
        url={`/api/reactions?target=comment&id=${reactors?.id ?? ""}`}
        counts={{}}
        locale={locale}
        labels={L}
      />
    </section>
  );
}

