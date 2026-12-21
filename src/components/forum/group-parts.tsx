"use client";

import { Check, EyeOff, Flag, Link2, Loader2, MessageCircle, MoreHorizontal, Pin, ThumbsUp, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";

import { castVote, createGroupPost, deleteThread, joinGroup, moderateThread } from "@/app/actions/forum";
import { useAccount } from "@/components/account/account-provider";
import { openLogin } from "@/components/auth/login-dialog";
import { CommentThread } from "@/components/community/comment-thread";
import { toast } from "@/components/community/toast";
import { openReport } from "@/components/report/report-dialog";
import { FeedTime } from "@/components/ui/feed-time";
import Link from "@/components/ui/link";
import { Overlay } from "@/components/ui/sheet";
import { UserAvatar } from "@/components/ui/user-avatar";
import type { PostItem } from "@/lib/forum/groups";
import type { Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import { track } from "@/lib/attention";
import { cn } from "@/lib/utils";
import { queueView } from "@/lib/view-client";
import { TextHint } from "@/components/moderation/text-hint";
import { Markdown } from "@/components/content/markdown";
import { LiveField } from "@/components/editor/live-field";
import { softBreaks } from "@/lib/content/soft-breaks";

type G = Dict["groups"];
type Q = Dict["qa"];
type R = { ok?: boolean; error?: string; value?: number | boolean };

/** Join / leave button with an optimistic state. */
export function JoinButton({ groupId, joined, locale, G, className }: { groupId: string; joined: boolean; locale: string; G: G; className?: string }) {
  const router = useRouter();
  const { user } = useAccount();
  const [on, setOn] = useState(joined);
  const [busy, start] = useTransition();
  const click = () => {
    if (!user) return openLogin();
    const next = !on;
    setOn(next);
    start(async () => {
      const r: R = await joinGroup(groupId, next, locale).catch(() => ({ error: "x" }));
      if (!r.ok) {
        setOn(!next);
        toast(r.error ?? "—");
      } else {
        toast(next ? G.joinedToast : G.leftToast);
        router.refresh();
      }
    });
  };
  return (
    <button
      type="button"
      onClick={click}
      disabled={busy}
      title={on ? G.leave : G.join}
      className={cn(
        "group/join inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-semibold transition disabled:opacity-60",
        on ? "border border-border hover:border-danger/50 hover:text-danger" : "bg-foreground text-background hover:opacity-90",
        className,
      )}
    >
      {on ? (
        <>
          <Check className="size-4 group-hover/join:hidden" />
          <span className="group-hover/join:hidden">{G.joined}</span>
          <span className="hidden group-hover/join:inline">{G.leave}</span>
        </>
      ) : (
        G.join
      )}
    </button>
  );
}

/** "Write something to the group" — only for members. */
export function GroupComposer({ groupId, member, locale, G }: { groupId: string; member: boolean; locale: string; G: G }) {
  const router = useRouter();
  const { user, status } = useAccount();
  const [body, setBody] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [open, setOpen] = useState(false);
  const [busy, start] = useTransition();
  if (status === "ready" && !user)
    return (
      <button type="button" onClick={() => openLogin()} className="w-full rounded-2xl border border-dashed border-border bg-card p-4 text-center text-sm font-semibold shadow-soft">
        {G.loginToJoin}
      </button>
    );
  if (!member) return <p className="rounded-2xl bg-muted px-4 py-3 text-center text-sm font-medium">{G.joinToPost}</p>;
  const submit = () =>
    start(async () => {
      const r: R = await createGroupPost({ groupId, body, anonymous }, locale).catch(() => ({ error: "—" }));
      if (r.ok) {
        setBody("");
        setOpen(false);
        router.refresh();
      } else toast(r.error ?? "—", 3200);
    });
  return (
    <div className="rounded-2xl border border-border bg-card p-3 shadow-soft sm:p-4">
      <div className="flex gap-3">
        <UserAvatar name={user?.name ?? "?"} image={user?.image ?? null} className="size-10 text-sm" />
        {open ? (
          // The same live editor as questions and answers: headings, lists, quotes, links, code, tables and maths.
          <LiveField post value={body} onChange={(v) => setBody(v.slice(0, 8000))} lang={locale === "en" ? "en" : "bn"} rows={4} images={false} placeholder={G.composer} className="min-w-0 flex-1" />
        ) : (
          <button type="button" onClick={() => setOpen(true)} className="min-h-10 flex-1 rounded-2xl bg-muted px-4 py-2.5 text-left text-[15px] text-muted-foreground transition hover:bg-foreground/[0.06]" data-group-composer>
            {G.composer}
          </button>
        )}
      </div>
      {open && <TextHint text={body} surface="post" className="mt-2" />}
      {open && (
        <div className="mt-3 flex items-center justify-between gap-3 border-t border-border pt-3">
          <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
            <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} className="size-4 accent-foreground" />
            <EyeOff className="size-4" /> {G.anon}
          </label>
          <button type="button" onClick={submit} disabled={busy || body.trim().length < 2} className="inline-flex h-10 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-background disabled:opacity-50">
            {busy && <Loader2 className="size-4 animate-spin" />} {G.post}
          </button>
        </div>
      )}
    </div>
  );
}

function Menu({ label, children }: { label: string; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", off);
    return () => document.removeEventListener("mousedown", off);
  }, [open]);
  return (
    <div ref={box} className="relative">
      <button type="button" aria-label={label} aria-expanded={open} onClick={() => setOpen((v) => !v)} className="grid size-9 place-items-center rounded-full text-muted-foreground transition hover:bg-foreground/[0.06] hover:text-foreground">
        <MoreHorizontal className="size-5" />
      </button>
      {open && <div className="animate-fade-in absolute right-0 top-10 z-30 w-52 rounded-2xl border border-border bg-card p-1.5 shadow-hover">{children(() => setOpen(false))}</div>}
    </div>
  );
}
const item = "flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium transition hover:bg-foreground/[0.05]";

