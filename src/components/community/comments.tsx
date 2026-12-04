"use client";

import { Loader2, MessageSquare, MoreHorizontal, Pencil, Reply, Send, Trash2 } from "lucide-react";
import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useRef, useState, useTransition } from "react";

import { deleteComment, postComment, updateComment } from "@/app/actions/community";
import type { CommentView } from "@/lib/community/comments";
import { formatDate, formatNumber, timeAgo, type Locale } from "@/lib/i18n/config";
import { useNow } from "@/lib/use-now";
import { useAccount } from "@/components/account/account-provider";
import { UserAvatar } from "@/components/ui/user-avatar";

import { loadCommunity } from "./community-data";

export type CommentLabels = {
  comments: string;
  noComments: string;
  placeholder: string;
  replyPlaceholder: string;
  post: string;
  reply: string;
  cancel: string;
  edit: string;
  delete: string;
  hide: string;
  save2: string;
  edited: string;
  removed: string;
  loginToComment: string;
  staff: string;
  you: string;
  sure: string;
  more: string;
  rules: string;
};

type Viewer = { id: string; name: string; image: string | null; staff: boolean } | null;

const EDIT_WINDOW_MS = 15 * 60_000;

/** Reloads the thread from /api after a change (the page around it is cached). */
const ReloadContext = createContext<() => void>(() => {});

function Avatar({ name, image, small }: { name: string; image: string | null; small?: boolean }) {
  return <UserAvatar name={name} image={image} className={small ? "size-8 text-sm" : "size-10"} />;
}

