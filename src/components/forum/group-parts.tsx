"use client";

import { useConfirm } from "@/components/ui/confirm";
import { Check, LogOut } from "@/components/icons";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { createGroupPost, joinGroup } from "@/app/actions/forum";
import { useAccount } from "@/components/account/account-provider";
import { openLogin } from "@/components/auth/login-dialog";

import { toast } from "@/components/community/toast";

import { UserAvatar } from "@/components/ui/user-avatar";
import type { Dict } from "@/lib/i18n/dict";

import { cn } from "@/lib/utils";


import { PostDialog } from "@/components/feed/post-dialog";

type G = Dict["groups"];
type R = { ok?: boolean; error?: string; value?: number | boolean };

/** Join / leave button with an optimistic state. */
export function JoinButton({ groupId, joined, locale, G, className }: { groupId: string; joined: boolean; locale: string; G: G; className?: string }) {
  const router = useRouter();
  const { user } = useAccount();
  const [on, setOn] = useState(joined);
  const [busy, start] = useTransition();
  const [confirm, dialog] = useConfirm(locale === "en" ? "en" : "bn");
  const click = async () => {
    if (!user) return openLogin();
    const next = !on;
    // Joining is one tap; leaving asks first.
    if (!next && !(await confirm({ title: G.leaveTitle, text: G.leaveText, confirmLabel: G.leave, icon: <LogOut className="size-5" /> }))) return;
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
    <>
    {dialog}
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
    </>
  );
}

/** "Write something to the group" — only for members. */
export function GroupComposer({ groupId, groupName, member, locale, G }: { groupId: string; groupName?: string; member: boolean; locale: string; G: G }) {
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
        {user ? <UserAvatar name={user.name} image={user.image ?? null} className="size-10 text-sm" /> : <span aria-hidden className="size-10 shrink-0 animate-pulse rounded-full bg-muted" />}
        <button type="button" onClick={() => setOpen(true)} className="min-h-10 flex-1 truncate rounded-full bg-muted px-4 py-2.5 text-left text-[15px] text-muted-foreground transition hover:bg-foreground/[0.06]" data-group-composer>
          {body.trim() ? body : G.composer}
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
        context={groupName}
        L={{ title: G.createPost, close: G.close, placeholder: G.composer, post: G.post, anon: G.anon }}
      />
    </div>
  );
}

