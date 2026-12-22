"use client";

import { EyeOff, Loader2, MessageCircleQuestion, UsersRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { createGroupPost } from "@/app/actions/forum";
import { useAccount } from "@/components/account/account-provider";
import { openLogin } from "@/components/auth/login-dialog";
import { toast } from "@/components/community/toast";
import { LiveField } from "@/components/editor/live-field";
import { AskLink } from "@/components/forum/ask-dialog";
import { TextHint } from "@/components/moderation/text-hint";
import Link from "@/components/ui/link";
import { UserAvatar } from "@/components/ui/user-avatar";
import type { Locale } from "@/lib/i18n/config";
import { href } from "@/lib/utils";

export type PostComposerLabels = { composer: string; post: string; posted: string; anon: string; ask: string; groupPost: string; failed: string };

/**
 * The top of the feed: a member writes their own post (it shows in the feed and on their profile),
 * or asks a question, or goes to a group. Same editor as group posts (maths, lists, links…).
 */
export function PostComposer({ locale, L }: { locale: Locale; L: PostComposerLabels }) {
  const router = useRouter();
  const { user } = useAccount();
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [busy, start] = useTransition();

  const begin = () => (user ? setOpen(true) : openLogin());
  const submit = () =>
    start(async () => {
      const r = await createGroupPost({ groupId: null, body, anonymous }, locale).catch(() => null);
      if (r && "ok" in r && r.ok) {
        setBody("");
        setOpen(false);
        toast(L.posted);
        router.push(href(locale, `/community/posts/${r.id}`));
      } else toast((r && "error" in r && r.error) || L.failed, 3200);
    });

  return (
    <div className="rounded-3xl bg-card p-3 shadow-soft sm:p-4">
      <div className="flex gap-3">
        {user ? <UserAvatar name={user.name} image={user.image ?? null} className="size-10 text-sm" /> : <span aria-hidden className="size-10 shrink-0 animate-pulse rounded-full bg-muted" />}
        {open ? (
          <LiveField post value={body} onChange={(v) => setBody(v.slice(0, 8000))} lang={locale === "en" ? "en" : "bn"} rows={4} images={false} placeholder={L.composer} className="min-w-0 flex-1" />
        ) : (
          <button type="button" onClick={begin} className="min-h-10 flex-1 rounded-full bg-muted px-4 py-2.5 text-left text-[15px] text-muted-foreground transition hover:bg-foreground/[0.06]">
            {L.composer}
          </button>
        )}
      </div>
      {open && <TextHint text={body} surface="post" className="mt-2" />}
      {open ? (
        <div className="mt-3 flex items-center justify-between gap-3 border-t border-border pt-3">
          <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
            <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} className="size-4 accent-foreground" />
            <EyeOff className="size-4" /> {L.anon}
          </label>
          <button type="button" onClick={submit} disabled={busy || body.trim().length < 2} className="inline-flex h-10 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-background disabled:opacity-50">
            {busy && <Loader2 className="size-4 animate-spin" />} {L.post}
          </button>
        </div>
      ) : (
        <div className="mt-3 grid grid-cols-2 gap-1 border-t border-border pt-2">
          <AskLink href={href(locale, "/community/questions/ask")} className="flex items-center justify-center gap-2 rounded-xl px-2 py-2 text-sm font-semibold text-foreground/80 transition hover:bg-foreground/[0.05]">
            <span className="grid size-7 place-items-center rounded-full tint-blue">
              <MessageCircleQuestion className="size-3.5" />
            </span>
            {L.ask}
          </AskLink>
          <Link href={href(locale, "/community/groups")} className="flex items-center justify-center gap-2 rounded-xl px-2 py-2 text-sm font-semibold text-foreground/80 transition hover:bg-foreground/[0.05]">
            <span className="grid size-7 place-items-center rounded-full tint-green">
              <UsersRound className="size-3.5" />
            </span>
            {L.groupPost}
          </Link>
        </div>
      )}
    </div>
  );
}
