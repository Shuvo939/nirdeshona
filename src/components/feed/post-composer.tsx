"use client";

import Link from "@/components/ui/link";
import { MessageCircleQuestion, Newspaper, UsersRound } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { askQuestion, composerGroups, createGroupPost } from "@/app/actions/forum";
import { useAccount } from "@/components/account/account-provider";
import { openLogin } from "@/components/auth/login-dialog";
import { toast } from "@/components/community/toast";
import { PostDialog } from "@/components/feed/post-dialog";
import { UserAvatar } from "@/components/ui/user-avatar";
import type { Locale } from "@/lib/i18n/config";
import { TITLE_MAX, TITLE_MIN } from "@/lib/forum/rules";
import { cn, href } from "@/lib/utils";

export type PostComposerLabels = {
  composer: string;
  post: string;
  posted: string;
  anon: string;
  ask: string;
  groupPost: string;
  failed: string;
  createPost: string;
  close: string;
  where: string;
  toFeed: string;
  toQa: string;
  titlePh: string;
  questionPh: string;
  noGroups: string;
  findGroups: string;
};

/**
 * The top of the feed: one box. Tapping it opens the post layer, where the member picks where it
 * goes — the feed (their own post, also on their profile), Q&A (a question, with a title) or one of
 * their groups — then writes. Same editor everywhere (maths, lists, links…).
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
  // "feed" | "qa" | a group's id
  const [to, setTo] = useState("feed");
  const [title, setTitle] = useState("");
  const [groups, setGroups] = useState<{ id: string; name: string }[] | null>(null);

  const begin = () => {
    if (!user) return openLogin();
    setOpen(true);
    if (!groups) {
      groupsOnce ??= composerGroups(locale).catch(() => ((groupsOnce = null), []));
      void groupsOnce.then(setGroups);
    }
  };
  const asking = to === "qa";
  const submit = () =>
    start(async () => {
      const r = asking
        ? await askQuestion({ title, body, anonymous }, locale).catch(() => null)
        : await createGroupPost({ groupId: to === "feed" ? null : to, body, anonymous }, locale).catch(() => null);
      if (r && "ok" in r && r.ok) {
        setBody("");
        setTitle("");
        setOpen(false);
        toast(L.posted);
        router.push(href(locale, asking ? `/community/questions/${r.id}` : `/community/posts/${r.id}`));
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
          {chip("feed", <><Newspaper className="size-4" /> {L.toFeed}</>)}
          {chip("qa", <><MessageCircleQuestion className="size-4" /> {L.toQa}</>)}
          {(groups ?? []).map((g) => chip(g.id, <><UsersRound className="size-4" /> {g.name}</>))}
          {groups && !groups.length && (
            <Link href={href(locale, "/community/groups?all=1")} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-muted-foreground underline-offset-4 hover:underline">
              <UsersRound className="size-4" /> {L.findGroups}
            </Link>
          )}
        </div>
      </div>
      {asking && (
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value.slice(0, TITLE_MAX))}
          placeholder={L.titlePh}
          className="h-12 w-full rounded-xl bg-muted px-4 text-[16px] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-foreground/20"
        />
      )}
    </div>
  );
  const context = asking ? L.toQa : to === "feed" ? L.toFeed : groups?.find((g) => g.id === to)?.name;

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
        valid={asking ? title.trim().length >= TITLE_MIN : body.trim().length >= 2}
        L={{ title: L.createPost, close: L.close, placeholder: asking ? L.questionPh : L.composer, post: L.post, anon: L.anon }}
      />
    </div>
  );
}