/**
 * A group post like a social post: author, time, text, like and comment counts, then Like /
 * Comment / Share. Comments open in place (the shared comment thread).
 */
export function PostCard({
  p,
  locale,
  G,
  Q,
  community,
  staff,
  showGroup = false,
  openComments = false,
  postHref,
  groupHref,
  loginHref,
}: {
  p: PostItem;
  locale: Locale;
  G: G;
  Q: Q;
  community: Dict["community"];
  staff: boolean;
  showGroup?: boolean;
  openComments?: boolean;
  postHref: string;
  groupHref: string;
  loginHref: string;
}) {
  const router = useRouter();
  const { user } = useAccount();
  const [like, setLike] = useState({ on: p.liked, n: p.likes });
  const [comments, setComments] = useState(openComments);
  const [confirm, setConfirm] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [busy, start] = useTransition();
  const long = p.body.length > 600;
  const self = useRef<HTMLElement>(null);
  // In a list, a post counts as viewed only when really read (lib/attention.ts). Its own page
  // (openComments) counts through ViewBeacon instead.
  useEffect(() => {
    if (openComments || !self.current || p.mine) return; // the author's own post is never a view
    return track(self.current, { chars: Math.min(p.body.length, 600), onSeen: () => void queueView({ type: "thread", id: p.id }) });
  }, [p.id, p.body.length, openComments, p.mine]);
  const n = (v: number) => v.toLocaleString(locale === "en" ? "en-US" : "bn-BD");

  const toggleLike = () => {
    if (!user) return openLogin();
    if (p.mine) return toast(locale === "en" ? "You can't like your own post." : "নিজের পোস্টে লাইক দেওয়া যায় না।");
    const next = !like.on;
    setLike({ on: next, n: like.n + (next ? 1 : -1) });
    start(async () => {
      const r: R = await castVote("thread", p.id, next ? 1 : 0, locale).catch(() => ({ error: Q.failed }));
      if (!r.ok) {
        setLike({ on: !next, n: like.n });
        toast(r.error ?? Q.failed);
      }
    });
  };
  const remove = () =>
    start(async () => {
      const r: R = await deleteThread(p.id, locale).catch(() => ({ error: Q.failed }));
      setConfirm(false);
      toast(r.ok ? Q.removed : (r.error ?? Q.failed));
      if (r.ok) router.refresh();
    });
  const pin = () =>
    start(async () => {
      const r: R = await moderateThread(p.id, { pinned: !p.pinned }, locale).catch(() => ({ error: Q.failed }));
      toast(r.ok ? Q.saved : (r.error ?? Q.failed));
      router.refresh();
    });
  const share = () => {
    const url = `${location.origin}${postHref}`;
    navigator.clipboard?.writeText(url).then(() => toast(Q.copied), () => toast(url));
  };
  const btn = "flex h-10 flex-1 items-center justify-center gap-2 rounded-xl text-[15px] font-semibold text-muted-foreground transition hover:bg-foreground/[0.05]";

  return (
    <article ref={self} id={`post-${p.id}`} className="scroll-mt-24 rounded-2xl border border-border bg-card shadow-soft">
      <header className="flex items-start gap-3 p-4 pb-2">
        {p.author ? (
          <Link href={`/${locale}/u/${encodeURIComponent(p.author.username || p.author.id)}`}>
            <UserAvatar name={p.author.name} image={p.author.image} className="size-10 text-sm" />
          </Link>
        ) : (
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-foreground/[0.08] font-bold">?</span>
        )}
        <div className="min-w-0 flex-1 text-sm">
          <p className="truncate font-semibold">
            {p.author ? (
              <Link href={`/${locale}/u/${encodeURIComponent(p.author.username || p.author.id)}`} className="hover:underline">
                {p.author.name}
              </Link>
            ) : (
              Q.anonymous
            )}
            {showGroup && p.group && (
              <>
                <span className="mx-1 font-normal text-muted-foreground">▸</span>
                <Link href={groupHref} className="hover:underline">
                  {locale === "en" ? p.group.nameEn : p.group.nameBn}
                </Link>
              </>
            )}
          </p>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            {p.pinned && <Pin className="size-3" />}
            <Link href={postHref} className="hover:underline">
              <FeedTime date={p.createdAt} locale={locale} />
            </Link>
            {p.editedAt && <>· {Q.edited}</>}
          </p>
        </div>
        <Menu label={Q.moderate}>
          {(close) => (
            <>
              {!p.mine && (
                <button type="button" className={item} onClick={() => (close(), openReport({ type: "thread", id: p.id, signedIn: !!user }))}>
                  <Flag className="size-4" /> {Q.report}
                </button>
              )}
              {staff && (
                <button type="button" className={item} onClick={() => (close(), pin())}>
                  <Pin className="size-4" /> {p.pinned ? Q.unpin : Q.pin}
                </button>
              )}
              {(p.mine || staff) && (
                <button type="button" className={cn(item, "text-danger")} onClick={() => (close(), setConfirm(true))}>
                  <Trash2 className="size-4" /> {Q.remove}
                </button>
              )}
            </>
          )}
        </Menu>
      </header>
      <div className={cn("break-words px-4 pb-3", long && !expanded && "line-clamp-[10]")}>
        <Markdown className="prose-nd max-w-none text-[16px]">{softBreaks(p.body)}</Markdown>
      </div>
      {long && !expanded && (
        <button type="button" onClick={() => setExpanded(true)} className="-mt-2 mb-2 px-4 text-sm font-semibold">
          {G.seeMore}
        </button>
      )}
      {(like.n > 0 || p.commentCount > 0) && (
        <div className="flex items-center justify-between px-4 pb-2 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            {like.n > 0 && (
              <>
                <span className="grid size-5 place-items-center rounded-full bg-foreground text-background">
                  <ThumbsUp className="size-3" />
                </span>
                {n(like.n)}
              </>
            )}
          </span>
          {p.commentCount > 0 && (
            <button type="button" onClick={() => setComments(true)} className="hover:underline">
              {n(p.commentCount)} {G.comments}
            </button>
          )}
        </div>
      )}
      <div className="mx-3 flex border-t border-border py-1">
        <button type="button" onClick={toggleLike} disabled={busy} className={cn(btn, like.on && "text-foreground")} aria-pressed={like.on}>
          <ThumbsUp className="size-5" fill={like.on ? "currentColor" : "none"} /> {G.like}
        </button>
        <button type="button" onClick={() => setComments((v) => !v)} className={btn} aria-expanded={comments}>
          <MessageCircle className="size-5" /> {G.comment}
        </button>
        <button type="button" onClick={share} className={btn}>
          <Link2 className="size-5" /> {Q.share}
        </button>
      </div>
      {comments && (
        <div className="border-t border-border px-4 pb-4 pt-2">
          <CommentThread
            target={{ kind: "thread", id: p.id }}
            locale={locale}
            loginHref={loginHref}
            signupHref={`/${locale}/signup`}
            postAuthorId={p.anonymous ? null : (p.author?.id ?? null)}
            labels={community}
            title=""
            placeholder={G.commentPh}
            empty=""
            anchorId={`post-comments-${p.id}`}
          />
        </div>
      )}
      <Overlay open={confirm} onClose={() => setConfirm(false)} side="center" title={Q.removeTitle} closeLabel={Q.cancel} z={95}>
        <p className="text-[15px] text-muted-foreground">{Q.removeText}</p>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={() => setConfirm(false)} className="h-10 rounded-full border border-border px-4 text-sm font-semibold">
            {Q.cancel}
          </button>
          <button type="button" disabled={busy} onClick={remove} className="inline-flex h-10 items-center gap-2 rounded-full bg-danger px-4 text-sm font-semibold text-white disabled:opacity-60">
            {busy && <Loader2 className="size-4 animate-spin" />} {Q.remove}
          </button>
        </div>
      </Overlay>
    </article>
  );
}