function Composer({
  articleId,
  parentId,
  locale,
  placeholder,
  submitLabel,
  cancelLabel,
  onDone,
  autoFocus,
  initial = "",
  commentId,
}: {
  articleId: string;
  parentId: string | null;
  locale: Locale;
  placeholder: string;
  submitLabel: string;
  cancelLabel?: string;
  onDone?: () => void;
  autoFocus?: boolean;
  initial?: string;
  commentId?: string;
}) {
  const [body, setBody] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const reload = useContext(ReloadContext);
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (autoFocus) ref.current?.focus();
  }, [autoFocus]);

  const submit = () => {
    if (body.trim().length < 2) return;
    setError(null);
    start(async () => {
      const res = commentId ? await updateComment(commentId, body) : await postComment(articleId, body, parentId, locale);
      if (res?.error) {
        setError(res.error === "unauthorized" ? null : res.error);
        if (res.error === "unauthorized") reload();
        return;
      }
      setBody("");
      onDone?.();
      reload();
      if (res?.id) setTimeout(() => document.getElementById(`c-${res.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 400);
    });
  };

  return (
    <div className="flex-1">
      <div className="rounded-2xl border border-border bg-background transition focus-within:border-primary focus-within:ring-2 focus-within:ring-ring/15">
        <textarea
          ref={ref}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) submit();
            if (e.key === "Escape" && onDone) onDone();
          }}
          rows={parentId || commentId ? 2 : 3}
          maxLength={2000}
          placeholder={placeholder}
          className="block w-full resize-y rounded-2xl bg-transparent px-4 py-3 text-[0.97rem] outline-none focus-visible:outline-none"
        />
        <div className="flex items-center justify-end gap-2 px-2 pb-2">
          {onDone && (
            <button type="button" onClick={onDone} className="rounded-full px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-muted">
              {cancelLabel}
            </button>
          )}
          <button
            type="button"
            onClick={submit}
            disabled={pending || body.trim().length < 2}
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-1.5 text-sm font-semibold text-primary-foreground transition disabled:opacity-50"
          >
            {pending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-3.5" />}
            {submitLabel}
          </button>
        </div>
      </div>
      {error && <p className="mt-1.5 text-sm text-danger">{error}</p>}
    </div>
  );
}

function Item({
  c,
  articleId,
  viewer,
  locale,
  labels,
  threadId,
  now,
}: {
  c: CommentView;
  articleId: string;
  viewer: Viewer;
  locale: Locale;
  labels: CommentLabels;
  threadId: string;
  now: number;
}) {
  const [mode, setMode] = useState<"view" | "reply" | "edit">("view");
  const [menu, setMenu] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useTransition();
  const reload = useContext(ReloadContext);
  const isReply = !!c.parentId;
  const mine = viewer?.id === c.author.id;
  const canEdit = mine && now > 0 && now - new Date(c.createdAt).getTime() < EDIT_WINDOW_MS;
  const canRemove = mine || viewer?.staff;
  const staffAuthor = ["teacher", "editor", "admin", "super_admin"].includes(c.author.role);

  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(false);
    window.addEventListener("click", close);
    return () => window.removeEventListener("click", close);
  }, [menu]);

  const remove = () =>
    start(async () => {
      await deleteComment(c.id);
      setConfirm(false);
      reload();
    });

  return (
    <li id={`c-${c.id}`} className="scroll-mt-24">
      <div className="flex gap-3">
        <Avatar name={c.author.name} image={c.author.image} small={isReply} />
        <div className="min-w-0 flex-1">
          {c.status !== "visible" ? (
            <p className="rounded-2xl bg-muted px-4 py-3 text-sm italic text-muted-foreground">{labels.removed}</p>
          ) : mode === "edit" ? (
            <Composer
              articleId={articleId}
              parentId={c.parentId}
              locale={locale}
              commentId={c.id}
              initial={c.body}
              placeholder={labels.placeholder}
              submitLabel={labels.save2}
              cancelLabel={labels.cancel}
              onDone={() => setMode("view")}
              autoFocus
            />
          ) : (
            <div className="rounded-2xl bg-muted px-4 py-2.5">
              <p className="flex flex-wrap items-center gap-x-2 text-sm font-semibold">
                {c.author.name}
                {staffAuthor && <span className="rounded-full bg-primary px-2 py-px text-[0.68rem] font-semibold text-primary-foreground">{labels.staff}</span>}
                {mine && <span className="text-xs font-normal text-muted-foreground">({labels.you})</span>}
              </p>
              <p className="mt-0.5 whitespace-pre-wrap break-words text-[0.97rem] leading-relaxed">{c.body}</p>
            </div>
          )}

          {c.status === "visible" && mode !== "edit" && (
            <div className="relative mt-1 flex items-center gap-3 px-2 text-xs text-muted-foreground">
              <a href={`#c-${c.id}`} className="hover:underline">
                <time dateTime={c.createdAt} suppressHydrationWarning>
                  {now ? timeAgo(c.createdAt, locale, now) : formatDate(c.createdAt, locale)}
                </time>
              </a>
              {c.edited && <span>· {labels.edited}</span>}
              {viewer && (
                <button type="button" onClick={() => setMode(mode === "reply" ? "view" : "reply")} className="inline-flex items-center gap-1 font-semibold hover:text-primary">
                  <Reply className="size-3.5" /> {labels.reply}
                </button>
              )}
              {canRemove && (
                <button
                  type="button"
                  aria-label={labels.more}
                  aria-expanded={menu}
                  onClick={(e) => {
                    e.stopPropagation();
                    setMenu((m) => !m);
                  }}
                  className="grid size-7 place-items-center rounded-full hover:bg-muted"
                >
                  <MoreHorizontal className="size-4" />
                </button>
              )}
              {confirm && (
                <span className="inline-flex items-center gap-1.5">
                  {labels.sure}
                  <button type="button" disabled={pending} onClick={remove} className="rounded-full bg-danger px-2.5 py-0.5 font-semibold text-white">
                    {pending ? "…" : mine ? labels.delete : labels.hide}
                  </button>
                  <button type="button" onClick={() => setConfirm(false)} className="rounded-full px-2 py-0.5 hover:bg-muted">
                    {labels.cancel}
                  </button>
                </span>
              )}
              {menu && (
                <div className="animate-menu-in absolute left-0 top-7 z-20 min-w-36 overflow-hidden rounded-2xl border border-border bg-card py-1 text-sm text-foreground shadow-float">
                  {canEdit && (
                    <button type="button" onClick={() => setMode("edit")} className="flex w-full items-center gap-2 px-3 py-2 hover:bg-muted">
                      <Pencil className="size-4" /> {labels.edit}
                    </button>
                  )}
                  <button type="button" onClick={() => setConfirm(true)} className="flex w-full items-center gap-2 px-3 py-2 text-danger hover:bg-danger-soft">
                    <Trash2 className="size-4" /> {mine ? labels.delete : labels.hide}
                  </button>
                </div>
              )}
            </div>
          )}

          {c.replies.length > 0 && (
            <ul className="mt-3 flex flex-col gap-3">
              {c.replies.map((r) => (
                <Item key={r.id} c={r} articleId={articleId} viewer={viewer} locale={locale} labels={labels} threadId={threadId} now={now} />
              ))}
            </ul>
          )}

          {mode === "reply" && viewer && (
            <div className="mt-3 flex gap-3">
              <Avatar name={viewer.name} image={viewer.image} small />
              <Composer
                articleId={articleId}
                parentId={c.id}
                locale={locale}
                placeholder={labels.replyPlaceholder}
                submitLabel={labels.reply}
                cancelLabel={labels.cancel}
                onDone={() => setMode("view")}
                autoFocus
              />
            </div>
          )}
        </div>
      </div>
    </li>
  );
}

export function Comments({
  articleId,
  items: initialItems,
  total: initialTotal,
  locale,
  loginHref,
  labels,
}: {
  articleId: string;
  items: CommentView[];
  total: number;
  locale: Locale;
  loginHref: string;
  labels: CommentLabels;
}) {
  const { status, user } = useAccount();
  const now = useNow();
  const [data, setData] = useState({ items: initialItems, total: initialTotal });
  const viewer: Viewer = user ? { id: user.id, name: user.name, image: user.image, staff: user.staff } : null;

  // The page around this is cached, so the thread is always loaded live: at once for signed-in
  // readers, and when the section comes near the screen for everyone else.
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    if (status !== "ready") return;
    let alive = true;
    const load = () => loadCommunity(articleId).then((d) => alive && d && setData({ items: d.comments, total: d.total }));
    if (user || !("IntersectionObserver" in window) || !box.current) {
      load();
      return () => {
        alive = false;
      };
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          load();
        }
      },
      { rootMargin: "600px 0px" },
    );
    io.observe(box.current);
    return () => {
      alive = false;
      io.disconnect();
    };
  }, [articleId, status, user]);

  const reload = useCallback(() => {
    loadCommunity(articleId, true).then((d) => {
      if (!d) return;
      setData({ items: d.comments, total: d.total });
      window.dispatchEvent(new CustomEvent("nd:comment-count", { detail: d.total }));
    });
  }, [articleId]);

  const { items, total } = data;
  return (
    <ReloadContext.Provider value={reload}>
    <section ref={box} id="comments" className="scroll-mt-24 rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-7">
      <h2 className="flex items-center gap-2 text-xl text-brand-deep">
        <MessageSquare className="size-5 text-primary" /> {labels.comments}
        {total > 0 && <span className="rounded-full bg-secondary px-2.5 py-0.5 text-sm text-primary">{formatNumber(total, locale)}</span>}
      </h2>

      <div className="mt-5">
        {viewer ? (
          <div className="flex gap-3">
            <Avatar name={viewer.name} image={viewer.image} />
            <Composer articleId={articleId} parentId={null} locale={locale} placeholder={labels.placeholder} submitLabel={labels.post} />
          </div>
        ) : status === "loading" ? (
          <div className="h-[7.5rem] animate-pulse rounded-2xl bg-muted/60" aria-hidden />
        ) : (
          <Link href={loginHref} className="flex items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-muted/50 px-4 py-4 font-semibold text-primary hover:border-primary/50">
            {labels.loginToComment}
          </Link>
        )}
        <p className="mt-2 text-xs text-muted-foreground">{labels.rules}</p>
      </div>

      {items.length === 0 ? (
        <p className="mt-6 text-center text-muted-foreground">{labels.noComments}</p>
      ) : (
        <ul className="mt-6 flex flex-col gap-5">
          {items.map((c) => (
            <Item key={c.id} c={c} articleId={articleId} viewer={viewer} locale={locale} labels={labels} threadId={c.id} now={now} />
          ))}
        </ul>
      )}
    </section>
    </ReloadContext.Provider>
  );
}
