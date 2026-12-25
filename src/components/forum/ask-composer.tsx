"use client";

import { MessageCircleQuestion } from "@/components/icons";

import { useAccount } from "@/components/account/account-provider";
import { openAsk } from "@/components/forum/ask-dialog";
import Link from "@/components/ui/link";
import { UserAvatar } from "@/components/ui/user-avatar";

/** "What do you want to know?" at the top of Q&A (like the feed's composer): opens the full-screen ask window. */
export function AskComposer({ href, prompt }: { href: string; prompt: string }) {
  const { user } = useAccount();
  return (
    <div className="flex items-center gap-3 bg-card p-3 shadow-soft sm:rounded-2xl sm:p-4">
      {user ? <UserAvatar name={user.name} image={user.image ?? null} className="size-10 rounded-full text-sm" /> : <span className="grid size-10 shrink-0 place-items-center rounded-full bg-muted"><MessageCircleQuestion className="size-5" /></span>}
      <Link
        href={href}
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey) return;
          if (openAsk()) e.preventDefault();
        }}
        className="min-h-10 flex-1 truncate rounded-full bg-muted px-4 py-2.5 text-[15px] text-muted-foreground transition hover:bg-foreground/[0.06]"
      >
        {prompt}
      </Link>
    </div>
  );
}
