"use client";

import Link from "@/components/ui/link";
import { UsersRound } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import { composerGroups, createGroupPost } from "@/app/actions/forum";
import { useAccount } from "@/components/account/account-provider";
import { openLogin } from "@/components/auth/login-dialog";
import { toast } from "@/components/community/toast";
import { PostDialog } from "@/components/feed/post-dialog";
import { UserAvatar } from "@/components/ui/user-avatar";
import type { Locale } from "@/lib/i18n/config";
import { QUOTE_FOR_POST } from "@/lib/quotes/embed";
import { cn, href } from "@/lib/utils";

export type PostComposerLabels = {
  composer: string;
  post: string;
  posted: string;
  anon: string;
  failed: string;
  createPost: string;
  close: string;
  where: string;
  noGroups: string;
  findGroups: string;
};

/**
 * The top of the feed: one box. Tapping it opens the post layer, where the member picks one of their
 * groups, then writes (maths, lists, links…). `/community?post=1` (the ＋ menu) opens it at once.
 */
// The member's groups for "where to post", read once per visit (they rarely change mid-visit).
let groupsOnce: Promise<{ id: string; name: string }[]> | null = null;

export function PostComposer({ locale, L }: { locale: Locale; L: PostComposerLabels }) {
  const router = useRouter();
  const { user } = useAccount();
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [busy, start] = useTransition();
  // A group's id; the first of the member's groups until they pick another.
  const [picked, setTo] = useState<string | null>(null);
  const [groups, setGroups] = useState<{ id: string; name: string }[] | null>(null);

  const begin = () => {
    if (!user) return openLogin();
    setOpen(true);
    if (!groups) {
      groupsOnce ??= composerGroups(locale).catch(() => ((groupsOnce = null), []));
      void groupsOnce.then(setGroups);
    }
  };
  const to = picked ?? groups?.[0]?.id ?? null;
  // The ＋ menu's "Post" lands here with ?post=1: open the box right away, and only once.
  const opened = useRef(false);
  useEffect(() => {
    if (!user || opened.current || new URLSearchParams(location.search).get("post") !== "1") return;
    opened.current = true;
    history.replaceState(history.state, "", location.pathname);
    // A quote the reader wants to write about waits here (components/quotes/quote-menu.tsx).
    const quote = sessionStorage.getItem(QUOTE_FOR_POST);
    sessionStorage.removeItem(QUOTE_FOR_POST);
    queueMicrotask(() => {
      if (quote) setBody(`${quote}\n\n`);
      begin();
    });
  });
  const submit = () =>
    to &&
    start(async () => {
      const r = await createGroupPost({ groupId: to, body, anonymous }, locale).catch(() => null);
      if (r && "ok" in r && r.ok) {
        setBody("");
        setOpen(false);
        toast(L.posted);
        router.push(href(locale, `/community/posts/${r.id}`));
      } else toast((r && "error" in r && r.error) || L.failed, 3200);
    });
  const chip = (id: string, label: React.ReactNode) => (
    <button
      key={id}
      type="button"
      aria-pressed={to === id}
      onClick={() => setTo(id)}
      className={cn("inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition", to === id ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-foreground/10")}
    >
      {label}
    </button>
  );
  const top = (
    <div className="mb-3 flex flex-col gap-3">
      <div>
        <p className="mb-1.5 text-xs font-semibold text-muted-foreground">{L.where}</p>
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
          {(groups ?? []).map((g) => chip(g.id, <><UsersRound className="size-4" /> {g.name}</>))}
          {groups && !groups.length && (
            <p className="flex flex-wrap items-center gap-2 text-sm">
              {L.noGroups}
              <Link href={href(locale, "/community/groups?all=1")} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-primary px-3.5 font-semibold text-primary-foreground">
                <UsersRound className="size-4" /> {L.findGroups}
              </Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
  const context = groups?.find((g) => g.id === to)?.name;

  return (
    <div className="bg-card p-3 shadow-soft sm:rounded-3xl sm:p-4">
      <div className="flex gap-3">
        {user ? <UserAvatar name={user.name} image={user.image ?? null} className="size-10 text-sm" /> : <span aria-hidden className="me-skel size-10 shrink-0 rounded-full bg-muted" />}
        <button type="button" onClick={begin} className="min-h-10 flex-1 truncate rounded-full bg-muted px-4 py-2.5 text-left text-[15px] text-muted-foreground transition hover:bg-foreground/[0.06]">
          {body.trim() ? body : L.composer}
        </button>
      </div>
      <PostDialog
        open={open}
        onClose={() => setOpen(false)}
        body={body}
        setBody={setBody}
        anonymous={anonymous}
        setAnonymous={setAnonymous}
        busy={busy}
        onSubmit={submit}
        locale={locale}
        top={top}
        context={context}
        valid={!!to && body.trim().length >= 2}
        L={{ title: L.createPost, close: L.close, placeholder: L.composer, post: L.post, anon: L.anon }}
      />
    </div>
  );
}
